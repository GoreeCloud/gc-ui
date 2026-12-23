import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const lab=read("samples/android-compose-integration/app/src/main/java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt");
const matrix=read("scripts/hosted-android-visual-matrix.py");
const control=read("android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeUnavailableAction.kt");
test("the unfinished-feature control accepts no operation and announces politely",()=>{
  const signature=control.slice(control.indexOf("fun GoreeCloudUnavailableAction("),control.indexOf(") {",control.indexOf("fun GoreeCloudUnavailableAction(")));
  assert.doesNotMatch(signature,/->|onClick|enabled/);
  assert.match(control,/liveRegion = LiveRegionMode\.Polite/);
  assert.match(control,/minWidth = 48\.dp, minHeight = 48\.dp/);
  assert.match(control,/remember\(feature\)/);
});
test("the hosted Android run presses the control and captures the native glyphs",()=>{
  assert.match(lab,/GoreeCloudUnavailableAction\(GoreeUnavailableFeature\(/);
  assert.match(lab,/TextDirection\.Rtl/);
  assert.match(matrix,/Notice appeared before activation/);
  assert.match(matrix,/Repeated activation duplicated the notice/);
  assert.match(matrix,/gc-ui-android-keyline-glyphs-\{mode\}\.png/);
  assert.equal(spawnSync("python3",["-c","import ast,sys; ast.parse(open(sys.argv[1]).read())",new URL("../scripts/hosted-android-visual-matrix.py",import.meta.url).pathname]).status,0);
});
test("the sample's Keyline vectors match the pinned source and keep their license",()=>{
  const run=spawnSync(process.execPath,[new URL("../scripts/generate-keyline-compose-fixture.mjs",import.meta.url).pathname,"--check"],{encoding:"utf8"});
  assert.equal(run.status,0,run.stderr);
  assert.match(read(".github/workflows/compose-interop.yml"),/generate-keyline-compose-fixture\.mjs --check/);
  assert.match(read("samples/android-compose-integration/app/src/main/assets/licenses/keyline-license.txt"),/^MIT License/);
});
