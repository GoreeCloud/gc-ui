import assert from "node:assert/strict";
/** Writing, search, pinning and phone navigation in the sample Notes workspace. */
export async function verifyNotesWorkspace({browser,base}){
 const url=base+"/lab/notes-workspace.html",ev=s=>browser.evaluate(s);
 for(const width of [320,390,768,1440])for(const theme of ["light","dark"]){
  await browser.setViewport(width,900);await browser.navigate(url);
  assert.equal(await ev("(async()=>{for(let i=0;i<60&&!document.querySelector('#nw-list button');i++)await new Promise(r=>setTimeout(r,50));return document.querySelectorAll('#nw-list button').length})()"),4);
  const s=JSON.parse(await ev(`(()=>{
   const $=id=>document.getElementById("nw-"+id),list=$("list"),fire=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));
   const shown=q=>getComputedStyle(document.querySelector(q)).display!=="none",small=innerWidth<=760,out={};
   $("theme").value="${theme}";fire($("theme"),"change");out.theme=document.documentElement.dataset.gcTheme;
   out.start=small?shown(".nw-library")&&!shown(".nw-editor"):shown(".nw-library")&&shown(".nw-editor");
   $("search").value="garden";fire($("search"),"input");out.found=list.children.length===1&&$("count").textContent==="1 note";
   list.querySelector("button").click();out.opened=$("note-title").value==="Garden observations"&&shown(".nw-editor");
   out.phone=!small||(!shown(".nw-library")&&document.activeElement===$("note-title"));
   $("body").value="three local words";fire($("body"),"input");out.words=$("words").textContent==="3 words";
   if(small){$("back").click();out.back=document.activeElement.dataset.note==="3"&&shown(".nw-library");}else out.back=true;
   $("new").click();$("note-title").value="<b>Literal note</b>";fire($("note-title"),"input");$("pin").click();
   out.literal=list.querySelector("strong").textContent==="<b>Literal note</b>"&&!list.querySelector("strong").children.length;
   out.pinned=$("pin").textContent==="Unpin"&&list.children.length===5;
   document.querySelector('[data-filter="pinned"]').click();out.filter=list.children.length===2;document.querySelector('[data-filter="all"]').click();
   $("search").value="no match xyz";fire($("search"),"input");out.empty=!$("empty").hidden;$("search").value="";fire($("search"),"input");
   const t=$("note-title");t.value="A long note title that should wrap across several lines on a small writing page";fire(t,"input");out.wraps=t.scrollHeight<=t.clientHeight+1;
   t.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));out.enter=document.activeElement===$("body");
   out.targets=[...document.querySelectorAll(".nw-app button")].filter(b=>b.getBoundingClientRect().width).every(b=>b.getBoundingClientRect().height>=44);
   out.fits=document.documentElement.scrollWidth<=innerWidth+1;return JSON.stringify(out);
  })()`));
  assert.ok(Object.values(s).every(v=>v===true||v===theme),width+" "+theme+" "+JSON.stringify(s));
 }
 console.log("Notes workspace: 8 layout and appearance cases, search, writing, pinning and phone navigation passed");
}
