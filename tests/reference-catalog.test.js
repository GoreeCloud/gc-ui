import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
const read=name=>readFileSync(new URL("../lab/"+name,import.meta.url),"utf8");
const expected=["calendar-workspace.html","correspondence-workspace.html","editorial-library.html","gallery-workspace.html","media-library.html","notes-workspace.html","spatial-workspace.html","task-workspace.html"];
test("catalog contains exactly eight unique local references with reciprocal navigation",()=>{
 const html=read("reference-catalog.html");
 const links=Array.from(html.matchAll(/<li data-reference><a class="rc-link" href="\.\/([a-z-]+\.html)"/g),m=>m[1]);
 assert.deepEqual(links.sort(),expected);
 assert.equal(new Set(links).size,expected.length);
 for(const path of links)assert.ok(read(path).includes('href="./reference-catalog.html">Application references</a>'),path);
 for(const path of ["index.html","workflow-atlas.html"])assert.ok(read(path).includes('href="./reference-catalog.html"'),path);
 assert.ok(readdirSync(new URL("../lab/",import.meta.url)).includes("reference-catalog.js"));
});
