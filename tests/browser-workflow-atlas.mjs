import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const profiles=JSON.parse(readFileSync(new URL("../registry/content-architecture-profiles.v1.json",import.meta.url),"utf8")).profiles;
import {inspectComposition} from "../lab/content-layout-audit.js";

// Reusable with the existing loopback-only browser smoke harness.
export async function verifyWorkflowAtlas({browser, base}) {
  const url = base + "/lab/workflow-atlas.html";
  const change = (id, value) => browser.evaluate(`(() => { const input=document.getElementById(${JSON.stringify(id)}); input.value=${JSON.stringify(value)}; input.dispatchEvent(new Event("change",{bubbles:true})); })()`);
  const layout = () => browser.evaluate(`({width:innerWidth, scroll:document.documentElement.scrollWidth, active:[...document.querySelectorAll("[data-workflow]:not([hidden])")].map(x=>x.id), cardCount:document.querySelectorAll(".gc-card").length})`);
  for (const width of [320, 390, 900, 1440]) {
    await browser.setViewport(width, 900);
    await browser.navigate(url);
    for (const appearance of ["light", "dark"]) {
      await change("atlas-theme", appearance);
      assert.equal(await browser.evaluate("document.documentElement.dataset.gcTheme"), appearance);
      for (const id of ["document","list","data","timeline","command","split-workspace","conversation","calendar","monitoring","editorial","canvas","gallery","immersive","spatial","tool-workspace"]) {
        await change("workflow", id);
        const state=await layout();
        assert.equal(state.width,width);
        assert.ok(state.scroll<=width+1, id + " overflows at " + width);
        assert.deepEqual(state.active,[id]);
        assert.equal(state.cardCount,0);
      }
    }
  }
  await change("workflow","document");
  const audit=async()=>browser.evaluate(`(${inspectComposition.toString()})(document.querySelector(".atlas-content"))`);
  const initialAudit=await audit();
  assert.equal(initialAudit.acceptance,"not-assessed");
  assert.equal(initialAudit.findings.explicitCards,0);
  const fixture=await browser.evaluate(`(() => {
    const root=document.createElement("div"); root.id="audit-fixture";
    for(let i=0;i<3;i++){const item=document.createElement("div");item.className="gc-card";
      const text=document.createElement("p");text.textContent="Synthetic fixture";item.append(text);root.append(item);}
    const nested=document.createElement("div");nested.className="gc-card";nested.textContent="Nested";
    root.firstElementChild.append(nested);root.firstElementChild.setAttribute("data-gc-functional-surface","");
    document.querySelector(".atlas-content").append(root);return root.children.length;
  })()`);
  assert.equal(fixture,3);
  const flagged=await audit();
  assert.equal(flagged.findings.explicitCards,4);
  assert.equal(flagged.findings.nestedCards,1);
  assert.equal(flagged.findings.repeatedBoundedGroups,1);
  assert.equal(flagged.findings.declaredFunctionalSurfaces,1);
  assert.equal(flagged.reviewRequired,true);
  assert.equal(flagged.acceptance,"not-assessed");
  assert.equal(await browser.evaluate(`(${inspectComposition.toString()})(document.querySelector(".atlas-content"),{maxElements:1}).truncated`),true);
  await browser.evaluate('document.getElementById("audit-fixture").remove()');
  const calibration=await browser.evaluate(`(() => {
    const root=document.createElement("div");
    root.id="calibration-fixture";
    const nav=document.createElement("nav");nav.className="gc-card";nav.append(document.createElement("p"));root.append(nav);
    const hidden=document.createElement("div");hidden.hidden=true;hidden.className="gc-card";root.append(hidden);
    const transparent=document.createElement("div");transparent.style.opacity="0";const hiddenCard=document.createElement("div");hiddenCard.className="gc-card";transparent.append(hiddenCard);root.append(transparent);
    const controls=document.createElement("div");
    for(let i=0;i<3;i++){const button=document.createElement("button");button.className="gc-button";button.append(document.createElement("span"));controls.append(button);}
    root.append(controls);
    const surface=document.createElement("div");surface.setAttribute("data-gc-functional-surface","synthetic-purpose");surface.textContent="PRIVATE SYNTHETIC";root.append(surface);
    document.querySelector(".atlas-content").append(root);
    const result=(${inspectComposition.toString()})(root);
    root.remove();return result;
  })()`);
  assert.deepEqual(calibration.findings,{explicitCards:1,nestedCards:0,repeatedBoundedGroups:0,boxedNavigation:1,declaredFunctionalSurfaces:1});
  assert.equal(calibration.acceptance,"not-assessed");
  assert.ok(!JSON.stringify(calibration).includes("PRIVATE SYNTHETIC"));
  await browser.evaluate('document.getElementById("architecture-guidance").open=true');
  const actualProfiles=await browser.evaluate(`[...document.getElementById("profile-product").options].map(o=>({id:o.value,name:o.textContent,workflow:o.dataset.workflowLabel,primary:o.dataset.primary,secondary:o.dataset.secondary.split(","),compact:o.dataset.compact}))`);
  assert.deepEqual(actualProfiles,profiles.map(({status,...profile})=>profile));
  for(const profile of profiles){
    await change("profile-product",profile.id);
    assert.deepEqual(await browser.evaluate('[...document.getElementById("profile-layout").options].map(o=>o.value)'),[profile.primary,...profile.secondary]);
  }
  for(const width of [320,390,900,1440]){
    await browser.setViewport(width,900);
    assert.ok(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),"Expanded architecture guidance overflow at "+width);
  }
  await change("profile-product","mail");
  assert.equal(await browser.evaluate('document.getElementById("profile-layout").value'),"split-workspace");
  await change("profile-layout","document");
  await browser.evaluate('document.getElementById("profile-preview").click()');
  assert.equal(await browser.evaluate('document.activeElement.id'),"document-title");
  await browser.evaluate('document.getElementById("audit-workflow").click()');
  assert.match(await browser.evaluate('document.getElementById("audit-result").textContent'),/0 explicit cards.*Visual acceptance is not assessed/);
  await browser.setViewport(390,900);
  await browser.evaluate('document.getElementById("profile-preview").click()');
  assert.equal(await browser.evaluate('document.getElementById("architecture-guidance").open'),false);
  assert.equal(await browser.evaluate('document.activeElement.id'),"document-title");
  await browser.setViewport(1440,900);
  await browser.evaluate('document.getElementById("architecture-guidance").open=false');
  // Confirm the shared stylesheet, rather than duplicate specimen CSS, supplies the layout.
  await change("workflow","split-workspace");
  const shared=await browser.evaluate(`(() => {
    const root=document.body, split=document.querySelector("#split-workspace .gc-compose-split");
    const initial=getComputedStyle(split).display;
    root.classList.remove("gc-composition");
    const unscoped=getComputedStyle(split).display;
    root.classList.add("gc-composition");
    return {initial,unscoped,restored:getComputedStyle(split).display};
  })()`);
  assert.deepEqual(shared,{initial:"grid",unscoped:"block",restored:"grid"});
  await browser.setViewport(390,900);
  assert.equal(await browser.evaluate('getComputedStyle(document.querySelector("#split-workspace .gc-compose-split")).gridTemplateColumns.split(" ").length'),1);
  await browser.setViewport(1440,900);
  assert.equal(await browser.evaluate('getComputedStyle(document.querySelector("#split-workspace .gc-compose-split")).gridTemplateColumns.split(" ").length'),2);
  await change("workflow","document");
  await browser.evaluate(`(() => { const note=document.getElementById("note"); note.value="Two words"; note.dispatchEvent(new Event("input",{bubbles:true})); })()`);
  assert.equal(await browser.evaluate('document.getElementById("word-count").textContent'),"2 words");
  await change("workflow","list");
  await change("task-filter","open");
  await browser.evaluate('document.querySelector("#task-list input").click()');
  assert.equal(await browser.evaluate('document.getElementById("task-count").textContent'),"1 of 3 complete");
  assert.equal(await browser.evaluate('document.activeElement.id'),"task-filter");
  await change("task-filter","done");
  assert.equal(await browser.evaluate('document.querySelectorAll("#task-list li:not([hidden])").length'),1);
  await change("workflow","data");
  await change("sort-records","size");
  assert.equal(await browser.evaluate('document.querySelector("#records tr th").textContent'),"Photos");
  assert.equal(await browser.evaluate('document.getElementById("size-column").getAttribute("aria-sort")'),"descending");
  await change("sort-records","name");
  assert.equal(await browser.evaluate('document.querySelector("#records tr th").textContent'),"Documents");
  await change("workflow","timeline");
  await change("event-filter","review");
  assert.equal(await browser.evaluate('document.getElementById("event-count").textContent'),"1 event");
  await change("workflow","command");
  await browser.evaluate(`(() => { const input=document.getElementById("action-filter"); input.value="field notes"; input.dispatchEvent(new Event("input",{bubbles:true})); })()`);
  assert.equal(await browser.evaluate('document.querySelectorAll("#actions li:not([hidden])").length'),1);
  await browser.evaluate('document.querySelector("#actions li:not([hidden]) button").click()');
  assert.equal(await browser.evaluate('document.activeElement.id'),"document-title");
  assert.equal(await browser.evaluate('document.getElementById("note").value'),"Two words");
  await change("workflow","list");
  assert.equal(await browser.evaluate('document.getElementById("task-count").textContent'),"1 of 3 complete");
  await change("workflow","split-workspace");
  await browser.evaluate('document.querySelector("[data-file=recipes]").click()');
  assert.equal(await browser.evaluate('document.getElementById("library-title").textContent'),"Recipe index");
  assert.equal(await browser.evaluate('document.querySelectorAll("#library-files [aria-pressed=true]").length'),1);
  await change("workflow","conversation");
  await browser.evaluate(`(() => { document.getElementById("local-message").value="<b>local text</b>"; document.getElementById("local-message-form").requestSubmit(); })()`);
  assert.equal(await browser.evaluate('document.querySelector("#thread li:last-child p").textContent'),"<b>local text</b>");
  assert.equal(await browser.evaluate('document.querySelectorAll("#thread li:last-child p b").length'),0);
  assert.equal(await browser.evaluate('document.activeElement.id'),"local-message");
  await change("workflow","calendar");
  assert.equal(await browser.evaluate('document.querySelectorAll("#agenda-items li").length'),2);
  await browser.evaluate('document.querySelectorAll("#week-days button")[2].click()');
  assert.equal(await browser.evaluate('document.querySelector("#agenda-items li").textContent'),"11:00 · Library visit");
  assert.equal(await browser.evaluate('document.activeElement.getAttribute("aria-pressed")'),"true");
  await browser.evaluate('document.querySelectorAll("#week-days button")[1].click()');
  assert.equal(await browser.evaluate('document.getElementById("agenda-empty").hidden'),false);
  await browser.evaluate('document.getElementById("week-next").click()');
  assert.match(await browser.evaluate('document.getElementById("week-label").textContent'),/Jan 19/);
  await change("workflow","monitoring");
  await change("incident-filter","attention");
  assert.equal(await browser.evaluate('document.querySelectorAll("#service-rows li:not([hidden])").length'),1);
  assert.equal(await browser.evaluate('document.getElementById("incident-count").textContent'),"1 of 3 sample services");
  await change("workflow","editorial");
  await change("reading-size","large");
  assert.equal(await browser.evaluate('document.getElementById("reading-content").classList.contains("atlas-reading-large")'),true);
  await change("workflow","split-workspace");
  assert.equal(await browser.evaluate('document.getElementById("library-title").textContent'),"Recipe index");
  await change("workflow","conversation");
  assert.equal(await browser.evaluate('document.querySelectorAll("#thread li").length'),3);
  await change("workflow","calendar");
  assert.match(await browser.evaluate('document.getElementById("week-label").textContent'),/Jan 19/);
  await change("workflow","editorial");
  assert.equal(await browser.evaluate('document.getElementById("reading-size").value'),"large");
  await change("workflow","canvas");
  await change("graph-node","transform");
  await browser.evaluate('document.querySelector("[data-move=right]").click()');
  assert.match(await browser.evaluate('document.getElementById("graph-position").textContent'),/170, 50/);
  assert.match(await browser.evaluate('document.getElementById("graph-edges").getAttribute("d")'),/L170 50/);
  await browser.evaluate('document.getElementById("graph-reset").click()');
  assert.match(await browser.evaluate('document.getElementById("graph-position").textContent'),/160, 50/);
  await change("workflow","gallery");
  await browser.evaluate('document.querySelector("[data-study=grove]").click()');
  assert.match(await browser.evaluate('document.getElementById("study-caption").textContent'),/Grove/);
  assert.equal(await browser.evaluate('document.querySelectorAll("#gallery-items [aria-pressed=true]").length'),1);
  await change("workflow","immersive");
  await browser.evaluate('document.getElementById("view-prev").click()');
  assert.match(await browser.evaluate('document.getElementById("immersive-caption").textContent'),/Shore/);
  await browser.evaluate('document.getElementById("view-chrome").click()');
  assert.equal(await browser.evaluate('document.getElementById("immersive").classList.contains("atlas-focus-view")'),true);
  await change("workflow","spatial");
  await change("garden-zone","trees");
  assert.equal(await browser.evaluate('document.getElementById("zone-title").textContent'),"Trees");
  assert.equal(await browser.evaluate('document.getElementById("zone-trees").classList.contains("atlas-selected")'),true);
  await change("workflow","tool-workspace");
  await change("text-transform","trim");
  assert.equal(await browser.evaluate('document.getElementById("tool-result").textContent'),"Garden notes\nBring a notebook.");
  await change("text-transform","upper");
  assert.match(await browser.evaluate('document.getElementById("tool-result").textContent'),/GARDEN NOTES/);
  await browser.evaluate('document.getElementById("tool-reset").click()');
  assert.equal(await browser.evaluate('document.getElementById("tool-result").textContent'),await browser.evaluate('document.getElementById("tool-input").value'));
  await change("workflow","gallery");
  assert.match(await browser.evaluate('document.getElementById("study-caption").textContent'),/Grove/);
  await change("workflow","spatial");
  assert.equal(await browser.evaluate('document.getElementById("garden-zone").value'),"trees");
  // Compact master/detail: one pane at a time, selected row restored on Back,
  // state survives view switches and resizing never leaves a hidden active control.
  await browser.setViewport(390,900);
  await browser.navigate(url);
  await change("workflow","split-workspace");
  const panes=()=>browser.evaluate('({collection:!document.getElementById("library-collection").hidden,detail:!document.getElementById("library-detail").hidden,back:!document.getElementById("library-back").hidden})');
  const settled=()=>browser.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  assert.deepEqual(await panes(),{collection:true,detail:false,back:true});
  await browser.evaluate('document.querySelector("[data-file=recipes]").click()');
  assert.deepEqual(await panes(),{collection:false,detail:true,back:true});
  assert.equal(await browser.evaluate('document.activeElement.id'),"library-title");
  await change("workflow","document");
  await change("workflow","split-workspace");
  assert.deepEqual(await panes(),{collection:false,detail:true,back:true});
  assert.equal(await browser.evaluate('document.getElementById("library-title").textContent'),"Recipe index");
  await browser.evaluate('document.getElementById("library-back").click()');
  assert.deepEqual(await panes(),{collection:true,detail:false,back:true});
  assert.equal(await browser.evaluate('document.activeElement.dataset.file'),"recipes");
  await browser.evaluate('document.querySelector("[data-file=travel]").click()');
  await browser.evaluate('document.getElementById("library-back").focus()');
  await browser.setViewport(1440,900);
  await settled();
  assert.deepEqual(await panes(),{collection:true,detail:true,back:false});
  assert.equal(await browser.evaluate('document.activeElement.id'),"library-title");
  await browser.setViewport(320,900);
  await settled();
  assert.deepEqual(await panes(),{collection:false,detail:true,back:true});
  assert.equal(await browser.evaluate('document.getElementById("library-title").textContent'),"Travel notes");
  await browser.evaluate('document.getElementById("library-back").click()');
  assert.equal(await browser.evaluate('document.activeElement.dataset.file'),"travel");
  console.log("Workflow Atlas: 120 layout combinations, compact navigation and tab-local interactions passed");
}
