#!/usr/bin/env node
/**
 * Opt-in Firefox/WebKit lab acceptance. Verified external Playwright Core and
 * browser paths are supplied by the operator; this repo installs nothing.
 * Unlike Chromium's CDP zoom acceptance, this checks ordinary CSS viewports.
 */
import assert from "node:assert/strict";
import {verifyCorrespondencePortable} from "./browser-correspondence-portable.mjs";
import {availabilityFixtureInventory, auditAvailabilityInventory, observeAvailabilityFixture} from "./availability-inventory.mjs";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {existsSync,statSync} from "node:fs";
import {extname,resolve,sep,join,isAbsolute} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

const root=resolve(fileURLToPath(new URL("../",import.meta.url)));
const names=["GC_PLAYWRIGHT_CORE_MODULE","GC_FIREFOX_BIN","GC_WEBKIT_BIN"];
for(const name of names){
  const value=process.env[name];
  if(!value||!isAbsolute(value)||!existsSync(value)||!statSync(value).isFile()){
    throw Error(name+" must point to an inspected, existing, absolute file. "+
      "See docs/CROSS_ENGINE_BROWSER_QA.md; no browsers are downloaded.");
  }
}
const core=await import(pathToFileURL(process.env.GC_PLAYWRIGHT_CORE_MODULE).href);
for(const engine of ["firefox","webkit"]) {
  assert.equal(typeof core[engine]?.launch,"function",
    "Supplied Playwright Core does not expose "+engine);
}

const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8", ".mjs":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",".svg":"image/svg+xml",
  ".json":"application/json; charset=utf-8"};
