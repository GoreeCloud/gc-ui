import { test } from "node:test";
import assert from "node:assert/strict";
import { createPrivateClipboard, createSystemTextClipboard, createTextClipboardActions,
  initClipboardContextMenu, bindTextClipboardShortcuts, createReadOnlyClipboardActions } from "../src/clipboard.js";

function field(value = "alpha beta", overrides = {}) {
  class InputEvent {
    constructor(type, options) { Object.assign(this, options, { type }); }
  }
  return {
    tagName: "TEXTAREA", value, selectionStart: 0, selectionEnd: 5,
    isConnected: true, readOnly: false, disabled: false, maxLength: -1,
    ownerDocument: { defaultView: { InputEvent } }, events: [],
    dispatchEvent(event) { this.events.push(event); return true; },
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
    setRangeText(text, start, end) {
      this.value = this.value.slice(0, start) + text + this.value.slice(end);
      this.setSelectionRange(start + text.length, start + text.length);
    },
    ...overrides
  };
}
const allow = () => true;

test("private clipboard instances isolate data and copy binary buffers", () => {
  const a = createPrivateClipboard(), b = createPrivateClipboard();
  a.writeText("synthetic text");
  assert.equal(a.readText(), "synthetic text");
  assert.equal(b.read(), null);
  const bytes = new Uint8Array([1, 2, 3]);
  a.write({ mime: "image/png", data: bytes });
  bytes[0] = 0;
  const read = a.read();
  read.data[1] = 9;
  assert.deepEqual([...a.read().data], [1, 2, 3]);
  assert.equal(a.readText(), null);
  a.clear();
  assert.equal(a.read(), null);
  a.dispose(); b.dispose();
  assert.throws(() => a.writeText("x"), /disposed/);
  assert.throws(() => a.read(), /disposed/);
});

test("private clipboard rejects classified secrets, invalid representations and oversized UTF-8", () => {
  const c = createPrivateClipboard({ maxBytes: 4 });
  c.writeText("safe");
  for (const item of [
    { mime: "text/plain", data: "x", sensitive: true },
    { mime: "text/plain", data: new Uint8Array([1]) },
    { mime: "image/svg+xml", data: "<svg/>" },
    { mime: "image/png", data: "not bytes" },
    { mime: "text/plain", data: "😀a" },
    { mime: "image/jpeg", data: new Uint8Array(5) }
  ]) assert.throws(() => c.write(item));
  assert.equal(c.readText(), "safe");
  c.dispose();
  assert.throws(() => createPrivateClipboard({ ttlMs: Infinity }), RangeError);
  assert.throws(() => createPrivateClipboard({ maxBytes: 0 }), RangeError);
});

test("expiry drops data, new writes renew lifetime, and clear is explicit", async () => {
  const c = createPrivateClipboard({ ttlMs: 10 });
  c.writeText("old");
  await new Promise(resolve => setTimeout(resolve, 35));
  assert.equal(c.read(), null);
  c.writeText("new");
  assert.equal(c.readText(), "new");
  c.clear();
  assert.equal(c.readText(), null);
  c.dispose();
});

test("system bridge makes no calls until explicit action and retains receiver", async () => {
  const os = {
    calls: [], readText() { this.calls.push("read"); return Promise.resolve("text"); },
    writeText(text) { this.calls.push(text); return Promise.resolve(); }
  };
  const c = createSystemTextClipboard(os);
  assert.deepEqual(os.calls, []);
  await c.writeText("safe");
  assert.equal(await c.readText(), "text");
  assert.deepEqual(os.calls, ["safe", "read"]);
  assert.throws(() => c.writeText({}), RangeError);
  assert.throws(() => createSystemTextClipboard({}), TypeError);
});

test("copy, cut, paste, copy-all, select-all and clear-selection operate on text", async () => {
  const target = field(), c = createPrivateClipboard();
  const actions = createTextClipboardActions(target, { clipboard: c, authorize: allow });
  await actions.execute("copy");
  assert.equal(c.readText(), "alpha");
  assert.equal(target.value, "alpha beta");
  await actions.execute("cut");
  assert.equal(target.value, " beta");
  await actions.execute("paste");
  assert.equal(target.value, "alpha beta");
  await actions.execute("copy-all");
  assert.equal(c.readText(), "alpha beta");
  await actions.execute("select-all");
  assert.deepEqual([target.selectionStart, target.selectionEnd], [0, 10]);
  await actions.execute("clear-selection");
  assert.deepEqual([target.selectionStart, target.selectionEnd], [10, 10]);
  assert.deepEqual(target.events.map(e => [e.type, e.inputType]),
    [["beforeinput", "deleteByCut"], ["input", "deleteByCut"],
     ["beforeinput", "insertFromPaste"], ["input", "insertFromPaste"]]);
  actions.dispose(); c.dispose();
});

