import assert from "node:assert/strict";

export async function verifyApplicationReferenceBrowser({browser,base,directory,join}){
  for(const scenario of [{width:1440,dark:false,forcedColors:false},{width:390,dark:true,forcedColors:false},{width:320,dark:false,forcedColors:true}]){
    await browser.setViewport(scenario.width,844,scenario);
    const url=base+"/lab/application-reference.html";
    await browser.navigate(url);
    assert.equal((await browser.waitFor("referenceState",url)).state,"pass");
    const layout=await browser.evaluate(`(()=>{
      const root=document.querySelector("#reference-root"),box=e=>e.getBoundingClientRect(),entries=[...root.querySelectorAll(".gc-settings__entry")];
      const collapsed=entries.length===4&&entries.every(e=>!e.open)&&box(root).height<900;
      entries.forEach(e=>{e.open=true;});
      const levels=[...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h=>+h.tagName[1]);
      const actions=[...root.querySelectorAll(".gc-support-draft__actions>button")].filter(b=>box(b).width>0);
      return {collapsed,flat:!root.querySelector(".gc-card"),
        outline:levels[0]===1&&levels.every((l,i)=>i===0||(l>1&&l<=levels[i-1]+1)),
        titlesOnce:["Support","Feature request","Application feedback"].every(t=>[...root.querySelectorAll("h2,h3,h4,h5")].filter(h=>h.textContent===t).length===1),
        contentSizedActions:actions.length===6&&actions.every(b=>box(b).width<260),
        targets:[...root.querySelectorAll("summary,button,input,select,textarea,a")].filter(e=>box(e).width>0).every(e=>box(e).height>=44)};
    })()`);
    assert.deepEqual(layout,{collapsed:true,flat:true,outline:true,titlesOnce:true,contentSizedActions:true,targets:true},"Application reference layout "+scenario.width);
    await browser.screenshot(join(directory,"gc-ui-application-settings-"+scenario.width+".png"));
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
      const feature=root.querySelector("#reference-feature"),feedback=root.querySelector("#reference-feedback");
      const featureFields=[...feature.querySelectorAll("input,textarea")],feedbackFields=[...feedback.querySelectorAll("input,textarea")];
      set(featureFields[0],"Synthetic feature");set(featureFields[1],"Feature description");
      set(feedbackFields[0],"Synthetic feedback");set(feedbackFields[1],"Feedback description");
      const click=(panel,label)=>[...panel.querySelectorAll("button")].find(b=>b.textContent===label).click();
      click(feature,"Review feature request");click(feedback,"Review feedback");
      const allReviewed=feature.querySelector("dl").textContent.includes("Synthetic feature")&&feedback.querySelector("dl").textContent.includes("Synthetic feedback");
      set(search,"feature request");const featureOnly=!feature.hidden&&feedback.hidden&&support.hidden&&about.hidden;
      set(search,"application feedback");const feedbackOnly=feature.hidden&&!feedback.hidden&&support.hidden&&about.hidden;
      set(feedbackFields[1],"Edited feedback");const independent=feedback.querySelector("dl").children.length===0&&feature.querySelector("dl").textContent.includes("Synthetic feature")&&preview.textContent.includes("Synthetic report");
      set(search,"");const allRetained=[support,feature,feedback,about].every(p=>!p.hidden)&&featureFields[0].value==="Synthetic feature"&&feedbackFields[1].value==="Edited feedback"&&fields[0].value==="Synthetic report";
      const minimal=featureFields.length===2&&feedbackFields.length===2&&![feature,feedback].some(p=>p.querySelector("select,fieldset,form,a"));
      click(feature,"Discard draft");click(feature,"Confirm discard");
      const isolatedDiscard=featureFields.every(f=>f.value==="")&&feedbackFields[0].value==="Synthetic feedback"&&fields[0].value==="Synthetic report";
      const noWrites=before===JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);
      const noOverflow=document.documentElement.scrollWidth<=document.documentElement.clientWidth+1;
      return JSON.stringify({reviewed,filtered,metadata,linkSafety,empty,preserved,noSubmission,allReviewed,featureOnly,feedbackOnly,independent,allRetained,minimal,isolatedDiscard,noWrites,noOverflow,noNavigation:location.href===${JSON.stringify(url)},searchLabel:search.labels.length===1});
    })()`));
    for(const [key,ok] of Object.entries(result))assert.equal(ok,true,"Application reference "+scenario.width+" "+key);
    const tree=await browser.accessibilityTree();
    assert.ok(tree.some(n=>n.role==="searchbox"&&n.name==="Search settings"),"Reference search accessibility name");
  }
}
