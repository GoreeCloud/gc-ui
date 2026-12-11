import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {auditTypeGraph} from "../scripts/audit-type-graph.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("diversity assets and attachment helper resolve through explicit deferred preview imports",async()=>{
 const pkg=JSON.parse(read("package.json")),plan=JSON.parse(read("registry/release-plan.v1.json"));
 const names=["./navigation-variants.css","./component-families.css","./attachment-selection","./adaptive-pane"];
 for(const name of names){
  assert.ok(plan.webFoundations.deferredPreviewExports.includes(name));
  assert.ok(!plan.webFoundations.candidateStableExports.includes(name));
  assert.ok(pkg.exports[name]);
 }
 for(const name of names.slice(0,2)){
  const spec="@goreecloud/ui"+name.slice(1);
  assert.ok(import.meta.resolve(spec).endsWith(pkg.exports[name].slice(1)));
 }
 const m=await import("@goreecloud/ui/attachment-selection");
 assert.equal(typeof m.createAttachmentSelection,"function");
 const files=new Set(Object.values(pkg.exports).flatMap(x=>typeof x==="string"?[x.slice(2)]:[x.default.slice(2),x.types.slice(2)]));
 const graph=auditTypeGraph(pkg,files,read);
 assert.deepEqual(graph.entries.find(x=>x.path==="./attachment-selection"),{path:"./attachment-selection",values:1});
 assert.ok(!Object.keys(await import("@goreecloud/ui/foundation")).includes("createAttachmentSelection"));
 const pane=await import("@goreecloud/ui/adaptive-pane");
 assert.deepEqual(Object.keys(pane),["initAdaptivePane"]);
 assert.deepEqual(graph.entries.find(x=>x.path==="./adaptive-pane"),{path:"./adaptive-pane",values:1});
 assert.ok(!Object.keys(await import("@goreecloud/ui/foundation")).includes("initAdaptivePane"));
 assert.ok(!Object.keys(await import("@goreecloud/ui")).includes("initAdaptivePane"));
});

test("compact dock is an opt-in navigation preview, preserving natural label size",()=>{
 const css=read("src/navigation-variants.css"),html=read("lab/index.html");
 assert.match(html,/class="gc-bottom-nav gc-bottom-nav--compact-preview"/);
 assert.match(html,/src\/navigation-variants\.css/);
 assert.match(css,/\.gc-bottom-nav--compact-preview/);
 assert.match(css,/min-inline-size:var\(--gc-touch-min\)/);
 assert.match(css,/background:var\(--gc-lens-solid\)/);
 assert.doesNotMatch(css.slice(css.indexOf("/* Opt-in compact viewport dock")),/text-overflow:ellipsis|font-size:/);
});
