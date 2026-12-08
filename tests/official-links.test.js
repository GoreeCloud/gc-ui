import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateOfficialLinks, projectOfficialLinks } from "../registry/official-links.mjs";
const original = JSON.parse(readFileSync(new URL("../registry/official-links.v1.json", import.meta.url), "utf8"));
const fresh = () => structuredClone(original);
test("v1 registry contains all six ordered social identities", () => {
  assert.equal(validateOfficialLinks(original), true);
  assert.deepEqual(original.social.map(r => r.id), ["instagram","threads","tiktok","x","reddit","pinterest"]);
});
test("Launcher has its own repository in addition to the profile", () => {
  const rows = projectOfficialLinks(original, "launcher");
  assert.equal(rows.length, 9);
  assert.equal(rows[1].url, "https://github.com/GoreeCloud");
  assert.equal(rows[2].url, "https://github.com/GoreeCloud/launcher");
  assert.equal(rows.filter(r => r.status === "pending").length, 5);
});
test("unknown product has explicit pending repository, never an invented URL", () => {
  const row = projectOfficialLinks(original, "unknown-product")[2];
  assert.equal(row.url, null); assert.equal(row.status, "pending");
});
test("projection is immutable and independent of the registry", () => {
  const r = fresh(), rows = projectOfficialLinks(r, "gc-ui");
  assert.ok(Object.isFrozen(rows)); assert.ok(rows.every(Object.isFrozen));
  r.ecosystem[0].url = "https://invalid.example";
  assert.equal(rows[0].url, "https://www.goreecloud.com");
});
test("pending social destinations cannot carry URLs", () => {
  const r = fresh(); r.social[0].url = "https://www.instagram.com/goreecloud/";
  assert.throws(() => validateOfficialLinks(r), TypeError);
});
test("reject unsafe URL forms and mismatched platform paths", () => {
  for (const url of ["javascript:alert(1)", "http://www.pinterest.com/goreecloud/",
    "https://www.pinterest.com.evil.test/goreecloud/", "https://evil.test/",
    "https://www.pinterest.com/goreecloud/?track=1", "https://www.pinterest.com/goreecloud/#x",
    "https://user@www.pinterest.com/goreecloud/", "https://www.pinterest.com/other/"]) {
    const r = fresh(); r.social[5].url = url;
    assert.throws(() => validateOfficialLinks(r), TypeError, url);
  }
});
test("reject duplicate or omitted required entries", () => {
  const a = fresh(); a.social.pop(); assert.throws(() => validateOfficialLinks(a), TypeError);
  const b = fresh(); b.social[1] = b.social[0]; assert.throws(() => validateOfficialLinks(b), TypeError);
  const c = fresh(); c.products.push(c.products[0]); assert.throws(() => validateOfficialLinks(c), TypeError);
});
test("reject mismatched repository and extra unreviewed fields", () => {
  const r = fresh(); r.products[0].url = "https://github.com/GoreeCloud/other";
  assert.throws(() => validateOfficialLinks(r), TypeError);
  const s = fresh(); s.social[0].tracking = "x";
  assert.throws(() => validateOfficialLinks(s), TypeError);
});
test("reject unsupported schema or invalid product input", () => {
  const r = fresh(); r.schemaVersion = 2;
  assert.throws(() => validateOfficialLinks(r), TypeError);
  assert.throws(() => projectOfficialLinks(original, "../launcher"), TypeError);
});
