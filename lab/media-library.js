// Original, deterministic low-amplitude PCM test tones. No external media.
const $=id=>document.getElementById(id);
const tracks=Object.freeze([
 {id:"dawn",title:"Morning air",collection:"ambient",seconds:8,hz:220},
 {id:"still",title:"Still water",collection:"ambient",seconds:10,hz:165},
 {id:"pulse",title:"Soft pulse",collection:"pulse",seconds:6,hz:330}
]);
const audio=$("ml-audio"),seek=$("ml-position"),play=$("ml-play");
let collection="all",selected=0,source=null,generation=0,pending=false,failed=false;
const current=()=>tracks[selected];
const time=n=>Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");
function wav(track){
 const rate=16000,count=rate*track.seconds,b=new ArrayBuffer(44+2*count),v=new DataView(b);
 const tag=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
 tag(0,"RIFF");v.setUint32(4,36+count*2,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,count*2,true);
 for(let i=0;i<count;i++){const t=i/rate,env=Math.min(1,t*5,(track.seconds-t)*5),mod=track.collection==="pulse"?0.55+0.45*Math.sin(2*Math.PI*2*t):0.8;v.setInt16(44+i*2,Math.round(32767*0.045*env*mod*Math.sin(2*Math.PI*track.hz*t)),true);}
 return new Blob([b],{type:"audio/wav"});
}
function renderLists(){
 const matches=tracks.filter(t=>(collection==="all"||t.collection===collection)&&t.title.toLowerCase().includes($("ml-search").value.trim().toLowerCase()));
 $("ml-count").textContent=matches.length+" of "+tracks.length+" samples";$("ml-empty").hidden=matches.length!==0;
 const row=t=>{const li=document.createElement("li"),b=document.createElement("button"),copy=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("span"),length=document.createElement("span");
 b.type="button";b.className="gc-button gc-button--quiet gc-compose-row-action";b.dataset.track=t.id;b.setAttribute("aria-pressed",String(t===current()));
 copy.className="ml-item-copy";title.textContent=t.title;meta.className="gc-support";meta.textContent=t.collection==="ambient"?"Ambient · synthetic":"Pulse · synthetic";copy.append(title,meta);length.className="ml-item-time gc-support";length.textContent=time(t.seconds);b.append(copy,length);li.append(b);return li;};
 const active=document.activeElement,container=active.closest?.("#ml-list,#ml-queue-list"),id=active.dataset?.track;
 $("ml-list").replaceChildren(...matches.map(row));$("ml-queue-list").replaceChildren(...tracks.map(row));
 if(container&&id){const replacement=container.querySelector('[data-track="'+id+'"]');(replacement||$("ml-search")).focus();}
}
function renderPlayer(){
 const t=current(),ready=audio.readyState>=1&&Number.isFinite(audio.duration)&&!failed;
 const elapsed=ready?Math.min(audio.currentTime,t.seconds):0;
 seek.disabled=!ready;seek.max=String(t.seconds);seek.value=String(elapsed);
 seek.setAttribute("aria-valuetext",time(elapsed)+" of "+time(t.seconds));$("ml-time").textContent=time(elapsed)+" / "+time(t.seconds);
 play.textContent=pending?"Cancel":audio.paused||audio.ended?"Play":"Pause";
 const status=failed?"Preview unavailable":pending?"Loading playback":audio.ended?"Ended — choose Next or Play":audio.paused?"Paused":"Playing synthetic preview";
 if($("ml-status").textContent!==status)$("ml-status").textContent=status;
 $("ml-prev").setAttribute("aria-disabled",String(selected===0));$("ml-next").setAttribute("aria-disabled",String(selected===tracks.length-1));
}
function load(index){
 if(index<0||index>=tracks.length)return;
 generation++;pending=false;failed=false;audio.pause();selected=index;
 const old=source;source=URL.createObjectURL(wav(current()));audio.src=source;audio.load();if(old)URL.revokeObjectURL(old);
 $("ml-now-title").textContent=current().title;$("ml-now-meta").textContent=(current().collection==="ambient"?"Ambient":"Pulse")+" · original test tone";
 $("ml-cover").className="ml-cover ml-"+current().collection;renderLists();renderPlayer();
}
async function toggle(){
 if(pending){generation++;pending=false;audio.pause();renderPlayer();return;}
 if(!audio.paused){audio.pause();renderPlayer();return;}
 const token=++generation;failed=false;pending=true;renderPlayer();
 try{if(audio.ended)audio.currentTime=0;await audio.play();}
 catch{if(token===generation)failed=true;}
 finally{if(token===generation){pending=false;renderPlayer();}}
}
for(const name of ["loadedmetadata","timeupdate","play","pause","ended","durationchange","seeked"])audio.addEventListener(name,renderPlayer);
audio.addEventListener("error",()=>{if(audio.error){failed=true;pending=false;renderPlayer();}});
play.addEventListener("click",toggle);
seek.addEventListener("input",()=>{if(!seek.disabled){audio.currentTime=Math.max(0,Math.min(current().seconds,Number(seek.value)));renderPlayer();}});
$("ml-prev").addEventListener("click",()=>{if(selected>0)load(selected-1);});$("ml-next").addEventListener("click",()=>{if(selected<tracks.length-1)load(selected+1);});
for(const container of [$("ml-list"),$("ml-queue-list")])container.addEventListener("click",e=>{const b=e.target.closest("button[data-track]");if(b){const index=tracks.findIndex(t=>t.id===b.dataset.track);if(index!==selected)load(index);}});
$("ml-collections").addEventListener("click",e=>{const b=e.target.closest("button[data-collection]");if(!b)return;collection=b.dataset.collection;for(const item of $("ml-collections").querySelectorAll("button"))item.setAttribute("aria-pressed",String(item===b));renderLists();});
$("ml-search").addEventListener("input",renderLists);
$("ml-theme").addEventListener("change",()=>{const v=$("ml-theme").value;if(["light","dark","auto"].includes(v))document.documentElement.dataset.gcTheme=v;});
window.addEventListener("pagehide",()=>{generation++;audio.pause();pending=false;},{capture:true});
load(0);
