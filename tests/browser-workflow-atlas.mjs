import assert from "node:assert/strict";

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
      for (const id of ["document","list","data","timeline","command"]) {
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
  console.log("Workflow Atlas: 40 layout combinations and tab-local interactions passed");
}
