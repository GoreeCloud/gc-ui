import test from "node:test";
import assert from "node:assert/strict";
import { createSupportDraftView, reviewSupportContext } from "../lab/support-draft.js";

class Element {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.doc = doc;
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.style = {};
    this.textContent = "";
    this.value = "";
    this.hidden = false;
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  setAttribute(key, value) { this.attributes.set(key, String(value)); }
  getAttribute(key) { return this.attributes.get(key) ?? null; }
  removeAttribute(key) { this.attributes.delete(key); }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
  }
  removeEventListener(type, handler) { this.listeners.get(type)?.delete(handler); }
  fire(type, props = {}) {
    const event = { ...props, prevented: false, preventDefault() { this.prevented = true; } };
    for (const handler of this.listeners.get(type) || []) handler(event);
    return event;
  }
  focus() { this.doc.activeElement = this; }
  remove() { this.removed = true; }
}
const all = (root) => [root, ...root.children.flatMap(all)];
function setup() {
  const doc = { createElement(tag) { return new Element(tag, this); } };
  const view = createSupportDraftView(doc);
  const nodes = () => all(view.element);
  const byText = text => nodes().find(node => node.textContent === text);
  const fields = nodes().filter(node => ["INPUT", "TEXTAREA"].includes(node.tagName));
  const review = nodes().find(node => node.className === "gc-support-draft__review");
  const report = nodes().find(node => node.tagName === "DL");
  const enter = (index, text) => { fields[index].value = text; fields[index].fire("input"); };
  return { doc, view, nodes, byText, fields, review, report, enter };
}
test("native labels, bounded fields, non-submitting buttons and truthful local status", () => {
  const { view, nodes, fields, review, byText } = setup();
  assert.equal(view.element.getAttribute("aria-label"), "Support");
  assert.deepEqual(fields.map(f => f.maxLength), [160,8000,4000,2000,2000]);
  assert.deepEqual(fields.map(f => f.required), [true,true,false,false,false]);
  assert.equal(nodes().filter(n => n.tagName === "LABEL").length, 8);
  assert.ok(nodes().filter(n => n.tagName === "BUTTON").every(n => n.type === "button"));
  assert.ok(!nodes().some(n => n.tagName === "FORM" || n.tagName === "A"));
  assert.ok(review.hidden);
  assert.equal(byText("Draft not submitted.").getAttribute("role"), "status");
  assert.equal(fields[0].fire("keydown", { key:"Enter" }).prevented, true);
});
test("embedded view keeps the host's title and heading outline", () => {
  const doc = { createElement(tag) { return new Element(tag, this); } };
  const nodes = all(createSupportDraftView(doc, "bug-report", { headingLevel: 4, showTitle: false }).element);
  assert.ok(!nodes.some(n => ["H2", "H3", "H4"].includes(n.tagName)));
  assert.equal(nodes.filter(n => n.tagName === "H5").length, 4);
  assert.ok(!nodes.some(n => /gc-card/.test(n.className || "")));
  for (const options of [{ headingLevel: 1 }, { headingLevel: 6 }, { headingLevel: "4" }, { showTitle: 0 }])
    assert.throws(() => createSupportDraftView(doc, "bug-report", options), TypeError);
});
test("required fields and oversize or invalid content fail before preview", () => {
  const { doc, fields, enter, review, byText } = setup();
  byText("Review report").fire("click");
  assert.ok(review.hidden);
  assert.equal(fields[0].getAttribute("aria-invalid"), "true");
  assert.equal(doc.activeElement, fields[0]);
  enter(0, "Bug"); enter(1, "x".repeat(8001));
  byText("Review report").fire("click");
  assert.equal(fields[1].getAttribute("aria-invalid"), "true");
  assert.ok(review.hidden);
});
test("preview uses literal text and never indicates successful delivery", () => {
  const { doc, enter, review, report, byText } = setup();
  enter(0, "<img src=x onerror=alert(1)>"); enter(1, "Line 1\nLine 2");
  byText("Review report").fire("click");
  assert.equal(review.hidden, false);
  assert.equal(doc.activeElement, byText("Local report preview"));
  assert.equal(report.children[1].textContent, "<img src=x onerror=alert(1)>");
  assert.equal(report.children[3].textContent, "Line 1\nLine 2");
  assert.ok(byText("Destination: none. Nothing has been sent."));
});
test("editing invalidates and removes previous review data; back retains draft", () => {
  const { enter, fields, review, report, byText, doc } = setup();
  enter(0, "Bug"); enter(1, "Original");
  byText("Review report").fire("click");
  enter(1, "Changed");
  assert.ok(review.hidden);
  assert.equal(report.children.length, 0);
  byText("Review report").fire("click");
  byText("Back to editing").fire("click");
  assert.ok(review.hidden);
  assert.equal(fields[1].value, "Changed");
  assert.equal(doc.activeElement, byText("Review report"));
});
test("discard is explicit and reversible until confirmation", () => {
  const { enter, fields, byText } = setup();
  enter(0, "Keep me");
  byText("Confirm discard").fire("click");
  assert.equal(fields[0].value, "Keep me");
  byText("Discard draft").fire("click");
  assert.equal(byText("Confirm discard").hidden, false);
  byText("Keep draft").fire("click");
  assert.equal(fields[0].value, "Keep me");
  byText("Discard draft").fire("click");
  byText("Confirm discard").fire("click");
  assert.ok(fields.every(f => f.value === ""));
});
test("dispose clears fields and preview, detaches listeners, removes element and is idempotent", () => {
  const { view, enter, fields, report, nodes, byText } = setup();
  enter(0, "Bug"); enter(1, "Private test");
  byText("Review report").fire("click");
  view.dispose(); view.dispose();
  assert.ok(view.element.removed);
  assert.ok(fields.every(f => f.value === ""));
  assert.equal(report.children.length, 0);
  assert.ok(nodes().every(n => [...n.listeners.values()].every(set => set.size === 0)));
});

