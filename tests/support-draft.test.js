import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createSupportDraft } from "../lab/support-draft.js";
import { checkReport, encodeReport } from "../lab/support/report.mjs";

const ready = () => {
  const model = createSupportDraft();
  model.update({ summary: "Sample issue", description: "Synthetic reproduction" });
  return model;
};

test("empty draft has no metadata or destination and cannot be reviewed", () => {
  const model = createSupportDraft();
  assert.deepEqual(model.read(), { summary:"", description:"", reproduction:"", expected:"", observed:"" });
  assert.throws(() => model.preview(), /required/);
  model.update({ summary:"Example", description:" \n " });
  assert.throws(() => model.preview(), /required/);
  model.update({ summary:"  ", description:"Example" });
  assert.deepEqual(model.preview().fields, { description:"Example" });
});
test("review is an immutable exact snapshot, without destination", () => {
  const model = ready();
  model.update({ reproduction:"line 1\nline 2", expected:"<literal>", observed:"Other" });
  const preview = model.preview();
  assert.ok(!("destination" in preview));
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
  assert.strictEqual(model.takeReviewedReport(preview), preview);
  assert.throws(() => model.takeReviewedReport(preview), /current review/);
  assert.equal(model.read().summary, preview.fields.summary);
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
  assert.deepEqual(model.read(), { summary:"Sample issue", description:"Synthetic reproduction", reproduction:"", expected:"", observed:"" });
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

test("the report binds what was filled in and explicitly chosen context", () => {
  const model = ready();
  model.updateContext({ recurrence:"once", connection:"offline", outcome:"" });
  const envelope = model.preview();
  assert.deepEqual(Object.keys(envelope), ["schemaVersion","kind","product","fields","context","device","steps","evidence"]);
  assert.equal(envelope.schemaVersion,3);
  assert.equal(envelope.kind,"bug-report");
  assert.deepEqual(envelope.fields,{summary:"Sample issue",description:"Synthetic reproduction"});
  assert.deepEqual(envelope.context,{connection:"offline",recurrence:"once"});
  assert.ok(Object.isFrozen(envelope.context));
  assert.throws(()=>{envelope.context.connection="online";},TypeError);
  assert.strictEqual(model.takeReviewedReport(envelope),envelope);
});
test("editing or replacing optional context invalidates the whole reviewed envelope", () => {
  const model=ready();
  model.updateContext({outcome:"failed"});
  const a=model.preview();
  model.updateContext({outcome:"failed"});
  assert.throws(()=>model.takeReviewedReport(a),/current review/);
  const b=model.preview();
  assert.throws(()=>model.updateContext({outcome:"arbitrary"}),TypeError);
  assert.ok(model.isCurrentPreview(b));
  model.updateContext({});
  assert.equal(model.isCurrentPreview(b),false);
  assert.deepEqual(model.preview().context,{});
  model.updateContext({connection:"offline"}); model.clear();
  assert.deepEqual(model.readContext(),{});
});
test("serialized envelope validation copies canonical data but grants no review identity", () => {
  const model=ready();
  model.updateContext({recurrence:"always",connection:"online"});
  const original=model.preview();
  const parsed=JSON.parse(JSON.stringify(original));
  const validated=checkReport(parsed);
  assert.deepEqual(validated,original);
  assert.equal(encodeReport(parsed),JSON.stringify(original));
  assert.notStrictEqual(validated,original);
  assert.ok(Object.isFrozen(validated.fields)&&Object.isFrozen(validated.context));
  assert.throws(()=>model.takeReviewedReport(validated),/current review/);
  parsed.fields.description="Changed";
  assert.equal(validated.fields.description,"Synthetic reproduction");
});
test("the format rejects unknown versions, routing, extra properties and incomplete fields", () => {
  const envelope=ready().preview();
  for(const invalid of [
    {...envelope,schemaVersion:2}, {...envelope,kind:"unknown"},
    {...envelope,destination:"public"}, {...envelope,receipt:"forged"},
    {...envelope,context:{connection:""}}, {...envelope,context:{logs:"x"}},
    {...envelope,fields:{summary:"Bug"}},
    {...envelope,fields:{...envelope.fields,summary:" "}},
    {...envelope,fields:{...envelope.fields,attachment:"x"}},
    {...envelope,[Symbol()]:"x"}, null, []
  ]) assert.throws(()=>checkReport(invalid),TypeError);
  let called=false;
  const accessor={...envelope,get fields(){called=true;return envelope.fields;}};
  assert.throws(()=>checkReport(accessor),TypeError);
  assert.equal(called,false);
});

test("support drafts stay out of the published package", () => {
  assert.ok(!readdirSync(new URL("../src/", import.meta.url)).some(name => /support/i.test(name)));
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(!JSON.stringify([pkg.exports, pkg.files]).match(/support|lab\//));
});
