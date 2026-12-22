// Experimental source-only About surface; no network requests, telemetry or global DOM effects.
import {projectOfficialLinks} from "../registry/official-links.mjs";
const fail=()=>{throw new TypeError("Invalid application information");};
const plain=(s,max=200)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
const fields=["name","externalVersion","internalVersion","buildId","builtAt","revision","channel","license","acknowledgments","releaseNotes","knownIssues"];
const channels=new Set(["development","alpha","beta","candidate","stable","anchor"]);
function validate(info){
  if(!info||typeof info!=="object"||Array.isArray(info)||Object.keys(info).length!==fields.length||!fields.every(k=>Object.hasOwn(info,k)))fail();
  for(const k of ["name","externalVersion","internalVersion","buildId","license"])if(!plain(info[k]))fail();
  if(typeof info.revision!=="string"||!/^[0-9a-f]{40}$/.test(info.revision)||!channels.has(info.channel))fail();
  if(typeof info.builtAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(info.builtAt))fail();
  const stamp=new Date(info.builtAt);
  if(!Number.isFinite(stamp.valueOf())||stamp.toISOString()!==info.builtAt.replace("Z",".000Z"))fail();
  for(const k of ["acknowledgments","releaseNotes","knownIssues"]){
    if(!Array.isArray(info[k])||info[k].length>30||!info[k].every(s=>plain(s,1000)))fail();
  }
}
// info is host-owned verified build metadata, not a declaration of compliance.
// Only the reviewed registry may provide external destinations. "documented"
// social profiles are not activated until the authority confirms ownership.
// headingLevel and showTitle let a host that already labels the section keep one outline.
export function createApplicationAbout(document,{info,registry,productId,headingLevel=2,showTitle=true}){
  if(!(Number.isInteger(headingLevel)&&headingLevel>=2&&headingLevel<=5)||typeof showTitle!=="boolean")fail();
  validate(info);
  const links=projectOfficialLinks(registry,productId);
  if(!document||typeof document.createElement!=="function")fail();
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const root=el("section",undefined,"gc-about");
  root.setAttribute("aria-label","About "+info.name);
  if(showTitle)root.append(el("h"+headingLevel,"About "+info.name,"gc-section-title"));
  const details=el("dl");
  for(const [label,value] of [["Application version",info.externalVersion],["Internal version",info.internalVersion],["Build number",info.buildId],["Build date (UTC)",info.builtAt],["Source revision",info.revision],["Release channel",info.channel],["License",info.license]]){
    const row=el("div",undefined,"gc-about__row");
    row.append(el("dt",label,"gc-label"),el("dd",value));
    details.append(row);
  }
  root.append(details);
  root.append(el("h"+(headingLevel+1),"Official links","gc-heading"));
  const list=el("ul");
  for(const link of links){
    const item=el("li");
    if(link.status==="confirmed"&&link.url){
      const a=el("a",link.label);
      a.setAttribute("href",link.url);
      a.setAttribute("rel","noreferrer");
      a.setAttribute("referrerpolicy","no-referrer");
      item.append(a);
    }else{
      item.append(el("span",link.label+" — verification pending"));
    }
    list.append(item);
  }
  root.append(list);
  for(const [title,entries,empty] of [["Release notes",info.releaseNotes,"Release notes not supplied"],["Known issues",info.knownIssues,"Known-issue information not supplied"],["Acknowledgments",info.acknowledgments,"Acknowledgments not supplied"]]){
    const disclosure=el("details");
    disclosure.append(el("summary",title));
    if(entries.length){
      const ul=el("ul");
      for(const entry of entries)ul.append(el("li",entry));
      disclosure.append(ul);
    }else disclosure.append(el("p",empty));
    root.append(disclosure);
  }
  return root;
}
