// Local reference: no uploads, remote requests, persistence or asset changes.
import { openDialog, closeDialog } from "../src/elements.js";
const gallery = [...document.querySelectorAll("#media-gallery button")];
const dialog = document.querySelector("#media-viewer");
const image = document.querySelector("#media-image");
const appearance = document.querySelector("#appearance");
const prev = document.querySelector("#media-prev");
const next = document.querySelector("#media-next");
let index = 0, reveal = null;
const preferences = [matchMedia("(prefers-reduced-motion: reduce)"),matchMedia("(forced-colors: active)")];
const cancelMotion = () => { reveal?.cancel(); reveal = null; };
for (const preference of preferences) preference.addEventListener("change",cancelMotion);
appearance.addEventListener("change",()=>{
  if (["light","dark"].includes(appearance.value)) document.documentElement.dataset.gcTheme=appearance.value;
});
function selectMedia(value,{animate=false}={}) {
  if (!Number.isInteger(value) || value<0 || value>=gallery.length) return;
  cancelMotion();
  index=value;
  const item=gallery[index], thumb=item.querySelector("img");
  const title=item.querySelector("span").textContent;
  image.src=thumb.src;
  image.alt=title;
  image.dataset.gcMatte=thumb.dataset.gcMatte;
  document.querySelector("#media-title").textContent=title;
  document.querySelector("#media-description").textContent=item.dataset.description;
  document.querySelector("#media-position").textContent=`${index+1} of ${gallery.length}`;
  prev.setAttribute("aria-disabled",String(index===0));
  next.setAttribute("aria-disabled",String(index===gallery.length-1));
  if (animate && !preferences.some(p=>p.matches) && typeof image.animate==="function") {
    const style=getComputedStyle(image), duration=parseFloat(style.getPropertyValue("--gc-motion-base"));
    if(duration>0) reveal=image.animate([{opacity:.92},{opacity:1}],{duration,easing:style.getPropertyValue("--gc-ease").trim()});
  }
}
for(const [i,item] of gallery.entries())item.addEventListener("click",()=>{
  selectMedia(i);openDialog(dialog,item);
});
prev.addEventListener("click",()=>selectMedia(index-1,{animate:true}));
next.addEventListener("click",()=>selectMedia(index+1,{animate:true}));
document.querySelector("#media-close").addEventListener("click",()=>closeDialog(dialog));
dialog.addEventListener("close",cancelMotion);
dialog.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.shiftKey||event.altKey||event.ctrlKey||event.metaKey)return;
  const rtl=getComputedStyle(dialog).direction==="rtl";
  let destination;
  if(event.key==="ArrowRight")destination=index+(rtl?-1:1);
  else if(event.key==="ArrowLeft")destination=index+(rtl?1:-1);
  else if(event.key==="Home")destination=0;
  else if(event.key==="End")destination=gallery.length-1;
  else return;
  event.preventDefault();if(destination!==index)selectMedia(destination,{animate:true});
});
