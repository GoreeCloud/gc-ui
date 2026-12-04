import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("content typography uses canonical roles and readable measure",()=>{
 const css=read("src/components.css"),lab=read("lab/content-first.html");
 for(const role of ["gc-content-heading","gc-content-meta","gc-content-numeric","gc-content-prose","gc-content-row-label"]) {
   assert.ok(css.includes("."+role));assert.ok(lab.includes(role));
 }
 assert.match(css,/\.gc-content-first \.gc-content-prose \{[^}]*max-inline-size:var\(--gc-content-readable\)/);
 assert.match(css,/\.gc-content-first \.gc-content-numeric \{ font-variant-numeric:tabular-nums;/);
});
test("compact list density adjusts spacing, not text size or visibility",()=>{
 const css=read("src/components.css"),lab=read("lab/content-first.html");
 const rule=css.match(/\[data-gc-density="compact"\] \.gc-content-action \{([^}]+)\}/)?.[1];
 assert.ok(rule);assert.ok(rule.includes("min-block-size:var(--gc-touch-min)"));
 assert.doesNotMatch(rule,/font-size|display|visibility|overflow|opacity/);
 assert.match(lab,/id="density" class="gc-select" aria-controls="files"/);
 assert.match(lab,/<option value="comfortable">Comfortable<\/option>/);
});
