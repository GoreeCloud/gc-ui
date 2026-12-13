import {test} from "node:test";
import assert from "node:assert/strict";
import {ATLAS} from "../lab/theme-atlas.js";
import {createStudioDraft,qualifyStudioDraft,importStudioTheme,exportStudioTheme,STUDIO_LIMIT,STUDIO_ROLES} from "../lab/theme-studio.js";
test("all nine base families produce paired, qualified and canonical portable themes",()=>{
 for(const family of Object.keys(ATLAS)){
  const d=createStudioDraft(family),r=qualifyStudioDraft(d);
  assert.ok(r.valid&&r.passed);assert.equal(r.audits.light.checks.length+r.audits.dark.checks.length,240);
  assert.equal(Object.keys(d.light).length,10);assert.deepEqual(Object.keys(d.light),STUDIO_ROLES);
  const raw=exportStudioTheme(d);assert.ok(raw.length<STUDIO_LIMIT);
  assert.deepEqual(importStudioTheme(raw).theme,r.theme);assert.ok(Object.isFrozen(r.theme.light));
 }
 assert.throws(()=>createStudioDraft("__proto__"),RangeError);
});
test("editing one variant preserves the other; export rechecks both variants",()=>{
 const d=createStudioDraft("dune"),dark=JSON.stringify(d.dark);
 d.light.opacity=90;const r=qualifyStudioDraft(d);assert.ok(r.valid&&!r.passed&&r.audits.dark.passed&&!r.audits.light.passed);
 assert.throws(()=>exportStudioTheme(d),RangeError);assert.equal(JSON.stringify(d.dark),dark);
 d.light.opacity=94;assert.ok(qualifyStudioDraft(d).passed);
 d.dark.text=d.dark.canvas;assert.throws(()=>exportStudioTheme(d),RangeError);
});
test("strict input admission rejects CSS, unexpected keys, metadata and invalid schema",()=>{
 const base=createStudioDraft("tidal");
 for(const bad of [{...base,version:2},{...base,name:"<script>"},{...base,name:"x".repeat(41)},{...base,extra:"secret"},{...base,light:{...base.light,brand:"#FFFFFF"}},{...base,dark:{...base.dark,text:"url(x)"}},{...base,light:{...base.light,opacity:"94"}},{...base,light:{...base.light,opacity:99.5}},{...base,dark:null},{...base,dark:{...base.dark,text:"#FFFFFF\n"}}]){
  assert.equal(importStudioTheme(JSON.stringify(bad)).valid,false);
 }
 for(const raw of ["{","null","[]"," ".repeat(STUDIO_LIMIT+1)])assert.equal(importStudioTheme(raw).valid,false);
});
test("imports are normalized and fresh; qualification cannot be forged",()=>{
 const d=createStudioDraft("rosewood");d.light.canvas=d.light.canvas.toLowerCase();
 const r=importStudioTheme(JSON.stringify(d));assert.equal(r.theme.light.canvas,d.light.canvas.toUpperCase());
 assert.notEqual(r.theme.light,d.light);d.light.canvas="#000000";assert.ok(r.passed);
 assert.equal(qualifyStudioDraft({...d,passed:true}).valid,false);
});
