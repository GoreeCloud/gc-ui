const $=id=>document.getElementById(id);
const labels={"source-pass":"Source subset passed","review-required":"Review required","not-found":"App icon not found"};
const roleNames={"app-icon":"App icon","symbol":"Symbol","logo-light":"Light logo","logo-dark":"Dark logo","monochrome":"Monochrome","favicon-svg":"SVG favicon"};
let data=null, selected=null, previewUrl=null, generation=0;
function clearPreview(){
 generation++;
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=null;$("art").removeAttribute("src");$("preview").hidden=true;$("verify").textContent="No file verified.";
}
function sourceUrl(path,type="blob"){return "https://github.com/GoreeCloud/brand-assets/"+type+"/"+data.revision+"/"+path;}
function renderDetail(product){
 clearPreview();selected=product;
 $("detail-title").textContent=product?.id??"Select a product";
 $("detail-status").textContent=product?labels[product.appIconStatus]+" · Visual review outstanding":"";
 $("source-link").hidden=!product;
 $("jump-inspector").hidden=!product;
 if(product)$("source-link").href=sourceUrl(product.path,"tree");
 const list=$("asset-list");list.replaceChildren();
 $("asset").replaceChildren();
 for(const asset of product?.assets??[]){
  const row=document.createElement("div");row.className="asset-row";
  const title=document.createElement("strong");title.textContent=roleNames[asset.role]+" · "+asset.path.split("/").pop();
  const info=document.createElement("p");info.textContent=labels[asset.sourceStatus]+" · "+asset.findingsCount+" findings";
  const link=document.createElement("a");link.href=sourceUrl(asset.path);link.target="_blank";link.rel="noopener noreferrer";link.textContent="Exact source";
  row.append(title,info,link);list.append(row);
  const opt=document.createElement("option");opt.value=asset.path;opt.textContent=roleNames[asset.role]+" — "+asset.path.split("/").pop();$("asset").append(opt);
 }
 $("preview-section").hidden=!product?.assets.length;
 if(product&&!product.assets.length)list.textContent="No recognized core SVG filenames found.";
}
function render(){
 if(!data)return;
 const query=$("search").value.trim().toLowerCase(), filter=$("filter").value;
 const rows=data.products.filter(p=>p.id.includes(query)&&(filter==="all"||p.appIconStatus===filter));
 if(!rows.includes(selected))renderDetail(rows[0]??null);
 const list=$("products");list.replaceChildren();
 for(const product of rows){
  const li=document.createElement("li"),btn=document.createElement("button");btn.type="button";btn.className="product";btn.dataset.product=product.id;btn.setAttribute("aria-pressed",String(product===selected));
  const name=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small"),state=document.createElement("span");
  title.textContent=product.id;sub.textContent=product.assets.length+" recognized SVGs";name.append(title,sub);state.className="state";state.textContent=labels[product.appIconStatus];btn.append(name,state);
  btn.addEventListener("click",()=>{renderDetail(product);for(const b of list.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b===btn));});
  li.append(btn);list.append(li);
 }
 $("results").textContent=rows.length+" of "+data.products.length+" products"+(rows.length?"":" · No matching products");
}
for(const [link,target] of [["jump-inspector","detail-title"],["back-inventory","inventory-title"]])$(link).addEventListener("click",e=>{e.preventDefault();$(target).focus();$(target).scrollIntoView({block:"start"});});
$("search").addEventListener("input",render);$("filter").addEventListener("change",render);
$("theme").addEventListener("change",()=>{document.documentElement.dataset.gcTheme=$("theme").value;});
$("asset").addEventListener("change",clearPreview);
$("file").addEventListener("change",async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 clearPreview();const token=generation, asset=selected?.assets.find(a=>a.path===$("asset").value);
 try{
  if(!asset||file.size!==asset.bytes||file.size>1024*1024)throw Error("File does not match the inventoried byte count.");
  const bytes=await file.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!==asset.sha256)throw Error("SHA-256 does not match the pinned asset.");
  if(token!==generation)return;
  const url=URL.createObjectURL(new Blob([bytes],{type:"image/svg+xml"}));
  try{const probe=new Image();probe.src=url;await probe.decode();if(token!==generation){URL.revokeObjectURL(url);return;}previewUrl=url;$("art").src=url;$("preview").hidden=false;$("verify").textContent="Exact SHA-256 match · "+hash;}
  catch(err){URL.revokeObjectURL(url);throw err;}
 }catch(err){if(token===generation)$("verify").textContent="Not verified: "+err.message;}
});
async function load(){
 try{
  const response=await fetch("./identity-atlas-snapshot.json");if(!response.ok)throw Error("Snapshot unavailable");
  const snapshot=await response.json();
  if(snapshot.schemaVersion!==1||snapshot.repository!=="GoreeCloud/brand-assets"||!/^[a-f0-9]{40}$/.test(snapshot.revision)||!Array.isArray(snapshot.products))throw Error("Invalid snapshot");
  if(!snapshot.products.every(p=>/^[a-z0-9][a-z0-9-]*$/.test(p.id)&&p.path==="products/"+p.id&&Object.hasOwn(labels,p.appIconStatus)&&Array.isArray(p.assets)&&p.assets.every(a=>a.path.startsWith(p.path+"/")&&/^[a-z0-9-]+\.svg$/.test(a.path.slice(p.path.length+1))&&/^[a-f0-9]{64}$/.test(a.sha256)&&Number.isSafeInteger(a.bytes)&&a.bytes>0&&Object.hasOwn(roleNames,a.role)&&Object.hasOwn(labels,a.sourceStatus))))throw Error("Invalid product or asset record");
  data=snapshot;$("revision").textContent="Brand-assets revision "+data.revision.slice(0,12)+" · Pinned inventory";
  $("count").textContent=data.products.length;
  for(const [id,status] of [["passed","source-pass"],["flagged","review-required"],["missing","not-found"]])$(id).textContent=data.products.filter(p=>p.appIconStatus===status).length;
  render();
 }catch(err){$("revision").textContent="Inventory not available: "+err.message;}
}
void load();
