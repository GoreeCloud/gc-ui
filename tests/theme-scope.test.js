import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTheme, createThemeController } from "../src/theme.js";
import { readFileSync } from "node:fs";
const load = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("generated palettes isolate explicitly configured application roots",()=>{
  const css=load("src/tokens.css"),generator=load("scripts/generate-web-tokens.mjs");
  for(const selector of [
    ":root, .gc-app[data-gc-theme] {",
    '.gc-app[data-gc-theme="dark"]',
    '.gc-app[data-gc-theme="auto"]',
    '.gc-app[data-gc-theme][data-gc-accent="lagoon"]',
    '.gc-app[data-gc-theme="dark"][data-gc-accent="ember"]',
    '.gc-app[data-gc-theme="auto"][data-gc-accent="moss"]',
    '.gc-app[data-gc-theme][data-gc-contrast="more"]',
    '.gc-app[data-gc-theme]:not([data-gc-contrast="normal"])'
  ]) assert.ok(css.includes(selector),selector);
  assert.ok(generator.includes(".gc-app[data-gc-theme]"),"Generator must retain app scoping");
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce) { :root, .gc-app[data-gc-theme] {"),"Scoped apps must honor reduced motion");
  // An explicit dark/auto root or OS-dark unconfigured root defines Lens at higher
  // specificity than a bare :root; the reduction must tie those selectors and win.
  assert.ok(css.includes("@media (prefers-reduced-transparency: reduce) { :root, :root:not([data-gc-theme]), :root[data-gc-theme], .gc-app[data-gc-theme] {"));
  assert.ok(generator.includes(":root:not([data-gc-theme]), :root[data-gc-theme]"), "Do not hand-edit generated CSS only");
  assert.ok(!css.includes("\n.gc-app {"),"An unconfigured app must inherit the host's palette");
});

test("design authority does not require hue or appearance mode",()=>{
  const policy=JSON.parse(load("registry/design-authority.v1.json")).colorPolicy;
  assert.equal(policy.mandatoryGlobalHue,false);
  assert.equal(policy.mandatoryAppearanceTheme,false);
  assert.equal(policy.independentApplicationChoices,true);
  assert.equal(policy.independentApplicationAppearance,true);
  assert.equal(policy.webThemeScope,"document-root-or-configured-gc-app");
  assert.match(load("docs/DESIGN_LANGUAGE.md"),/Unconfigured web roots default to neutral light/);
});

test("neutral light default while explicit Iris remains supported",()=>{
  const attrs=new Map();
  const root={setAttribute:(k,v)=>attrs.set(k,v),style:{setProperty(){},removeProperty(){}}};
  assert.equal(applyTheme(root).accent,"neutral");
  assert.equal(attrs.get("data-gc-theme"),"light");
  assert.equal(attrs.get("data-gc-accent"),"neutral");
  const c=createThemeController(root);
  assert.equal(attrs.get("data-gc-accent"),"neutral");
  c.update({accent:"iris"});
  assert.equal(attrs.get("data-gc-accent"),"iris");
  c.dispose();
  const css=load("src/tokens.css");
  assert.match(css.slice(0,css.indexOf(':root[data-gc-accent=')),/--gc-brand: #303030;/);
  assert.ok(css.includes('.gc-app[data-gc-theme][data-gc-accent="iris"]'));
});

test("neutral defaults are grayscale, even in an OS-dark environment",()=>{
  const tokens=JSON.parse(load("tokens/gc.tokens.json"));
  const neutralRoles=["canvas","surface","surface-tonal","text","text-soft","outline","outline-soft","focus-ring","lens-solid"];
  const gray=value=>/^#([0-9a-f]{2})\1\1$/i.test(value);
  for(const mode of ["light","dark"]){
    for(const role of neutralRoles) assert.ok(gray(tokens.semantic[mode][role]),mode+" "+role);
    for(const value of Object.values(tokens.accents.neutral[mode])) assert.ok(gray(value),value);
  }
  const css=load("src/tokens.css");
  const darkMedia=css.split("@media (prefers-color-scheme: dark)")[1].split("@media")[0];
  assert.doesNotMatch(darkMedia,/:root:not\(\[data-gc-theme\]\)/);
  const attrs=new Map(), root={setAttribute:(k,v)=>attrs.set(k,v),style:{setProperty(){},removeProperty(){}}};
  assert.deepEqual(applyTheme(root),{mode:"light",accent:"neutral",contrast:"normal"});
  assert.deepEqual(applyTheme(root,{mode:"auto",accent:"lagoon"}),{mode:"auto",accent:"lagoon",contrast:"normal"});
});
