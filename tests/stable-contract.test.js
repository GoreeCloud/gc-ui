import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import * as foundation from "../src/foundation.js";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const contract=JSON.parse(read("registry/stable-contract-1.2.0.json")),first=JSON.parse(read("registry/stable-contract-1.1.0.json")),pkg=JSON.parse(read("package.json"));
const bare=css=>css.replace(/\/\*[\s\S]*?\*\//g,"");
const missing=(wanted,have)=>wanted.filter(x=>!have.has(x));
test("a later contract only adds to the one before it",()=>{
 assert.equal(first.sourceSha,"62ba36999a7adde2636e69a6492d129012029a38");
 assert.deepEqual(contract.exports,first.exports);
 for(const key of ["symbols","tokens","icons"])assert.deepEqual(missing(first[key],new Set(contract[key])),[],key);
 for(const [file,classes] of Object.entries(first.classes))assert.deepEqual(missing(classes,new Set(contract.classes[file])),[],file);
});
test("everything Stable in 1.2.0 is still present",()=>{
 assert.equal(contract.sourceSha,"a7a4028de66309b98f14b59fac939d22fc0554df");
 assert.ok(contract.classes["components.css"].length>150&&contract.tokens.length>50&&contract.icons.length===42&&contract.symbols.length===15);
 for(const [path,target] of Object.entries(contract.exports))assert.deepEqual(pkg.exports[path],target,path);
 assert.deepEqual(contract.symbols.filter(name=>foundation[name]===undefined),[]);
 for(const [file,classes] of Object.entries(contract.classes)){
  const have=new Set(Array.from(bare(read("src/"+file)).matchAll(/\.(gc-[A-Za-z0-9_-]+)/g),m=>m[1]));
  assert.deepEqual(missing(classes,have),[],file);
 }
 const tokens=new Set(Array.from(bare(read("src/tokens.css")).matchAll(/(--gc-[a-z0-9-]+)\s*:/g),m=>m[1]));
 assert.deepEqual(missing(contract.tokens,tokens),[]);
 assert.deepEqual(missing(contract.icons,new Set(foundation.ICON_NAMES)),[]);
});
test("design token values are unchanged since 1.2.0",()=>{
 // A deliberate value change belongs in the changelog, and then in this test.
 assert.equal(createHash("sha256").update(read("src/tokens.css")).digest("hex"),contract.tokensSha256);
});
test("new Stable classes are chosen on purpose",()=>{
 // Once released, a class must keep working. Try new layouts in lab/ until an app needs them.
 const planned=JSON.parse(read("registry/release-plan.v1.json")).followOnReleases.find(r=>r.version===pkg.version).addedStableClasses;
 const have=new Set(Array.from(bare(read("src/components.css")).matchAll(/\.(gc-[A-Za-z0-9_-]+)/g),m=>m[1]));
 const added=[...have].filter(name=>!contract.classes["components.css"].includes(name)).sort();
 assert.deepEqual(added,planned);
});
