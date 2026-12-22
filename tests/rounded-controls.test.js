import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const css=readFileSync(new URL("../src/components.css",import.meta.url),"utf8");
function rule(selector){
 const block=css.split("\n").find(line=>line.startsWith(selector+" {"));
 assert.ok(block, "Missing exact selector: "+selector);
 return block.slice(block.indexOf("{")+1,block.indexOf("}"));
}
for(const selector of ['.gc-tabs [role="tab"]',".gc-command__search"]){
 test(selector+" owns a nonzero shared radius",()=>{
   assert.match(rule(selector),/(?:^|;)\s*border-radius:var\(--gc-radius-sm\)\s*;/);
 });
}
test("tab selection indicator and flat tab strip remain intact",()=>{
 assert.match(rule('.gc-tabs [role="tab"]'),/border-block-end:3px solid transparent;/);
 assert.match(rule('.gc-tabs [role="tab"][aria-selected="true"]::after'),/inset-inline:var\(--gc-radius-sm\);[^}]*block-size:3px;[^}]*background:var\(--gc-brand\)/);
 assert.doesNotMatch(rule('.gc-tabs [role="tab"][aria-selected="true"]'),/border-block-end-color/,"a border line would curve around the rounded corners");
 assert.doesNotMatch(rule(".gc-tabs"),/border-radius:/);
});
