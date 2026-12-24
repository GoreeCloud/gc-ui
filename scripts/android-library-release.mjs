// Checks the finished Android library files and lists their checksums. It publishes nothing.
// Usage: node scripts/android-library-release.mjs <files folder> [<files folder of a second, separate build>]
import {createHash} from "node:crypto";
import {readFileSync, readdirSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const digest = data => createHash("sha256").update(data).digest("hex");

export function checkLibrary(folder, version) {
  const base = `gc-ui-compose-${version}`;
  const expected = ["-sources.jar", ".aar", ".module", ".pom"].map(end => base + end);
  const actual = readdirSync(folder).filter(name => name !== "SHA256SUMS").sort();
  if (actual.join() !== expected.join()) throw new Error(`Expected ${expected.join(", ")}; found ${actual.join(", ")}`);

  // Apps verify the library through this file, so its own checksums must match the real files.
  const module = JSON.parse(readFileSync(join(folder, `${base}.module`), "utf8"));
  const id = [module.component.group, module.component.module, module.component.version].join(":");
  if (id !== `com.goreecloud.ui:gc-ui-compose:${version}`) throw new Error(`Wrong library name: ${id}`);
  for (const variant of module.variants) {
    for (const file of variant.files ?? []) {
      const data = readFileSync(join(folder, file.url));
      if (file.sha256 !== digest(data) || file.size !== data.length) throw new Error(`Wrong checksum for ${file.url}`);
    }
  }
  const api = module.variants.find(variant => variant.attributes["org.gradle.usage"] === "java-api"
    && variant.attributes["org.gradle.category"] === "library");
  const needs = (api?.dependencies ?? []).map(item => `${item.group}:${item.module}`);
  for (const name of ["androidx.compose.ui:ui", "androidx.compose.foundation:foundation", "androidx.compose.material3:material3"]) {
    if (!needs.includes(name)) throw new Error(`Apps would not get ${name}`);
  }
  if (!readFileSync(join(folder, `${base}.pom`), "utf8").includes("<name>MIT</name>")) throw new Error("The license is missing");
  return expected.map(name => ({name, sha256: digest(readFileSync(join(folder, name)))}));
}

export function compareLibraries(first, second) {
  return first.filter((file, index) => file.name !== second[index]?.name || file.sha256 !== second[index]?.sha256)
    .map(file => file.name);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const {version} = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const [folder, again] = process.argv.slice(2);
  if (!folder) throw new Error("Pass the folder that holds the finished library files");
  const files = checkLibrary(folder, version);
  if (again) {
    const different = compareLibraries(files, checkLibrary(again, version));
    if (different.length) throw new Error(`Two builds of the same source differ: ${different.join(", ")}`);
    console.log("Two separate builds are identical");
  }
  const list = files.map(file => `${file.sha256}  ${file.name}\n`).join("");
  writeFileSync(join(folder, "SHA256SUMS"), list);
  process.stdout.write(list);
}