test("read-only, password, OTP, detached and unauthorized controls refuse unsafe actions", async () => {
  const c = createPrivateClipboard();
  for (const target of [
    field("alpha beta", { tagName: "INPUT", type: "password" }),
    field("alpha beta", { tagName: "INPUT", type: "text", autocomplete: "section-login one-time-code" }),
    field("alpha beta", { disabled: true }),
    field("alpha beta", { isConnected: false })
  ]) {
    const a = createTextClipboardActions(target, { clipboard: c, authorize: allow });
    assert.deepEqual(a.available(), []);
    await assert.rejects(a.execute("copy"), /unavailable/);
  }
  const t = field("alpha beta", { readOnly: true });
  const a = createTextClipboardActions(t, { clipboard: c, authorize: x => x !== "copy-all" });
  assert.deepEqual(a.available(), ["copy", "select-all", "clear-selection"]);
  await assert.rejects(a.execute("cut"));
  await assert.rejects(a.execute("paste"));
  await assert.rejects(a.execute("copy-all"));
  await a.execute("copy");
  assert.equal(c.readText(), "alpha");
  c.dispose();
});

test("failed clipboard write never cuts, cancelled beforeinput never mutates", async () => {
  const t = field();
  const failing = { readText: () => null, writeText: async () => { throw Error("denied"); } };
  const a = createTextClipboardActions(t, { clipboard: failing, authorize: allow });
  await assert.rejects(a.execute("cut"), /denied/);
  assert.equal(t.value, "alpha beta");
  assert.deepEqual(t.events, []);
  const c = createPrivateClipboard();
  t.dispatchEvent = () => false;
  const b = createTextClipboardActions(t, { clipboard: c, authorize: allow });
  await assert.rejects(b.execute("cut"), /cancelled/);
  assert.equal(t.value, "alpha beta");
  assert.equal(c.readText(), "alpha");
  c.dispose();
});

test("async cut/paste revalidate selection, authorization, dismissal and disposal", async () => {
  for (const scenario of ["selection", "value", "authorization", "abort", "dispose", "readonly"]) {
    for (const action of ["cut", "paste"]) {
      const t = field();
      let complete;
      let permitted = true;
      const pending = new Promise(resolve => { complete = resolve; });
      const c = { writeText: () => pending, readText: () => pending };
      const a = createTextClipboardActions(t, { clipboard: c, authorize: () => permitted });
      const abort = new AbortController();
      const task = a.execute(action, { signal: abort.signal });
      assert.deepEqual(a.available(), []);
      if (scenario === "selection") t.setSelectionRange(1, 3);
      if (scenario === "value") t.value = "different";
      if (scenario === "authorization") permitted = false;
      if (scenario === "abort") abort.abort();
      if (scenario === "dispose") a.dispose();
      if (scenario === "readonly") t.readOnly = true;
      complete("new");
      await assert.rejects(task, /no longer available/);
      assert.equal(t.value, scenario === "value" ? "different" : "alpha beta");
      assert.deepEqual(t.events, []);
    }
  }
});

test("paste rejects missing text, size limit, field length and concurrent actions", async () => {
  const t = field();
  const c = createPrivateClipboard();
  const a = createTextClipboardActions(t, { clipboard: c, authorize: allow, maxPasteBytes: 4 });
  await assert.rejects(a.execute("paste"), /compatible/);
  c.writeText("😀a");
  await assert.rejects(a.execute("paste"), /limit/);
  c.writeText("safe");
  t.maxLength = 6;
  await assert.rejects(a.execute("paste"), /field limit/);
  assert.equal(t.value, "alpha beta");
  t.maxLength = -1;
  const pending = a.execute("paste");
  await assert.rejects(a.execute("copy"), /unavailable/);
  await pending;
  assert.equal(t.value, "safe beta");
  c.dispose();
});

