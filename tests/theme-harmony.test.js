import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ATLAS} from "../lab/theme-atlas.js";
import {HARMONY_CONTEXT} from "../lab/theme-harmony-context.js";
import {validateHarmony,lensFill} from "../lab/theme-harmony.js";
const tokens=JSON.parse(readFileSync(new URL("../tokens/gc.tokens.json",import.meta.url)));
test("Harmony context exactly matches canonical semantics and accents",()=>{
 for(const mode of ["light","dark"])for(const k of ["positive","warning","negative"])assert.equal(HARMONY_CONTEXT.semantic[mode][k],tokens.semantic[mode][k]);
 for(const k of Object.keys(tokens.accents))for(const mode of ["light","dark"])assert.equal(HARMONY_CONTEXT.accents[k][mode].brand,tokens.accents[k][mode].brand);
});
test("all 18 curated variants pass 120 checks including six Lens composites",()=>{
 for(const [name,p] of Object.entries(ATLAS))for(const mode of ["light","dark"]){
  const r=validateHarmony(p[mode],mode,HARMONY_CONTEXT);
  assert.equal(r.checks.length,120);assert.ok(r.passed,name+" "+mode+" "+JSON.stringify(r.failures));
  assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.checks)&&Object.isFrozen(r.checks[0]));
 }
});
test("detects known previously missed Lens failures without changing opaque token checks",()=>{
 const p={...ATLAS.dune.light,"lens-fill":lensFill(ATLAS.dune.light["lens-solid"],.9)};
 const r=validateHarmony(p,"light",HARMONY_CONTEXT);
 assert.equal(r.passed,false);assert.ok(r.failures.some(c=>c.background==="Lens over black"&&c.role==="warning"));
 assert.ok(r.checks.filter(c=>!c.background.startsWith("Lens")).every(c=>c.passed));
});
test("rejects unknown roles, invalid colors, injected CSS and mismatched Lens colors",()=>{
 const p=ATLAS.tidal.light;
 for(const bad of [{...p,text:"red"},{...p,text:"#fff;url(x)"},{...p,extra:"x"},{...p,"lens-fill":"rgba(0,0,0,.9)"},{...p,"lens-fill":"rgba(240,248,252,1.1)"},null]){
  const r=validateHarmony(bad,"light",HARMONY_CONTEXT);assert.equal(r.valid,false);assert.equal(r.checks.length,0);
 }
 assert.equal(validateHarmony(p,"auto",HARMONY_CONTEXT).valid,false);
 assert.equal(validateHarmony(p,"light",{}).valid,false);
 assert.throws(()=>lensFill("#FFFFFF",NaN),RangeError);
});
test("low contrast is reported by role and never accepted",()=>{
 const p={...ATLAS.tidal.light,text:ATLAS.tidal.light.canvas};
 const r=validateHarmony(p,"light",HARMONY_CONTEXT);
 assert.ok(r.valid&&!r.passed);assert.ok(r.failures.some(c=>c.role==="text"&&c.background==="canvas"&&c.ratio===1));
 assert.equal(r.groups.find(g=>g.name==="Text").passed,false);
});
