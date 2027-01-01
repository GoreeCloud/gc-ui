import { test } from "node:test";
import assert from "node:assert/strict";
import { createRefreshController, initContentRefresh } from "../lab/refresh/content-refresh.js";
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const tick = () => Promise.resolve();
test("single-flight, explicit success, one current commit", async () => {
  const d = deferred(), states = [], values = []; let calls = 0;
  const c = createRefreshController({ load: () => { calls++; return d.promise; }, commit: v => values.push(v), onState: s => states.push(s) });
  const p = c.refresh(); assert.equal(c.refresh(), p); await tick(); assert.equal(calls, 1);
  d.resolve({ state: "updated", value: 42 }); assert.equal(await p, "updated");
  assert.deepEqual(values, [42]); assert.deepEqual(states, ["refreshing", "updated"]);
});
for (const state of ["unchanged", "offline", "permission-denied", "error"]) {
  test(state + " does not replace content", async () => {
    const c = createRefreshController({ load: () => ({ state }), commit: () => assert.fail("commit") });
    assert.equal(await c.refresh(), state);
  });
}
test("malformed outcome, exception and commit error fail closed", async () => {
  for (const load of [() => ({}), () => { throw Error("private"); }, () => ({ state: "updated" })]) {
    const c = createRefreshController({ load, commit: () => { throw Error("private"); } });
    assert.equal(await c.refresh(), "error");
  }
});
test("timeout aborts and stale response cannot commit after retry", async () => {
  const old = deferred(), values = []; let signal, count = 0;
  const c = createRefreshController({ timeoutMs: 10, load: ctx => { if (++count === 1) { signal = ctx.signal; return old.promise; } return { state: "updated", value: "new" }; }, commit: v => values.push(v) });
  assert.equal(await c.refresh(), "timed-out"); assert.equal(signal.aborted, true);
  assert.equal(await c.refresh(), "updated"); old.resolve({ state: "updated", value: "old" }); await tick();
  assert.deepEqual(values, ["new"]);
});
test("cancel and disposal abort, prevent stale commits and allow no post-disposal work", async () => {
  const d = deferred(); let signal;
  const c = createRefreshController({ load: ctx => { signal = ctx.signal; return d.promise; }, commit: () => assert.fail("stale") });
  const p = c.refresh(); await tick(); c.cancel(); assert.equal(await p, "cancelled"); assert.ok(signal.aborted);
  const next = c.refresh(); await tick(); c.dispose(); assert.equal(await next, "cancelled"); d.resolve({ state: "updated" }); await tick();
  assert.equal(await c.refresh(), "cancelled");
});
test("invalid configuration rejected; observer error cannot strand", async () => {
  assert.throws(() => createRefreshController({}), TypeError);
  assert.throws(() => createRefreshController({ load() {}, commit() {}, timeoutMs: Infinity }), RangeError);
  const c = createRefreshController({ load: () => ({ state: "unchanged" }), commit() {}, onState() { throw Error(); } });
  assert.equal(await c.refresh(), "unchanged");
});
class El extends EventTarget {
  constructor(doc, tagName = "DIV") { super(); this.ownerDocument = doc; this.tagName = tagName; this.type = "button"; this.dataset = {}; this.textContent = ""; this.scrollTop = 0; this.scrollHeight = 500; this.clientHeight = 200; }
  contains(el) { return el === this; }
  getAttribute(name) { return name === "role" ? "status" : null; }
  matches() { return false; }
}
function fixture(touch = true) {
  const view = new EventTarget(); let tick; Object.assign(view, { getComputedStyle: () => ({ overflowY: "visible" }), setInterval: (fn, ms) => { tick = fn; return ms; }, clearInterval: () => { tick = null; } });
  const doc = new EventTarget(); doc.defaultView = view; doc.hidden = false;
  const region = new El(doc), status = new El(doc);
  let calls = 0;
  const opts = { region, status, touch, every: 60000, load: () => { calls++; return { state: "unchanged" }; }, commit() {} };
  const c = initContentRefresh(opts);
  const t = (x, y, identifier = 1) => ({ clientX:x, clientY:y, identifier });
  const emit = (name, touches, changedTouches = [], path = [region]) => {
    const e = new Event(name); Object.assign(e, { touches, changedTouches, composedPath: () => path }); region.dispatchEvent(e);
  };
  const pull = (y, x=0) => { emit("touchstart", [t(0,0)]); emit("touchmove", [t(x,y)]); emit("touchend", [], [t(x,y)]); };
  return { doc, view, tick: () => tick?.(), region, status, c, opts, emit, pull, t, calls: () => calls };
}
test("touch opt-in, short pull, horizontal pull, valid release", async () => {
  const f = fixture();
  f.pull(30); f.pull(80,100); await tick(); assert.equal(f.calls(),0);
  f.emit("touchstart",[f.t(0,0)]); f.emit("touchmove",[f.t(0,80)]);
  assert.equal(f.status.dataset.gcRefreshState,"ready"); assert.equal(f.calls(),0);
  f.emit("touchend",[],[f.t(0,80)]);
  await f.c.refresh(); assert.equal(f.calls(),1); assert.equal(f.status.textContent,"Content is up to date");
  f.c.dispose();
});
test("content updates by itself, silently unless there is something to say", async () => {
  const f = fixture(false), said = () => f.status.dataset.gcRefreshState;
  const settle = async () => { for (let i = 0; i < 8; i++) await tick(); };
  for (const [ask, n] of [[() => f.doc.dispatchEvent(new Event("visibilitychange")), 1], [() => f.view.dispatchEvent(new Event("online")), 2], [f.tick, 3]]) {
    ask(); await settle(); assert.equal(f.calls(), n); assert.equal(said(), "idle"); assert.equal(f.status.textContent, "");
  }
  f.doc.hidden = true; f.tick(); f.view.dispatchEvent(new Event("online")); await settle(); assert.equal(f.calls(), 3); f.doc.hidden = false;
  await f.c.refresh(); assert.equal(said(), "unchanged"); f.c.dispose();
  f.doc.dispatchEvent(new Event("visibilitychange")); f.view.dispatchEvent(new Event("online")); f.tick(); await settle(); assert.equal(f.calls(), 4);
  let result = { state: "offline" }; const c = initContentRefresh({ ...f.opts, load: () => result });
  f.view.dispatchEvent(new Event("online")); await settle(); assert.equal(said(), "offline");
  result = { state: "updated", value: 1 }; f.view.dispatchEvent(new Event("online")); await settle(); assert.equal(said(), "updated"); c.dispose();
  for (const every of [1, 14999, -1, 20000.5]) assert.throws(() => initContentRefresh({ ...f.opts, every }), RangeError);
});
test("scroll position, cancellation, multitouch, protected targets and nested scroller", async () => {
  const f = fixture();
  f.region.scrollTop=20; f.pull(100); f.region.scrollTop=0;
  f.emit("touchstart",[f.t(0,0)]); f.emit("touchcancel",[]); f.emit("touchend",[],[f.t(0,100)]);
  f.emit("touchstart",[f.t(0,0)]); f.emit("touchmove",[f.t(0,80),f.t(10,80,2)]); f.emit("touchend",[],[f.t(0,100)]);
  const protectedEl={matches:()=>true}; f.emit("touchstart",[f.t(0,0)],[],[protectedEl,f.region]); f.emit("touchend",[],[f.t(0,100)]);
  const nested = { matches:()=>false, scrollHeight:500, clientHeight:100 };
  f.view.getComputedStyle=()=>({overflowY:"auto"});
  f.emit("touchstart",[f.t(0,0)],[],[nested,f.region]); f.emit("touchend",[],[f.t(0,100)]);
  await tick(); assert.equal(f.calls(),0); f.c.dispose();
});
test("touch disabled by default contract, duplicate binding and disposal", async () => {
  const f=fixture(false); f.pull(100); await tick(); assert.equal(f.calls(),0);
  assert.throws(()=>initContentRefresh(f.opts),/already bound/);
  f.c.dispose(); f.view.dispatchEvent(new Event("online")); await tick(); assert.equal(f.calls(),0);
  const again=initContentRefresh(f.opts); await again.refresh(); assert.equal(f.calls(),1); again.dispose();
});

