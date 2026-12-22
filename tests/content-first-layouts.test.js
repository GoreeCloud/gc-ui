import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = name => JSON.parse(readFileSync(new URL("../registry/" + name, import.meta.url), "utf8"));
const catalogue = read("content-first-layouts.v1.json");
const authority = read("design-authority.v1.json");
test("layout catalogue preserves permanent content-first authority", () => {
  const policy = authority.visualQuality.contentFirst;
  assert.equal(catalogue.authority, authority.authority);
  assert.equal(catalogue.criterion, policy.visualCriterion);
  assert.equal(catalogue.genericCardLayout, policy.genericCardLayout);
  assert.equal(catalogue.waivable, false);
  assert.equal(catalogue.waivable, policy.waivable);
  assert.equal(catalogue.isolatedSurface, policy.isolatedSurface);
  assert.equal(catalogue.status, "development-guidance-not-consumer-acceptance");
});
test("all layout alternatives have unique identifiers and compact task continuity", () => {
  assert.equal(catalogue.schemaVersion, 1);
  const ids = catalogue.layouts.map(layout => layout.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), ["document","list","split-workspace","data","canvas","timeline","conversation","gallery","immersive","monitoring","command","editorial","calendar","spatial","tool-workspace"].sort());
  for (const layout of catalogue.layouts) {
    assert.match(layout.id, /^[a-z]+(?:-[a-z]+)*$/);
    for (const key of ["purpose","composition","compact"]) assert.ok(typeof layout[key] === "string" && layout[key].trim().length > 0);
    assert.ok(Array.isArray(layout.examples));
    assert.equal(new Set(layout.examples).size, layout.examples.length);
    for (const example of layout.examples) assert.match(example, /^[a-z]+(?:-[a-z]+)*$/);
  }
});
test("catalogue requires rendered workflow and accessibility evidence without claiming conformance", () => {
  for (const key of ["task-fit","responsive-continuity","keyboard-and-touch","accessibility-and-reduced-effects","privacy-and-authorization","rendered-whole-workflow","source-bound-visual-fidelity"]) assert.ok(catalogue.review.includes(key));
});