const server=createServer(async(req,res)=>{
  try {
    if(req.method!=="GET"){res.writeHead(405);res.end();return;}
    const path=new URL(req.url,"http://127.0.0.1").pathname;
    const name=path==="/lab/"?"lab/index.html":decodeURIComponent(path.slice(1));
    if(!/^(lab|src|assets|tests)\//.test(name)){res.writeHead(404);res.end();return;}
    const file=resolve(root,name);
    if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
    const bytes=await readFile(file);
    res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream",
      "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(bytes);
  }catch{res.writeHead(404);res.end("Not found");}
});
const opened=new Promise((ok,fail)=>{
  server.once("error",fail);server.listen(0,"127.0.0.1",ok);
});
await opened;
const base="http://127.0.0.1:"+server.address().port;
const shots=join(root,"qa/screenshots");
await mkdir(shots,{recursive:true});
const observedVersions={};
const workspaceCases=[];
const dockStressCases=[];
const tableFocusCases=[];
const cases=[
  {name:"desktop-light",width:900,height:800,appearance:"light",accent:"iris"},
  {name:"mobile-dark",width:390,height:844,appearance:"dark",accent:"lagoon",
    reducedMotion:"reduce"},
  {name:"compact-light",width:320,height:760,appearance:"light",accent:"moss"},
  // RTL plus 200% CSS root text is a stress test, NOT native browser zoom.
  {name:"rtl-large-light",width:390,height:844,appearance:"light",accent:"ember",
    rtl:true,rootFontScale:2}
];
try{
  const selected=process.env.GC_BROWSER_SCENARIO_FILTER;
  const scenarios=selected?cases.filter(item=>item.name===selected):cases;
  assert.ok(scenarios.length, "Unknown GC_BROWSER_SCENARIO_FILTER: "+selected);
  for(const engine of ["firefox","webkit"]){
    const executablePath=process.env[engine==="firefox"?"GC_FIREFOX_BIN":"GC_WEBKIT_BIN"];
    const browser=await core[engine].launch({executablePath,headless:true,timeout:20000});
    observedVersions[engine]=browser.version();
    console.log(engine+" browser version: "+observedVersions[engine]);
    try {
      for(const scenario of scenarios) {
        const ctx=await browser.newContext({
          viewport:{width:scenario.width,height:scenario.height},
          colorScheme:scenario.appearance==="dark"?"dark":"light",
          reducedMotion:scenario.reducedMotion||"no-preference",
          deviceScaleFactor:1,
          serviceWorkers:"block"
        });
        try{
          // The inspected source server is the only permitted request origin.
          await ctx.route("**/*",route=>{
            if(route.request().url().startsWith(base+"/"))return route.continue();
            return route.abort("blockedbyclient");
          });
          const page=await ctx.newPage();
          const errors=[];
          page.on("pageerror",e=>errors.push(String(e).slice(0,200)));
          const response=await page.goto(base+"/lab/",{waitUntil:"networkidle",timeout:15000});
          assert.equal(response?.status(),200,engine+" did not open the actual UI lab");
          await page.locator("#accent").waitFor();
          // Both the theme and adaptive dock controllers must be initialized.
          await page.waitForFunction(()=>document.documentElement.dataset.gcStudioThemeReady==="true" &&
            Boolean(document.getElementById("demo-bottom-nav").dataset.gcStudioDockLayout));
          await page.locator("#appearance").selectOption(scenario.appearance);
          await page.locator("#accent").selectOption(scenario.accent);
          if(scenario.rtl||scenario.rootFontScale){
            await page.evaluate(({rtl,scale})=>{
              const root=document.documentElement;
              if(rtl)root.dir="rtl";
              if(scale)root.style.fontSize=(scale*100)+"%";
            },{rtl:scenario.rtl,scale:scenario.rootFontScale});
          }
          // Check rendered-frame ink, not a style read between two native
          // change events. Capture both the first frame and the next frame;
          // do not poll for a passing color or retry failed assertions.
          const identityInk=await page.evaluate(async()=>{
            await new Promise(requestAnimationFrame);
            const heading=document.getElementById("identity-heading");
            const read=()=>({heading:getComputedStyle(heading).color,body:getComputedStyle(document.body).color,
              opacity:getComputedStyle(heading).opacity,theme:document.documentElement.dataset.gcTheme,
              transitionProperty:getComputedStyle(heading).transitionProperty,
              transitionDuration:getComputedStyle(heading).transitionDuration});
            const first=read();
            await new Promise(requestAnimationFrame);
            return [first,read()];
          });
          for(const frame of identityInk){
            assert.equal(frame.heading,frame.body,
              engine+"/"+scenario.name+" stale identity heading foreground "+JSON.stringify(identityInk));
            assert.equal(frame.opacity,"1",engine+" identity heading opacity");
            assert.equal(frame.transitionProperty,"none",engine+" identity heading must not interpolate");
          }
          const info=await page.evaluate(()=>{
            const root=document.documentElement;
            const keys=["foundations","components","patterns","forms"].map(id=>{
              const x=document.getElementById(id).getBoundingClientRect();
              return{id,left:x.left,right:x.right};
            });
            return {width:innerWidth,client:root.clientWidth,scroll:root.scrollWidth,
              theme:root.dataset.gcTheme,accent:root.dataset.gcAccent,
              direction:getComputedStyle(root).direction,
              rootFontPx:parseFloat(getComputedStyle(root).fontSize),
              navDisplayed:getComputedStyle(document.getElementById("demo-bottom-nav")).display!=="none",
              sections:keys};
          });
          assert.ok(Math.abs(info.width-scenario.width)<=1,
            engine+" CSS viewport mismatch "+JSON.stringify(info));
          assert.equal(info.theme,scenario.appearance,
            engine+" theme selector failed "+JSON.stringify(info));
          assert.equal(info.accent,scenario.accent,
            engine+" accent selector failed "+JSON.stringify(info));
          if(scenario.rtl)assert.equal(info.direction,"rtl",
            engine+" RTL layout not applied "+JSON.stringify(info));
          if(scenario.rootFontScale)assert.ok(info.rootFontPx>=28,
            engine+" enlarged CSS root text not applied "+JSON.stringify(info));
          assert.ok(info.scroll<=info.client+1,
            engine+" horizontal document overflow "+scenario.name+" "+JSON.stringify(info));
          assert.ok(info.sections.every(s=>s.left>=-1&&s.right<=info.client+1),
            engine+" clipped a primary lab section "+JSON.stringify(info));
          if(scenario.width<=390) {
            assert.equal(info.navDisplayed,true,engine+" compact navigation not shown");
            const nav=page.locator("#demo-bottom-nav");
            const dockGeometry=()=>nav.evaluate(el=>{
              const outer=el.getBoundingClientRect();
              const links=[...el.querySelectorAll("a[href]")].map(link=>{
                const rect=link.getBoundingClientRect(), label=link.querySelector("span").getBoundingClientRect();
                const text=link.querySelector("span");
                return {name:link.textContent.trim(),top:rect.top,width:rect.width,height:rect.height,
                  textFits:text.scrollWidth<=text.clientWidth+1,
                  inside:rect.left>=outer.left-1&&rect.right<=outer.right+1&&
                    label.left>=outer.left-1&&label.right<=outer.right+1};
              });
              const style=getComputedStyle(el);
              return {height:outer.height,scroll:el.scrollWidth,client:el.clientWidth,
                clearance:parseFloat(getComputedStyle(document.getElementById("main")).paddingBottom),
                background:style.backgroundColor,backdrop:style.backdropFilter,
                links};
            });
            const expectedLayout=scenario.rootFontScale===2?"paired":"scroll";
            await page.waitForFunction(layout=>document.getElementById("demo-bottom-nav").dataset.gcStudioDockLayout===layout,expectedLayout);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            const initialDock=await dockGeometry();
            assert.equal(initialDock.links.length,4);
            assert.equal(new Set(initialDock.links.map(item=>Math.round(item.top))).size,expectedLayout==="paired"?2:1,
              engine+"/"+scenario.name+" incorrect dock row count");

            assert.ok(initialDock.scroll<=initialDock.client+1&&initialDock.links.every(item=>item.inside&&item.textFits&&item.width>=43.5&&item.height>=43.5),
              engine+"/"+scenario.name+" compact dock clips a known destination or target "+JSON.stringify(initialDock));
            assert.ok(initialDock.clearance>=initialDock.height+16,
              engine+" insufficient end-of-document dock clearance "+JSON.stringify(initialDock));
            assert.match(initialDock.background,/^rgb\(/,engine+" compact dock must be opaque");
            assert.equal(initialDock.backdrop,"none",engine+" compact dock allows competing backdrop content");

            const identity=await page.locator(".gc-lab-status-cluster .gc-badge").evaluate(el=>({direction:getComputedStyle(el).direction,version:el.textContent.trim()}));
            assert.equal(identity.direction,"ltr");
            assert.match(identity.version,/^1\.2\.0-dev\.1 · DEVELOPMENT PREVIEW$/);
            const link=nav.locator("a[href]").last();
            await link.focus();
            // Browser-native scrolling can be animated, especially for RTL.
            // Never scroll via script: the native focus behavior must succeed.
            await page.waitForFunction(()=>{
              const nav=document.querySelector("#demo-bottom-nav");
              const links=[...nav.querySelectorAll("a[href]")];
              const last=links.at(-1);
              const item=last.getBoundingClientRect(),bounds=nav.getBoundingClientRect();
              return item.left>=bounds.left-1&&item.right<=bounds.right+1;
            },null,{timeout:3000}).catch(()=>{});
            const box=await link.boundingBox(),navBox=await nav.boundingBox();
            const metrics=await page.evaluate(()=>{
              const nav=document.querySelector("#demo-bottom-nav");
              return {scrollLeft:nav.scrollLeft,scrollWidth:nav.scrollWidth,
                clientWidth:nav.clientWidth,scrollBehavior:getComputedStyle(nav).scrollBehavior,
                direction:getComputedStyle(nav).direction};
            });
            assert.ok(box&&navBox&&box.x>=navBox.x-1&&
              box.x+box.width<=navBox.x+navBox.width+1,
              engine+" could not focus/scroll last mobile destination "+JSON.stringify({box,navBox,metrics}));
            assert.equal(await link.evaluate(el=>document.activeElement===el),true,
              engine+" native focus was not retained");
            const focusedDock=await dockGeometry();
            assert.ok(focusedDock.links.every(item=>item.inside),
              engine+"/"+scenario.name+" focus clipped another destination "+JSON.stringify(focusedDock));
            await nav.locator("a[href]").first().focus();
            assert.equal(await nav.locator("a[href]").first().evaluate(el=>document.activeElement===el),true,
              engine+" first destination cannot regain focus");
            assert.ok((await dockGeometry()).links.every(item=>item.inside),
              engine+"/"+scenario.name+" first-destination focus changed visibility");

          }else{
            const action=page.locator("#demo-action-trigger");
            await action.focus();
            assert.equal(await action.evaluate(el=>document.activeElement===el),true,
              engine+" desktop action did not accept focus");
          }
          // Capture the initial source lab before starting any expiring toast.
          // This screenshot cannot delay the required real dismiss click.
          if(scenario.name!=="compact-light") {
            await page.screenshot({path:join(shots,"gc-ui-"+engine+"-"+scenario.name+".png")});
          }
          const submit=await page.evaluate(()=>{
            const form=document.querySelector("#demo-planned-form");
            form.querySelector("input").value="Synthetic only";
            form.requestSubmit();
            return {samePath:location.pathname==="/lab/",
              status:document.querySelector(".gc-toast[role=status]")?.textContent||""};
          });
          assert.equal(submit.samePath,true,engine+" planned form navigated");
          assert.match(submit.status,/Mesh connection setup is not available yet/,
            engine+" planned form did not explain unavailability");
          // Separate page: preserve the existing lab's interaction and screenshot evidence.
          const availabilityPage=await page.context().newPage();
          try {
            await availabilityPage.goto(base+"/tests/availability-browser.html");
            await availabilityPage.waitForFunction(()=>document.documentElement.dataset.availabilityReady==="true");
            await availabilityPage.evaluate(({appearance,rtl,rootFontScale})=>{
              const root=document.documentElement;
              root.dataset.gcTheme=appearance;
              if(rtl)root.dir="rtl";
              if(rootFontScale)root.style.fontSize=(rootFontScale*100)+"%";
            },scenario);
            assert.deepEqual(auditAvailabilityInventory(availabilityFixtureInventory,
              await availabilityPage.evaluate(observeAvailabilityFixture)),[]);
            // Known fixture words must occupy a single line each, even at
            // enlarged RTL text. Check rendered word ranges, not outer boxes.
            const copyGeometry=await availabilityPage.evaluate(()=>{
              const rows=[];
              for(const label of document.querySelectorAll(".gc-availability-copy")){
                const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);
                for(let node=walker.nextNode();node;node=walker.nextNode()){
                  for(const match of node.textContent.matchAll(/\S+/g)){
                    const range=document.createRange();
                    range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
                    const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
                    const box=label.closest("button").getBoundingClientRect();
                    rows.push({word:match[0],lines:new Set(rects.map(r=>Math.round(r.top))).size,
                      inside:rects.length>0&&rects.every(r=>r.left>=box.left-1&&r.right<=box.right+1)});
                  }
                }
              }
              return rows;
            });
            assert.ok(copyGeometry.length>0&&copyGeometry.every(row=>row.lines===1&&row.inside),
              engine+"/"+scenario.name+" availability copy word breaks "+JSON.stringify(copyGeometry));
            // Explicitly constrain the collapsed flex item in both axes; a
            // plain width/height declaration is not a portable flex fixture.
            for (const [name, value] of [
              ["opacity", "opacity:0!important"],
              ["zero-area", "display:block!important;flex:none!important;min-width:0!important;min-height:0!important;max-width:0!important;max-height:0!important;width:0!important;height:0!important;padding:0!important;border:0!important;overflow:hidden!important"],
              ["zero-content-box", "display:block!important;flex:none!important;box-sizing:content-box!important;width:0!important;height:0!important;min-width:0!important;min-height:0!important;max-width:0!important;max-height:0!important;padding:0!important;border:1px solid transparent!important;overflow:hidden!important"]
            ]) {
              const label=availabilityPage.locator("[data-feature-id=backup] [data-status-label]");
              const previous=await label.getAttribute("style");
              // Reduced-motion CSS uses a near-zero transition duration, not
              // no transition. Make this synthetic mutation instantaneous.
              await label.evaluate((el, css)=>el.style.cssText="transition:none!important;animation:none!important;"+css,value);
              try {
                const rows=await availabilityPage.evaluate(observeAvailabilityFixture);
                const evidence=await label.evaluate(el=>{
                  const style=getComputedStyle(el), rect=el.getBoundingClientRect();
                  return {width:rect.width,height:rect.height,clientWidth:el.clientWidth,clientHeight:el.clientHeight,opacity:style.opacity,overflowX:style.overflowX,overflowY:style.overflowY};
                });
                assert.ok(auditAvailabilityInventory(availabilityFixtureInventory,rows).includes("backup: missing or hidden status label"),
                  engine+"/"+scenario.name+"/"+name+": "+JSON.stringify({evidence,observed:rows.find(row=>row.id==="backup")}));
              } finally {
                await label.evaluate((el, style)=>{
                  if(style===null)el.removeAttribute("style");else el.setAttribute("style",style);
                  // Let the restored style settle before the next observation.
                  return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
                },previous);
              }
            }
            assert.deepEqual(auditAvailabilityInventory(availabilityFixtureInventory,
              await availabilityPage.evaluate(observeAvailabilityFixture)),[]);

            const action=availabilityPage.getByRole("button",{name:/Backup automation.*In Development/});
            await action.focus();
            await action.press("Enter");
            await availabilityPage.getByRole("status").filter({hasText:"Backup automation is in development."}).waitFor();
            const notice=availabilityPage.getByRole("status").filter({hasText:"Backup automation is in development."});
            const direction=await notice.locator("span").evaluate(el=>({dir:el.getAttribute("dir"),computed:getComputedStyle(el).direction,text:el.textContent}));
            assert.deepEqual(direction,{dir:"auto",computed:"ltr",text:"Backup automation is in development."},engine+" notification lost message direction");

            assert.equal(await availabilityPage.locator("#effect-count").textContent(),"0");
            await availabilityPage.getByRole("button",{name:/Export.*Unavailable/}).click();
            await availabilityPage.getByRole("status").filter({hasText:"Export is not available yet."}).waitFor();
            assert.equal(await availabilityPage.locator("#effect-count").textContent(),"0");
            await availabilityPage.getByRole("button",{name:"Working action"}).click();
            assert.equal(await availabilityPage.locator("#effect-count").textContent(),"1");
            if(scenario.rootFontScale===2) {
              // Insert a fresh toast immediately after each root size change.
              // WebKit previously retained the preceding inherited size.
              for(const scale of [100,200,400,100]){
                const sizes=await availabilityPage.evaluate(async scale=>{
                  const {toast}=await import("/src/elements.js");
                  const region=document.querySelector("[data-gc-toasts]");
                  region.replaceChildren();
                  document.documentElement.style.fontSize=scale+"%";
                  const item=toast("Backup automation is in development.",{region,duration:0});
                  await new Promise(requestAnimationFrame);
                  await new Promise(requestAnimationFrame);
                  const read=el=>parseFloat(getComputedStyle(el).fontSize);
                  const result={root:read(document.documentElement),body:read(document.body),toast:read(item),
                    message:read(item.querySelector("span")),dismiss:read(item.querySelector("button")),
                    phrases:[...document.querySelectorAll(".gc-availability-copy")].map(el=>({
                      button:read(el.closest("button")),phrase:read(el),status:read(el.querySelector("[data-status-label]"))
                    }))};
                  item.remove();
                  return result;
                },scale);
                assert.equal(sizes.root,16*scale/100,engine+" unexpected test root size");
                assert.deepEqual([sizes.toast,sizes.message,sizes.dismiss],[sizes.body,sizes.body,sizes.body],
                  engine+" toast lost enlarged text at "+scale+"% "+JSON.stringify(sizes));
                assert.equal(sizes.phrases.length,3);
                for(const phrase of sizes.phrases){
                  assert.deepEqual([phrase.button,phrase.phrase,phrase.status],[sizes.body,sizes.body,sizes.body],
                    engine+" availability status lost text scale at "+scale+"% "+JSON.stringify(phrase));
                }
              }
              console.log(engine+" dynamic toast text scaling 100/200/400/100% passed");
              // Verify an extreme-size, persistent notice can be read with
              // keyboard scrolling and dismissed without reducing its text.
              await availabilityPage.evaluate(async()=>{
                const {toast}=await import("/src/elements.js");
                const region=document.querySelector("[data-gc-toasts]");
                region.replaceChildren();
                document.documentElement.style.fontSize="400%";
                toast("Backup automation is in development.",{region,duration:0});
                await new Promise(requestAnimationFrame);
                await new Promise(requestAnimationFrame);
              });
              const extremeNotice=availabilityPage.locator(".gc-toast[role=status]");
              const extremeGeometry=await extremeNotice.evaluate(item=>{
                const message=item.querySelector("span"),button=item.querySelector("button");
                const outer=item.getBoundingClientRect(),action=button.getBoundingClientRect();
                return {height:outer.height,viewport:innerHeight,top:outer.top,bottom:outer.bottom,
                  scroll:message.scrollHeight,client:message.clientHeight,
                  messageSize:getComputedStyle(message).fontSize,tabIndex:message.tabIndex,
                  dismissVisible:action.top>=outer.top-1&&action.bottom<=outer.bottom+1&&
                    action.left>=outer.left-1&&action.right<=outer.right+1,
                  pageOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};
              });
              assert.ok(extremeGeometry.height<=extremeGeometry.viewport*.61&&extremeGeometry.top>=0&&
                extremeGeometry.bottom<=extremeGeometry.viewport&&extremeGeometry.dismissVisible&&
                extremeGeometry.scroll>extremeGeometry.client&&extremeGeometry.client>0&&
                extremeGeometry.messageSize==="64px"&&extremeGeometry.tabIndex===0&&!extremeGeometry.pageOverflow,
                engine+" extreme notification geometry "+JSON.stringify(extremeGeometry));
              const extremeMessage=extremeNotice.locator("span");
              await extremeMessage.focus();
              await extremeMessage.press("ArrowDown");
              await availabilityPage.waitForFunction(()=>document.querySelector(".gc-toast > span").scrollTop>0,null,{timeout:3000});
              await extremeMessage.press("End");
              await availabilityPage.waitForFunction(()=>{
                const el=document.querySelector(".gc-toast > span");
                return el.scrollTop>=el.scrollHeight-el.clientHeight-1;
              },null,{timeout:3000});
              const endVisible=await extremeMessage.evaluate(el=>{
                const node=el.firstChild,range=document.createRange();
                range.setStart(node,node.length-1);range.setEnd(node,node.length);
                const r=range.getBoundingClientRect(),b=el.getBoundingClientRect();
                return r.bottom<=b.bottom+1&&r.top>=b.top-1;
              });
              assert.ok(endVisible,engine+" last message character unreachable");
              await extremeNotice.getByRole("button",{name:"Dismiss notification"}).click();
              assert.equal(await extremeNotice.count(),0);
              const headingFits=await availabilityPage.locator("h1").evaluate(el=>{
                const r=document.createRange();r.selectNodeContents(el);
                const b=el.getBoundingClientRect();
                return [...r.getClientRects()].every(x=>x.left>=b.left-1&&x.right<=b.right+1);
              });
              assert.ok(headingFits,engine+" extreme fixture heading clips text");
              console.log(engine+" extreme notification viewport, keyboard scrolling and dismissal passed");
              // Two persistent notices must remain reachable even when the
              // complete stack exceeds the available viewport.
              await availabilityPage.evaluate(async()=>{
                const {toast}=await import("/src/elements.js");
                const region=document.querySelector("[data-gc-toasts]");
                toast("First notification remains available for reading.",{region,duration:0});
                toast("Second notification remains available for reading.",{region,duration:0});
              });
              const stack=availabilityPage.locator("[data-gc-toasts]");
              const stackSize=await stack.evaluate(el=>({height:el.clientHeight,scroll:el.scrollHeight,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,viewport:innerHeight}));
              assert.ok(stackSize.scroll>stackSize.height&&stackSize.top>=0&&stackSize.bottom<=stackSize.viewport,
                engine+" notification stack escaped viewport "+JSON.stringify(stackSize));
              for(const item of [stack.locator(".gc-toast").last(),stack.locator(".gc-toast").first()]){
                const action=item.getByRole("button",{name:"Dismiss notification"});
                await action.focus();
                await action.click();
              }
              assert.equal(await stack.locator(".gc-toast").count(),0);
              await availabilityPage.mouse.move(0,0);
              // Hold a timed message through its original expiry, move focus
              // within it, then allow a new full interval after leaving.
              await availabilityPage.evaluate(async()=>{
                const {toast}=await import("/src/elements.js");
                document.documentElement.style.fontSize="100%";
                const item=toast("Timed reading notice",{region:document.querySelector("[data-gc-toasts]"),duration:350});
                item.querySelector("span").focus();
              });
              const timed=stack.locator(".gc-toast");
              await availabilityPage.waitForTimeout(500);
              assert.equal(await timed.count(),1,engine+" notice expired during message focus");
              await timed.getByRole("button",{name:"Dismiss notification"}).focus();
              await availabilityPage.waitForTimeout(500);
              assert.equal(await timed.count(),1,engine+" notice expired during internal focus transfer");
              await availabilityPage.locator("#working-action").focus();
              await timed.waitFor({state:"detached",timeout:3000});
              await availabilityPage.evaluate(async()=>{
                const {toast}=await import("/src/elements.js");
                const item=toast("Pointer and keyboard reading notice",{region:document.querySelector("[data-gc-toasts]"),duration:800});
                item.querySelector("span").focus();
              });
              await timed.hover();
              await availabilityPage.locator("#working-action").focus();
              await availabilityPage.waitForTimeout(1000);
              assert.equal(await timed.count(),1,engine+" pointer protection lost after focus left");
              await timed.locator("span").focus();
              await availabilityPage.mouse.move(0,0);
              await availabilityPage.waitForTimeout(1000);
              assert.equal(await timed.count(),1,engine+" focus protection lost after pointer left");
              await availabilityPage.locator("#working-action").focus();
              await timed.waitFor({state:"detached",timeout:3000});
              console.log(engine+" stacked notices and reading-time expiry passed");


            }
          } finally {await availabilityPage.close();}
          // The planned-form notice is correctly auto-expiring. Create a second,
          // explicit local-only notice with no timer so actual pointer behavior
          // can be validated independently of screen-capture/CI latency.
          await page.evaluate(async()=>{
            const {toast}=await import("/src/elements.js");
            toast("Synthetic persistent dismiss interaction",{
              region:document.querySelector("[data-gc-toasts]"),duration:0
            });
          });
          // Verify native first-strong direction detection in both directions
          // without modifying the shell or the dismiss control's ordering.
          await page.evaluate(async()=>{
            const {toast}=await import("/src/elements.js");
            toast("الميزة غير متاحة بعد.",{region:document.querySelector("[data-gc-toasts]"),duration:0});
          });
          const rtlNotice=page.locator(".gc-toast[role=status]").filter({hasText:"الميزة غير متاحة بعد."});
          assert.equal(await rtlNotice.locator("span").evaluate(el=>getComputedStyle(el).direction),"rtl");
          await rtlNotice.locator('button[aria-label="Dismiss notification"]').click();
          const tracked=page.locator(".gc-toast[role=status]").filter({
            hasText:"Synthetic persistent dismiss interaction"
          });
          const toast=tracked.last();
          const toastGeometry=await toast.evaluate(item=>{
            const action=item.querySelector('button[aria-label="Dismiss notification"]');
            const range=document.createRange();
            range.selectNodeContents(action);
            const outer=item.getBoundingClientRect(),button=action.getBoundingClientRect();
            const message=item.querySelector("span").getBoundingClientRect();
            return {lines:range.getClientRects().length,
              whiteSpace:getComputedStyle(action).whiteSpace,
              within:button.left>=outer.left-1&&button.right<=outer.right+1,
              visible:button.width>30&&button.height>20,
              stacked:button.top>=message.bottom-1,
              messageWidthRatio:message.width/outer.width};
          });
          assert.equal(toastGeometry.lines,1,
            engine+" dismiss notification split across lines "+JSON.stringify(toastGeometry));
          assert.equal(toastGeometry.whiteSpace,"nowrap",
            engine+" notification action lost unbroken label");
          assert.ok(toastGeometry.within&&toastGeometry.visible,
            engine+" dismiss action clipped "+JSON.stringify(toastGeometry));
          if(scenario.width<=390){
            assert.ok(toastGeometry.stacked&&toastGeometry.messageWidthRatio>=.75,
              engine+" compact toast forced a narrow word-breaking column "+JSON.stringify(toastGeometry));
          }
          assert.deepEqual(errors,[],engine+" uncaught lab errors");
          // The real dismiss interaction must precede screenshots. On slower
          // hosted WebKit, screenshot/animation time can outlast the toast's
          // own automatic expiry; that must not masquerade as a click pass.
          await toast.locator('button[aria-label="Dismiss notification"]').click();
          assert.equal(await tracked.count(),0,
            engine+" persistent synthetic notification could not be dismissed by an actual pointer click");
          // The earlier planned form notice can still be present. Dismiss
          // remaining notices through their real controls before clean captures.
          const remaining=page.locator('.gc-toast button[aria-label="Dismiss notification"]');
          for(let i=0;i<4&&await remaining.count();i++){
            await remaining.last().click({timeout:3000}).catch(async error=>{if(await remaining.count())throw error});
          }
          assert.equal(await page.locator(".gc-toast").count(),0);
          if(scenario.name!=="compact-light") {
            await page.evaluate(()=>scrollTo({top:0,left:0,behavior:"instant"}));
            await page.screenshot({path:join(shots,"gc-ui-"+engine+"-"+scenario.name+"-clean.png")});
          }
          if(scenario.width<=390){
            const headers=await page.locator("#demo-sort-table th button").all();
            const date=headers.at(-1), rows=page.locator("#demo-sort-table tbody tr");
            const visible=async item=>page.waitForFunction(el=>{
              const r=el.getBoundingClientRect(),w=el.closest(".gc-table-wrap"),b=w.getBoundingClientRect();
              const left=b.left+w.clientLeft, right=left+w.clientWidth;
              const cell=el.closest("th").getBoundingClientRect();
              return el===document.activeElement&&r.left>=left-1&&r.right<=right+1&&
                (cell.width>w.clientWidth||cell.left>=left-1&&cell.right<=right+1);
            },await item.elementHandle(),{timeout:4000});
            await headers[0].focus();await visible(headers[0]);
            for(const item of headers.slice(1)){await page.keyboard.press("Tab");await visible(item);}
            for(const [direction,expected] of [
              ["ascending",["2026-09-15","2026-10-20","2026-11-01"]],
              ["descending",["2026-11-01","2026-10-20","2026-09-15"]]
            ]){
              await page.keyboard.press("Enter");
              await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
              await visible(date);
              assert.equal(await date.locator("..").getAttribute("aria-sort"),direction);
              assert.deepEqual(await rows.locator("td:last-child").allTextContents(),expected);
            }
            await page.screenshot({path:join(shots,"gc-ui-"+engine+"-table-focus-"+scenario.name+".png")});
            await page.keyboard.press("Shift+Tab");await visible(headers[1]);
            await page.keyboard.press("Shift+Tab");await visible(headers[0]);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
            assert.deepEqual(errors,[],engine+" table focus errors");
            tableFocusCases.push(engine+"/"+scenario.name);
            console.log(engine+" "+scenario.name+": native Tab/Shift+Tab and Enter reveal sort controls without page overflow");
          }
          if(scenario.rootFontScale===2) {
            // The paired layout must relinquish vertical space on short
            // viewports and restore native scrolling at extreme text scale.
            await page.setViewportSize({width:scenario.width,height:360});
            await page.waitForFunction(()=>document.getElementById("demo-bottom-nav").dataset.gcStudioDockLayout==="scroll");
            await page.setViewportSize({width:scenario.width,height:scenario.height});
            await page.waitForFunction(()=>document.getElementById("demo-bottom-nav").dataset.gcStudioDockLayout==="paired");
            await page.evaluate(()=>document.documentElement.style.fontSize="400%");
            await page.waitForFunction(()=>document.getElementById("demo-bottom-nav").dataset.gcStudioDockLayout==="scroll");
            const extreme=page.locator("#demo-bottom-nav");
            assert.ok(await extreme.evaluate(el=>el.scrollWidth>el.clientWidth),engine+" extreme text fallback did not scroll");
            for(const link of [extreme.locator("a[href]").first(),extreme.locator("a[href]").last(),extreme.locator("a[href]").first()]){
              await link.focus();
              await page.waitForFunction(()=>{
                const nav=document.getElementById("demo-bottom-nav"),outer=nav.getBoundingClientRect();
                const focused=document.activeElement;
                if(!nav.contains(focused))return false;
                const item=focused.getBoundingClientRect();
                return item.left>=outer.left-1&&item.right<=outer.right+1;
              },null,{timeout:3000});
            }
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),
              engine+" extreme text fallback widened the page");
            console.log(engine+" paired dock: short viewport and 400% scrolling fallback passed");
          }
          console.log(engine+" "+scenario.name+": 200 response, native forms, "+
            "theme/accents, section reflow, no page overflow, focus and toast dismissal passed");
          if(scenario.rtl){
            // Studio's two-row layout is separately tested above. The generic
            // opt-in dock uses the same actual native links/controller, but no
            // Studio ID-specific styles, for arbitrary consumer labels.
            await page.locator("#demo-bottom-nav").evaluate(el=>el.id="generic-dock-stress");
            const nav=page.locator("#generic-dock-stress");
            // Real labels in two scripts, deliberately wide fallback font.
            // This is a targeted fixture, not a translated product.
            for(const [dir,lang,labels,scale] of [
              ["ltr","de",["Startseite","Gestaltung","Bibliothek","Formulare"],2],
              ["rtl","ar",["الصفحة الرئيسية","التصميم","المكتبة","النماذج"],2],
              ["rtl","en",["Home","Design","Library","Forms"],4]
            ]){
              await page.evaluate(({dir,lang,labels,scale})=>{
                document.documentElement.dir=dir;
                document.documentElement.style.fontSize=scale*100+"%";
                const nav=document.querySelector("#generic-dock-stress");
                nav.lang=lang;nav.style.fontFamily="monospace";
                [...nav.querySelectorAll("a span")].forEach((e,i)=>e.textContent=labels[i]);
              },{dir,lang,labels,scale});
              const state=await nav.evaluate(n=>({overflow:n.scrollWidth>n.clientWidth, pageFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,full:[...n.querySelectorAll("a")].every(a=>{const e=a.querySelector("span"),r=a.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.scrollWidth<=e.clientWidth+1&&getComputedStyle(e).textOverflow==="clip"})}));
              assert.ok(state.pageFits&&state.full,engine+" localized dock "+JSON.stringify(state));
              if(lang==="de"||scale===4)assert.equal(state.overflow,true,engine+" deliberate overflow fixture must exercise scroll");
              const items=await nav.locator("a[href]").all();
              await items[0].focus();
              const current=await nav.locator("[aria-current=page]").getAttribute("href");
              for(let i=0;i<items.length;i++){
                if(i)await page.keyboard.press(dir==="rtl"?"ArrowLeft":"ArrowRight");
                await page.waitForFunction(el=>{const r=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&el===document.activeElement&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))},await items[i].elementHandle(),{timeout:3000}).catch(async error=>{console.log("DOCK DEBUG",lang,scale,i,await nav.evaluate(n=>({left:n.scrollLeft,active:document.activeElement.textContent,frame:n.getBoundingClientRect().toJSON(),links:[...n.querySelectorAll("a")].map(a=>({text:a.textContent,rect:a.getBoundingClientRect().toJSON()}))})));throw error});
              }
              await page.screenshot({path:join(shots,"gc-ui-"+engine+"-dock-stress-"+lang+"-"+scale*100+".png"),animations:"disabled"});
              dockStressCases.push(engine+"/"+lang+"-"+scale*100);
              await page.keyboard.press("Home");
              assert.equal(await items[0].evaluate(e=>e===document.activeElement),true);
              assert.equal(await nav.locator("[aria-current=page]").getAttribute("href"),current);
              console.log(engine+" compact dock "+lang+" "+scale*100+"%: full labels and real keyboard reachability passed");
            }
          }
          assert.deepEqual(errors,[],engine+" uncaught Studio stress errors");
          await verifyCrossEngineWorkspace({page,base,scenario,engine,shots});
          assert.deepEqual(errors,[],engine+" uncaught workspace errors");
          workspaceCases.push(engine+"/"+scenario.name);
        } finally { await ctx.close(); }
      }
      if(!selected)await verifyCorrespondencePortable({browser,base,engine});
    } finally { await browser.close(); }
  }
} finally {
  await new Promise(done=>server.close(done));
}
await writeFile(join(root,"qa/cross-engine-runtimes.json"),
  JSON.stringify({playwrightCore:"1.64.1",engines:observedVersions,workspaceCases,dockStressCases,tableFocusCases,
    scope:"Linux Playwright Firefox/WebKit only; not official Apple Safari or global browser support"},
  null,2)+"\n");
