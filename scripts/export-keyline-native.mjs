/** Offline build-time VectorDrawable export; no runtime dependencies. */
import {writeFileSync,mkdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {buildKeylinePack,parseArguments} from "./export-keyline-pack.mjs";
import {validateBody} from "./keyline-assets.mjs";
const sha=text=>createHash("sha256").update(text).digest("hex");
const attrs=text=>Object.fromEntries([...text.matchAll(/ ([a-z-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
const paint=value=>value==="none"?"#00000000":"#FF000000";
export function vectorDrawable(body){
  validateBody(body);
  // SVG presentation attributes inherit through groups. The admitted subset
  // has no transforms, clipping elements, gradients or group compositing.
  const stack=[{fill:"currentColor",stroke:"none","stroke-width":"1","stroke-linecap":"butt","stroke-linejoin":"miter","fill-rule":"nonzero","fill-opacity":"1","stroke-opacity":"1"}];
  const paths=[];
  for(const token of body.matchAll(/<\/g>|<(g|path)((?: [a-z-]+="[^"]*")*)(\/?)>/g)){
    if(token[0]==="</g>"){stack.pop();continue;}
    const [,tag,raw]=token,a=attrs(raw),merged={...stack.at(-1),...a};
    if(tag==="g"){stack.push(merged);continue;}
    assert.match(merged.d,/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +\-Ee]+$/,"Unsupported path syntax");
    const fields={
      pathData:merged.d,fillColor:paint(merged.fill),fillAlpha:merged["fill-opacity"],
      fillType:merged["fill-rule"]==="evenodd"?"evenOdd":"nonZero",
      strokeColor:paint(merged.stroke),strokeAlpha:merged["stroke-opacity"],
      strokeWidth:merged["stroke-width"],strokeLineCap:merged["stroke-linecap"],
      strokeLineJoin:merged["stroke-linejoin"],strokeMiterLimit:"4"
    };
    paths.push("  <path "+Object.entries(fields).map(([key,value])=>'android:'+key+'="'+value+'"').join(" ")+" />");
  }
  assert.equal(stack.length,1);assert.ok(paths.length);
  return '<?xml version="1.0" encoding="utf-8"?>\n<!-- Keyline Icons, MIT. See keyline-license.txt. -->\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">\n'+paths.join("\n")+"\n</vector>\n";
}
export function buildNativePack(options){
  const {sprite,license,manifest}=buildKeylinePack(options);
  const files={},names={};
  for(const line of sprite.split("\n")){
    const match=line.match(/^<symbol id="keyline-([a-z0-9-]+)" viewBox="0 0 24 24">(.+)<\/symbol>$/);
    if(!match)continue;
    const [,name,body]=match;
    const resource="gc_keyline_"+manifest.variant.replaceAll("-","_")+"_"+name.replaceAll("-","_");
    assert.match(resource,/^[a-z][a-z0-9_]*$/);assert.ok(!Object.hasOwn(files,resource+".xml"));
    names[name]=resource;files[resource+".xml"]=vectorDrawable(body);
  }
  assert.equal(Object.keys(files).length,manifest.count);
  return {files,license,manifest:{...manifest,format:"android-vector-drawable",resourceNames:names,resourceSha256:Object.fromEntries(Object.entries(files).map(([name,xml])=>[name,sha(xml)]))}};
}
export function writeNativePack(directory,options){
  if(typeof directory!=="string"||!directory.trim())throw new TypeError("Output directory required");
  const {files,license,manifest}=buildNativePack(options);
  const target=resolve(directory);mkdirSync(target);
  const drawable=join(target,"drawable");mkdirSync(drawable);
  for(const [name,xml] of Object.entries(files))writeFileSync(join(drawable,name),xml,{flag:"wx"});
  writeFileSync(join(target,"keyline-license.txt"),license,{flag:"wx"});
  writeFileSync(join(target,"keyline-native-pack.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
  return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    if(process.argv.length===3&&process.argv[2]==="--help")console.log("node scripts/export-keyline-native.mjs [--pack finance,photos,video,ai,settings-security,workspace] [--names glyph,glyph] [--variant rounded-stroke] --out NEW_DIRECTORY");
    else {const {out,...options}=parseArguments(process.argv.slice(2));const m=writeNativePack(out,options);console.log(JSON.stringify({format:m.format,variant:m.variant,glyphs:m.count}));}
  }catch(error){console.error("Keyline native export: "+error.message);process.exitCode=1;}
}
