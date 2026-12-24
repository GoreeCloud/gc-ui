import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyTheme, createThemeController, GLASS_MODES } from "../src/theme.js";
import { worstCaseTextContrast } from "../scripts/glass-contrast-guard.mjs";

const css = readFileSync(new URL("../src/glass.css", import.meta.url), "utf8");
const tokens = JSON.parse(readFileSync(new URL("../tokens/gc.tokens.json", import.meta.url), "utf8"));
const rgb = hex => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));
const share = name => {
  const found = css.match(new RegExp("--gc-glass-" + name + ": color-mix\\(in srgb, var\\(--gc-lens-solid\\) (\\d+)%, transparent\\)"));
  assert.ok(found, name);
  return Number(found[1]) / 100;
};
function root() {
  const attributes = new Map();
  return { attributes, setAttribute: (k, v) => attributes.set(k, v), style: { setProperty() {}, removeProperty() {} } };
}

test("one choice turns frosted glass on, off, or leaves each part alone", () => {
  assert.deepEqual(GLASS_MODES, ["auto", "on", "off"]);
  const page = root();
  applyTheme(page);
  assert.equal(page.attributes.get("data-gc-glass"), "auto", "an app that does nothing keeps its look");
  assert.equal(page.attributes.get("data-gc-transparency"), "auto");
  applyTheme(page, { glass: "on" });
  assert.equal(page.attributes.get("data-gc-glass"), "on");
  applyTheme(page, { glass: "off" });
  assert.equal(page.attributes.get("data-gc-transparency"), "reduce", "off is solid everywhere");
  applyTheme(page, { glass: "on", transparency: "reduce" });
  assert.equal(page.attributes.get("data-gc-transparency"), "reduce", "reduced transparency stays in charge");
});

test("the choice survives other theme changes, and a wrong value changes nothing", () => {
  const page = root(), theme = createThemeController(page, { glass: "on" });
  theme.update({ mode: "dark" });
  assert.equal(page.attributes.get("data-gc-glass"), "on");
  const before = [...page.attributes];
  assert.throws(() => theme.update({ glass: "yes" }), RangeError);
  assert.deepEqual([...page.attributes], before);
});

test("text stays readable on the glass over any background", () => {
  for (const mode of ["light", "dark"]) {
    const colors = tokens.semantic[mode], [r, g, b] = rgb(colors["lens-solid"]);
    const least = (hex, alpha) => worstCaseTextContrast("rgb(" + rgb(hex).join(",") + ")", `rgba(${r},${g},${b},${alpha})`).ratio;
    assert.ok(least(colors.text, share("bar")) >= 4.5, mode + " bar");
    const onPanels = [colors.text, colors["text-soft"], colors.negative, colors.positive, colors.warning,
      ...Object.values(tokens.accents).map(accent => accent[mode].brand)];
    for (const color of onPanels) assert.ok(least(color, share("panel")) >= 4.5, `${mode} panel ${color} ${least(color, share("panel"))}`);
  }
});

test("only floating parts become glass", () => {
  const rules = css.slice(css.indexOf("Frosted glass for the whole app"));
  for (const part of ["bottom-nav", "lens", "menu", "combobox__list", "dialog", "drawer", "command", "toast"]) assert.match(rules, new RegExp("\\.gc-" + part + "\\b"));
  for (const part of ["card", "input", "table", "surface\\b[^)]*\\{", "glass-solid"]) assert.doesNotMatch(rules, new RegExp("\\.gc-" + part));
});
