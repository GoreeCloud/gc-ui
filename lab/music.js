import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id),audio=$("audio");
const tracks=[{id:"dawn",title:"First light"},{id:"orbit",title:"Slow orbit"},{id:"dusk",title:"After dusk"}];let current=0,session=0;
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
function select(index,play=false){
 current=(index+tracks.length)%tracks.length;const track=tracks[current],attempt=++session;
 audio.src="./media/"+track.id+".mp3";$("now-playing-title").textContent=track.title;
 for(const b of $("track-list").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.track)===current));
 $("audio-status").textContent="Selected: "+track.title;
 if(play)audio.play().catch(()=>{if(attempt===session)$("audio-status").textContent="Playback unavailable. Use the audio controls to retry.";});
}
$("track-list").replaceChildren(...tracks.map((t,i)=>{const li=document.createElement("li"),b=document.createElement("button"),num=document.createElement("span"),name=document.createElement("strong"),duration=document.createElement("span");b.type="button";b.dataset.track=i;b.className="track-row";num.textContent=String(i+1).padStart(2,"0");name.textContent=t.title;duration.textContent="0:12";b.append(num,name,duration);li.append(b);return li;}));
$("track-list").addEventListener("click",e=>{const b=e.target.closest("button[data-track]");if(b)select(Number(b.dataset.track),true);});
$("track-prev").addEventListener("click",()=>select(current-1,!audio.paused));$("track-next").addEventListener("click",()=>select(current+1,!audio.paused));
audio.addEventListener("ended",()=>{if(current<tracks.length-1)select(current+1,true);else $("audio-status").textContent="End of track list.";});
audio.addEventListener("error",()=>$("audio-status").textContent="Audio could not load. Choose another track.");audio.addEventListener("playing",()=>$("audio-status").textContent="Playing "+tracks[current].title);audio.addEventListener("pause",()=>{if(!audio.ended)$("audio-status").textContent="Paused: "+tracks[current].title;});select(0);
