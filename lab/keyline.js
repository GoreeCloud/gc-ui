const byId=id=>document.getElementById(id);
const ns="http://www.w3.org/2000/svg",pageSize=48;
const controls=["search","style","corners","size"].map(byId);
const grid=byId("glyphs"),status=byId("status"),prev=byId("prev"),next=byId("next");
let names=[], selected=null, page=0;
const variant=()=>byId("corners").value+"-"+byId("style").value;
const size=()=>Number(byId("size").value);
const href=name=>"../packages/keyline/assets/keyline-"+variant()+".svg#keyline-"+name;
function icon(name,pixels){
 const svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width",pixels);svg.setAttribute("height",pixels);svg.setAttribute("aria-hidden","true");
 use.setAttribute("href",href(name));svg.append(use);return svg;
}
function filterGlyphs(all,query){
 const terms=query.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
 return all.filter(n=>terms.every(t=>n.includes(t)));
}
function inspect(name){
 selected=name;byId("selected").textContent=name??"Select a glyph";byId("preview").replaceChildren();
 byId("actual-preview").replaceChildren();
 byId("actual-size").textContent=name?size()+"px actual size":"Actual size";
 const guidance=byId("size-guidance");
 const smallMuted=name&&size()<=20&&["two-tone","duotone"].includes(byId("style").value);
 guidance.hidden=!smallMuted;
 guidance.textContent=smallMuted?"Small muted details can be difficult to distinguish. Prefer rounded stroke for functional controls, retain an accessible name, and use a visible label where meaning is unclear.":"";

 byId("variant").textContent=name?variant()+" · "+size()+"px":"";
 byId("snippet").value=name?'<svg width="'+size()+'" height="'+size()+'" viewBox="0 0 24 24" aria-hidden="true">\n  <use href="/icons/keyline-'+variant()+'.svg#keyline-'+name+'"></use>\n</svg>':"";
 if(name){byId("preview").append(icon(name,64));byId("actual-preview").append(icon(name,size()));}
 byId("copy").disabled=!name;byId("copy-status").textContent="";
 for(const button of grid.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.name===name));
}
function render(){
 const hits=filterGlyphs(names,byId("search").value),pages=Math.max(1,Math.ceil(hits.length/pageSize));page=Math.min(Math.max(page,0),pages-1);
 const slice=hits.slice(page*pageSize,(page+1)*pageSize);
 grid.replaceChildren();
 for(const name of slice){
  const button=document.createElement("button"),label=document.createElement("span");button.type="button";button.className="glyph";button.dataset.name=name;button.setAttribute("aria-pressed","false");label.textContent=name;button.append(icon(name,size()),label);button.addEventListener("click",()=>{inspect(name);if(matchMedia("(max-width:720px)").matches)byId("selected").focus();});grid.append(button);
 }
 status.textContent=hits.length?hits.length.toLocaleString()+" glyphs · "+(page*pageSize+1)+"–"+(page*pageSize+slice.length):"No matching glyphs. Try a different search.";
 byId("page").textContent=(page+1)+" / "+pages;prev.disabled=page===0;next.disabled=page>=pages-1;
 inspect(selected&&slice.includes(selected)?selected:slice[0]??null);
}
for(const control of controls)control.addEventListener(control.id==="search"?"input":"change",()=>{if(control.id==="search")page=0;render();});
prev.addEventListener("click",()=>{page--;render();});next.addEventListener("click",()=>{page++;render();});
byId("reset").addEventListener("click",()=>{byId("search").value="";byId("style").value="stroke";byId("corners").value="rounded";byId("size").value="24";page=0;selected=null;render();byId("search").focus();});
byId("theme").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
byId("copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(byId("snippet").value);byId("copy-status").textContent="SVG reference copied.";}
 catch{byId("snippet").focus();byId("snippet").select();byId("copy-status").textContent="Markup selected. Copy it with your device’s copy command.";}
});
try{
 const response=await fetch("../packages/keyline/assets/keyline-registry.json");if(!response.ok)throw new Error("Registry unavailable");
 const manifest=await response.json();if(manifest.count!==2429||!Array.isArray(manifest.names)||manifest.names.length!==manifest.count||manifest.names.some(n=>typeof n!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n)))throw new Error("Invalid registry");
 names=manifest.names;render();
}catch{status.textContent="The local registry could not be loaded. Serve the repository using a local HTTP server.";prev.disabled=true;next.disabled=true;}
