import test from "node:test";
import assert from "node:assert/strict";
import {auditPackageFootprint,packageFootprintBudget} from "../scripts/package-footprint.mjs";

const files=[{path:"src/index.js",size:100},{path:"assets/keyline-registry.json",size:200}];
const budget={archiveBytes:100,unpackedBytes:300,foundationBytes:100,keylineBytes:200};
test("package footprint categorizes all verified bytes without double counting",()=>{
  assert.deepEqual(auditPackageFootprint(files,100,budget),
    {archiveBytes:100,unpackedBytes:300,foundationBytes:100,keylineBytes:200});
});
test("every independent package budget is enforced",()=>{
  for(const key of Object.keys(budget)){
    assert.throws(()=>auditPackageFootprint(files,100,{...budget,[key]:budget[key]-1}),
      new RegExp("exceeds "+key+" budget"));
  }
});
test("invalid and duplicated inventory cannot qualify",()=>{
  for(const input of [[],[...files,files[0]],[{path:"src/index.js",size:-1}],[{path:"src/index.js",size:NaN}]]){
    assert.throws(()=>auditPackageFootprint(input,100,budget),/Invalid/);
  }
  assert.throws(()=>auditPackageFootprint(files,0,budget),/Invalid/);
  assert.throws(()=>auditPackageFootprint(files,100,{...budget,keylineBytes:NaN}),/Invalid/);
});
test("development budget accommodates the independently reproduced baseline",()=>{
  assert.doesNotThrow(()=>auditPackageFootprint([
    {path:"assets/keyline-registry.json",size:13_012_179},
    {path:"src/index.js",size:282_727}
  ],2_943_609,packageFootprintBudget));
});
