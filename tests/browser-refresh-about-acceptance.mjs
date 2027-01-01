/**
 * Real Chromium touch, automatic update and layout checks for the experimental
 * content-refresh and application About labs. Synthetic touch is not device evidence.
 */
import assert from "node:assert/strict";
const settled = `const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};`;

export async function verifyRefreshAndAbout({ browser, base, directory, join }) {
  for (const [width, dark] of [[1440, false], [390, true], [320, false]]) {
    const theme = dark ? "dark" : "light", at = width + "px " + theme;
    await browser.setViewport(width, 900, { dark });

    await browser.navigate(base + "/lab/refresh/index.html");
    const region = await browser.evaluate(`(async()=>{${settled}
      document.documentElement.dataset.gcTheme=${JSON.stringify(theme)};
      await wait(()=>document.querySelectorAll("#files li").length===20);
      const r=document.querySelector("#region").getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+24,bottom:r.bottom,fit:document.documentElement.scrollWidth<=innerWidth};})()`);
    assert.equal(region.fit, true, at + " refresh page overflows");
    const read = () => browser.evaluate(`(()=>({text:document.querySelector("#status").textContent,state:document.querySelector("#status").dataset.gcRefreshState,row:document.querySelector("#files li").textContent,top:document.querySelector("#region").scrollTop}))()`);
    const until = state => browser.evaluate(`(async()=>{${settled}return wait(()=>document.querySelector("#status").dataset.gcRefreshState===${JSON.stringify(state)});})()`);
    const pause = () => browser.evaluate("new Promise(r=>setTimeout(()=>r(true),450))");
    const row = n => "Example file 1 · revision " + n;

    // A short pull, or a pull that starts below the top, only scrolls.
    await browser.swipeTouch(region.x, region.y, 0, 40); await pause();
    assert.deepEqual([(await read()).row, (await read()).state], [row(0), "idle"], at + " short pull must not refresh");
    await browser.evaluate(`document.querySelector("#region").scrollTop=300`);
    await browser.swipeTouch(region.x, region.y, 0, 160); await pause();
    assert.equal((await read()).row, row(0), at + " pull inside scrolled content must not refresh");

    // A full pull from the top refreshes once and reports it in text.
    await browser.evaluate(`document.querySelector("#region").scrollTop=0`); await pause();
    await browser.swipeTouch(region.x, region.y, 0, 160);
    assert.equal(await until("updated"), true, at + " full pull did not refresh");
    let now = await read();
    assert.deepEqual([now.row, now.text], [row(1), "Content updated"], at);

    // Content updates by itself too, without a button, and a failure keeps current content.
    assert.equal(await browser.evaluate(`[...document.querySelectorAll("button")].filter(b=>/refresh|reload/i.test(b.textContent+(b.getAttribute("aria-label")||""))).length`), 0, at + " no Refresh button");
    await browser.evaluate(`dispatchEvent(new Event("online"))`);
    assert.equal(await browser.evaluate(`(async()=>{${settled}return wait(()=>document.querySelector("#files li").textContent===${JSON.stringify(row(2))});})()`), true, at + " automatic update");
    await browser.evaluate(`document.querySelector("#outcome").value="offline";dispatchEvent(new Event("online"))`);
    assert.equal(await until("offline"), true, at);
    now = await read();
    assert.equal(now.row, row(2), at + " offline must keep content");
    assert.match(now.text, /Offline/);
    await browser.screenshot(join(directory, "gc-ui-content-refresh-" + width + ".png"));

    await browser.navigate(base + "/lab/about/index.html");
    const about = await browser.evaluate(`(async()=>{${settled}
      document.documentElement.dataset.gcTheme=${JSON.stringify(theme)};
      const ready=await wait(()=>document.documentElement.dataset.aboutReady==="true");
      const root=document.querySelector(".gc-about"),limit=root.getBoundingClientRect().right+1;
      document.querySelectorAll(".gc-about details").forEach(d=>{d.open=true;});
      const box=e=>e.getBoundingClientRect();
      return {ready,fit:document.documentElement.scrollWidth<=innerWidth,
        inside:[...root.querySelectorAll("dd,dt,li,a,summary,p")].every(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect().right<=limit;}),
        links:[...root.querySelectorAll("a")].map(a=>[a.href,box(a).height>=44]),
        summaries:[...root.querySelectorAll("summary")].every(e=>box(e).height>=44),
        pending:[...root.querySelectorAll("li span")].filter(e=>e.textContent.includes("verification pending")).length};})()`);
    assert.deepEqual(about, { ready: true, fit: true, inside: true, summaries: true, pending: 6,
      links: [["https://www.goreecloud.com/", true], ["https://github.com/GoreeCloud", true], ["https://github.com/GoreeCloud/gc-ui", true]] }, at + " About");
    await browser.screenshot(join(directory, "gc-ui-application-about-" + width + ".png"));
    console.log("Content refresh and About @ " + at + ": touch, automatic update, failure, links and fit passed");
  }
}
