import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { ICON_NAMES, iconSvg } from "../src/icons.js";
const load=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("deterministic icon generator matches all canonical source glyphs",()=>{
  const out=execFileSync(process.execPath,["scripts/build-icon-assets.mjs","--check"],{cwd:new URL("../",import.meta.url),encoding:"utf8"});
  assert.match(out,/match source glyphs/);
  const registry=JSON.parse(load("assets/gc-icons.json"));
  const svg=load("assets/gc-icons.svg");
  assert.equal(registry.count,ICON_NAMES.length);
  assert.equal(new Set(registry.icons.map(x=>x.name)).size,ICON_NAMES.length);
  for(const name of ICON_NAMES){
    assert.ok(registry.icons.some(x=>x.name===name));
    assert.ok(svg.includes('id="gc-icon-'+name+'"'));
    assert.match(iconSvg(name),/stroke-width="1.8"/);
  }
  assert.doesNotMatch(svg,/<script|onload=|onclick=/i);
});
test("TypeScript subpaths and sprite assets are included in npm export surface",()=>{
  const pkg=JSON.parse(load("package.json"));
  for(const name of ["./icons","./theme","./patterns"]){
    assert.ok(pkg.exports[name].types);
    assert.ok(load(pkg.exports[name].types.slice(2)).includes("export"));
  }
  assert.ok(pkg.exports["./icon-sprite"]);
  assert.ok(pkg.exports["./icon-registry"]);
  assert.ok(pkg.files.includes("assets/gc-icons.svg"));
  assert.ok(pkg.files.includes("assets/gc-icons.json"));
  assert.ok(!pkg.files.includes("assets/"),"Do not bundle official brand masters by broad assets directory");
});

// Additive domain catalogue: every glyph must have distinct geometry and serialize safely.
test("domain glyphs preserve canonical geometry and accessibility defaults",()=>{
  const domains={
  "banking": [
    "bank",
    "wallet",
    "creditCard",
    "banknote",
    "transfer",
    "receipt",
    "savings",
    "spendingChart"
  ],
  "photos": [
    "photo",
    "camera",
    "crop",
    "rotatePhoto",
    "adjustExposure",
    "favorite",
    "portrait",
    "photoCompare"
  ],
  "videos": [
    "video",
    "play",
    "pause",
    "stop",
    "skipNext",
    "film",
    "trimVideo",
    "captions"
  ],
  "settings": [
    "sliders",
    "toggle",
    "palette",
    "display",
    "volume",
    "wifi",
    "language",
    "accessibility"
  ],
  "albums": [
    "album",
    "albums",
    "albumAdd",
    "albumShared",
    "albumLock",
    "albumCover",
    "collection",
    "albumSort"
  ],
  "ai": [
    "aiAssistant",
    "aiModel",
    "aiChat",
    "aiPrompt",
    "aiGenerate",
    "aiSummarize",
    "aiImage",
    "aiWorkflow"
  ]
};
  const names=Object.values(domains).flat();
  assert.equal(names.length,48);
  assert.equal(new Set(names).size,48);
  const shapes=new Set();
  for(const name of names){
    assert.ok(ICON_NAMES.includes(name),name);
    const svg=iconSvg(name,{size:16});
    assert.match(svg,/width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"/);
    assert.match(svg,/aria-hidden="true"/);
    assert.doesNotMatch(svg,/<script|\bon\w+=|<image|href=|<style/i);
    const shape=svg.slice(svg.indexOf(">")+1,-6);
    assert.ok(!shapes.has(shape),name);shapes.add(shape);
  }
});

test("expanded glyph family has 327 distinct safe geometries",()=>{
  assert.ok(ICON_NAMES.length===327);
  const bodies=ICON_NAMES.map(name=>iconSvg(name).replace(/^<svg[^>]*>|<\/svg>$/g,""));
  assert.equal(new Set(bodies).size,bodies.length);
  for(const body of bodies){
    assert.match(body,/^(?:<(?:path|circle|rect|ellipse) [^<>]+\/>)+$/);
    assert.doesNotMatch(body,/(?:href|style|url\(|on[a-z]+\s*=|javascript:)/i);
  }
  for(const name of ["fingerprint","calendarCheck","gitBranch","accessibility","cloudOff","phone","folderOpen","chartLine"]){
    assert.ok(ICON_NAMES.includes(name),name);
  }
});

test("filled variants retain their corresponding outline names and intentional negative space",()=>{
  const filled=ICON_NAMES.filter(n=>n.endsWith("Filled"));
  assert.equal(filled.length,30);
  for(const name of filled){
    assert.ok(ICON_NAMES.includes(name.slice(0,-6)),name);
    const svg=iconSvg(name);
    assert.match(svg,/fill="currentColor" stroke="none" fill-rule="evenodd"/);
    assert.notEqual(svg,iconSvg(name.slice(0,-6)));
  }
});

test("compact variants are explicit, paired and opt-in",()=>{
  const compact=ICON_NAMES.filter(n=>n.endsWith("Compact"));
  assert.equal(compact.length,12);
  for(const name of compact){
    const base=name.slice(0,-7);
    assert.ok(ICON_NAMES.includes(base),name);
    assert.notEqual(iconSvg(name,{size:16}),iconSvg(base,{size:16}));
  }
});

test("loading motion defaults to static and requires an explicit no-preference media match",()=>{
  const css=readFileSync(new URL("../src/components.css",import.meta.url),"utf8");
  const selector='.gc-app gc-icon[name="loading"][data-gc-glyph-motion="busy"]:not([hidden])';
  assert.ok(css.includes(selector+' {\n  display:inline-flex;\n  transform-origin:center;\n  animation:none;'));
  assert.ok(css.includes('@media (prefers-reduced-motion:no-preference) {\n  '+selector+' {\n    animation:gc-glyph-busy-spin'));
});
