import test from "node:test";
import assert from "node:assert/strict";
import { auditProductColors, requireAssignedProduct, productColorRegistry } from "../scripts/product-color-audit.mjs";
const fixture=()=>structuredClone(productColorRegistry);
test("source-reviewed candidate registry passes color checks and retains pending products",()=>{
  const result=auditProductColors(fixture());
  assert.deepEqual(result.errors,[]);
  assert.equal(result.checked,6);
  assert.equal(result.pending.length,7);
});
test("exact and near-identical product colors are rejected",()=>{
  for (const color of ["#5146C8","#5247C9"]) {
    const r=fixture(); r.products[1].palette.light.primary=color;
    assert.ok(auditProductColors(r).errors.some(e=>e.includes("too similar")));
  }
});
test("neutral and low-contrast defaults fail",()=>{
  const r=fixture(); r.products[0].palette.light.primary="#303030"; r.products[0].palette.dark.onPrimary="#BFB8FF";
  const {errors}=auditProductColors(r);
  assert.ok(errors.some(e=>e.includes("near-neutral"))); assert.ok(errors.some(e=>e.includes("contrast")));
});
test("unknown, provisional or unapproved products cannot pass the assignment gate",()=>{
  const r=fixture();
  for (const id of ["gallery","keyboard","projects","unknown"]) assert.throws(()=>requireAssignedProduct(r,id),/Unassigned/);
  r.products[0].status="assigned"; assert.throws(()=>requireAssignedProduct(r,"gallery"),/approval reference/);
  r.products[0].approvalReference="synthetic-test-only"; assert.deepEqual(requireAssignedProduct(r,"gallery"),r.products[0].palette);
});
test("duplicate IDs, missing mode and missing provenance fail",()=>{
  const r=fixture(); r.products[1].id="gallery"; delete r.products[0].palette.dark; r.products[0].source="";
  assert.equal(auditProductColors(r).errors.length,3);
});
