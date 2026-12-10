import { readFileSync } from "node:fs";
import { contrastRatio } from "../src/theme.js";
const HEX = /^#[0-9a-f]{6}$/i;
const channels = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
function lab(hex) {
  const [r,g,b] = channels(hex).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
const distance = (a,b) => Math.hypot(...lab(a).map((x,i)=>x-lab(b)[i]));
export function auditProductColors(registry) {
  if (registry?.schemaVersion !== 1 || !Array.isArray(registry.products)) throw new TypeError("Invalid product color registry");
  const errors=[], pending=[], rows=[], ids=new Set();
  for (const product of registry.products) {
    if (!product || typeof product.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id) || ids.has(product.id)) { errors.push("Invalid or duplicate product ID"); continue; }
    const {id,status,palette,source}=product; ids.add(id);
    if (typeof source !== "string" || !source.startsWith("https://github.com/GoreeCloud/")) errors.push(id+": missing source provenance");
    if (!["candidate","assigned","review-required"].includes(status)) { errors.push(id+": invalid status"); continue; }
    if (status !== "assigned") pending.push(id);
    if (status === "review-required") {
      if (palette != null) errors.push(id+": unreviewed row must not carry a usable palette");
      continue;
    }
    if (status==="assigned" && (typeof product.approvalReference!=="string" || !product.approvalReference.trim())) errors.push(id+": missing palette approval reference");
    for (const mode of ["light","dark"]) {
      const p=palette?.[mode], label=id+"/"+mode;
      if (!p || ![p.primary,p.onPrimary,p.surface].every(v=>typeof v==="string"&&HEX.test(v))) { errors.push(label+": incomplete opaque palette"); continue; }
      const [,a,b]=lab(p.primary);
      if (Math.hypot(a,b)<.035) errors.push(label+": monochrome or near-neutral primary");
      if (contrastRatio(p.primary,p.onPrimary)<4.5 || contrastRatio(p.primary,p.surface)<4.5) errors.push(label+": primary text/foreground contrast below 4.5:1");
      for (const other of rows.filter(x=>x.mode===mode)) {
        if(distance(p.primary,other.primary)<.07) errors.push(label+": primary too similar to "+other.id+"/"+mode);
      }
      rows.push({id,mode,primary:p.primary});
    }
  }
  return {errors,pending,checked:rows.length};
}
export function requireAssignedProduct(registry,id) {
  const result=auditProductColors(registry);
  if(result.errors.length) throw new Error(result.errors.join("; "));
  const row=registry.products.find(p=>p.id===id);
  if(!row || row.status!=="assigned") throw new Error("Unassigned product palette: "+id);
  return row.palette;
}
export const productColorRegistry=JSON.parse(readFileSync(new URL("../registry/product-color-identities.v1.json",import.meta.url),"utf8"));
