import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id),audio=$("audio");
const tracks=[{id:"dawn",title:"First light"},{id:"orbit",title:"Slow orbit"},{id:"dusk",title:"After dusk"}];let current=0,session=0;
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
function select(index,play=false){
 current=(index+tracks.length)%tracks.length;const track=tracks[current],attempt=++session;
 $("seek").disabled=true;$("seek").value=0;$("elapsed").textContent="0:00";audio.src="./media/"+track.id+".mp3";$("now-playing-title").textContent=track.title;
 for(const b of $("track-list").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.track)===current));
 $("audio-status").textContent="Ready to play.";
 if(play)audio.play().catch(()=>{if(attempt===session)$("audio-status").textContent="Playback unavailable. Use the audio controls to retry.";});
}
$("track-list").replaceChildren(...tracks.map((t,i)=>{const li=document.createElement("li"),b=document.createElement("button"),num=document.createElement("span"),name=document.createElement("strong"),duration=document.createElement("span");b.type="button";b.dataset.track=i;b.className="track-row";num.textContent=String(i+1).padStart(2,"0");name.textContent=t.title;duration.textContent="0:12";b.append(num,name,duration);li.append(b);return li;}));
$("track-list").addEventListener("click",e=>{const b=e.target.closest("button[data-track]");if(b)select(Number(b.dataset.track),true);});
$("track-prev").addEventListener("click",()=>select(current-1,!audio.paused));$("track-next").addEventListener("click",()=>select(current+1,!audio.paused));
audio.addEventListener("ended",()=>{if(current<tracks.length-1)select(current+1,true);else $("audio-status").textContent="End of track list.";});
audio.addEventListener("error",()=>$("audio-status").textContent="Audio could not load. Choose another track.");audio.addEventListener("playing",()=>$("audio-status").textContent="Playing");audio.addEventListener("pause",()=>{if(!audio.ended)$("audio-status").textContent="Paused";});select(0);

// Native media element remains the single playback authority.
const seek=$("seek"),volume=$("volume"),play=$("track-play");
const stamp=n=>Math.floor(Math.max(0,n)/60)+":"+String(Math.floor(Math.max(0,n)%60)).padStart(2,"0");
function syncTransport(){
 const ready=Number.isFinite(audio.duration)&&audio.duration>0;
 seek.disabled=!ready;seek.max=ready?audio.duration:12;
 seek.value=ready?audio.currentTime:0;
 $("elapsed").textContent=stamp(audio.currentTime||0);
 $("duration").textContent=stamp(ready?audio.duration:12);
 seek.setAttribute("aria-valuetext",stamp(audio.currentTime||0)+" of "+$("duration").textContent);
 play.textContent=audio.paused?"Play":"Pause";
 volume.value=audio.volume;
}
play.addEventListener("click",()=>{
 if(!audio.paused){audio.pause();syncTransport();return;}
 const attempt=session;
 audio.play().catch(()=>{if(attempt===session)$("audio-status").textContent="Playback unavailable. Choose Play to retry.";});
});
seek.addEventListener("input",()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value);});
volume.addEventListener("input",()=>{audio.volume=Number(volume.value);syncTransport();});
for(const name of ["loadedmetadata","durationchange","seeked","timeupdate","play","pause","ended","volumechange","emptied","error"])audio.addEventListener(name,syncTransport);
$("music-solid").addEventListener("change",e=>{
 const reduced=e.target.checked;
 document.documentElement.dataset.gcTransparency=reduced?"reduce":"auto";
 // The transport must also withdraw its explicit translucent opt-in.
 document.querySelector(".music-transport").dataset.gcTranslucent=String(!reduced);
});
$("music-controls").hidden=false;audio.hidden=true;audio.controls=false;syncTransport();
