import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/visual-review.mjs", import.meta.url));
const rubric = JSON.parse(readFileSync(new URL("../registry/visual-quality-rubric.v1.json", import.meta.url), "utf8"));
test("content-first policy is mandatory and cannot be waived", () => {
  const dir = mkdtempSync(join(tmpdir(), "gc-content-first-"));
  try {
    // Synthetic PNG fixture tests the evidence contract, never actual visual acceptance.
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=", "base64");
    writeFileSync(join(dir, "fixture.png"), png);
    const report = {schema:"gc.visual-review.v1",product:"Synthetic fixture",sourceSha:"a".repeat(40),reviewer:"Test fixture",reviewedAt:"2026-12-03",supportedFormFactors:["desktop"],supportedAppearances:["light"],surfaces:[{id:"demo",name:"Synthetic fixture",formFactor:"desktop",appearance:"light",state:"default",viewport:{width:800,height:600},evidence:[{path:"fixture.png",sha256:createHash("sha256").update(png).digest("hex")}]}],criteria:rubric.criteria.map(c=>({id:c.id,status:"pass",notes:"Synthetic reviewer note, not acceptance",surfaceIds:["demo"]}))};
    const gate = () => { const path=join(dir,"report.json"); writeFileSync(path, JSON.stringify(report)); return spawnSync(process.execPath,[script,"--gate",path],{encoding:"utf8"}); };
    assert.equal(gate().status,0);
    const item = report.criteria.find(c=>c.id==="VQ-11");
    for (const status of ["not-applicable","not-reviewed","fail"]) {
      item.status=status; item.surfaceIds=[]; item.notes="Synthetic attempt to waive mandatory content-first rule";
      const result=gate(); assert.notEqual(result.status,0); assert.match(result.stderr,/VQ-11/);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
