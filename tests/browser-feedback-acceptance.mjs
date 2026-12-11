/**
 * Browser-level contract for the semantic feedback lab. Runs inside the
 * existing loopback-only Chromium/CDP harness (no new browser or dependencies).
 * Screenshots are source-attested with the rest of the browser evidence.
 */
import assert from "node:assert/strict";

export async function verifySemanticFeedbackLab({ browser, base, directory, join }) {
  const scenarios = [
    { name:"desktop-light", width:1440, height:900, dark:false, forcedColors:false },
    { name:"mobile-dark", width:390, height:844, dark:true, forcedColors:false },
    { name:"mobile-forced-colors", width:320, height:760, dark:false, forcedColors:true }
  ];
  for (const scenario of scenarios) {
    await browser.setViewport(scenario.width,scenario.height,{
      dark:scenario.dark,forcedColors:scenario.forcedColors
    });
    await browser.navigate(base+"/lab/badges.html");
    // A completed document navigation does not guarantee that its module
    // script has finished. Check the observable rendered data instead.
    const ready = await browser.evaluate(`(async () => {
      for (let i=0;i<60;i++) {
        if (document.querySelectorAll("#badge-examples .gc-feedback-badge").length===7) return true;
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      return false;
    })()`);
    assert.equal(ready,true,"Badge lab module did not render in "+scenario.name);
    const appearance=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const root=document.documentElement, input=document.querySelector("#feedback-appearance");
      const initial=root.dataset.gcTheme;
      input.value=${JSON.stringify(scenario.dark?"dark":"light")};
      input.dispatchEvent(new Event("change",{bubbles:true}));
      const css=getComputedStyle(root);
      return {initial,mode:root.dataset.gcTheme,accent:root.dataset.gcAccent,
        canvas:css.getPropertyValue("--gc-canvas").trim(),scheme:css.colorScheme};
    })())`));
    assert.deepEqual(appearance,{initial:"light",mode:scenario.dark?"dark":"light",
      accent:"neutral",canvas:scenario.dark?"#121212":"#F7F7F7",
      scheme:scenario.forcedColors?"light dark":scenario.dark?"dark":"light"},
      "Feedback lab evidence must match explicit appearance and system forced colors");


    const state = JSON.parse(await browser.evaluate(`JSON.stringify((() => {
      const root=document.documentElement, selector=q=>[...document.querySelectorAll(q)];
      const visibleCount=selector("#count-examples .gc-count-badge--count")[0];
      const privateDot=selector("#count-examples .gc-count-badge--dot")[0];
      const statuses=selector("#status-examples .gc-indicator");
      const loading=selector('#async-examples [data-gc-async-state="loading"]')[0];
      const progress=selector("#progress-examples progress");
      return {
        width:root.clientWidth,scrollWidth:root.scrollWidth,viewport:innerWidth,
        unboxed:selector(".gc-feedback-section,.gc-feedback-example").length===8 && selector(".gc-feedback-section,.gc-feedback-example").every(e=>{const c=getComputedStyle(e);return c.borderRadius==="0px"&&c.boxShadow==="none"&&(c.backgroundColor.endsWith(", 0)")||(matchMedia("(forced-colors:active)").matches&&c.backgroundColor===getComputedStyle(document.body).backgroundColor))&&c.borderLeftWidth==="0px"&&c.borderRightWidth==="0px";}),
        layoutDiagnostics:selector(".gc-feedback-section,.gc-feedback-example").map(e=>{const c=getComputedStyle(e);return [e.className,c.borderRadius,c.boxShadow,c.backgroundColor,c.borderLeftWidth,c.borderRightWidth,getComputedStyle(document.body).backgroundColor];}),
        legacyCards:selector("main .gc-card,main .gc-surface").length,
        forcedColors:matchMedia("(forced-colors:active)").matches,
        families:selector("#badge-examples .gc-feedback-badge").map(x=>x.dataset.gcFamily),
        statusNames:statuses.map(x=>x.textContent.trim()),
        statusTones:statuses.map(x=>x.dataset.gcTone),
        marksDecorative:statuses.every(x=>x.querySelector(".gc-indicator__mark")?.getAttribute("aria-hidden")==="true"),
        progress:progress.map(x=>({value:x.getAttribute("value"),max:x.getAttribute("max")})),
        forcedProgressVisible:!matchMedia("(forced-colors:active)").matches||progress.every(e=>{const c=getComputedStyle(e);return c.borderTopWidth==="1px"&&c.borderTopStyle==="solid"&&c.forcedColorAdjust==="none";}),
        forcedIndeterminatePattern:!matchMedia("(forced-colors:active)").matches||getComputedStyle(progress[1]).backgroundImage.includes("repeating-linear-gradient"),
        loadingHidden:[...loading.querySelectorAll(".gc-skeleton")].every(x=>x.getAttribute("aria-hidden")==="true"),
        placeholders:loading.querySelectorAll(".gc-skeleton").length,
        forcedPlaceholderVisible:!matchMedia("(forced-colors:active)").matches||[...loading.querySelectorAll(".gc-skeleton")].every(e=>getComputedStyle(e).borderTopWidth==="1px"),
        asyncStates:selector("#async-examples [data-gc-async-state]").map(x=>x.dataset.gcAsyncState),
        visibleText:visibleCount?.textContent,
        visibleAccessibleName:visibleCount?.getAttribute("aria-label"),
        dotText:privateDot?.textContent,
        dotAccessibleName:privateDot?.getAttribute("aria-label"),
        dotMarkup:privateDot?.outerHTML
      };
    })())`));
    assert.equal(state.viewport,scenario.width,"Incorrect emulated width "+scenario.name);
    assert.ok(state.scrollWidth<=state.width+1,
      "Feedback lab overflows page in "+scenario.name+": "+JSON.stringify(state));
    assert.equal(state.forcedColors,scenario.forcedColors);
    assert.equal(state.unboxed,true,"Feedback examples must use a continuous canvas: "+scenario.name+" "+JSON.stringify(state.layoutDiagnostics));
    assert.equal(state.legacyCards,0,"Feedback lab must not use generic cards");
    assert.deepEqual(state.families,["icon","achievement","profile","status","role","recognition","notification"]);
    assert.deepEqual(state.statusNames,["Online","Away","Offline","Synced","Degraded","Failed","Stale"]);
    assert.deepEqual(state.statusTones,["positive","warning","neutral","positive","warning","negative","warning"]);
    assert.equal(state.marksDecorative,true);
    assert.deepEqual(state.progress,[{value:"3",max:"10"},{value:null,max:null}]);
    assert.equal(state.forcedProgressVisible,true,"Native progress tracks must remain visible in forced colors");
    assert.equal(state.forcedIndeterminatePattern,true,"Indeterminate progress needs a distinct nonnumeric forced-colors pattern");
    assert.equal(state.loadingHidden,true);
    assert.equal(state.placeholders,3);
    assert.equal(state.forcedPlaceholderVisible,true,"Forced-colors loading placeholders must remain visible");
    assert.deepEqual(state.asyncStates,["loading","offline","error","permission-denied"]);
    assert.equal(state.visibleText,"12");
    assert.equal(state.visibleAccessibleName,"12 example unread mentions");
    assert.equal(state.dotText,"");
    assert.equal(state.dotAccessibleName,"New activity");
    assert.doesNotMatch(state.dotMarkup,/\b12\b|example unread mentions|data-count/,
      "Private dot leaked the count or scope in "+scenario.name);

    // Use an actual browser's native form request and resulting DOM/ARIA,
    // not just the Node mock's event simulation.
    if (scenario.name==="mobile-dark") {
      const updated=JSON.parse(await browser.evaluate(`JSON.stringify((() => {
        const input=document.querySelector("#count-input");
        const form=document.querySelector("#count-form");
        const state=()=>({
          visible:document.querySelector(".gc-count-badge--count")?.textContent??null,
          accessible:document.querySelector(".gc-count-badge--count")?.getAttribute("aria-label")??null,
          dot:document.querySelector(".gc-count-badge--dot")?.outerHTML??null,
          message:document.querySelector("#count-result").textContent
        });
        input.value="120";form.requestSubmit();
        const overflow=state();
        input.value="-1";form.requestSubmit();
        const invalid={rangeUnderflow:input.validity.rangeUnderflow,...state()};
        input.value="0";form.requestSubmit();
        const zero=state();
        return {overflow,invalid,zero};
      })())`));
      assert.equal(updated.overflow.visible,"99+");
      assert.equal(updated.overflow.accessible,"120 example unread mentions");
      assert.match(updated.overflow.dot,/aria-label="New activity"/);
      assert.doesNotMatch(updated.overflow.dot,/120|example unread mentions/);
      assert.equal(updated.invalid.rangeUnderflow,true);
      assert.equal(updated.invalid.visible,"99+","Invalid entry changed previously validated state");
      assert.equal(updated.zero.visible,null);
      assert.equal(updated.zero.dot,null);
      assert.match(updated.zero.message,/0 example unread mentions/);

      // Keyboard Space on a focused native submit button must activate the
      // control and announce a new result without a fake success message.
      await browser.evaluate('(()=>{document.querySelector("#count-input").value="9";document.querySelector("#count-form button").focus();})()');
      await browser.pressSpace();
      const keyboard=JSON.parse(await browser.evaluate(
        'JSON.stringify({count:document.querySelector(".gc-count-badge--count")?.textContent,focus:document.activeElement?.textContent.trim(),message:document.querySelector("#count-result").textContent})'));
      assert.equal(keyboard.count,"9");
      assert.equal(keyboard.focus,"Update example");
      assert.match(keyboard.message,/9 example unread mentions/);
      const tree=await browser.accessibilityTree();
      assert.ok(tree.some(node=>node.role==="heading"&&node.name==="Badges and indicators"));
      assert.ok(tree.some(node=>node.role==="button"&&node.name==="Update example"));
      assert.ok(tree.some(node=>["img","image"].includes(node.role)&&node.name==="New activity"),
        "Private notification mark has no accessible generic name: "+
        JSON.stringify(tree.filter(node=>node.name?.includes("activity")).slice(0,6)));
    }
    // Preserve the keyboard-focus view as a distinct review artifact, then
    // restore scroll position for a comparable top-of-screen capture.
    if (scenario.name==="mobile-dark") {
      const focused=await browser.screenshot(join(directory,"gc-ui-feedback-mobile-dark-focused.png"));
      assert.equal(focused.width,scenario.width);
    }
    if (scenario.forcedColors) {
      await browser.evaluate('document.querySelector("#progress-examples").scrollIntoView({block:"center",behavior:"instant"})');
      const progressInView=await browser.evaluate('Array.from(document.querySelectorAll("#progress-examples progress")).every(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight;})');
      assert.equal(progressInView,true,"Both forced-colors progress controls must be visible for review");
      await browser.screenshot(join(directory,"gc-ui-feedback-progress-forced-colors.png"));
      // Exercise all measured boundaries and the unknown state without changing
      // the normal lab fixtures or claiming completion from invented metrics.
      const matrix=await browser.evaluate(`(async()=>{
        const {createTaskProgress}=await import("/src/feedback.js");
        const region=document.querySelector("#progress-examples");
        const original=[...region.children];window.__gcProgressOriginal=original;
        const cases=[{label:"Empty measurement",done:0,total:10},{label:"Partial measurement",done:3,total:10},{label:"Confirmed complete",done:10,total:10,phase:"complete",confirmed:true},{label:"Unknown measurement"}];
        region.replaceChildren(...cases.map(c=>createTaskProgress(c)));
        region.scrollIntoView({block:"center",behavior:"instant"});
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
        return [...region.querySelectorAll("progress")].map(p=>{
          const c=getComputedStyle(p),r=p.getBoundingClientRect();
          return {name:p.getAttribute("aria-label"),position:p.position,value:p.getAttribute("value"),pattern:c.backgroundImage.includes("repeating-linear-gradient"),outlined:c.borderTopWidth==="1px"&&c.borderTopStyle==="solid",visible:r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight};
        });
      })()`);
      assert.deepEqual(matrix.map(x=>x.position),[0,.3,1,-1]);
      assert.deepEqual(matrix.map(x=>x.value),["0","3","10",null]);
      assert.deepEqual(matrix.map(x=>x.pattern),[false,false,false,true]);
      assert.ok(matrix.every(x=>x.outlined&&x.visible));
      const ax=await browser.accessibilityTree();
      assert.ok(matrix.every(x=>ax.some(n=>n.role==="progressbar"&&n.name===x.name)),"Native progress roles and names must survive forced-colors styling");
      await browser.screenshot(join(directory,"gc-ui-feedback-progress-states-forced-colors.png"));
      await browser.evaluate('document.querySelector("#progress-examples").replaceChildren(...window.__gcProgressOriginal);delete window.__gcProgressOriginal');

    }
    await browser.evaluate('window.scrollTo({top:0,behavior:"instant"})');
    // Screenshots support human inspection; they do not certify real-device,
    // screen-reader or aesthetic acceptance by themselves.
    const shot=await browser.screenshot(join(directory,"gc-ui-feedback-"+scenario.name+".png"));
    assert.equal(shot.width,scenario.width);
    for(const state of ["loading","offline","error","permission-denied"]) {
      const visible=await browser.evaluate('((state)=>{const e=document.querySelector("[data-gc-async-state="+state+"]");'+
        'e.closest(".gc-feedback-example").scrollIntoView({block:"center",behavior:"instant"});'+
        'const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1;})('+JSON.stringify(state)+')');
      assert.equal(visible,true,"Async review state not visible: "+state+" "+scenario.name);
      await browser.screenshot(join(directory,"gc-ui-review-async-"+state+"-"+scenario.name+".png"));
    }
    console.log("Chromium semantic feedback "+scenario.name+
      ": badges, statuses, privacy, progress, async states and layout passed");
  }
}
