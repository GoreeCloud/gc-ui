/** Deterministic resource subset for the synthetic Android source-interop sample. */
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {buildNativePack} from "./export-keyline-native.mjs";
const root=fileURLToPath(new URL("../samples/android-compose-integration/app/src/main/",import.meta.url));
const variants=["rounded-stroke","rounded-two-tone","rounded-duotone","rounded-fill","sharp-stroke","sharp-two-tone","sharp-duotone","sharp-fill"];
const mode=process.argv[2];assert.ok(["--write","--check"].includes(mode)&&process.argv.length===3);
const expected=new Map();
for(const variant of variants){
 const {files,license}=buildNativePack({variant,names:variant==="rounded-stroke"?["credit-card","gallery-image","video","brain-circuit","settings"]:["credit-card"]});
 for(const [name,xml] of Object.entries(files))expected.set("res/drawable/"+name,xml);
 expected.set("assets/licenses/keyline-license.txt",license);
}
for(const [name,content] of expected){
 const file=join(root,name);
 if(mode==="--write"){mkdirSync(join(file,".."),{recursive:true});writeFileSync(file,content);}
 else assert.equal(readFileSync(file,"utf8"),content,"Fixture drift: "+name);
}
const actual=readdirSync(join(root,"res/drawable")).filter(n=>n.startsWith("gc_keyline_")).sort();
assert.deepEqual(actual,[...expected.keys()].filter(n=>n.startsWith("res/drawable/")).map(n=>n.split("/").at(-1)).sort());
console.log("Keyline Android interop fixture: 12 native vectors + MIT notice verified");
