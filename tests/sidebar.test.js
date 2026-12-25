import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initSidebar } from "../src/index.js";
import { initSidebar as direct } from "../src/sidebar.js";
import { contrastRatio } from "../src/theme.js";
import { worstCaseTextContrast } from "../scripts/glass-contrast-guard.mjs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8"), css = read("src/sidebar.css");
const tokens = JSON.parse(read("tokens/gc.tokens.json")), rgb = hex => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));

// Just enough of a page for the checks on creation. What it does is tested in real browsers, in browser-sidebar.mjs.
function parts({ name = "Places", closer = {}, branch, search } = {}) {
  const heard = [], node = (tagName, attributes = {}) => ({ tagName, attributes, textContent: "", getAttribute: k => attributes[k] ?? null, setAttribute(k, v) { attributes[k] = v; },
    removeAttribute(k) { delete attributes[k]; }, addEventListener: (k, f) => heard.push([tagName, k, f]), removeEventListener(k, f) { const i = heard.findIndex(x => x[1] === k && x[2] === f); if (i >= 0) heard.splice(i, 1); } });
  const win = { CloseWatcher: function () {}, history: { state: null } }, ids = {};
  const dialog = Object.assign(node("DIALOG", name ? { "aria-label": name } : {}), { open: false, showModal() {}, close() {}, style: { removeProperty() {} },
    ownerDocument: { defaultView: win, getElementById: id => ids[id] ?? null }, querySelector: q => q.startsWith("button") ? closer && node("BUTTON") : q.startsWith("input") ? search ?? null : null, querySelectorAll: q => q.includes("branch") && branch ? [branch] : [] });
  return { dialog, opener: node("BUTTON", { "aria-label": "Open sidebar" }), heard, node };
}

test("a sidebar is refused when a person could not open, name or close it", () => {
  assert.equal(initSidebar, direct);
  const { dialog, opener, node } = parts();
  assert.throws(() => initSidebar(node("DIV"), opener), TypeError);
  assert.throws(() => initSidebar(dialog, node("DIV")), TypeError);
  assert.throws(() => initSidebar(dialog, node("BUTTON")), /needs a name/);
  assert.throws(() => initSidebar(dialog, opener, { aside: "yes" }), TypeError);
  assert.throws(() => initSidebar(dialog, opener, { aside: true }), /gc-sidebar-page/);
  assert.throws(() => initSidebar(parts({ name: "" }).dialog, opener), /accessible name/);
  assert.throws(() => initSidebar(parts({ closer: null }).dialog, opener), /data-gc-sidebar-close/);
  assert.throws(() => initSidebar(parts({ branch: node("BUTTON", { "aria-expanded": "true", "aria-controls": "gone" }) }).dialog, opener), /folder button/);
  assert.throws(() => initSidebar(parts({ search: node("INPUT") }).dialog, opener), /search/);
});

test("removing a sidebar leaves nothing behind", () => {
  const { dialog, opener, heard } = parts(), sidebar = initSidebar(dialog, opener);
  assert.equal(opener.attributes["aria-haspopup"], "dialog");
  assert.ok(heard.length > 5);
  assert.equal(sidebar.isOpen, false);
  sidebar.dispose(); sidebar.dispose();
  assert.deepEqual(heard, []);
  assert.equal(opener.attributes["aria-haspopup"], undefined);
  assert.equal(sidebar.open(), false, "a removed sidebar stays closed");
});

test("frosted glass is the look of a sidebar that does not choose, and always has a solid stand-in", () => {
  const unsure = ".gc-sidebar:not(.gc-sidebar--plain,.gc-sidebar--color,.gc-sidebar--art)";
  const base = css.slice(css.indexOf("\n.gc-sidebar {"), css.indexOf("}", css.indexOf("\n.gc-sidebar {")));
  assert.match(base, /background:var\(--gc-lens-solid\)/, "solid where a browser cannot blur");
  assert.ok(css.includes(unsure + " { background:color-mix(in srgb,var(--gc-lens-solid) 88%,transparent)"));
  const last = css.slice(css.indexOf("/* More contrast, less transparency"));
  assert.equal(last.split(unsure + " { background:var(--gc-lens-solid); -webkit-backdrop-filter:none; backdrop-filter:none; }").length - 1, 2);
  for (const wish of ["data-gc-transparency=\"reduce\"", "data-gc-contrast=\"more\"", "prefers-reduced-transparency:reduce", "prefers-contrast:more", "forced-colors:active"]) assert.ok(last.includes(wish), wish);
});

test("text stays readable on every look, in light and dark", () => {
  for (const mode of ["light", "dark"]) {
    const colors = tokens.semantic[mode], glass = `rgba(${rgb(colors["lens-solid"])},0.88)`;
    for (const name of ["text", "text-soft"]) {
      assert.ok(worstCaseTextContrast(`rgb(${rgb(colors[name])})`, glass).ratio >= 4.5, `${mode} glass ${name}`);
      assert.ok(contrastRatio(colors[name], colors["surface-tonal"]) >= 4.5, `${mode} tonal ${name}`);
    }
    for (const [accent, all] of Object.entries(tokens.accents)) {
      const pairs = Object.values(all[mode]);
      const c = all[mode], on = Object.keys(c);
      assert.ok(pairs.length >= 4 && on.length >= 4, accent);
      const get = key => c[key] ?? c[key.replace(/-(\w)/g, (_, x) => x.toUpperCase())];
      assert.ok(contrastRatio(get("brand"), get("on-brand")) >= 4.5, `${mode} ${accent} brand`);
      assert.ok(contrastRatio(get("brand-container"), get("on-brand-container")) >= 4.5, `${mode} ${accent} container`);
    }
  }
});

test("the sidebar is a preview of its own and adds nothing to the Stable stylesheet", () => {
  const pkg = JSON.parse(read("package.json")), plan = JSON.parse(read("registry/release-plan.v1.json")).webFoundations;
  assert.deepEqual(pkg.exports["./sidebar"], { types: "./src/sidebar.d.ts", default: "./src/sidebar.js" });
  assert.equal(pkg.exports["./sidebar.css"], "./src/sidebar.css");
  for (const name of ["./sidebar", "./sidebar.css"]) assert.ok(plan.deferredPreviewExports.includes(name) && !plan.candidateStableExports.includes(name));
  assert.doesNotMatch(read("src/components.css"), /gc-sidebar/);
  assert.doesNotMatch(read("src/sidebar.js"), /localStorage|sessionStorage|fetch\(|innerHTML/);
});
