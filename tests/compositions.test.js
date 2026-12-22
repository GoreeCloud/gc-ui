import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const pkg=JSON.parse(read("package.json"));
const plan=JSON.parse(read("registry/release-plan.v1.json"));
const css=read("src/compositions.css");
const names=["toolbar","split","detail","rows","row-action","table","timeline","controls","metrics","media-strip","stage","reading"];
test("composition preview is exported and classified without altering the frozen API",()=>{
  assert.equal(pkg.exports["./compositions.css"],"./src/compositions.css");
  assert.ok(plan.webFoundations.deferredPreviewExports.includes("./compositions.css"));
  assert.ok(!plan.webFoundations.candidateStableExports.includes("./compositions.css"));
  assert.ok(plan.gates.every(g=>g.blocking&&g.status==="open"));
});
test("composition styles are scoped, token-driven and contain no external resources",()=>{
  for(const name of names)assert.ok(css.includes(":where(.gc-composition) .gc-compose-"+name));
  const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,"").matchAll(/([^{}]+)\{/g)].map(x=>x[1].trim());
  assert.ok(rules.every(rule=>rule.startsWith("@media")||rule.startsWith(":where(.gc-composition) .gc-compose-")));
  assert.doesNotMatch(css,/@import|url\s*\(|\.gc-card\b/i);
  assert.match(css,/var\(--gc-touch-min\)/);
});
test("Atlas consumes all twelve primitives through a single explicit stylesheet",()=>{
  const html=read("lab/workflow-atlas.html");
  assert.match(html,/href="\.\.\/src\/compositions\.css"/);
  assert.match(html,/<body class="[^"]*\bgc-composition\b/);
  for(const name of names)assert.ok(html.includes("gc-compose-"+name),name);
  const local=read("lab/workflow-atlas.css");
  assert.doesNotMatch(local,/^\s*\.gc-compose-split\s*\{/m);
  assert.doesNotMatch(local,/^\s*\.gc-compose-table\s*\{/m);
});
