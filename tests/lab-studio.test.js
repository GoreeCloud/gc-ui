import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrastRatio } from "../src/theme.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url),"utf8");
const html=read("lab/index.html");
const studio=read("lab/studio.css");
const tokens=JSON.parse(read("tokens/gc.tokens.json"));

test("UI Studio keeps all nine existing destinations while grouping them meaningfully",()=>{
  const nav=html.match(/<nav id="gc-lab-rail-links"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav,"navigation rail exists with its original ID");
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(x=>x[1]),[
    "overview","identity","foundations","premium","rounded-windows",
    "components","patterns","forms","iconography"
  ]);
  assert.deepEqual([...nav.matchAll(/gc-lab-nav-group[^>]*>([^<]+)<\/p>/g)].map(x=>x[1]),
    ["DISCOVER","THE SYSTEM","REFERENCE"]);
  assert.match(html,/data-gc-rail-toggle/);
  assert.match(html,/aria-controls="gc-lab-rail-links"/);
  assert.match(studio,/\.gc-lab-rail\[data-gc-collapsed="true"\]/);
});

test("sidebar provides a real accessible section search and contextual location",()=>{
  assert.match(html,/<div class="gc-lab-rail-search gc-navigation-rail__secondary" role="search">/);
  assert.match(html,/<label class="gc-lab-search-label" for="gc-lab-rail-search">FIND A SECTION<\/label>/);
  assert.match(html,/id="gc-lab-rail-search" type="search" aria-label="Find a studio section"/);
  assert.match(html,/aria-controls="gc-lab-rail-links"/);
  assert.match(html,/id="gc-lab-search-status"[^>]*role="status" aria-live="polite" hidden/);
  assert.match(html,/id="gc-lab-current-section"/);
  assert.match(studio,/--gc-navigation-rail-expanded:272px/);
  assert.match(studio,/\.gc-lab-rail \.gc-navigation-rail__links a\[hidden\]/);
  assert.match(studio,/\.gc-lab-rail\[data-gc-collapsed="true"\] \.gc-lab-rail-search/);
  const code=read("lab/studio-navigation.js");
  assert.match(code,/export function initStudioSectionFinder/);
  assert.match(code,/event\.isComposing/);
  assert.match(code,/event\.key === "Escape"/);
  assert.match(code,/event\.key === "Enter"/);
  assert.match(code,/event\.key !== "\/"/);
  assert.doesNotMatch(code,/\.innerHTML\s*=|localStorage|sessionStorage|fetch\s*\(|XMLHttpRequest|eval\s*\(/);
  assert.match(read("lab/app.js"),/initStudioSectionFinder/);
});

test("founder-approved WCNs remain the actual interactive preview, with no fake hero buttons",()=>{
  const win=html.match(/<section id="rounded-windows"[\s\S]*?<\/section>/)?.[0];
  assert.ok(win);
  assert.match(win,/class="gc-window__command-nodes"/);
  for(const action of ["dismiss","dock","expand"])assert.match(win,new RegExp('data-gc-window-command="'+action+'"'));
  const hero=html.match(/<section id="overview"[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero);
  assert.match(hero,/id="gc-lab-hero-title">GoreeCloud UI Studio<\/h1>/);
  assert.match(hero,/aria-label="Open working examples"/);
  assert.match(hero,/href="#rounded-windows"/);
  assert.doesNotMatch(hero,/gc-lab-scene|gc-lab-preview/);
  assert.doesNotMatch(hero,/data-gc-window-command=/);
  assert.match(hero,/href="\.\/content-first\.html"/);
  assert.match(studio,/\.gc-lab-preview-node--dismiss\s*\{\s*background:var\(--gc-wcn-crimson\)/);
});

test("contextual demonstrations keep every real demo and the lab-only planned availability control",()=>{
  for(const id of ["open-dialog","open-command","notify"])assert.match(html,new RegExp('id="'+id+'"'));
  const overview=html.match(/<section id="overview"[\s\S]*?<\/section>/)?.[0];
  const componentSection=html.slice(html.indexOf('<section id="components"'),html.indexOf('<section id="patterns"'));
  assert.match(overview,/id="open-command"/);
  assert.doesNotMatch(overview,/id="(?:open-dialog|notify)"|data-gc-feature="Mesh integrations"/);
  assert.match(componentSection,/id="open-dialog"><gc-icon name="sparkle"><\/gc-icon> Open dialog<\/button>/);
  assert.match(componentSection,/id="notify"/);
  assert.match(componentSection,/data-gc-feature="Mesh integrations"/);
  assert.match(html,/data-gc-feature="Mesh integrations"/);
  assert.match(html,/data-gc-availability="planned"/);
  assert.match(html,/id="appearance"/);
  assert.match(html,/id="accent"/);
  assert.match(html,/id="contrast"/);
  assert.match(html,/id="transparency"/);
  const module=read("lab/app.js");
  assert.match(module,/initNavigationRail/);
  assert.match(module,/initWindowCommandNodes/);
});

test("studio stylesheet layers after shared components without modifying core or adding remote assets",()=>{
  const links=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(x=>x[1]);
  assert.deepEqual(links.slice(-2),["./lab.css","./studio.css"]);
  assert.doesNotMatch(studio,/@import|url\(\s*["']?https?:/i);
  assert.match(studio,/\.gc-lab-rail\.gc-navigation-rail/);
  assert.match(studio,/\.gc-lab-preview-materials/);
  assert.match(studio,/@media \(max-width:600px\)/);
  assert.match(studio,/@media \(forced-colors:active\)/);
  assert.match(studio,/prefers-reduced-motion:reduce/);
  assert.match(studio,/prefers-reduced-transparency:reduce/);
});

test("new dark shell colors reuse canonical semantic values and remain readable",()=>{
  const dark=tokens.semantic.dark,light=tokens.semantic.light;
  assert.equal(dark.surface,"#1C1C1C");
  assert.equal(dark["surface-tonal"],"#292929");
  assert.equal(dark.text,"#F4F4F4");
  assert.equal(dark["text-soft"],"#D5D5D5");
  assert.equal(light.surface,"#FFFFFF");
  assert.equal(light.text,"#202020");
  assert.ok(contrastRatio(dark.text,dark.surface)>=7,"headline contrast");
  assert.ok(contrastRatio(dark["text-soft"],dark.surface)>=4.5,"sidebar and helper contrast");
  assert.ok(contrastRatio(light.text,light.surface)>=7,"preview reading contrast");
  assert.match(studio,/--gc-studio-ink: #1C1C1C/);
  assert.match(studio,/--gc-studio-ink-text: #F4F4F4/);
});

test("material study avoids AI-template decoration and uses real navigable Cloud Lens actions",()=>{
  const premium=html.match(/<section id="premium"[\s\S]*?<section class="gc-frost-demo"/)?.[0];
  assert.ok(premium,"material study exists before frosted stage");
  assert.match(premium,/gc-studio-showcase/);
  assert.match(premium,/Depth where it earns its place/);
  assert.doesNotMatch(premium,/Beautiful by design|gc-showcase__orbit|gc-showcase__progress/);
  for(const [index,role] of [["01","Canvas"],["02","Surface"],["03","Lens"]])
    assert.ok(premium.includes("<dt><span>"+index+"</span> "+role+"</dt>"),"Missing material "+role);
  for(const target of ["#patterns","#forms"])assert.ok(premium.includes('href="'+target+'"'));
  assert.match(premium,/aria-label="Cloud Lens example navigation"/);
  assert.match(premium,/NO LIVE SERVICE DATA/);
  assert.match(studio,/\.gc-app #premium \.gc-studio-showcase::before \{ display:none; \}/);
  assert.match(studio,/\.gc-app #premium \.gc-studio-lens-actions a:focus-visible/);
  assert.match(studio,/:root:is\(\[data-gc-contrast="more"\],\[data-gc-transparency="reduce"\]\)/);
});


test("viewport-aware studio navigation preserves native URLs and original command nodes",()=>{
  const nav=read("lab/studio-navigation.js");
  assert.match(nav,/export function initStudioViewportNavigation/);
  assert.match(nav,/requestAnimationFrame\(sync\)/);
  assert.match(nav,/addEventListener\("scroll", schedule, \{ passive: true \}\)/);
  assert.match(nav,/Math\.min\(rect\.bottom, readingBottom\) - Math\.max\(rect\.top, readingTop\)/);
  assert.match(nav,/let current = entries\[0\];\s*if \(win\.scrollY > 1\)/);
  assert.match(nav,/setAttribute\("aria-current", "page"\)/);
  assert.match(nav,/breadcrumb\.textContent = current\.label/);
  assert.match(nav,/dockController\.select\(destination\)/);
  assert.match(nav,/dockGroups\[current\.section\.id\]/);
  assert.doesNotMatch(nav,/history\.replaceState|history\.pushState|location\.hash\s*=/);
  assert.match(read("lab/app.js"),/initStudioViewportNavigation/);
  assert.match(html,/class="gc-window__command-nodes"/);
});

test("icon reference is searchable, grouped, responsive, and uses only canonical icon assets",()=>{
  const source=read("lab/studio-icon-library.js");
  const app=read("lab/app.js");
  const original=JSON.parse(read("assets/gc-icons.json"));
  assert.match(source,/export function initStudioIconLibrary/);
  assert.match(app,/initStudioIconLibrary\(document\.querySelector\("#gc-studio-icon-library"\), ICON_NAMES\)/);
  assert.match(html,/id="gc-studio-icon-search" type="search"|type="search" id="gc-studio-icon-search"/);
  assert.match(html,/id="gc-studio-icon-category"/);
  assert.match(html,/id="gc-studio-icon-results" role="status" aria-live="polite"/);
  assert.match(html,/id="gc-studio-icon-clear"/);
  for(const category of ["navigation","actions","workspace","protection","feedback"]){
    assert.match(source,new RegExp('id:"'+category+'"'));
    assert.match(html,new RegExp('value="'+category+'"'));
  }
  const names=[...source.matchAll(/names:\[([^\]]+)\]/g)]
    .flatMap(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(v=>v[1]));
  assert.deepEqual(new Set(names),new Set(original.icons.map(item=>item.name)));
  assert.equal(names.length,original.icons.length);
  assert.match(studio,/\.gc-studio-icon-groups/);
  assert.match(studio,/\.gc-app \.gc-studio-icon-library \[hidden\] \{ display:none !important; \}/);
  assert.match(studio,/@media \(max-width:430px\)/);
  assert.doesNotMatch(source,/\bfetch\s*\(|XMLHttpRequest|localStorage|\.innerHTML\s*=/);
});


test("working references use continuous reading order",()=>{
  for(const id of ["components","patterns","forms"]) {
    const section=html.slice(html.indexOf('<section id="'+id+'"'),html.indexOf('<section id="',html.indexOf('<section id="'+id+'"')+15));
    assert.match(section,/class="gc-lab-reference-flow"/);
    assert.doesNotMatch(section,/class="gc-grid gc-grid--two"/);
  }
  assert.match(studio,/\.gc-app \.gc-lab-reference-flow \{ display:block;/);
  assert.match(studio,/\.gc-lab-reference-flow > \.gc-lab-reference-region \{[^}]*inline-size:100%/);
  for(const id of ["demo-sort-table","demo-tree","demo-form","demo-planned-form"])assert.ok(html.includes('id="'+id+'"'));
});

test("display preferences are a native group with an explicit accessible contrast/transparency fieldset",()=>{
  assert.match(html, /class="gc-lab-toolbar-controls" role="group" aria-label="Display preferences"/);
  assert.match(html, /<fieldset class="gc-lab-toolbar-accessibility">\s*<legend>Accessibility<\/legend>/);
  for (const [id,label] of [["contrast","More contrast"],["transparency","Reduce transparency"]]) {
    assert.match(html,new RegExp('<label class="gc-switch gc-lab-'+id+'"><input id="'+id+'" type="checkbox"><span>'+label+'</span></label>'));
  }
  assert.match(studio,/\.gc-app \.gc-lab-toolbar-accessibility-switches/);
  assert.match(studio,/@media \(max-width:360px\)/);
  assert.doesNotMatch(read("lab/app.js"),/window\.localStorage|document\.cookie/);
});

test("foundations use ordered full-width examples without new brand tokens",()=>{
  const section=html.slice(html.indexOf('<section id="foundations"'),html.indexOf('<section id="premium"'));
  assert.match(section,/class="gc-lab-reference-flow gc-lab-foundations"/);
  assert.doesNotMatch(section,/class="gc-grid/);
  assert.equal([...section.matchAll(/<article class="gc-lab-reference-region"/g)].length,3);
  assert.match(section,/id="demo-custom-accent"/);
  assert.match(section,/id="demo-custom-color"/);
  assert.match(section,/class="gc-lab-color-context"/);
  assert.match(section,/Purposeful emphasis\./);
  assert.match(studio,/\.gc-lab-color-context-chip/);
});

test("Studio reference composition removes generic cards without removing actual controls",()=>{
  assert.doesNotMatch(html,/class="gc-card(?: |")/);
  assert.match(html,/href="\.\/content-first\.html"/);
  assert.match(studio,/\.gc-app \.gc-lab-main \.gc-lab-reference-region \{[^}]*border-radius:0; box-shadow:none;/);
  assert.match(studio,/@media \(max-width:600px\) and \(max-height:360px\)/);
  assert.match(studio,/#demo-bottom-nav \.gc-bottom-nav__link \{ flex-direction:row; min-block-size:var\(--gc-touch-min\)/);
});


test("material reference and actual window do not contain generic feature tile grids",()=>{
 assert.doesNotMatch(html,/class="gc-feature-grid(?: |")|class="gc-studio-reading-card"/);
 assert.match(html,/class="gc-lab-material-notes"/);
 assert.match(studio,/\.gc-app #premium \.gc-studio-showcase \{ display:block; \}/);
 assert.match(html,/id="demo-window" role="region"/);
 assert.match(html,/class="gc-frost-demo"/);
});


test("compact preferences keep their native labels together without hiding settings",()=>{
  for(const name of ["appearance","accent"])assert.ok(html.includes('<div class="gc-lab-preference"><label class="gc-lab-compact-label" for="'+name+'">'));
  assert.match(studio,/\.gc-app \.gc-lab-preference \{ flex:1 1 8rem; flex-direction:column;/);
  const links=html.match(/<nav class="gc-lab-overview-links"[\s\S]*?<\/nav>/)?.[0];
  assert.equal((links.match(/<a href=/g)||[]).length,2);
  assert.match(links,/href="\.\/content-first\.html"/);
  assert.match(links,/href="#rounded-windows"/);
});

test("Studio rail boundary maps to its local dark material rather than page outline",()=>{
 const dark=tokens.semantic.dark;
 assert.ok(studio.includes("--gc-studio-ink-outline: "+dark.outline));
 assert.ok(studio.includes("--gc-studio-ink-outline-soft: "+dark["outline-soft"]));
 assert.ok(studio.includes("border-inline-end:1px solid var(--gc-studio-ink-outline-soft)"));
 assert.ok(studio.includes(':root[data-gc-contrast="more"] .gc-lab-rail.gc-navigation-rail { border-inline-end-color:var(--gc-studio-ink-outline); }'));
 assert.ok(contrastRatio(dark.outline,dark.surface)>=3);
});

test("maintenance Studio fixes stay local and preserve directional labels and full-size dock targets",()=>{
 assert.match(html,/class="gc-badge gc-badge--brand" dir="ltr">1\.1\.1-dev\.1/);
 assert.match(studio,/#demo-bottom-nav \{[^}]*background:var\(--gc-lens-solid\)[^}]*scroll-snap-type:none/);
 assert.match(studio,/\.gc-lab-overview-links strong \{ color:var\(--gc-text\)/);
});

test("short Studio dock preserves natural label widths rather than splitting words",()=>{
 assert.match(studio,/grid-template-columns:repeat\(4,minmax\(max-content,1fr\)\)/);
 assert.match(studio,/#demo-bottom-nav \.gc-bottom-nav__link > span \{ white-space:nowrap; overflow-wrap:normal; \}/);
 assert.match(studio,/#demo-bottom-nav \.gc-bottom-nav__link \{ gap:1px; \}/);
});

test("normal narrow dock preserves vertical glyph-label pairs; enlarged layouts use horizontal pairs",()=>{
 assert.match(studio,/@container studio-dock \(max-width:12rem\)/);
 assert.doesNotMatch(studio,/@container studio-dock \(max-width:18rem\)/);
});
test("forced colors replaces fixed-palette wordmarks with native system text",()=>{
 assert.match(html,/<span class="gc-ui-wordmark-accessible">GoreeCloud UI<\/span>/);
 assert.match(studio,/\.gc-ui-wordmark-accessible \{ display:none; \}/);
 assert.match(studio,/\.gc-ui-official-wordmark \.gc-ui-wordmark-dark \{ display:none; \}/);
 assert.match(studio,/\.gc-ui-wordmark-accessible \{\s+display:block;\s+color:CanvasText;\s+background:Canvas;/);
});

test("Studio Signal Constellation presents continuous rows and an integrated timeline",()=>{
 assert.match(studio,/#signal-constellation \.gc-signal-board__list \{ display:block; \}/);
 assert.match(studio,/#signal-constellation \.gc-signal-card \{[^}]*background:transparent; box-shadow:none;[^}]*border-block-start:1px solid var\(--gc-outline-soft\); border-radius:0;/);
 assert.match(studio,/#signal-constellation \.gc-timeflow-panel \{[^}]*border-inline-start:1px solid var\(--gc-outline-soft\); border-radius:0; background:transparent;/);
 assert.match(html,/These are illustrative local records, not live GoreeCloud service checks/);
});

test("material specimen connects context, opaque reading and functional actions",()=>{
 const stage=html.slice(html.indexOf('class="gc-frost-stage"'),html.indexOf('class="gc-lab-material-notes"'));
 assert.ok(stage.indexOf('gc-glass-elevated')<stage.indexOf('gc-glass-solid'));
 assert.ok(stage.indexOf('gc-glass-solid')<stage.indexOf('gc-glass-overlay'));
 assert.match(stage,/aria-label="Material example actions"/);
 assert.match(stage,/href="#patterns"/);assert.match(stage,/href="#forms"/);
 assert.match(studio,/#premium \.gc-frost-stage \{\s*grid-template-columns:minmax\(0,1fr\);\s*gap:0;/);
});

test("text-relative reading measures reflow signal counts and material padding without reducing type",()=>{
 const reading=studio.slice(studio.indexOf("/* Narrow reading measure"));
 assert.match(reading,/@container signal-reading \(max-width:10rem\)/);
 assert.match(reading,/\.gc-signal-board__counts > div \{\s*grid-template-columns:minmax\(0,1fr\) auto;/);
 assert.match(reading,/\.gc-timeflow \{ padding-inline-start:var\(--gc-space-4\); \}/);
 assert.match(reading,/@container material-specimen \(max-width:10rem\)/);
 assert.doesNotMatch(reading,/font-size:/);
});
