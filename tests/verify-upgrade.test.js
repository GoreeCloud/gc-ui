import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const script=fileURLToPath(new URL("../scripts/verify-upgrade.mjs",import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[script,...args],{encoding:"utf8"});
test("the upgrade rehearsal only accepts the published 1.3.0 archive",()=>{
 for(const args of [[],["--from"],["--from","relative.tgz"],["--from","/a","/b"]])assert.match(run(...args).stderr,/Use --from/);
 const wrong=run("--from",script);assert.notEqual(wrong.status,0);assert.match(wrong.stderr,/not the published 1\.3\.0 archive/);
});
