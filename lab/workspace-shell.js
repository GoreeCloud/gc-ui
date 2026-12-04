// Lab navigation only; links open independent, session-local workspaces.
const dialog=document.querySelector("#workspace-switcher");
const trigger=document.querySelector("#workspace-open");
const dismiss=document.querySelector("#workspace-close");
if(dialog&&trigger&&dismiss&&typeof dialog.showModal==="function"){
  trigger.hidden=false;
  trigger.addEventListener("click",()=>{
    if(dialog.open)return;
    dialog.showModal();
    trigger.setAttribute("aria-expanded","true");
    dialog.querySelector('[aria-current="page"]')?.focus();
  });
  dismiss.addEventListener("click",()=>dialog.close());
  dialog.querySelector('[aria-current="page"]')?.addEventListener("click",event=>{
    event.preventDefault();dialog.close();
  });
  dialog.addEventListener("close",()=>{
    trigger.setAttribute("aria-expanded","false");
    trigger.focus({preventScroll:true});
  });
}
