import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,readFileSync,existsSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
import {vectorDrawable,buildNativePack,writeNativePack} from "../scripts/export-keyline-native.mjs";
const variants=["rounded-stroke","rounded-two-tone","rounded-duotone","rounded-fill","sharp-stroke","sharp-two-tone","sharp-duotone","sharp-fill"];
const all=JSON.parse(readFileSync(new URL("../packages/keyline/assets/keyline-registry.json",import.meta.url))).names;
test("native conversion preserves inherited presentation and path order",()=>{
 const xml=vectorDrawable('<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0L1 1"/><path fill="currentColor" fill-opacity=".4" fill-rule="evenodd" d="M1 1L2 2Z"/></g>');
 assert.match(xml,/android:viewportWidth="24"/);
 assert.match(xml,/pathData="M0 0L1 1" android:fillColor="#00000000"/);
 assert.match(xml,/pathData="M1 1L2 2Z" android:fillColor="#FF000000" android:fillAlpha=".4" android:fillType="evenOdd"/);
 assert.equal([...xml.matchAll(/strokeWidth="2"/g)].length,2);
 assert.match(xml,/strokeLineCap="round" android:strokeLineJoin="round"/);
 for(const bad of ['<script/>','<path d="M0 0" onload="x"/>','<path d="M0 0" fill="url(x)"/>','<path d="M0 0K1 2"/>'])assert.throws(()=>vectorDrawable(bad));
});
test("every published Keyline drawing converts to a deterministic named vector",()=>{
 for(const variant of variants){
   const {files,manifest}=buildNativePack({names:all,variant});
   assert.equal(Object.keys(files).length,2429);
   for(const [name,xml] of Object.entries(files)){
     assert.match(name,/^gc_keyline_[a-z0-9_]+\.xml$/);
     assert.equal(createHash("sha256").update(xml).digest("hex"),manifest.resourceSha256[name]);
     assert.match(xml,/<vector[\s\S]+<path[\s\S]+<\/vector>/);
   }
 }
});
test("native selective exports preserve license, manifest and exclusive output",()=>{
 const root=mkdtempSync(join(tmpdir(),"gc-native-keyline-"));
 try{
   const out=join(root,"new");
   assert.throws(()=>writeNativePack(out,{names:["../invalid"]}));assert.equal(existsSync(out),false);
   const m=writeNativePack(out,{packNames:["finance"],names:["credit-card"],variant:"rounded-duotone"});
   assert.equal(m.count,8);
   const resource=m.resourceNames["credit-card"];
   assert.equal(resource,"gc_keyline_rounded_duotone_credit_card");
   const xml=readFileSync(join(out,"drawable",resource+".xml"),"utf8");
   assert.equal(createHash("sha256").update(xml).digest("hex"),m.resourceSha256[resource+".xml"]);
   assert.match(readFileSync(join(out,"keyline-license.txt"),"utf8"),/MIT License/);
   assert.throws(()=>writeNativePack(out,{names:["search"]}),/EEXIST/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
