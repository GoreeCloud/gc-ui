import assert from "node:assert/strict";

// Source-level fixture only; use the existing isolated Chromium CDP harness.
// All values below are synthetic. This never exercises a real report recipient.
export async function verifySupportDraftBrowser({ browser, base }) {
  for (const scenario of [
    { width:1440, dark:false, forcedColors:false },
    { width:390, dark:true, forcedColors:false },
    { width:320, dark:false, forcedColors:true }
  ]) {
    await browser.setViewport(scenario.width, 844, scenario);
    await browser.navigate(base + "/tests/support-browser.html");
    const result = JSON.parse(await browser.evaluate(`(async () => {
      const {createSupportDraftView} = await import("/src/support-draft.js");
      const {applyTheme} = await import("/src/theme.js");
      applyTheme(document.documentElement, {mode:${JSON.stringify(scenario.dark ? "dark" : "light")},accent:"iris"});
      const storage = [localStorage.length,sessionStorage.length,document.cookie];
      const initialURL = location.href;
      const view = createSupportDraftView(document);
      document.querySelector("main").append(view.element);
      const root = view.element;
      const fields = [...root.querySelectorAll("input,textarea")];
      const button = name => [...root.querySelectorAll("button")].find(e=>e.textContent===name);
      const preview = root.querySelector("dl");
      const hidden = el => getComputedStyle(el).display==="none";
      const ready = hidden(preview.parentElement) && hidden(button("Confirm discard"));
      const topics = [...root.querySelectorAll("details")];
      const helpReady = topics.length===4 && topics.every(topic=>topic.firstElementChild?.tagName==="SUMMARY") &&
        !root.querySelector("a") && root.textContent.includes("No external destination is configured here.");
      button("Review report").click();
      const invalid = document.activeElement===fields[0] && fields[0].getAttribute("aria-invalid")==="true";
      const input = (i,v) => {fields[i].value=v;fields[i].dispatchEvent(new Event("input",{bubbles:true}));};
      input(0,"Synthetic bug"); input(1,"<img src=x onerror=alert(1)>"); input(2,"Step one\\nStep two");
      button("Review report").click();
      topics[0].querySelector("summary").click();
      const helpPreservesDraft = topics[0].open && fields[0].value==="Synthetic bug";
      // Restore focus after native disclosure activation to test review focus independently.
      button("Review report").click();
      const shown = !hidden(preview.parentElement) && document.activeElement.textContent==="Local report preview";
      const literal = preview.textContent.includes("<img src=x onerror=alert(1)>") && !preview.querySelector("img") && preview.textContent.includes("Step one\\nStep two");
      const selections = [...root.querySelectorAll("select")];
      const contextDefault = selections.length===3 && selections.every(el=>el.value==="" && el.labels.length===1) && preview.children.length===10;
      selections[0].value="Offline";
      selections[0].dispatchEvent(new Event("change",{bubbles:true}));
      const contextRevoked = hidden(preview.parentElement) && preview.children.length===0;
      button("Review report").click();
      const contextIncluded = preview.children.length===12 &&
        preview.children[10].textContent==="Connection state (user-described)" && preview.children[11].textContent==="Offline";
      const noOverflow = document.documentElement.scrollWidth <= document.documentElement.clientWidth+1;
      input(1,"Edited synthetic description");
      const revoked = hidden(preview.parentElement) && preview.children.length===0;
      button("Review report").click();
      button("Back to editing").click();
      const retained = fields[1].value==="Edited synthetic description" && document.activeElement===button("Review report");
      button("Discard draft").click();
      button("Keep draft").click();
      const kept = fields[0].value==="Synthetic bug";
      button("Discard draft").click();
      button("Confirm discard").click();
      const cleared = selections.every(el=>el.value==="") && fields.every(el=>el.value==="") && document.activeElement===fields[0];
      const labels = fields.map(el=>el.labels?.length);
      const noSubmit = !root.querySelector("form") && [...root.querySelectorAll("button")].every(el=>el.type==="button");
      const noWrites = JSON.stringify(storage)===JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);
      const noNavigation = location.href===initialURL;
      view.dispose();
      const disposed = !root.isConnected && fields.every(el=>el.value==="");
      const next = createSupportDraftView(document);
      document.querySelector("main").append(next.element);
      globalThis.gcSupportFixture = next;
      return JSON.stringify({contextDefault,contextRevoked,contextIncluded,ready,helpReady,helpPreservesDraft,invalid,shown,literal,noOverflow,revoked,retained,kept,cleared,labels,noSubmit,noWrites,noNavigation,disposed,viewport:innerWidth,forced:matchMedia("(forced-colors:active)").matches});
    })()`));
    assert.deepEqual(result,{
      contextDefault:true,contextRevoked:true,contextIncluded:true,ready:true,helpReady:true,helpPreservesDraft:true,invalid:true,shown:true,literal:true,noOverflow:true,revoked:true,retained:true,kept:true,cleared:true,
      labels:[1,1,1,1,1],noSubmit:true,noWrites:true,noNavigation:true,disposed:true,
      viewport:scenario.width,forced:scenario.forcedColors
    }, "Support browser contract: "+JSON.stringify(scenario));
    const ax = await browser.accessibilityTree();
    assert.ok(ax.some(n=>n.role==="region" && n.name==="Support"),"Support landmark absent");
    assert.ok(ax.some(n=>n.role==="textbox" && n.name.includes("Summary")),"Summary name absent");
    assert.ok(ax.some(n=>n.role==="button" && n.name==="Review report"),"Review control absent");
    assert.ok(!ax.some(n=>n.role==="button" && n.name==="Confirm discard"),"Hidden destructive confirmation exposed");
    await browser.evaluate("globalThis.gcSupportFixture.dispose();delete globalThis.gcSupportFixture");
    console.log("Chromium support draft: "+scenario.width+"px, forced colors "+scenario.forcedColors+" passed");
    for(const [kind,title,action] of [["feature-request","Feature request","Review feature request"],["feedback","Application feedback","Review feedback"]]){
      const result=JSON.parse(await browser.evaluate(`(async()=>{
        const {createSupportDraftView}=await import("/src/support-draft.js");
        const storage=JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);
        const url=location.href;
        const view=createSupportDraftView(document,${JSON.stringify(kind)});
        document.querySelector("main").append(view.element);
        const root=view.element,fields=[...root.querySelectorAll("input,textarea")],button=name=>[...root.querySelectorAll("button")].find(b=>b.textContent===name);
        const review=button(${JSON.stringify(action)}),preview=root.querySelector("dl");
        review.click();
        const invalid=fields[0].getAttribute("aria-invalid")==="true"&&document.activeElement===fields[0];
        const input=(i,v)=>{fields[i].value=v;fields[i].dispatchEvent(new Event("input",{bubbles:true}));};
        input(0,"Synthetic request");input(1,"<img src=x onerror=alert(1)>");review.click();
        const reviewed=preview.children.length===4&&preview.textContent.includes("<img src=x onerror=alert(1)>")&&!preview.querySelector("img")&&document.activeElement.textContent==="Local "+${JSON.stringify(title.toLowerCase())}+" preview";
        const minimal=fields.length===2&&fields.every(x=>x.required&&x.labels.length===1)&&!root.querySelector("select,fieldset,form,a")&&[...root.querySelectorAll("button")].every(b=>b.type==="button");
        input(1,"Edited synthetic text");const revoked=preview.children.length===0&&getComputedStyle(preview.parentElement).display==="none";
        review.click();button("Back to editing").click();const retained=fields[1].value==="Edited synthetic text";
        button("Discard draft").click();button("Keep draft").click();const kept=fields[0].value==="Synthetic request";
        button("Discard draft").click();button("Confirm discard").click();const cleared=fields.every(x=>x.value==="");
        const noOverflow=document.documentElement.scrollWidth<=document.documentElement.clientWidth+1;
        const noWrites=storage===JSON.stringify([localStorage.length,sessionStorage.length,document.cookie])&&url===location.href;
        globalThis.gcFeedbackFixture=view;
        return JSON.stringify({invalid,reviewed,minimal,revoked,retained,kept,cleared,noOverflow,noWrites});
      })()`));
      for(const [key,value] of Object.entries(result))assert.equal(value,true,kind+" "+scenario.width+" "+key);
      const tree=await browser.accessibilityTree();
      assert.ok(tree.some(n=>n.role==="region"&&n.name===title),kind+" accessible region");
      assert.ok(tree.some(n=>n.role==="button"&&n.name===action),kind+" accessible review");
      await browser.evaluate("globalThis.gcFeedbackFixture.dispose();delete globalThis.gcFeedbackFixture");
      console.log("Chromium "+kind+": "+scenario.width+"px passed");
    }

  }
}
