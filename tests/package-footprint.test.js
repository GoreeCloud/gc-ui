import test from "node:test";
import assert from "node:assert/strict";
import {auditPackageFootprint,packageFootprintBudget} from "../scripts/package-footprint.mjs";

const files=[{path:"src/index.js",size:100},{path:"src/tokens.css",size:200}];
const budget={archiveBytes:100,unpackedBytes:300};
test("package footprint counts every verified byte once",()=>{
  assert.deepEqual(auditPackageFootprint(files,100,budget),{archiveBytes:100,unpackedBytes:300});
});
test("every package size limit is enforced",()=>{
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
  assert.throws(()=>auditPackageFootprint(files,100,{...budget,unpackedBytes:NaN}),/Invalid/);
});
test("one Keyline file would push the main package over its limit",()=>{
  assert.throws(()=>auditPackageFootprint([{path:"src/index.js",size:300_000},{path:"assets/keyline-sharp-stroke.svg",size:1_026_151}],80_000,packageFootprintBudget),/exceeds unpackedBytes/);
});
