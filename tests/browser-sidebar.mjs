// Every approved phone sidebar in a real browser. Runs in an already installed Playwright browser.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,join,sep} from "node:path";
import {pathToFileURL} from "node:url";
const root=process.cwd(),modulePath=process.env.GC_PLAYWRIGHT_MODULE,engine=process.env.GC_SIDEBAR_ENGINE||"chromium",shots=process.env.GC_SIDEBAR_SCREENSHOTS;
if(!modulePath?.startsWith("/"))throw Error("Supply an absolute inspected Playwright module");
assert.ok(["chromium","firefox","webkit"].includes(engine));
if(shots)await mkdir(shots,{recursive:true});
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,"http://127.0.0.1").pathname,file=resolve(root,"."+path);
  if(path==="/before"){res.writeHead(200,{"Content-Type":"text/html"});res.end("<!doctype html><title>Before</title><p>Before");return;}
  if(req.method!=="GET"||!/^\/(src|assets|lab)\//.test(path)||!file.startsWith(root+sep))throw Error();
  const data=await readFile(file);res.writeHead(200,{"Content-Type":{".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"}[extname(file)]||"application/octet-stream"});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const base="http://127.0.0.1:"+server.address().port,module=await import(pathToFileURL(modulePath).href),core=module.default??module;
const settle=async check=>{const end=Date.now()+5000;for(;;){try{return await check();}catch(error){if(error.code!=="ERR_ASSERTION"||Date.now()>end)throw error;await new Promise(ok=>setTimeout(ok,30));}}};
// Measured in the page: where the sidebar is, what can be tapped, and whether any name is cut off.
const measure=()=>{
 const s=document.getElementById("sidebar"),b=s.getBoundingClientRect(),sheet=[s,...s.querySelectorAll(".gc-sidebar__piece,.gc-sidebar__level")].find(e=>e.getClientRects().length&&getComputedStyle(e).backgroundColor!=="rgba(0, 0, 0, 0)")??s,shown=e=>e.getClientRects().length&&getComputedStyle(e).clipPath==="none",style=getComputedStyle(sheet);
 const dot=Object.assign(document.createElement("canvas"),{width:1,height:1}).getContext("2d",{willReadFrequently:true});dot.fillStyle=style.backgroundColor;dot.fillRect(0,0,1,1);
 const taps=[...s.querySelectorAll("a[href],button")].filter(shown).map(e=>[e.textContent.trim()||e.getAttribute("aria-label"),e.getBoundingClientRect()]);
 return {open:s.open,left:b.left,right:innerWidth-b.right,top:b.top,bottom:innerHeight-b.bottom,wide:document.documentElement.scrollWidth>innerWidth,
  small:taps.filter(([,r])=>r.width<43.5||r.height<43.5).map(([n,r])=>[n,r.width,r.height]),out:taps.filter(([,r])=>r.left<b.left-1||r.right>b.right+1).map(([n])=>n),
  cut:[...s.querySelectorAll(".gc-sidebar__label,.gc-sidebar__fold > :first-child,.gc-sidebar__big > *,.gc-sidebar__small > a,.gc-sidebar__account,.gc-chip,.gc-sidebar__segments > label,h2,h3")].filter(e=>shown(e)&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),
  focus:s.contains(document.activeElement),opener:document.activeElement?.id==="menu",solid:Math.round(dot.getImageData(0,0,1,1).data[3]/2.55),blur:(style.backdropFilter||style.webkitBackdropFilter||"none")!=="none",hash:location.hash};
};
let browser;
try{
 browser=await core[engine].launch({headless:true,...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});
 console.log(engine,browser.version());
 const visit=async(run,options={})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce",serviceWorkers:"block",...options});
  try{
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(5000);page.on("pageerror",e=>errors.push(e.message));
   const go=async query=>{await page.goto(base+"/lab/sidebar.html?"+query);await page.waitForSelector("html[data-ready]");};
   await run(page,go,()=>page.evaluate(measure),is=>settle(async()=>assert.equal(await page.evaluate(()=>document.getElementById("sidebar").open),is)));
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 };
 const layouts=["list","columns","tree","search","slim","low","tiles","groups","levels","accounts","filters","large"],free={slim:0};
 // Each layout, light and dark, on a usual and on a very narrow phone.
 for(const width of [390,320])for(const theme of ["light","dark"])await visit(async(page,go,look,open)=>{
  for(const layout of layouts){
   const note=[engine,width,theme,layout].join(" ");await go(`layout=${layout}&theme=${theme}`);await open(false);
   await page.locator("#menu").click();await open(true);const at=await look();
   assert.ok(Math.abs(at.left-8)<1&&at.right>=(free[layout]??55.5),note+" edges "+JSON.stringify(at));
   assert.ok(at.top>=7&&at.bottom>=7&&!at.wide&&at.focus,note+" "+JSON.stringify(at));
   assert.deepEqual([at.small,at.out,at.cut],[[],[],[]],note);
   assert.ok(at.blur&&Math.abs(at.solid-88)<=1,note+" is glass unless the app chooses");
   if(layout==="low")assert.ok(await page.evaluate(()=>document.getElementById("sidebar").getBoundingClientRect().bottom<=document.getElementById("bar").getBoundingClientRect().top+.5),note+" is above the bar");
   if(shots&&width===390){await page.waitForTimeout(100);await page.screenshot({path:join(shots,[engine,theme,layout].join("-")+".png")});}
   // Keyboard focus never reaches the page behind it. Escape closes it and gives focus back.
   for(let i=0;i<30;i++){await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>{const a=document.activeElement;return a===document.body||a===document.documentElement||document.getElementById("sidebar").contains(a);}),true,note+" tab "+i);}
   await page.keyboard.press("Escape");await open(false);await settle(async()=>assert.equal((await look()).opener,true,note+" focus returns"));
  }
 },{viewport:{width,height:844}});
 // Every way to close it.
 await visit(async(page,go,look,open)=>{
  await go("layout=list");const show=async()=>{await page.locator("#menu").click();await open(true);};
  await show();await page.locator("[data-gc-sidebar-close]").click();await open(false);
  await show();await page.mouse.click(370,500);await open(false);
  await show();await page.mouse.move(150,740);await page.mouse.down();await page.mouse.move(370,740);await page.mouse.up();await page.waitForTimeout(100);await open(true);
  // What is behind cannot be used: the tap that closes does nothing else.
  const before=(await look()).hash;await page.mouse.click(370,500);await open(false);assert.equal((await look()).hash,before);
  await show();await page.locator("#sidebar a",{hasText:"Drafts"}).click();await open(false);await settle(async()=>assert.equal((await look()).hash,"#drafts"));
  // A swipe toward the edge closes it. A short one, one up or down, and one the other way do not.
  const swipe=(dx,dy)=>page.evaluate(([dx,dy])=>{const s=document.getElementById("sidebar"),t=s.querySelector("nav"),send=(type,k)=>t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,clientX:200+dx*k,clientY:400+dy*k}));
   s.setPointerCapture=()=>{};send("pointerdown",0);for(let k=.1;k<=1.01;k+=.1)send("pointermove",k);send("pointerup",1);return s.style.transform;},[dx,dy]);
  for(const [dx,dy] of [[-30,0],[0,-200],[180,0]]){await show();assert.equal(await swipe(dx,dy),"",dx+" "+dy);await page.waitForTimeout(50);await open(true);await page.keyboard.press("Escape");await open(false);}
  await show();await swipe(-180,10);await open(false);
  await go("layout=list&dir=rtl");await show();const at=await look();assert.ok(Math.abs(at.right-8)<1&&at.left>=55.5,"right to left "+JSON.stringify(at));
  await swipe(-180,0);await page.waitForTimeout(50);await open(true);await page.keyboard.press("Escape");await open(false);await show();await swipe(180,0);await open(false);
 });
 // The back action. Newer browsers close a dialog themselves, which a script cannot trigger, so there only the history is checked.
 // Older ones are imitated by taking that away.
 for(const older of [false,true])await visit(async(page,go,look,open)=>{
  if(older)await page.addInitScript(()=>{delete window.CloseWatcher;});
  await page.goto(base+"/before");await go("layout=list");
  const own=await page.evaluate(()=>typeof CloseWatcher!=="function"),url=page.url();if(older)assert.equal(own,true);
  for(let i=0;i<2;i++){await page.locator("#menu").click();await open(true);if(own)await page.evaluate(()=>history.back());else await page.keyboard.press("Escape");await open(false);await page.waitForTimeout(80);assert.equal(page.url(),url,"back closes the sidebar and stays on the page");}
  await page.locator("#menu").click();await open(true);await page.keyboard.press("Escape");await open(false);await page.waitForTimeout(150);
  await page.goBack();await settle(async()=>assert.ok(page.url().endsWith("/before"),"the next back leaves the page, with nothing in between"));
  // After a link from the sidebar, one back returns to where the person was.
  await go("layout=list");await page.locator("#menu").click();await open(true);await page.locator("#sidebar a",{hasText:"Sent"}).click();await open(false);await settle(async()=>assert.equal((await look()).hash,"#sent"));
  await page.evaluate(()=>history.back());await settle(async()=>assert.equal((await look()).hash,""));await page.waitForTimeout(150);await open(false);
  assert.equal(await page.evaluate(()=>Boolean(history.state?.gcSidebar)),false,"no leftover step");
  console.log(engine,own?"back action: one history step":"back action: the browser's own");
 });
 // Folders, search and the two columns.
 await visit(async(page,go,look,open)=>{
  await go("layout=tree&open=1");const taxes=page.locator('[aria-controls="folder-taxes"]'),inside=page.locator("#folder-taxes");
  assert.equal(await inside.isVisible(),false);await taxes.click();assert.equal(await inside.isVisible(),true);assert.equal(await taxes.getAttribute("aria-expanded"),"true");await open(true);
  await taxes.press("Enter");assert.equal(await inside.isVisible(),false);
  await go("layout=search&open=1");const field=page.locator("[data-gc-sidebar-search]"),names=()=>page.evaluate(()=>[...document.querySelectorAll("#labels a,#labels h3")].filter(e=>e.getClientRects().length).map(e=>e.querySelector(".gc-sidebar__label")?.textContent??e.textContent));
  await field.fill("gar");assert.deepEqual(await names(),["Pinned","Garden"]);
  await field.fill("CREPES");assert.deepEqual(await names(),["All labels","Crêpes"]);
  await field.fill("zzz");assert.deepEqual(await names(),[]);assert.equal(await page.locator('[role="status"]').innerText(),"No label with that name");
  await page.locator("[data-gc-sidebar-close]").click();await open(false);await page.locator("#menu").click();await open(true);await settle(async()=>assert.equal((await names()).length,15,"a new visit starts with everything"));
  await go("layout=columns&open=1");await page.locator("#tab-projects").click();assert.equal(await page.locator("#projects").isVisible(),true);assert.equal(await page.locator("#chats").isVisible(),false);await open(true);
 });
 // One level at a time: back and Escape go up first, in new browsers and in older ones.
 for(const older of [false,true])await visit(async(page,go,look,open)=>{
  if(older)await page.addInitScript(()=>{delete window.CloseWatcher;});
  await go("layout=levels");await page.locator("#menu").click();await open(true);
  const at=()=>page.evaluate(()=>[[...document.querySelectorAll("[data-gc-sidebar-level]")].filter(e=>!e.hidden).map(e=>e.id).join(),document.getElementById("sidebar").getAttribute("data-gc-sidebar-depth"),document.activeElement.getAttribute("aria-controls")||document.activeElement.getAttribute("aria-label")]);
  const down=async id=>{await page.locator(`[data-gc-sidebar-enter][aria-controls="${id}"]`).click();};
  await down("documents");assert.deepEqual(await at(),["documents","1","Back"]);await down("plans");assert.deepEqual(await at(),["plans","2","Back"]);await open(true);
  const measured=await look();assert.deepEqual([measured.small,measured.out,measured.cut],[[],[],[]]);
  if(shots&&!older)await page.screenshot({path:join(shots,engine+"-deep.png")});
  await page.locator("#plans [data-gc-sidebar-back]").click();assert.deepEqual(await at(),["documents","1","plans"],"focus returns to the folder it came from");
  if(await page.evaluate(()=>typeof CloseWatcher!=="function"))await page.evaluate(()=>history.back());else await page.keyboard.press("Escape");
  await settle(async()=>assert.deepEqual(await at(),["top",null,"documents"]));await open(true);
  await page.keyboard.press("Escape");await open(false);
  await page.locator("#menu").click();await down("documents");await page.locator("#documents [data-gc-sidebar-close]").click();await open(false);
 });
 // Groups fold, accounts change the places, and filters keep the sidebar open.
 await visit(async(page,go,look,open)=>{
  await go("layout=groups&open=1");await page.locator('[aria-controls="folders"]').click();assert.equal(await page.locator("#folders").isVisible(),true);await page.locator('[aria-controls="items"]').click();assert.equal(await page.locator("#items").isVisible(),false);await open(true);
  await go("layout=accounts&open=1");await page.locator("#tab-garden").click();assert.equal(await page.locator("#garden").isVisible(),true);assert.equal(await page.locator("#home").isVisible(),false);await open(true);
  await go("layout=filters&open=1");const bike=page.locator(".gc-chip",{hasText:"Bike"});await bike.click();assert.equal(await bike.getAttribute("aria-pressed"),"true");await page.locator('.gc-sidebar__segments input[value="Week"]').check();assert.equal(await page.locator('.gc-sidebar__segments input[value="Month"]').isChecked(),false);await open(true);
  await page.locator(".gc-sidebar__actions [data-gc-sidebar-close]").click();await open(false);
 });
 // From the right: the swipe goes the other way, and right to left puts it on the left.
 await visit(async(page,go,look,open)=>{
  const swipe=dx=>page.evaluate(dx=>{const s=document.getElementById("sidebar"),t=s.querySelector("nav"),send=(type,k)=>t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,clientX:200+dx*k,clientY:400}));s.setPointerCapture=()=>{};send("pointerdown",0);for(let k=.1;k<=1.01;k+=.1)send("pointermove",k);send("pointerup",1);},dx);
  for(const [dir,near,far,out] of [["ltr","right","left",180],["rtl","left","right",-180]]){await go("layout=list&right=1&dir="+dir);await page.locator("#menu").click();await open(true);const at=await look();assert.ok(Math.abs(at[near]-8)<1&&at[far]>=55.5,dir+JSON.stringify(at));
   if(shots&&dir==="ltr")await page.screenshot({path:join(shots,engine+"-right.png")});
   await swipe(-out);await page.waitForTimeout(50);await open(true);await swipe(out);await open(false);}
 });
 // It stays open beside the page on a tablet, can become slim there, and is a normal sidebar again when there is no room.
 await visit(async(page,go,look,open)=>{
  await go("layout=list&stay=1");await open(true);
  const beside=()=>page.evaluate(()=>{const s=document.getElementById("sidebar"),p=document.getElementById("page").getBoundingClientRect(),b=s.getBoundingClientRect();return {gap:Math.round(p.left-b.right),width:Math.round(b.width),opener:document.getElementById("menu").hidden,modal:s.matches(":modal"),stays:labSidebar.stays,focus:s.contains(document.activeElement),wide:document.documentElement.scrollWidth>innerWidth};});
  let at=await beside();assert.deepEqual([at.gap,at.width,at.opener,at.modal,at.stays,at.focus,at.wide],[8,312,true,false,true,false,false],JSON.stringify(at));
  if(shots)await page.screenshot({path:join(shots,engine+"-stay.png")});
  await page.locator("#sidebar a",{hasText:"Sent"}).click();await open(true);await page.locator("#frame a").first().click();assert.equal((await look()).hash,"#item0","the page beside it works");
  await page.keyboard.press("Escape");await open(true);
  const slim=page.locator("[data-gc-sidebar-slim]");await slim.click();await settle(async()=>{at=await beside();assert.deepEqual([at.width,at.gap,await slim.getAttribute("aria-pressed")],[100,8,"true"]);});
  if(shots)await page.screenshot({path:join(shots,engine+"-stay-slim.png")});
  const button=await slim.boundingBox();assert.ok(button.width>=43.5&&button.height>=43.5&&await slim.evaluate(e=>getComputedStyle(e).clipPath)==="none","the way back to the wide sidebar stays in view");
  const small=await look();assert.deepEqual([small.small,small.cut],[[],[]],JSON.stringify(small));
  await slim.click();await settle(async()=>assert.equal((await beside()).width,312));await slim.click();
  await page.setViewportSize({width:390,height:844});await open(false);at=await beside();assert.deepEqual([at.opener,at.stays,at.wide],[false,false,false]);
  await page.locator("#menu").click();await open(true);assert.equal((await beside()).modal,true);await page.setViewportSize({width:1180,height:820});await settle(async()=>assert.equal((await beside()).modal,false));await open(true);
  await page.evaluate(()=>labSidebar.dispose());await open(false);assert.equal(await page.evaluate(()=>document.getElementById("page").hasAttribute("data-gc-sidebar-beside")||document.getElementById("menu").hidden),false,"nothing is left behind");
 },{viewport:{width:1180,height:820}});
 // The newer looks, with every layout they fit.
 await visit(async(page,go,look,open)=>{
  for(const kind of ["pieces","soft"])for(const theme of ["light","dark"])for(const layout of ["list","columns","groups","tiles","levels","large"]){await go(`layout=${layout}&look=${kind}&theme=${theme}&live=1&open=1`);const at=await look(),note=[engine,kind,theme,layout,JSON.stringify(at)].join(" ");
   assert.deepEqual([at.small,at.out,at.cut,at.wide],[[],[],[],false],note);if(kind==="soft")assert.deepEqual([at.solid,at.blur],[100,false],note);else assert.ok(at.blur&&Math.abs(at.solid-88)<=1,note);
   if(shots)await page.screenshot({path:join(shots,[engine,theme,kind,layout].join("-")+".png")});}
  await go("layout=list&look=pieces&open=1");await page.evaluate(()=>document.documentElement.setAttribute("data-gc-transparency","reduce"));await settle(async()=>{const at=await look();assert.deepEqual([at.solid,at.blur],[100,false],"solid pieces");});
 });
 // The other looks, the page that moves aside, and people who ask for less transparency or more contrast.
 await visit(async(page,go,look,open)=>{
  for(const kind of ["plain","color","art"])for(const theme of ["light","dark"]){await go(`layout=list&look=${kind}&theme=${theme}&open=1`);const at=await look();assert.deepEqual([at.solid,at.blur,at.cut,at.small],[100,false,[],[]],kind+theme);
   if(shots)await page.screenshot({path:join(shots,[engine,theme,kind].join("-")+".png")});}
  await go("layout=list&aside=1");const moved=()=>page.evaluate(()=>{const r=document.getElementById("page").getBoundingClientRect(),s=document.getElementById("sidebar").getBoundingClientRect();return [Math.round(r.left-s.right),Math.round(r.height/innerHeight*100),document.documentElement.scrollWidth>innerWidth];});
  assert.deepEqual((await moved())[1],100);await page.locator("#menu").click();await open(true);await settle(async()=>{const [gap,size,wide]=await moved();assert.ok(gap>=7&&gap<=9&&size===90&&!wide,"aside "+[gap,size,wide]);});
  await page.keyboard.press("Escape");await open(false);await settle(async()=>assert.equal((await moved())[1],100));
  await go("layout=list&open=1");for(const [name,value] of [["data-gc-transparency","reduce"],["data-gc-contrast","more"]]){await page.evaluate(([n,v])=>document.documentElement.setAttribute(n,v),[name,value]);await settle(async()=>{const at=await look();assert.deepEqual([at.solid,at.blur],[100,false],name);});await page.evaluate(n=>document.documentElement.removeAttribute(n),name);}
  if(engine==="chromium"){const device=await page.context().newCDPSession(page);for(const feature of [["prefers-reduced-transparency","reduce"],["prefers-contrast","more"],["forced-colors","active"]]){await device.send("Emulation.setEmulatedMedia",{features:[{name:feature[0],value:feature[1]}]});await settle(async()=>{const at=await look();assert.deepEqual([at.solid,at.blur],[100,false],feature[0]);});}}
 });
 // Text at 200% on a small phone: names wrap instead of being cut off, and everything can still be reached.
 for(const width of [390,320])await visit(async(page,go,look,open)=>{
  for(const layout of layouts)for(const dir of ["ltr","rtl"]){await go(`layout=${layout}&dir=${dir}`);await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});await page.locator("#menu").click();await open(true);const at=await look(),note=[engine,width,layout,dir,"200%",JSON.stringify(at)].join(" ");
   assert.deepEqual([at.out,at.cut,at.wide],[[],[],false],note);assert.ok(at.top>=7&&at.bottom>=7,note);
   const last=page.locator("#sidebar :is(a,button):visible").last();await last.scrollIntoViewIfNeeded();assert.equal(await last.isVisible(),true);
   if(shots&&width===390&&dir==="ltr")await page.screenshot({path:join(shots,[engine,"large",layout].join("-")+".png")});}
 },{viewport:{width,height:700}});
 console.log(engine+" sidebar: twelve layouts, six looks, every way to close, back, levels, search, folders, from the right, staying open, right to left, 200% text and solid stand-ins passed");
}finally{await browser?.close();server.close();}
