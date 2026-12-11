import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PROFILE, parseWindowProfile, resolveWindowChrome, resolveWindowStartup } from "../native/window-framework/profile.mjs";
test("defaults are immutable and match the versioned profile", () => {
  assert.deepEqual(parseWindowProfile('{"version":1}'), DEFAULT_PROFILE);
  assert.ok(Object.isFrozen(DEFAULT_PROFILE));
});
test("all six window styles and approved radius roles are supported", () => {
  for (const style of ["standard","unified","compact","floating","immersive","studio"]) {
    for (const radius of ["sm","md","lg","xl"]) {
      assert.equal(parseWindowProfile(JSON.stringify({version:1,style,radius})).style,style);
    }
  }
});
test("allowlisted preferences round-trip without mutation", () => {
  const p = parseWindowProfile('{"version":1,"appearance":"dark","density":"compact","toolbar":false,"statusBar":false,"effects":"solid","motion":"reduced"}');
  assert.deepEqual(parseWindowProfile(JSON.stringify(p)),p);
  assert.ok(Object.isFrozen(p));
  assert.equal(p.toolbar,false);
});
test("invalid version, shape, type, size and injection fields are rejected", () => {
  for (const bad of [null, 1, "null", "[]", "{}", '{"version":2}', '{"version":"1"}', '{"version":1,"radius":"0"}', '{"version":1,"toolbar":"false"}', '{"version":1,"script":"alert(1)"}', '{"version":1,"__proto__":{}}', '{"version":1,"constructor":{}}', '{"version":1,"commandNodes":"left"}', '{"version":1,"accent":"#fff"}', '{"version":1,"appearance":{}}', " ".repeat(4097)]) {
    assert.throws(() => parseWindowProfile(bad));
  }
});
test("native fallback applies until all trusted capabilities are explicit", () => {
  const caps = {customChrome:true, close:true, minimize:true, maximizeRestore:true, moveResize:true, accessibleControls:true};
  const input = '{"version":1}';
  assert.equal(resolveWindowChrome(input).decoration,"native");
  for (const key of Object.keys(caps)) {
    assert.equal(resolveWindowChrome(input,{...caps,[key]:false}).decoration,"native");
    assert.equal(resolveWindowChrome(input,{...caps,[key]:"true"}).decoration,"native");
  }
  assert.equal(resolveWindowChrome(input,caps).decoration,"goreecloud");
  assert.equal(resolveWindowChrome(input,caps).commandNodes,"official-right-glyph-free");
});
test("system accessibility preferences cannot be overridden and startup stays normal", () => {
  const r=resolveWindowChrome('{"version":1,"style":"immersive"}',{reducedMotion:true,reducedTransparency:true});
  assert.equal(r.motion,"reduced");
  assert.equal(r.effects,"solid");
  assert.equal(r.startup,"normal");
});

test("duplicate names including escaped aliases fail closed", () => {
  for (const bad of ['{"version":1,"version":1}', '{"version":1,"radius":"sm","radius":"lg"}', '{"version":1,"\\u0072adius":"sm","radius":"lg"}', '{"version":1,"radius":{"x":1},"radius":"sm"}']) assert.throws(() => parseWindowProfile(bad));
  assert.equal(parseWindowProfile('{"version":1,"\\u0072adius":"sm"}').radius,"sm");
});

test("geometry is opt-in, bounded in logical pixels and never restores coordinates", () => {
  const p=JSON.stringify({version:1,rememberSize:true,windowWidth:1600,windowHeight:1000,startupState:"maximized"});
  assert.deepEqual(resolveWindowStartup(p,{availableWidth:1024,availableHeight:768}),{width:1024,height:768,minWidth:360,minHeight:240,state:"normal",bounded:true,restored:true});
  assert.equal(resolveWindowStartup(p,{availableWidth:1024,availableHeight:768,allowStartupMaximized:true}).state,"maximized");
  assert.equal(resolveWindowStartup(p,{availableWidth:1024,availableHeight:768,allowStartupMaximized:"true"}).state,"normal");
  assert.equal(resolveWindowStartup(p,{availableWidth:NaN,availableHeight:768,allowStartupMaximized:true}).width,800);
  assert.equal(resolveWindowStartup(p,{availableWidth:NaN,availableHeight:768,allowStartupMaximized:true}).state,"normal");
  assert.deepEqual(resolveWindowStartup(p,{availableWidth:300,availableHeight:200}),{width:300,height:200,minWidth:300,minHeight:200,state:"normal",bounded:true,restored:true});
  assert.equal(resolveWindowStartup('{"version":1,"windowWidth":1600}',{availableWidth:2000,availableHeight:1200}).width,800);
  for (const bad of [{windowWidth:359},{windowHeight:8193},{windowHeight:540.5},{windowWidth:"800"},{rememberSize:1},{startupState:"fullscreen"},{x:0},{screenId:"monitor"}])
    assert.throws(()=>parseWindowProfile(JSON.stringify(Object.assign({version:1},bad))));
});