function menuFixture() {
  function element(attrs = {}) {
    const listeners = new Map();
    return {
      attrs, hidden: false, disabled: false, style: {}, offsetWidth: 180, offsetHeight: 120,
      getAttribute(key) { return this.attrs[key] ?? null; },
      setAttribute(key, value) { this.attrs[key] = String(value); },
      removeAttribute(key) { delete this.attrs[key]; },
      addEventListener(type, cb, capture) {
        const list = listeners.get(type) || []; list.push({ cb, capture }); listeners.set(type, list);
      },
      removeEventListener(type, cb) { listeners.set(type, (listeners.get(type) || []).filter(x => x.cb !== cb)); },
      focus() { if (this.ownerDocument) this.ownerDocument.activeElement = this; },
      emit(type, init = {}) {
        const e = { target: this, defaultPrevented: false, stopped: false,
          preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...init };
        const list = [...(listeners.get(type) || [])].sort((a,b) => Number(!!b.capture) - Number(!!a.capture));
        for (const {cb} of list) { cb(e); if (e.stopped) break; }
        return e;
      },
      closest() { return this; }
    };
  }
  const view = element(); view.innerWidth = 400; view.innerHeight = 700;
  const doc = element(); doc.defaultView = view; doc.documentElement = { clientWidth: 400 };
  const trigger = element(), surface = element();
  trigger.ownerDocument = doc;
  trigger.getBoundingClientRect = () => ({left: 20, right: 100, top: 10, bottom: 40});
  const menu = element({ role: "menu", popover: "auto" }); menu.ownerDocument = doc;
  const items = ["copy", "cut", "paste"].map(id => element({ role: "menuitem", "data-gc-clipboard-action": id }));
  items.forEach(item => { item.ownerDocument = doc; });
  menu.querySelectorAll = () => items;
  menu.querySelector = () => null;
  menu.contains = item => items.includes(item);
  let visible = false;
  menu.matches = () => visible;
  menu.showPopover = () => { visible = true; menu.emit("toggle"); };
  menu.hidePopover = () => { menu.emit("beforetoggle", {newState: "closed"}); visible = false; menu.emit("toggle"); };
  return { trigger, surface, menu, items, doc, visible: () => visible };
}

test("context menu reuses shared keyboard and pointer menu, filters and rechecks actions", async () => {
  const f = menuFixture();
  let allowed = ["copy", "paste"];
  const calls = [];
  const api = initClipboardContextMenu(f.trigger, f.menu, {
    surface: f.surface, openOnSelection: true,
    controller: { available: () => allowed, execute: id => calls.push(id) }
  });
  const event = f.surface.emit("pointerup", { button: 0, pointerType: "mouse", clientX: 35, clientY: 40 });
  assert.equal(event.defaultPrevented, false);
  assert.equal(f.visible(), true);
  assert.equal(f.items[1].hidden, true);
  assert.equal(f.items[1].disabled, true);
  assert.equal(f.doc.activeElement, f.items[0]);
  allowed = ["paste"];
  f.menu.emit("click", {target: f.items[0]});
  assert.deepEqual(calls, []);
  f.menu.emit("click", {target: f.items[2]});
  assert.deepEqual(calls, ["paste"]);
  assert.equal(f.visible(), false);
  f.surface.emit("keydown", {key: "F10", shiftKey: true});
  assert.equal(f.visible(), true);
  assert.equal(f.items[0].hidden, true);
  api.close();
  allowed = [];
  assert.equal(f.surface.emit("contextmenu", {clientX: 1, clientY: 2}).defaultPrevented, false);
  assert.equal(api.open(), false);
  assert.equal(f.trigger.emit("click").defaultPrevented, true);
  api.dispose();
  assert.equal(f.items[0].hidden, false);
  assert.equal(f.items[0].disabled, false);
  assert.equal(f.surface.emit("contextmenu").defaultPrevented, false);
});

