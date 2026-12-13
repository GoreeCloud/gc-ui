// Source-only split geometry. Host owns content, navigation and persistence.
const MIN=30, MAX=55, DEFAULT=40;
export function splitRatio(value) {
  if(typeof value!=="number" || !Number.isFinite(value))throw new TypeError("Invalid split ratio");
  return Math.min(MAX,Math.max(MIN,Math.round(value)));
}
export function ratioFromPointer(x,left,width,rtl=false){
  if(![x,left,width].every(Number.isFinite)||width<=0)throw new TypeError("Invalid split geometry");
  const fraction=(x-left)/width;
  return splitRatio((rtl?1-fraction:fraction)*100);
}
export function initWorkspaceSplit({workspace,handle,reset,range,fallback,initialRatio=DEFAULT,onChange=()=>{}}){
  const doc=workspace.ownerDocument,view=doc.defaultView;
  let ratio=splitRatio(initialRatio),drag=null,disposed=false;
  const observer=new view.ResizeObserver(sync);
  const media=view.matchMedia("(max-width:48rem)");
  function wide(){return !media.matches && workspace.clientWidth>=720;}
  function release(){
    const id=drag?.id;drag=null;
    if(id!==undefined && handle.hasPointerCapture(id))handle.releasePointerCapture(id);
    workspace.removeAttribute("data-split-dragging");
  }
  function sync(){
    if(disposed)return;
    const enabled=wide();
    if(!enabled){
      const prior=ratio;
      if(drag)ratio=drag.ratio;
      release();
      if(prior!==ratio)onChange(ratio);
      if([handle,reset,range].includes(doc.activeElement))fallback.focus();
    }
    workspace.toggleAttribute("data-split-wide",enabled);
    handle.hidden=reset.hidden=range.parentElement.hidden=!enabled;
    workspace.style.setProperty("--cf-split",String(ratio));
    handle.setAttribute("aria-valuenow",String(ratio));
    handle.setAttribute("aria-valuetext",ratio+" percent browse width");
    range.value=String(ratio);
  }
  function set(value){if(!disposed){const prior=ratio;ratio=splitRatio(value);sync();if(prior!==ratio&&!drag)onChange(ratio);}}
  function key(e){
    if(!wide()||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
    const rtl=view.getComputedStyle(workspace).direction==="rtl";
    const delta=e.key==="ArrowRight"?(rtl?-5:5):e.key==="ArrowLeft"?(rtl?5:-5):0;
    if(delta)set(ratio+delta);
    else if(e.key==="Home")set(MIN);
    else if(e.key==="End")set(MAX);
    else return;
    e.preventDefault();
  }
  function down(e){
    if(!wide()||drag||e.button!==0||!e.isPrimary)return;
    drag={id:e.pointerId,start:e.clientX,ratio};
    handle.setPointerCapture(e.pointerId);
    workspace.setAttribute("data-split-dragging","");
    e.preventDefault();handle.focus();
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const rtl=view.getComputedStyle(workspace).direction==="rtl";
    const width=workspace.clientWidth-handle.offsetWidth;
    if(width>0)set(ratioFromPointer((rtl?100-drag.ratio:drag.ratio)*width/100+e.clientX-drag.start,0,width,rtl));
  }
  function end(e){if(drag?.id===e.pointerId){const start=drag.ratio;release();if(start!==ratio)onChange(ratio);}}
  function cancel(e){if(drag?.id===e.pointerId){const start=drag.ratio;release();set(start);}}
  const resetClick=()=>set(DEFAULT),rangeInput=()=>set(Number(range.value));
  const listeners=[[handle,"keydown",key],[handle,"pointerdown",down],[handle,"pointermove",move],[handle,"pointerup",end],[handle,"pointercancel",cancel],[handle,"lostpointercapture",end],[reset,"click",resetClick],[range,"input",rangeInput]];
  for(const [el,event,fn] of listeners)el.addEventListener(event,fn);
  media.addEventListener("change",sync);observer.observe(workspace);sync();
  return Object.freeze({getRatio:()=>drag?.ratio??ratio,dispose(){
    if(disposed)return;release();disposed=true;observer.disconnect();media.removeEventListener("change",sync);
    for(const [el,event,fn] of listeners)el.removeEventListener(event,fn);
    workspace.removeAttribute("data-split-wide");workspace.style.removeProperty("--cf-split");
    handle.hidden=reset.hidden=range.parentElement.hidden=true;
  }});
}
