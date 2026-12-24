import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {checkLibrary, compareLibraries} from "../scripts/android-library-release.mjs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const compose = ["ui:ui", "foundation:foundation", "material3:material3"].map(name => "androidx.compose." + name);

function library(t, {version = "9.9.9", needs = compose, content = "library", listed = content, extra} = {}) {
  const folder = mkdtempSync(join(tmpdir(), "gc-ui-library-"));
  t.after(() => rmSync(folder, {recursive: true, force: true}));
  const base = `gc-ui-compose-${version}`;
  const file = {name: `${base}.aar`, url: `${base}.aar`, size: listed.length,
    sha256: createHash("sha256").update(listed).digest("hex")};
  writeFileSync(join(folder, `${base}.aar`), content);
  writeFileSync(join(folder, `${base}-sources.jar`), "source");
  writeFileSync(join(folder, `${base}.pom`), "<name>MIT</name>");
  writeFileSync(join(folder, `${base}.module`), JSON.stringify({
    component: {group: "com.goreecloud.ui", module: "gc-ui-compose", version},
    variants: [{name: "api", files: [file],
      attributes: {"org.gradle.usage": "java-api", "org.gradle.category": "library"},
      dependencies: needs.map(name => ({group: name.split(":")[0], module: name.split(":")[1]}))}]
  }));
  if (extra) writeFileSync(join(folder, extra), "extra");
  return folder;
}

test("a complete Android library passes and lists four checksums", t => {
  assert.equal(checkLibrary(library(t), "9.9.9").length, 4);
});

test("a changed, incomplete or mislabeled Android library is refused", t => {
  assert.throws(() => checkLibrary(library(t, {listed: "another"}), "9.9.9"), /Wrong checksum/);
  assert.throws(() => checkLibrary(library(t, {needs: compose.slice(1)}), "9.9.9"), /would not get androidx.compose.ui:ui/);
  assert.throws(() => checkLibrary(library(t, {extra: "notes.txt"}), "9.9.9"), /found/);
  assert.throws(() => checkLibrary(library(t), "9.9.8"), /Expected/);
});

test("two different builds are reported", t => {
  const one = checkLibrary(library(t), "9.9.9"), two = checkLibrary(library(t, {content: "changed"}), "9.9.9");
  assert.deepEqual(compareLibraries(one, one), []);
  assert.deepEqual(compareLibraries(one, two), ["gc-ui-compose-9.9.9.aar", "gc-ui-compose-9.9.9.module"]);
});

test("the Android library has a reviewed public API and one version with the web package", () => {
  assert.match(read("android/material3-expressive/build.gradle.kts"), /JsonSlurper\(\)\.parse\(file\("\.\.\/\.\.\/package\.json"\)\)/);
  const path = "android/material3-expressive/gc-ui-compose/api/gc-ui-compose.api";
  assert.ok(existsSync(new URL("../" + path, import.meta.url)));
  const api = read(path);
  for (const name of ["GoreeCloudExpressiveThemeKt", "GoreeScreenshots", "GoreeAdaptiveNavigationKt", "GoreeExpressiveControlsKt"]) {
    assert.ok(api.includes(`com/goreecloud/ui/material3/${name} {`), name);
  }
  assert.ok(!api.includes("GeneratedGoreePalettes"), "internal colors stay internal");
});

test("the Android workflow only reads the repository and publishes nothing", () => {
  const workflow = read(".github/workflows/android-compose.yml");
  assert.match(workflow, /permissions:\n  contents: read/);
  assert.doesNotMatch(workflow, /contents: write|packages: write|secrets\.|gh release/);
  assert.match(workflow, /checkApi/);
  assert.match(workflow, /android-library-consumer/);
});