test("opt-in shortcuts route only the selected surface, preserve IME, and abort on teardown", async () => {
  const { surface } = menuFixture();
  const calls = [];
  let allowed = ["copy", "paste", "select-all"];
  let finish;
  const dispose = bindTextClipboardShortcuts(surface, {
    controller: {
      available: () => allowed,
      execute(action, {signal}) { calls.push({action, signal}); return new Promise(resolve => { finish = resolve; }); }
    }
  });
  const key = (key, more = {}) => surface.emit("keydown", {key, ctrlKey: true, metaKey: false, ...more});
  assert.equal(key("c", {isComposing:true}).defaultPrevented, false);
  assert.equal(key("c", {altKey:true}).defaultPrevented, false);
  assert.equal(key("c", {target:{}}).defaultPrevented, false);
  assert.equal(key("z").defaultPrevented, false);
  assert.equal(key("x").defaultPrevented, true);
  assert.equal(calls.length, 0);
  assert.equal(key("C").defaultPrevented, true);
  assert.equal(calls[0].action, "copy");
  assert.equal(key("v").defaultPrevented, true);
  assert.equal(calls.length, 1);
  finish();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(key("V", {shiftKey:true}).defaultPrevented, true);
  assert.equal(calls[1].action, "paste");
  dispose();
  assert.equal(calls[1].signal.aborted, true);
  finish();
  assert.equal(key("c").defaultPrevented, false);
});

function readOnlyFixture() {
  const inner = {}, outside = {};
  const range = {startContainer:inner,endContainer:inner,toString:()=>"alpha"};
  const selection = {
    rangeCount:1,isCollapsed:false,getRangeAt:()=>range,
    selectAllChildren(node) { this.selected = node; },
    removeAllRanges() { this.rangeCount=0; this.isCollapsed=true; }
  };
  const surface = {isConnected:true,isContentEditable:false,
    ownerDocument:{getSelection:()=>selection},contains:node=>node===inner};
  return {surface,selection,range,outside};
}

test("read-only code selection supports scoped copy, explicit copy-all and selection actions", async () => {
  const f=readOnlyFixture(), clipboard=createPrivateClipboard();
  const actions=createReadOnlyClipboardActions(f.surface,{clipboard,authorize:allow,readAll:()=>"alpha beta"});
  assert.deepEqual(actions.available(),["copy","copy-all","select-all","clear-selection"]);
  await actions.execute("copy");
  assert.equal(clipboard.readText(),"alpha");
  await actions.execute("copy-all");
  assert.equal(clipboard.readText(),"alpha beta");
  await actions.execute("select-all");
  assert.equal(f.selection.selected,f.surface);
  await actions.execute("clear-selection");
  assert.deepEqual(actions.available(),["copy-all","select-all"]);
  await assert.rejects(actions.execute("cut"));
  await assert.rejects(actions.execute("paste"));
  actions.dispose(); clipboard.dispose();
  assert.deepEqual(actions.available(),[]);
});

test("read-only controller refuses cross-boundary and multi-range copy, detached/editable surfaces, revocation and oversized text", async () => {
  const f=readOnlyFixture(), clipboard=createPrivateClipboard();
  clipboard.writeText("old");
  let permitted=true;
  const actions=createReadOnlyClipboardActions(f.surface,{clipboard,authorize:()=>permitted,maxBytes:5});
  assert.ok(!actions.available().includes("copy-all"));
  f.range.endContainer=f.outside;
  assert.ok(!actions.available().includes("copy"));
  await assert.rejects(actions.execute("copy"));
  f.range.endContainer=f.range.startContainer;
  f.selection.rangeCount=2;
  await assert.rejects(actions.execute("copy"));
  f.selection.rangeCount=1;
  f.surface.isContentEditable=true;
  assert.deepEqual(actions.available(),[]);
  f.surface.isContentEditable=false; f.surface.isConnected=false;
  await assert.rejects(actions.execute("copy"));
  f.surface.isConnected=true; permitted=false;
  await assert.rejects(actions.execute("copy"));
  permitted=true;
  f.range.toString=()=>"😀ab";
  await assert.rejects(actions.execute("copy"),RangeError);
  assert.equal(clipboard.readText(),"old");
  clipboard.dispose();
});

test("copy-all revalidates permission and cancellation after obtaining explicit content", async () => {
  const f=readOnlyFixture(), clipboard=createPrivateClipboard();
  let permitted=true;
  const actions=createReadOnlyClipboardActions(f.surface,{clipboard,authorize:()=>permitted,
    readAll:()=>{permitted=false;return "not authorized";}});
  await assert.rejects(actions.execute("copy-all"),/no longer available/);
  assert.equal(clipboard.readText(),null);
  const abort=new AbortController();
  const b=createReadOnlyClipboardActions(f.surface,{clipboard,authorize:allow,
    readAll:()=>{abort.abort();return "cancelled";}});
  await assert.rejects(b.execute("copy-all",{signal:abort.signal}),/no longer available/);
  assert.equal(clipboard.readText(),null);
  clipboard.dispose();
});
