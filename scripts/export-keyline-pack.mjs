/** Offline build-time selective Keyline export. Never writes into an existing directory. */
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {validateBody} from "./keyline-assets.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const sha=text=>createHash("sha256").update(text).digest("hex");
const read=(path)=>readFileSync(join(root,path),"utf8");
const safe=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const registry=JSON.parse(read("assets/keyline-registry.json"));
const packs=JSON.parse(read("registry/keyline-semantic-packs.json"));
const known=new Set(registry.names);
export function validatePacks(){
  assert.equal(packs.schemaVersion,1);
  assert.equal(packs.provider,"Keyline Icons");
  assert.equal(packs.defaultVariant,registry.defaultVariant);
  for(const [pack,entries] of Object.entries(packs.packs)){
    assert.match(pack,safe);assert.ok(Object.keys(entries).length>0);
    for(const [role,name] of Object.entries(entries)){assert.match(role,safe);assert.ok(known.has(name),"Unknown mapped glyph "+name);}
  }
}
export function buildKeylinePack({packNames=[],names=[],variant=registry.defaultVariant}={}){
  validatePacks();
  if(!Array.isArray(packNames)||!Array.isArray(names))throw new TypeError("Expected arrays of pack and glyph names");
  if(typeof variant!=="string"||!Object.hasOwn(registry.assets,variant))throw new RangeError("Unknown variant");
  const selection=new Set(),roles={};
  for(const pack of packNames){
    if(typeof pack!=="string"||!Object.hasOwn(packs.packs,pack))throw new RangeError("Unknown semantic pack");
    for(const [role,name] of Object.entries(packs.packs[pack])){selection.add(name);roles[pack+"."+role]=name;}
  }
  for(const name of names){if(typeof name!=="string"||!known.has(name))throw new RangeError("Unknown glyph name");selection.add(name);}
  if(!selection.size)throw new RangeError("Select at least one glyph or pack");
  const asset=registry.assets[variant],original=read("assets/"+asset.file),license=read("assets/keyline-license.txt");
  assert.equal(sha(original),asset.sha256,"Source sprite digest mismatch");
  assert.equal(sha(license),registry.licenseSha256,"License digest mismatch");
  const lines=new Map();
  for(const line of original.split("\n")){
    const match=line.match(/^<symbol id="keyline-([a-z0-9-]+)" viewBox="0 0 24 24">(.+)<\/symbol>$/);
    if(match&&selection.has(match[1])){assert.ok(!lines.has(match[1]));validateBody(match[2]);lines.set(match[1],line);}
  }
  const sorted=[...selection].sort();
  assert.equal(lines.size,sorted.length,"Missing selected glyph");
  const sprite='<?xml version="1.0" encoding="UTF-8"?>\n<!-- Keyline Icons, MIT; see keyline-license.txt. Generated subset. -->\n<svg xmlns="http://www.w3.org/2000/svg">\n'+sorted.map(n=>lines.get(n)).join("\n")+"\n</svg>\n";
  const manifest={schemaVersion:1,source:registry.source,variant,viewBox:registry.viewBox,sourceSpriteSha256:asset.sha256,sourceBytes:Buffer.byteLength(original),spriteBytes:Buffer.byteLength(sprite),spriteSha256:sha(sprite),licenseSha256:sha(license),count:sorted.length,names:sorted,roles:Object.fromEntries(Object.entries(roles).sort(([a],[b])=>a<b?-1:a>b?1:0))};
  return {sprite,license,manifest};
}
export function writeKeylinePack(directory,options){
  if(typeof directory!=="string"||!directory.trim())throw new TypeError("Output directory required");
  const result=buildKeylinePack(options),target=resolve(directory);
  // Exclusive directory creation prevents overwriting any pre-existing output or symlink.
  mkdirSync(target);
  try{
    writeFileSync(join(target,"keyline.svg"),result.sprite,{flag:"wx"});
    writeFileSync(join(target,"keyline-license.txt"),result.license,{flag:"wx"});
    writeFileSync(join(target,"keyline-pack.json"),JSON.stringify(result.manifest,null,2)+"\n",{flag:"wx"});
  }catch(error){
    // Leave partial output for inspection rather than deleting user files.
    throw new Error("Pack output incomplete; inspect the newly created directory: "+error.message);
  }
  return result.manifest;
}
export function parseArguments(args){
  const result={packNames:[],names:[],variant:registry.defaultVariant};
  const seen=new Set();
  for(let i=0;i<args.length;i+=2){
    const key=args[i],value=args[i+1];
    if(!value||value.startsWith("--")||!["--pack","--names","--variant","--out"].includes(key)||seen.has(key))throw new Error("Invalid or duplicate argument "+key);
    seen.add(key);
    if(key==="--pack")result.packNames=value.split(",");
    else if(key==="--names")result.names=value.split(",");
    else if(key==="--variant")result.variant=value;
    else result.out=value;
  }
  if(!result.out)throw new Error("--out is required");
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    if(process.argv.length===3&&process.argv[2]==="--help"){
      console.log("node scripts/export-keyline-pack.mjs [--pack finance,photos,video,ai,settings-security,workspace] [--names glyph,glyph] [--variant rounded-stroke] --out NEW_DIRECTORY");
    }else{
      const {out,...options}=parseArguments(process.argv.slice(2)),m=writeKeylinePack(out,options);
      console.log(JSON.stringify({glyphs:m.count,sourceBytes:m.sourceBytes,spriteBytes:m.spriteBytes,sha256:m.spriteSha256}));
    }
  }catch(error){console.error("Keyline export: "+error.message);process.exitCode=1;}
}
