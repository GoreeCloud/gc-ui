// Lab navigation only. No storage, sync, or native-window lifecycle claims.
export function markWorkspaceChanged(){
  document.documentElement.dataset.workspaceChanged="true";
}
const dialog=document.querySelector("#workspace-switcher");
const trigger=document.querySelector("#workspace-open");
const dismiss=document.querySelector("#workspace-close");
if(dialog&&trigger&&dismiss&&typeof dialog.showModal==="function"){
  const search=dialog.querySelector("#workspace-search");
  const browse=dialog.querySelector("#workspace-browse");
  const confirmation=dialog.querySelector("#workspace-confirm");
  const links=[...dialog.querySelectorAll("nav a")];
  const command=dialog.querySelector("#workspace-command");
  const current=dialog.querySelector('[aria-current="page"]');
  const status=dialog.querySelector("#workspace-results");
  const heading=dialog.querySelector("#workspace-title");
  let returnFocus=trigger,afterClose=null,pending=null;
  function filter(){
    const q=search.value.trim().toLocaleLowerCase();
    for(const item of [...links,command])item.hidden=!item.textContent.toLocaleLowerCase().includes(q);
    const nav=dialog.querySelector(".workspace-destinations");
    nav.hidden=links.every(link=>link.hidden);
    dialog.querySelector("#workspace-applications-label").hidden=nav.hidden;
    dialog.querySelector("#workspace-context-label").hidden=command.hidden;
    const count=[...links,command].filter(item=>!item.hidden).length;
    status.textContent=q?(count?count+" result"+(count===1?"":"s"):"No matching destinations or commands."):"";
  }
  function reset(){
    pending=null;search.value="";browse.hidden=false;confirmation.hidden=true;
    heading.textContent="Workspaces";dialog.setAttribute("aria-describedby","workspace-notice");filter();
  }
  function open({searchFocus=false,from=document.activeElement}={}){
    if(dialog.open||document.querySelector("dialog[open]"))return false;
    returnFocus=from instanceof HTMLElement&&from!==document.body?from:trigger;
    afterClose=null;reset();dialog.showModal();trigger.setAttribute("aria-expanded","true");
    (searchFocus?search:current||search).focus();return true;
  }
  function requestLeave(url,label){
    pending=url;
    browse.hidden=true;confirmation.hidden=false;
    heading.textContent="Leave this workspace?";dialog.setAttribute("aria-describedby","workspace-leave-description");
    dialog.querySelector("#workspace-leave-description").textContent="Opening "+label+" will discard the changes made during this visit.";
    dialog.querySelector("#workspace-stay").focus();
  }
  function handleLink(event,link){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(link===current){event.preventDefault();dialog.close();return;}
    if(document.documentElement.dataset.workspaceChanged!=="true")return;
    event.preventDefault();
    if(!dialog.open&&!open({from:link}))return;
    requestLeave(link.href,link===document.querySelector(".workspace-home")?"Studio":link.querySelector("strong").textContent);
  }
  trigger.hidden=false;
  trigger.addEventListener("click",()=>open({from:trigger}));
  dismiss.addEventListener("click",()=>dialog.close());
  for(const link of [...links,document.querySelector(".workspace-home")])link.addEventListener("click",event=>handleLink(event,link));
  dialog.querySelector("#workspace-stay").addEventListener("click",()=>dialog.close());
  dialog.querySelector("#workspace-leave").addEventListener("click",()=>{
    if(pending)location.assign(pending);
  });
  search.addEventListener("input",filter);
  search.addEventListener("keydown",event=>{
    if(event.isComposing)return;
    const visible=[...links,command].filter(item=>!item.hidden);
    if(event.key==="ArrowDown"&&visible.length){event.preventDefault();visible[0].focus();}
    if(event.key==="Enter"&&visible.length===1){event.preventDefault();visible[0].click();}
  });
  command.addEventListener("click",()=>{
    const target=document.getElementById(command.dataset.target);
    if(!target||target.disabled)return;
    afterClose=()=>{
      // Returning from a compact note editor is necessary before searching.
      if(command.dataset.target==="note-search"&&document.body.dataset.noteView==="editor")document.querySelector("#return-notes").click();
      if(command.dataset.action==="click")target.click();
      else target.focus();
    };
    dialog.close();
  });
  dialog.addEventListener("close",()=>{
    trigger.setAttribute("aria-expanded","false");
    const action=afterClose;afterClose=null;reset();
    if(action)action();else if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  });
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||event.repeat||!(event.ctrlKey||event.metaKey)||event.altKey||event.key.toLowerCase()!=="k")return;
    if(dialog.open){if(!browse.hidden){event.preventDefault();search.focus();}return;}
    if(open({searchFocus:true}))event.preventDefault();
  });
}
