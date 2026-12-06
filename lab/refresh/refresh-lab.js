import { initContentRefresh } from "./content-refresh.js";
const el = id => document.getElementById(id);
const status=el("status"), progress=el("progress"), region=el("region");
let version=0;
function render(value) {
  version=value;
  const rows=Array.from({length:20},(_,i)=> {
    const row=document.createElement("li");
    row.textContent="Example file "+(i+1)+(i===0?" · revision "+value:"");
    return row;
  });
  el("files").replaceChildren(...rows);
}
render(0);
const observer=new MutationObserver(()=>{progress.hidden=status.dataset.gcRefreshState!=="refreshing";});
observer.observe(status,{attributes:true,attributeFilter:["data-gc-refresh-state"]});
const controller=initContentRefresh({region,button:el("refresh"),status,touch:true,
  load:({signal})=>new Promise(resolve=>{
    const state=el("outcome").value;
    const timer=setTimeout(()=>resolve(state==="updated"?{state,value:version+1}:{state}),250);
    signal.addEventListener("abort",()=>{clearTimeout(timer);resolve({state:"error"});},{once:true});
  }),commit:render});
window.addEventListener("pagehide",e=>{if(!e.persisted){observer.disconnect();controller.dispose();}});
