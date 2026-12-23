import assert from "node:assert/strict";
/** Controls must show their state in forced colors, and progress must use the app's color. */
export async function verifyControlStates({browser,base}){
 const read=`(()=>{
  const host=document.createElement("div");host.id="gc-state-fixture";host.className="gc-app";
  host.innerHTML='<label class="gc-switch"><input type="checkbox"><span>Off</span></label><label class="gc-switch"><input type="checkbox" checked><span>On</span></label>'+
   '<button class="gc-button gc-button--outline" aria-pressed="false">A</button><button class="gc-button gc-button--outline" aria-pressed="true">B</button>'+
   '<button class="gc-chip" aria-pressed="false">C</button><button class="gc-chip" aria-pressed="true">D</button>'+
   '<div class="gc-tabs"><div role="tablist"><button role="tab" aria-selected="false">E</button><button role="tab" aria-selected="true">F</button></div></div>'+
   '<progress class="gc-progress" value="4" max="10"></progress><progress class="gc-progress"></progress>';
  document.getElementById("gc-state-fixture")?.remove();document.querySelector("main").prepend(host);
  const c=(e,p)=>getComputedStyle(e,p),q=s=>[...host.querySelectorAll(s)],probe=v=>{const p=document.createElement("i");p.style.cssText="forced-color-adjust:none;background:"+v;host.append(p);const r=c(p).backgroundColor;p.remove();return r;};
  const [off,on]=q("input"),[b0,b1]=q(".gc-button"),[c0,c1]=q(".gc-chip"),[t0,t1]=q("[role=tab]"),[known,unknown]=q("progress");
  return JSON.stringify({off:c(off).backgroundColor,on:c(on).backgroundColor,offKnob:c(off,"::before").backgroundColor,onKnob:c(on,"::before").backgroundColor,
   buttons:[c(b0).backgroundColor,c(b1).backgroundColor],text:[c(b0).color,c(b1).color],chips:[c(c0).backgroundColor,c(c1).backgroundColor],
   tabLine:c(t0).borderBlockEndColor,tabMark:c(t1,"::after").backgroundColor,canvas:probe("Canvas"),brand:probe("var(--gc-brand)"),
   progress:c(known).color,appearance:c(known).appearance,moving:c(unknown).animationName,pattern:c(unknown).backgroundImage.includes("gradient"),width:known.getBoundingClientRect().width>0});
 })()`;
 const load=async(options)=>{await browser.setViewport(900,700,options);await browser.navigate(base+"/lab/index.html");await new Promise(r=>setTimeout(r,400));};
 for(const dark of [false,true]){
  await load({dark,forcedColors:true});const s=JSON.parse(await browser.evaluate(read)),note=JSON.stringify(s);
  assert.notEqual(s.on,s.off,"switch fill "+note);assert.notEqual(s.offKnob,s.off,"switch knob visible when off "+note);assert.notEqual(s.onKnob,s.on,"switch knob visible when on "+note);
  assert.notEqual(s.buttons[0],s.buttons[1],"pressed button "+note);assert.notEqual(s.text[1],s.buttons[1],"pressed button text "+note);assert.notEqual(s.chips[0],s.chips[1],"pressed chip "+note);
  assert.equal(s.tabLine,s.canvas,"unselected tab has no line "+note);assert.notEqual(s.tabMark,s.canvas,"selected tab mark "+note);
 }
 for(const accent of ["neutral","iris","moss"]){
  await load({});await browser.evaluate('document.documentElement.dataset.gcAccent="'+accent+'"');
  const s=JSON.parse(await browser.evaluate(read));assert.equal(s.progress,s.brand,accent);assert.equal(s.appearance,"none");assert.equal(s.moving,"gc-progress-slide");assert.ok(s.width);
 }
 await load({reducedMotion:true});const still=JSON.parse(await browser.evaluate(read));assert.equal(still.moving,"none");assert.ok(still.pattern,"unknown progress stays visible without motion");
 console.log("Control states: forced-colors switches, pressed buttons, chips and tabs, and progress in the app color passed");
}
