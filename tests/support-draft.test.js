import test from "node:test";
import assert from "node:assert/strict";
import { createSupportDraft } from "../src/support-draft.js";

const ready = () => {
  const model = createSupportDraft();
  model.update({ summary: "Sample issue", description: "Synthetic reproduction" });
  return model;
};

test("empty draft has no metadata or destination and cannot be reviewed", () => {
  const model = createSupportDraft();
  assert.deepEqual(model.read(), { summary:"", description:"", reproduction:"", expected:"", observed:"" });
  assert.throws(() => model.preview(), /required/);
  model.update({ summary:"  ", description:"Example" });
  assert.throws(() => model.preview(), /required/);
});
test("review is an immutable exact snapshot, without destination", () => {
  const model = ready();
  model.update({ reproduction:"line 1\nline 2", expected:"<literal>", observed:"Other" });
  const preview = model.preview();
  assert.equal(preview.destination, null);
  assert.deepEqual(preview.fields, model.read());
  assert.ok(Object.isFrozen(preview) && Object.isFrozen(preview.fields));
  assert.throws(() => { preview.fields.summary = "changed"; }, TypeError);
  assert.ok(model.isCurrentPreview(preview));
});
test("an edit invalidates an earlier review even if data matches", () => {
  const model = ready();
  const preview = model.preview();
  model.update({ summary:"Sample issue" });
  assert.equal(model.isCurrentPreview(preview), false);
  assert.throws(() => model.takeReviewedReport(preview), /current review/);
});
test("review handoff is exact, one-use and does not clear draft", () => {
  const model = ready();
  const preview = model.preview();
  assert.strictEqual(model.takeReviewedReport(preview), preview.fields);
  assert.throws(() => model.takeReviewedReport(preview), /current review/);
  assert.deepEqual(model.read(), preview.fields);
});
test("forged and cross-instance previews are rejected", () => {
  const model = ready(), other = ready();
  const preview = model.preview();
  assert.throws(() => model.takeReviewedReport({ ...preview }), /current review/);
  assert.throws(() => model.takeReviewedReport(other.preview()), /current review/);
  assert.ok(model.isCurrentPreview(preview));
});
test("re-preview, cancel and clear revoke old snapshots", () => {
  const model = ready();
  const first = model.preview(), second = model.preview();
  assert.equal(model.isCurrentPreview(first), false);
  model.cancelPreview();
  assert.equal(model.isCurrentPreview(second), false);
  const third = model.preview();
  model.clear();
  assert.equal(model.isCurrentPreview(third), false);
  assert.equal(model.read().summary, "");
});
test("rejects extra metadata, attachments, destinations, symbols and prototype keys", () => {
  const model = ready();
  for (const patch of [{ logs:"x" }, { destination:"public" }, { token:"x" }, { [Symbol()]:"x" }, JSON.parse('{"__proto__":"x"}'), []]) {
    assert.throws(() => model.update(patch), TypeError);
  }
});
test("accessors are rejected without invoking them", () => {
  const model = ready();
  let called = false;
  assert.throws(() => model.update({ get summary() { called = true; return "x"; } }), TypeError);
  assert.equal(called, false);
});
test("oversize, control characters and nonstrings fail atomically", () => {
  const model = ready(), preview = model.preview();
  for (const value of ["x".repeat(8001), "a\u0000b", 42, null]) {
    assert.throws(() => model.update({ summary:"new", description:value }), TypeError);
  }
  assert.ok(model.isCurrentPreview(preview));
  assert.deepEqual(model.read(), preview.fields);
});
test("bounds accept inclusive limits, unicode and multiline plain text", () => {
  const model = ready();
  model.update({ summary:"x".repeat(160), description:"é".repeat(8000), reproduction:"a\n\tb" });
  assert.equal(model.preview().fields.description.length, 8000);
  assert.throws(() => model.update({ summary:"x".repeat(161) }), TypeError);
});
test("no implicit fetch, storage, clipboard or diagnostic access", () => {
  const model = ready();
  const names = ["fetch", "localStorage", "sessionStorage", "navigator"];
  const originals = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
  try {
    for (const name of names) Object.defineProperty(globalThis, name, { configurable:true, get() { throw new Error("Unexpected access: " + name); } });
    model.update({ observed:"sample" });
    model.takeReviewedReport(model.preview());
    model.clear();
  } finally {
    names.forEach((name, i) => originals[i] ? Object.defineProperty(globalThis,name,originals[i]) : delete globalThis[name]);
  }
});
