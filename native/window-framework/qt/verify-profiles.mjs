// Source-only verification; generate canonical fixture outside the checkout.
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const runner = process.argv[2];
if (!runner || !isAbsolute(runner) || process.argv.length !== 3) throw new Error("Supply the absolute Qt 6.12.0 qmltestrunner path");
const version = spawnSync(join(dirname(runner), "qtpaths"), ["--qt-version"], {encoding:"utf8", timeout:10000});
if (version.status !== 0 || version.stdout.trim() !== "6.12.0") throw new Error("Qt 6.12.0 required");
const root = fileURLToPath(new URL("../../../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "gwf-qt-test-"));
try {
  const sources = [
    "native/window-framework/profile.mjs",
    "native/window-framework/qt/GcWindow.qml",
    "native/window-framework/qt/CommandNode.qml",
    "native/window-framework/qt/ProfiledWindow.qml",
    "native/window-framework/qt/StudioEditor.qml",
    "native/window-framework/qt/WorkspacePanes.qml",
    "native/window-framework/qt/tests/tst_window.qml"
  ];
  for (const file of sources) {
    mkdirSync(dirname(join(temp,file)),{recursive:true});
    copyFileSync(join(root,file),join(temp,file));
  }
  const tests = join(temp,"native/window-framework/qt/tests");
  copyFileSync(join(root,"native/window-framework/qt/profile-tests/tst_profiled.qml"),join(tests,"tst_profiled.qml"));
  copyFileSync(join(root,"native/window-framework/qt/profile-tests/tst_studio.qml"),join(tests,"tst_studio.qml"));
  copyFileSync(join(root,"native/window-framework/qt/profile-tests/tst_workspace.qml"),join(tests,"tst_workspace.qml"));
  const tokens = JSON.parse(readFileSync(join(root,"tokens/gc.tokens.json"),"utf8"));
  writeFileSync(join(tests,"CanonicalFixture.js"),".pragma library\nvar tokens = "+JSON.stringify(tokens)+"\n");
  const run = spawnSync(runner,["-input",tests,"-o","-,txt"],{
    encoding:"utf8", timeout:60000, env:{...process.env,QT_QPA_PLATFORM:"offscreen",QT_QUICK_BACKEND:"software"}
  });
  process.stdout.write(run.stdout || "");
  process.stderr.write(run.stderr || "");
  if (run.error || run.status !== 0 || /QWARN|QFATAL|FAIL!/.test((run.stdout||"")+(run.stderr||""))) process.exitCode=1;
} finally {
  rmSync(temp,{recursive:true,force:true});
}
