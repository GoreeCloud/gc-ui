import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = name => readFileSync(new URL("../lab/" + name, import.meta.url), "utf8");
test("optical preview reuses Cloud Lens roles without a fixed hue or external renderer", () => {
  const html = read("glass-preview.html");
  const css = read("glass-preview.css");
  assert.ok(html.includes("../src/glass.css"));
  assert.ok(html.includes('data-gc-theme="light"'));
  for (const style of ["soft", "frosted", "luminous"]) assert.ok(html.includes('data-gc-glass-style="' + style + '"'));
  assert.ok(html.includes('class="gc-glass-solid"'));
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(html + css + read("glass-preview.js"), /https?:\/\/|fetch\(|localStorage|sessionStorage|WebGL/);
});
test("optical preview includes explicit accessibility and resource fallbacks", () => {
  const css = read("glass-preview.css");
  for (const preference of ["prefers-reduced-transparency: reduce", "prefers-contrast: more", "prefers-reduced-data: reduce", "forced-colors: active", 'data-gc-resource-mode="conserve"', 'data-gc-transparency="reduce"']) assert.ok(css.includes(preference), preference);
  assert.match(css, /backdrop-filter:none/);
  assert.match(css, /CanvasText/);
  assert.doesNotMatch(css, /animation:|transition:|filter:\s*url\(/);
});
