import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const root = new URL("../packages/keyline/assets/", import.meta.url);
const variants = Object.freeze({
  "rounded-stroke": "", "rounded-two-tone": "-two-tone",
  "rounded-duotone": "-duotone", "rounded-fill": "-fill",
  "sharp-stroke": "-sharp", "sharp-two-tone": "-sharp-two-tone",
  "sharp-duotone": "-sharp-duotone", "sharp-fill": "-sharp-fill"
});
const source = { package: "@iconify-json/keyline-icons", version: "1.2.27",
  integrity: "sha512-sD9mpGIsfFqwhAOmERjfn+1HkMYk8X/N1X/67VOzPadkBaynDeFXUPRb+Tj9EjPEtZUgvKwN3fPfyHpQyNXcbA==",
  upstream: "https://github.com/keyline-icons/keyline-icons", license: "MIT" };
const sha = text => createHash("sha256").update(text).digest("hex");
const filename = variant => "keyline-"+variant+".svg";
const read = name => readFileSync(new URL(name,root),"utf8");
const write = (name,text) => writeFileSync(new URL(name,root),text,"utf8");
const safeName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowed = {
  d: /^[Mm][0-9A-Za-z., +\-]+$/,
  fill: /^(none|currentColor)$/, stroke: /^(none|currentColor)$/,
  "stroke-linecap": /^round$/, "stroke-linejoin": /^(round|miter)$/,
  "stroke-width": /^2$/, "fill-opacity": /^\.4$/, "stroke-opacity": /^\.4$/,
  "fill-rule": /^evenodd$/, "clip-rule": /^evenodd$/
};
// Strict static subset: only path and group nodes, no links, IDs, styles or events.
export function validateBody(body) {
  assert.equal(typeof body,"string");
  assert.ok(body.length>0 && body.length<100000,"Invalid glyph length");
  let rest=body, depth=0, paths=0;
  while(rest.length) {
    if(rest.startsWith("</g>")) {
      assert.ok(depth>0,"Unbalanced group"); depth--; rest=rest.slice(4); continue;
    }
    const token=rest.match(/^<(g|path)((?: [a-z-]+="[^"]*")*)(\/?)>/);
    assert.ok(token,"Unexpected SVG element or attribute syntax");
    const [,tag,attrs,self]=token;
    const seen=new Set();
    for(const [,key,val] of attrs.matchAll(/ ([a-z-]+)="([^"]*)"/g)){
      assert.ok(Object.hasOwn(allowed,key) && allowed[key].test(val) && !seen.has(key),"Unsafe SVG attribute "+key);
      seen.add(key);
    }
    if(tag==="path"){assert.ok(self && seen.has("d"),"Invalid path");paths++;}
    else {assert.ok(!self && !seen.has("d"),"Invalid group");depth++;}
    rest=rest.slice(token[0].length);
  }
  assert.ok(depth===0 && paths>0,"Empty or unbalanced glyph");
}
const header = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Keyline Icons, MIT; see keyline-license.txt. Generated, do not edit. -->\n<svg xmlns="http://www.w3.org/2000/svg">\n';
const footer = "</svg>\n";
const symbol = (name,body) => '<symbol id="keyline-'+name+'" viewBox="0 0 24 24">'+body+'</symbol>\n';
const licenseCheck = () => {
  const license=read("keyline-license.txt");
  assert.match(license,/MIT License/); assert.match(license,/Copyright \(c\) 2026 Keyline Icons/);
  return sha(license);
};
/** Builds every icon file in memory from the upstream icon data. Writes nothing. */
export function buildKeyline(data){
  assert.equal(data.prefix,"keyline-icons");assert.equal(data.width,24);assert.equal(data.height,24);
  const icons=data.icons;
  const names=Object.keys(icons).filter(n=>Object.values(variants).every(s=>Object.hasOwn(icons,n+s)&&!icons[n+s].hidden)).sort();
  assert.equal(names.length,2429);
  const used=new Set(), files={};
  for(const [variant,suffix] of Object.entries(variants)){
    const text=header+names.map(n=>{
      assert.match(n,safeName);const key=n+suffix;
      assert.ok(!used.has(key));used.add(key);const body=icons[key].body;validateBody(body);
      return symbol(n,body);
    }).join("")+footer;
    files[variant]=text;
  }
  assert.equal(used.size, Object.values(icons).filter(v=>!v.hidden).length);
  return {names,files,variantCount:used.size};
}
export function generateKeyline(input){
  const {names,files,variantCount}=buildKeyline(JSON.parse(readFileSync(input,"utf8"))),assets={};
  for(const [variant,text] of Object.entries(files)){write(filename(variant),text);assets[variant]={file:filename(variant),sha256:sha(text)};}
  write("keyline-registry.json",JSON.stringify({schemaVersion:1,source,viewBox:"0 0 24 24",defaultVariant:"rounded-stroke",count:names.length,variantCount,licenseSha256:licenseCheck(),assets,names},null,2)+"\n");
}
export function checkKeyline(){
  const manifest=JSON.parse(read("keyline-registry.json"));
  assert.deepEqual(manifest.source,source);
  assert.equal(manifest.schemaVersion,1);assert.equal(manifest.viewBox,"0 0 24 24");
  assert.equal(manifest.defaultVariant,"rounded-stroke");assert.equal(manifest.count,2429);assert.equal(manifest.variantCount,19432);
  assert.equal(manifest.licenseSha256,licenseCheck());
  assert.equal(manifest.names.length,2429);assert.deepEqual([...new Set(manifest.names)].sort(),manifest.names);
  assert.deepEqual(Object.keys(manifest.assets),Object.keys(variants));
  for(const variant of Object.keys(variants)){
    const asset=manifest.assets[variant];assert.equal(asset.file,filename(variant));const text=read(asset.file);
    assert.equal(sha(text),asset.sha256);assert.ok(text.startsWith(header)&&text.endsWith(footer));
    const lines=text.slice(header.length,-footer.length).trimEnd().split("\n");
    assert.equal(lines.length,manifest.count);
    for(let j=0;j<lines.length;j++){
      const name=manifest.names[j];assert.match(name,safeName);
      const prefix='<symbol id="keyline-'+name+'" viewBox="0 0 24 24">';
      assert.ok(lines[j].startsWith(prefix)&&lines[j].endsWith("</symbol>"));
      validateBody(lines[j].slice(prefix.length,-9));
    }
  }
  console.log("Keyline: 2429 glyphs / 19432 variants verified");
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==="--write" && process.argv.length===4)generateKeyline(process.argv[3]);
  else if(process.argv[2]==="--check" && process.argv.length===3)checkKeyline();
  else throw new Error("Use --check or --write <verified upstream icons.json>");
}

