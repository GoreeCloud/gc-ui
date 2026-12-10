import assert from "node:assert/strict";

export async function verifyApplicationReferenceBrowser({browser,base}){
  for(const scenario of [{width:1440,dark:false,forcedColors:false},{width:390,dark:true,forcedColors:false},{width:320,dark:false,forcedColors:true}]){
    await browser.setViewport(scenario.width,844,scenario);
    const url=base+"/lab/application-reference.html";
    await browser.navigate(url);
    assert.equal((await browser.waitFor("referenceState",url)).state,"pass");
    const result=JSON.parse(await browser.evaluate(`(async()=>{
      const {applyTheme}=await import("/src/theme.js");
      applyTheme(document.documentElement,{mode:${JSON.stringify(scenario.dark?"dark":"light")},accent:"iris"});
      const root=document.querySelector("#reference-root");
      const search=root.querySelector('input[type="search"]');
      const support=root.querySelector("#reference-support");
      const about=root.querySelector("#reference-about");
      const fields=[...support.querySelectorAll("input,textarea")];
      const before=JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);
      const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));};
      set(fields[0],"Synthetic report");set(fields[1],"Synthetic description");
      const review=[...support.querySelectorAll("button")].find(b=>b.textContent==="Review report");
      review.click();
      const preview=support.querySelector("dl");
      const reviewed=preview.textContent.includes("Synthetic report");
      fields[0].focus();set(search,"version");
      const filtered=support.hidden&&!about.hidden&&document.activeElement===search;
      const metadata=about.textContent.includes("fixture-1")&&about.textContent.includes("0.0.0-demo");
      const links=[...about.querySelectorAll("a")];
      const linkSafety=links.length===3&&links.every(a=>a.referrerPolicy==="no-referrer"&&a.rel==="noreferrer")&&about.textContent.includes("Pinterest — verification pending");
      set(search,"no-such-setting");const empty=support.hidden&&about.hidden&&root.textContent.includes("No matching settings.");
      set(search,"");const preserved=!support.hidden&&!about.hidden&&fields[0].value==="Synthetic report"&&preview.textContent.includes("Synthetic report");
      const noSubmission=!root.querySelector("form")&&[...root.querySelectorAll("button")].every(b=>b.type==="button")&&support.textContent.includes("Nothing has been sent.");
      const noWrites=before===JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);
      const noOverflow=document.documentElement.scrollWidth<=document.documentElement.clientWidth+1;
      return JSON.stringify({reviewed,filtered,metadata,linkSafety,empty,preserved,noSubmission,noWrites,noOverflow,noNavigation:location.href===${JSON.stringify(url)},searchLabel:search.labels.length===1});
    })()`));
    for(const [key,ok] of Object.entries(result))assert.equal(ok,true,"Application reference "+scenario.width+" "+key);
    const tree=await browser.accessibilityTree();
    assert.ok(tree.some(n=>n.role==="searchbox"&&n.name==="Search settings"),"Reference search accessibility name");
  }
}
