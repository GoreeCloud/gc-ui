import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const folder="android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/";
const source=read(folder+"GoreeIntegration.kt")+read(folder+"GoreeIntegrations.kt");
test("the Integrations page presets no address and keeps nothing itself",()=>{
 assert.doesNotMatch(source,/https?:\/\/[a-z]/);
 assert.doesNotMatch(source,/Log\.|println|printStackTrace|getSharedPreferences|openConnection|java\.io|java\.net/);
});
test("typed secrets stay out of the saved screen and of screenshots",()=>{
 assert.match(source,/if \(field\.secret\) remember\(/);
 assert.match(source,/it\.secret \}\) GoreeSecretScreen\(/);
});
test("the hosted run keeps the pictures of the page",()=>{
 assert.match(read("scripts/hosted-android-lab-smoke.sh"),/"\$out\/integrations" -name '\*\.png'/);
});
