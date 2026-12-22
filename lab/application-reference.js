// Source-only integration fixture. No package export or live service connection.
export function mountApplicationReference(doc,container,{registry,createGroupedSettings,createApplicationAbout,createSupportDraftView}){
  const views=[];
  let settings;
  try {
    // Each settings row already names its panel.
    const embedded={headingLevel:4,showTitle:false};
    const support=createSupportDraftView(doc,"bug-report",embedded);views.push(support);
    const feature=createSupportDraftView(doc,"feature-request",embedded);views.push(feature);
    const feedback=createSupportDraftView(doc,"feedback",embedded);views.push(feedback);
    const about=createApplicationAbout(doc,{registry,productId:"gc-ui",...embedded,info:{
      name:"GoreeCloud UI reference (synthetic)",externalVersion:"0.0.0-demo",internalVersion:"demo.1",buildId:"fixture-1",
      builtAt:"2026-12-10T00:00:00Z",revision:"0".repeat(40),channel:"development",license:"MIT",
      releaseNotes:["Synthetic integration reference; not a released application."],
      knownIssues:["Live support delivery is not configured."],acknowledgments:["GoreeCloud UI"]
    }});
    settings=createGroupedSettings(doc,{prefix:"reference",groups:[
      {id:"assistance",label:"Help and support",entries:[
        {id:"support",label:"Support",keywords:"bug report troubleshooting",panel:support.element},
        {id:"feature",label:"Feature request",keywords:"suggest improvement capability",panel:feature.element},
        {id:"feedback",label:"Application feedback",keywords:"experience usability comments",panel:feedback.element}
      ]},
      {id:"information",label:"Application information",entries:[{id:"about",label:"About",keywords:"version build license official links release notes",panel:about}]}
    ]});
    container.append(settings.element);
  } catch(error) {
    settings?.dispose();for(const view of views)view.dispose();throw error;
  }
  let disposed=false;
  return Object.freeze({element:settings.element,dispose(){
    if(disposed)return;disposed=true;settings.dispose();for(const view of views)view.dispose();
  }});
}
const container=document.querySelector("#reference-root");
const status=document.querySelector("#reference-status");
if(container&&status){
  try {
    const [{createGroupedSettings},{createApplicationAbout},{createSupportDraftView}]=await Promise.all([
      import("./grouped-settings.js"),import("./application-about.js"),import("./support-draft.js")
    ]);
    const url=new URL("../registry/official-links.v1.json",import.meta.url);
    if(url.origin!==location.origin)throw new Error("Registry origin mismatch");
    const response=await fetch(url,{credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer"});
    if(!response.ok||!response.headers.get("content-type")?.startsWith("application/json"))throw new Error("Registry response invalid");
    const bytes=await response.text();
    if(bytes.length>32768)throw new Error("Registry too large");
    const registry=JSON.parse(bytes);
    const reference=mountApplicationReference(document,container,{registry,createGroupedSettings,createApplicationAbout,createSupportDraftView});
    status.textContent="Reference ready. Reports remain local.";
    document.documentElement.dataset.referenceState="pass";
    window.addEventListener("pagehide",event=>{if(!event.persisted)reference.dispose();});
  }catch{
    status.textContent="Reference initialization failed.";
    document.documentElement.dataset.referenceState="fail";
  }
}