test("hidden preview and confirmation suppress author CSS display defaults", () => {
  const { enter, review, byText } = setup();
  assert.equal(review.style.display, "none");
  assert.equal(byText("Confirm discard").style.display, "none");
  enter(0, "Example"); enter(1, "Description");
  byText("Review report").fire("click");
  assert.equal(review.style.display, "");
  byText("Discard draft").fire("click");
  assert.equal(review.style.display, "none");
  assert.equal(byText("Confirm discard").style.display, "");
  byText("Keep draft").fire("click");
  assert.equal(byText("Confirm discard").style.display, "none");
});

test("offline support topics are native disclosures with truthful unconfigured resource status", () => {
  const { nodes, byText, enter, fields } = setup();
  const topics = nodes().filter(n => n.tagName === "DETAILS");
  assert.equal(topics.length, 4);
  assert.ok(topics.every(n => n.children[0].tagName === "SUMMARY" && n.children[1].tagName === "P"));
  assert.ok(byText("Help and troubleshooting"));
  assert.ok(byText("Product resources"));
  assert.ok(byText("Product documentation, official links and version information must be supplied by the host application. No external destination is configured here."));
  enter(0, "Retain this draft");
  topics[0].open = true;
  assert.equal(fields[0].value, "Retain this draft");
  assert.ok(!nodes().some(n => n.tagName === "A" || n.tagName === "FORM"));
});

test("structured context excludes omitted fields and rejects arbitrary diagnostic values", () => {
  assert.deepEqual(reviewSupportContext({}), {});
  assert.deepEqual(reviewSupportContext({connection:"", outcome:"failed"}), {outcome:"failed"});
  assert.ok(Object.isFrozen(reviewSupportContext({recurrence:"once"})));
  for (const bad of [{connection:"192.0.2.1"}, {connection:"Offline"}, {logs:"synthetic"}, {outcome:42}, null, [], JSON.parse('{"__proto__":"x"}')]) {
    assert.throws(() => reviewSupportContext(bad), TypeError);
  }
  let called = false;
  assert.throws(() => reviewSupportContext({get connection(){called=true;return "online";}}), TypeError);
  assert.equal(called,false);
});
test("optional context is excluded by default, explicitly reviewed, revoked on change and cleared on discard", () => {
  const { view, nodes, enter, review, report, byText } = setup();
  const selects = nodes().filter(n=>n.tagName==="SELECT");
  assert.equal(selects.length,3);
  assert.ok(selects.every(el=>el.value===""));
  enter(0,"Sample"); enter(1,"Description");
  byText("Review report").fire("click");
  assert.equal(report.children.length,10);
  selects[0].value="offline"; selects[0].fire("change");
  assert.ok(review.hidden);
  assert.equal(report.children.length,0);
  byText("Review report").fire("click");
  assert.equal(report.children.length,12);
  assert.equal(report.children[10].textContent,"Connection state (user-described)");
  assert.equal(report.children[11].textContent,"Offline");
  selects[1].value="invalid";
  byText("Review report").fire("click");
  assert.ok(review.hidden);
  assert.equal(report.children.length,0);
  byText("Discard draft").fire("click"); byText("Confirm discard").fire("click");
  assert.ok(selects.every(el=>el.value===""));
  selects[0].value="Online";
  view.dispose();
  assert.ok(selects.every(el=>el.value===""));
});
