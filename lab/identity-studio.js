const $=id=>document.getElementById(id);
const refs={a:{name:"Approved GC UI symbol",url:"../assets/identity/symbol.svg",sha256:"78794bc48907ddd822b42d96cd0be0061bd1b1b4fe168384e5a3818afef50078"},b:{name:"Approved GC UI app icon",url:"../assets/identity/app-icon.svg",sha256:"a1bf6370761f247a56666c0d61ba615dce3e5789c6e7845c630caecf6d9de418"}};
const dimensions=[["purpose","Product purpose"],["distinctiveness","Distinctiveness"],["flat-craft","Flat craftsmanship"],["optical-geometry","Optical geometry"],["small-size-clarity","Small-size clarity"],["palette-appearance","Palette & appearance"],["typography-lockup","Typography & lockup"],["provenance-platform","Provenance & platform"]];
const sizes=[16,24,32,48,64];
const slots={a:null,b:null}, revisions={a:0,b:0};
const state=()=>({background:$("background").value,mask:$("mask").value,mode:$("mode").value,guides:$("grid").checked});
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
function status(message){$("status").textContent=message;}
function clearReview(){
  for(const [id] of dimensions)$("score-"+id).value="";
  $("notes").value="";
  updateReview();
}
function updateReview(){
  const chosen=slots[$("review-slot").value];
  const count=dimensions.filter(([id])=>$("score-"+id).value!=="").length;
  $("review-status").textContent=count+" of "+dimensions.length+" observations recorded · Not accepted";
  $("export").disabled=!chosen||!$("reviewer").value.trim();
}
function paintSlot(key,asset){
  const old=slots[key];
  if(old?.blob)URL.revokeObjectURL(old.url);
  slots[key]=asset;
  $("name-"+key).textContent=asset.name;
  $("image-"+key).src=asset.url;
  $("hash-"+key).textContent="SHA-256 "+asset.sha256;
  const strip=$("sizes-"+key);
  strip.replaceChildren(...sizes.map(size=>{
    const figure=document.createElement("div");figure.className="size-sample";
    const img=document.createElement("img");img.src=asset.url;img.width=size;img.height=size;img.alt="";
    const label=document.createElement("span");label.textContent=size+"px";figure.append(img,label);return figure;
  }));
  if($("review-slot").value===key)clearReview();
}
async function loadReference(key){
  const revision=++revisions[key],ref=refs[key];
  try {
    const response=await fetch(ref.url);
    if(!response.ok)throw Error("Reference unavailable");
    const bytes=await response.arrayBuffer();
    if(await digest(bytes)!==ref.sha256)throw Error("Reference fingerprint mismatch");
    if(revision===revisions[key])paintSlot(key,{...ref,source:"pinned-reference"});
  } catch(e){if(revision===revisions[key])status("Reference not loaded: "+e.message);}
}
async function loadFile(key,file){
  if(!file)return;
  const revision=++revisions[key];
  try {
    if(file.size===0||file.size>1024*1024)throw Error("Choose a nonempty SVG or PNG up to 1 MiB.");
    const bytes=await file.arrayBuffer();
    let mime;
    if(/\.png$/i.test(file.name)){
      const view=new DataView(bytes);
      if(bytes.byteLength<24||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(12)!==0x49484452)throw Error("Invalid PNG header.");
      if(!view.getUint32(16)||!view.getUint32(20)||view.getUint32(16)>4096||view.getUint32(20)>4096)throw Error("PNG dimensions must be 1–4096 pixels.");
      mime="image/png";
    }else if(/\.svg$/i.test(file.name)){
      const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
      if(/<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)/i.test(source))throw Error("DTD, entity and processing instructions are not admitted.");
      const root=new DOMParser().parseFromString(source,"image/svg+xml").documentElement;
      if(root.localName!=="svg"||root.namespaceURI!=="http://www.w3.org/2000/svg")throw Error("Invalid SVG document.");
      // Candidate SVGs are never inserted as DOM markup or executed. The browser's
      // image-only mode and this page's CSP constrain rendering; not a sanitizer.
      mime="image/svg+xml";
    }else throw Error("Choose an SVG or PNG file.");
    const sha256=await digest(bytes);
    const url=URL.createObjectURL(new Blob([bytes],{type:mime}));
    try{
      const probe=new Image();probe.src=url;await probe.decode();
      if(revision!==revisions[key]){URL.revokeObjectURL(url);return;}
      paintSlot(key,{name:file.name,url,sha256,source:"local-candidate",blob:true});
      status("Local comparison updated. Source preflight and professional visual acceptance remain separate.");
    }catch(e){URL.revokeObjectURL(url);throw e;}
  }catch(e){if(revision===revisions[key])status("File not loaded: "+e.message);}
}
for(const [id,label] of dimensions){
  const row=document.createElement("label");row.className="criterion";
  const name=document.createElement("span");name.textContent=label;
  const select=document.createElement("select");select.id="score-"+id;
  for(const [value,text] of [["","Unreviewed"],["0","0 · Fails"],["1","1 · Correct"],["2","2 · Meets"],["3","3 · Excellent"]]){
    const opt=document.createElement("option");opt.value=value;opt.textContent=text;select.append(opt);
  }
  select.addEventListener("change",updateReview);row.append(name,select);$("criteria").append(row);
}
for(const key of ["a","b"])$("file-"+key).addEventListener("change",e=>{const file=e.target.files[0];e.target.value="";void loadFile(key,file);});
for(const id of ["background","mask","mode","grid"])$(id).addEventListener("change",()=>{
  const s=state();Object.assign($("comparison").dataset,{background:s.background,mask:s.mask,mode:s.mode,guides:String(s.guides)});
});
$("theme").addEventListener("change",()=>{document.documentElement.dataset.gcTheme=$("theme").value;});
$("review-slot").addEventListener("change",clearReview);
$("reviewer").addEventListener("input",updateReview);
$("export").addEventListener("click",()=>{
  const key=$("review-slot").value,asset=slots[key];if(!asset||!$("reviewer").value.trim())return;
  const record={schemaVersion:1,kind:"identity-review-draft",disposition:"not-adequately-audited",visualAcceptance:"not-certified",asset:{name:asset.name,source:asset.source,sha256:asset.sha256},reviewer:$("reviewer").value.trim(),reviewDate:new Date().toISOString(),preview:state(),observations:dimensions.map(([id])=>({id,score:$("score-"+id).value===""?null:Number($("score-"+id).value)})),findings:$("notes").value};
  const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+"\n"],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="gc-identity-review-draft.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status("Draft review prepared for local download. No acceptance or publication.");
});
async function reset(){
  for(const key of ["a","b"]){
    revisions[key]++;
    if(slots[key]?.blob)URL.revokeObjectURL(slots[key].url);
    slots[key]=null;
    $("image-"+key).removeAttribute("src");$("sizes-"+key).replaceChildren();$("hash-"+key).textContent="";$("name-"+key).textContent="Loading reference…";
  }
  $("reviewer").value="";$("review-slot").value="a";clearReview();
  $("background").value="paper";$("mask").value="none";$("mode").value="original";$("grid").checked=true;$("grid").dispatchEvent(new Event("change"));
  status("Loading pinned reference assets…");
  await Promise.all(["a","b"].map(loadReference));
  if(slots.a?.source==="pinned-reference"&&slots.b?.source==="pinned-reference")status("Pinned references loaded. Existing approved artwork is unchanged; flat-style migration remains separate.");
}
$("reset").addEventListener("click",()=>void reset());void reset();
