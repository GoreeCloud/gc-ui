import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const library=read("android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeAi.kt");
test("the AI connection presets no server and stays out of logs, backups and shared storage",()=>{
 assert.deepEqual([...new Set(library.match(/https?:\/\/[a-z][\w.\/-]*/g))],["https://openrouter.ai/api/v1"]);
 assert.match(library,/noBackupFilesDir/);
 assert.doesNotMatch(library,/Log\.|println|printStackTrace|getSharedPreferences|externalFilesDir|MODE_WORLD/);
});
test("a key never follows a redirect",()=>assert.match(library,/instanceFollowRedirects = false/));
test("the device tests run on the hosted emulator before the evidence is closed",()=>{
 const shell=read("scripts/hosted-android-lab-smoke.sh");
 assert.ok(shell.indexOf(":gc-ui-compose:connectedDebugAndroidTest")>shell.indexOf("hosted-android-screenshots.py"));
 assert.ok(shell.indexOf(":gc-ui-compose:connectedDebugAndroidTest")<shell.indexOf('> "$out/STATUS"'));
});
