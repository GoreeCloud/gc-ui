import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const registry = JSON.parse(read("registry/design-authority.v1.json"));
const policy = registry.androidDesignFoundation;

test("official Android foundation remains mandatory and GC UI governed", () => {
  assert.equal(policy.requirement, "material-3-expressive");
  assert.equal(policy.mandateStatus, "founder-directed-2026-11-20");
  assert.equal(policy.reaffirmedOn, "2026-12-15");
  assert.equal(policy.governingDesignAuthority, "GoreeCloud UI");
  assert.equal(policy.androidOnlyDefaultFramework, "Jetpack Compose + Kotlin");
  assert.deepEqual(new Set(policy.permittedFrameworks), new Set([
    "Jetpack Compose + Kotlin", "Flutter", "React Native + Expo",
    "Kotlin Multiplatform + Compose Multiplatform",
  ]));
  for (const path of [policy.reference, policy.canonicalTokens, policy.nativeComposeSource]) {
    assert.ok(existsSync(new URL(path, root)), path);
  }
});

test("Android mandate preserves independent brand identity, accessibility and content-first presentation", () => {
  for (const role of [
    "canonical-semantic-color", "light-dark-modes", "expressive-motion-and-reduced-motion",
    "rounded-surfaces", "floating-inset-navigation", "adaptive-large-screens",
    "talkback-and-contrast", "explicit-dynamic-color-opt-in", "distinct-app-identity",
    "content-first-no-generic-card-grids", "android-48dp-touch-targets",
    "per-consumer-device-acceptance",
  ]) assert.ok(policy.requiredBehavior.includes(role), role);
  const contract = read(policy.reference);
  assert.match(contract, /Generic card-first pages, nested card grids,/);
  assert.match(contract, /at least 48 dp interactive touch targets/);
  assert.match(contract, /wallpaper-derived colors remain opt-in/);
  assert.match(contract, /green\s+compile job alone is not device acceptance/);
  assert.match(read("docs/DESIGN_LANGUAGE.md"), /Material 3 Expressive is mandatory/);
});

test("native dependency declaration matches the governed upstream library", () => {
  const gradle = read(policy.nativeComposeSource + "/build.gradle.kts");
  assert.ok(gradle.includes('implementation("' + policy.upstreamLibrary + '")'));
});
