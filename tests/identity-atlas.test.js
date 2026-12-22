import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("identity snapshot is pinned and keeps source screening separate from visual acceptance",()=>{
 const snapshot=JSON.parse(read("lab/identity-atlas-snapshot.json"));
 assert.match(snapshot.revision,/^[a-f0-9]{40}$/);
 assert.equal(snapshot.repository,"GoreeCloud/brand-assets");
 assert.equal(new Set(snapshot.products.map(p=>p.id)).size,21);
 const products=snapshot.products, assets=products.flatMap(p=>p.assets);
 assert.equal(assets.length,47);
 assert.deepEqual(["source-pass","review-required","not-found"].map(s=>products.filter(p=>p.appIconStatus===s).length),[12,7,2]);
 assert.deepEqual(products.filter(p=>p.appIconStatus==="not-found").map(p=>p.id),["browser","goreeshield"]);
 assert.equal(assets.filter(a=>a.sourceStatus==="review-required").length,32);
 assert.ok(products.every(p=>p.visualAcceptance==="not-reviewed"));
 for(const a of assets){
  assert.match(a.sha256,/^[a-f0-9]{64}$/);assert.match(a.gitBlob,/^[a-f0-9]{40}$/);
  assert.equal(a.visualAcceptance,"not-reviewed");assert.equal(a.sourceStatus,a.findingsCount?"review-required":"source-pass");
 }
 assert.equal(new Set(assets.map(a=>a.path)).size,assets.length);
 const gc=products.find(p=>p.id==="gc-ui").assets.find(a=>a.role==="app-icon");
 assert.equal(gc.sha256,"a1bf6370761f247a56666c0d61ba615dce3e5789c6e7845c630caecf6d9de418");
});
test("atlas is local, read-only, linked and tested",()=>{
 const html=read("lab/identity-atlas.html"),js=read("lab/identity-atlas.js");
 assert.match(html,/default-src 'none'/);assert.match(html,/img-src 'self' blob:/);
 assert.match(js,/crypto\.subtle\.digest/);assert.match(js,/hash!==asset.sha256/);
 assert.doesNotMatch(js,/innerHTML|insertAdjacentHTML|localStorage|sessionStorage/);
 assert.match(read("lab/index.html"),/identity-atlas\.html/);
 assert.match(read("tests/browser-smoke.mjs"),/await verifyIdentityAtlas/);
});