test("abort observer may retry without stale status overwrite", async () => {
  const pending = deferred(), values = [], states = []; let next, calls = 0;
  const c = createRefreshController({ load: ({ signal }) => {
    if (++calls === 1) { signal.addEventListener("abort", () => { next = c.refresh(); }); return pending.promise; }
    return { state: "updated", value: 2 };
  }, commit: v => values.push(v), onState: s => states.push(s) });
  const first = c.refresh(); await tick(); c.cancel();
  assert.equal(await first, "cancelled"); assert.equal(await next, "updated");
  assert.deepEqual(states, ["refreshing", "cancelled", "refreshing", "updated"]);
  pending.resolve({ state: "updated", value: 1 }); await tick(); assert.deepEqual(values, [2]);
});
test("updated needs own value; async commit contract violation fails closed", async () => {
  const c = createRefreshController({ load: () => ({ state: "updated" }), commit: () => assert.fail() });
  assert.equal(await c.refresh(), "error");
  const bad = createRefreshController({ load: () => ({ state: "updated", value: 1 }), commit: async () => { throw Error("private"); } });
  assert.equal(await bad.refresh(), "error"); bad.dispose(); assert.equal(bad.state, "cancelled");
});
test("localized status messages and invalid keys", async () => {
  const f = fixture(false); f.c.dispose();
  assert.throws(() => initContentRefresh({...f.opts, labels: { typo: "x" }}), TypeError);
  const c = initContentRefresh({...f.opts, labels: { unchanged: "Aktuell" }});
  await c.refresh(); assert.equal(f.status.textContent, "Aktuell"); c.dispose();
});
