import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp,rm,writeFile,mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "node:net";
const root=process.env.GCXA_URL;
const output=process.env.GCXA_OUTPUT;
const port=await new Promise(resolve=>{const s=createServer();s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p));});});
const profile=await mkdtemp(join(tmpdir(),"gcxa-cdp-"));
const chrome=spawn(process.env.CHROMIUM||"chromium",["--headless","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port="+port,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
let ws;
try{
let targets;
for(let i=0;i<100;i++){try{targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();break;}catch{await new Promise(r=>setTimeout(r,100));}}
assert.ok(targets);
ws=new WebSocket(targets.find(t=>t.type==="page").webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
let seq=0;const pending=new Map();const errors=[];
ws.addEventListener("message",e=>{const v=JSON.parse(e.data);if(v.method==="Runtime.exceptionThrown")errors.push(v.params.exceptionDetails.text);if(pending.has(v.id)){const {resolve,reject}=pending.get(v.id);pending.delete(v.id);v.error?reject(new Error(v.error.message)):resolve(v.result);}});
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function run(expression){const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value;}
await send("Runtime.enable");await send("Page.enable");
for(const width of [320,390,1280]){
 await send("Emulation.setDeviceMetricsOverride",{width,height:width===320?740:width===390?844:900,deviceScaleFactor:1,mobile:false});
 await send("Page.navigate",{url:root+"#chat"});
 for(let i=0;i<60;i++){if(await run("!!document.getElementById('thread-list')?.children.length"))break;await new Promise(r=>setTimeout(r,100));}
 assert.equal(await run("document.getElementById('thread-list').children.length"),2);
 const act=async(code)=>run("(()=>{"+code+"})()");
 const screen=async(name)=>{await run("new Promise(r=>setTimeout(r,250))");assert.ok(await run("document.documentElement.scrollWidth<=innerWidth"),name+" overflow");if(output){const r=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});await writeFile(join(output,name+"-"+width+".png"),Buffer.from(r.data,"base64"));}};
 if(output)await mkdir(output,{recursive:true});
 await screen("chat");
 const fits=async(id)=>run("(()=>{const r=document.getElementById('"+id+"').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()");
 assert.ok(await fits("chat-form"),width+"px composer must be immediately reachable");
 const selectThread=async(i)=>{if(width<=640){await act("document.getElementById('thread-toggle').click()");assert.equal(await run("document.getElementById('thread-toggle').getAttribute('aria-expanded')"),"true");assert.equal(await run("getComputedStyle(document.getElementById('thread-list')).display"),"flex");}await act("document.getElementById('thread-list').children["+i+"].click()");if(width<=640){assert.equal(await run("document.getElementById('thread-toggle').getAttribute('aria-expanded')"),"false");assert.equal(await run("document.activeElement.id"),"thread-toggle");}};

 await act("document.getElementById('new-thread').click(); document.getElementById('prompt').value='Local test'; document.getElementById('chat-form').requestSubmit();");
 assert.match(await run("document.getElementById('chat-drafts').textContent"),/Unsent · Explore: Local test/);
 await act("document.getElementById('prompt').value='Unsubmitted private draft'");await selectThread(0);
 assert.equal(await run("document.getElementById('prompt').value"),"");
 await selectThread(2);
 assert.equal(await run("document.getElementById('prompt').value"),"Unsubmitted private draft");
 await selectThread(0);
 assert.match(await run("document.getElementById('chat-title').textContent"),/Design exploration/);
 await run("location.hash='messages'");await run("new Promise(r=>setTimeout(r,100))");
 assert.equal(await run("document.getElementById('messages').hidden"),false);
 await screen("messages");
 assert.ok(await fits("message-form"),width+"px message composer must be immediately reachable");
 await act("const f=document.getElementById('conversation-filter'); f.value='Sam'; f.dispatchEvent(new Event('input'));document.querySelector('#conversation-list button').click();document.getElementById('message').value='Local hello';document.getElementById('message-form').requestSubmit()");
 assert.match(await run("document.getElementById('message-thread').textContent"),/Unsent preview: Local hello/);
 assert.equal(await run("document.getElementById('active-name').textContent"),"Sam");
 await run("location.hash='photos'");await run("new Promise(r=>setTimeout(r,100))");
 await screen("photos");
 await act("const f=document.getElementById('album-filter');f.value='Water';f.dispatchEvent(new Event('change'));document.querySelector('[data-photo=Coast]').click();document.getElementById('photo-favorite').click()");
 assert.equal(await run("document.getElementById('photo-viewer').open"),true);
 assert.equal(await run("document.getElementById('photo-favorite').getAttribute('aria-pressed')"),"true");
 await screen("viewer");
 await act("document.getElementById('photo-next').click()");
 assert.equal(await run("document.getElementById('photo-name').textContent"),"Lake");
 await act("document.getElementById('photo-prev').click()");
 assert.equal(await run("document.getElementById('photo-name').textContent"),"Coast");
 await act("document.getElementById('photo-viewer').close();const f=document.getElementById('album-filter');f.value='Favorites';f.dispatchEvent(new Event('change'));document.getElementById('density').click()");
 assert.equal(await run("document.getElementById('photo-count').textContent"),"1 illustration");
 assert.equal(await run("document.querySelector('.photo-grid').classList.contains('compact')"),true);
 console.log(width+"px: routes, isolated chat draft, messaging filter/draft, gallery filter/favorite/viewer/density and overflow passed");
 // Reload explicitly so local state starts clean for second viewport.
 await send("Page.navigate",{url:root+"?reset="+width+"#chat"});
 await run("new Promise(r=>setTimeout(r,200))");
}
assert.deepEqual(errors,[]);console.log("No browser runtime exceptions");
}finally{ws?.close();chrome.kill();await new Promise(r=>setTimeout(r,300));await rm(profile,{recursive:true,force:true,maxRetries:3});}

