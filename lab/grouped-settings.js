// Experimental settings composition; uses real host-owned panels, never fake controls.
// No persistence, network, permission changes or automatic form submission.
import {matchesCommand} from "../src/commands.js";
const fail=()=>{throw new TypeError("Invalid settings configuration");};
const text=(s,max=120)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
const id=s=>typeof s==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(s);
const exact=(o,keys)=>o&&typeof o==="object"&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(Object.getOwnPropertyDescriptor(o,k)||{},"value"));
export function createGroupedSettings(doc,{groups,prefix}){
  if(!doc||typeof doc.createElement!=="function"||typeof doc.getElementById!=="function"||!id(prefix)||!Array.isArray(groups)||!groups.length||groups.length>20)fail();
  const names=new Set(),panels=new Set();
  const claim=value=>{
    if(!id(value)||names.has(value)||doc.getElementById(prefix+"-"+value))fail();
    names.add(value);
  };
  let count=0;
  for(const group of groups){
    if(!exact(group,["id","label","entries"])||!text(group.label)||!Array.isArray(group.entries)||!group.entries.length||group.entries.length>40)fail();
    claim(group.id);
    for(const entry of group.entries){
      if(!exact(entry,["id","label","keywords","panel"])||!text(entry.label)||typeof entry.keywords!=="string"||
         (entry.keywords!==""&&!text(entry.keywords,500))||!entry.panel||entry.panel.nodeType!==1||
         entry.panel.ownerDocument!==doc||entry.panel.parentNode!==null||panels.has(entry.panel)||++count>100)fail();
      claim(entry.id);panels.add(entry.panel);
    }
  }
  const el=(tag,label,cls)=>{
    const node=doc.createElement(tag);
    if(label!==undefined)node.textContent=label;
    if(cls)node.className=cls;
    return node;
  };
  const root=el("section",undefined,"gc-settings");
  root.setAttribute("aria-label","Settings");
  root.append(el("h2","Settings","gc-section-title"));
  const label=el("label",undefined,"gc-field");
  label.append(el("span","Search settings","gc-label"));
  const input=el("input",undefined,"gc-input");
  input.type="search";input.maxLength=120;
  label.append(input);root.append(label);
  const status=el("p",undefined,"gc-support");
  status.setAttribute("role","status");
  root.append(status);
  const rows=[];
  for(const group of groups){
    const section=el("section",undefined,"gc-settings__group");
    section.id=prefix+"-"+group.id;
    section.setAttribute("aria-label",group.label);
    section.append(el("h3",group.label,"gc-heading"));
    const entries=[];
    for(const entry of group.entries){
      // Native disclosure: long panels stay closed until asked for.
      const article=el("details",undefined,"gc-settings__entry");
      article.id=prefix+"-"+entry.id;
      const summary=el("summary");
      summary.append(el("h4",entry.label,"gc-heading"));
      article.append(summary,entry.panel);
      section.append(article);
      entries.push({article,label:entry.label,keywords:entry.keywords,panel:entry.panel});
    }
    root.append(section);rows.push({section,label:group.label,entries});
  }
  let disposed=false;
  const show=(node,visible)=>{
    if(!visible&&doc.activeElement&&node.contains(doc.activeElement))input.focus();
    node.hidden=!visible;node.style.display=visible?"":"none";
  };
  const filter=()=>{
    if(disposed)return;
    const query=input.value.slice(0,120);
    let matches=0;
    for(const row of rows){
      let visible=0;
      for(const entry of row.entries){
        const match=matchesCommand(query,entry.label,row.label+" "+entry.keywords);
        show(entry.article,match);
        if(match)visible++;
      }
      show(row.section,visible>0);matches+=visible;
    }
    status.textContent=matches===0?"No matching settings.":matches+" of "+count+" settings shown.";
  };
  const preventSubmit=event=>{if(event.key==="Enter")event.preventDefault();};
  input.addEventListener("input",filter);
  input.addEventListener("keydown",preventSubmit);
  filter();
  return Object.freeze({element:root,dispose(){
    if(disposed)return;
    disposed=true;
    input.removeEventListener("input",filter);
    input.removeEventListener("keydown",preventSubmit);
    // Preserve panel values and host-owned handlers for remounting.
    for(const row of rows)for(const entry of row.entries)entry.panel.remove();
    root.remove();
  }});
}
