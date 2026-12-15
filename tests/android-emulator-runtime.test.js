import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,chmodSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";

const root=new URL("../",import.meta.url);
const runner=new URL("../scripts/verify-android-emulator.mjs",import.meta.url);

test("physical-device serials are rejected before any ADB access", () => {
  for(const args of [[],["--serial","USB012345"],["--serial","127.0.0.1:5555"],["--serial","device"]]) {
    const r=spawnSync(process.execPath,[runner.pathname,...args],{
      encoding:"utf8",timeout:5000,
      env:{...process.env,GC_ADB_BIN:"/missing-adb-intentionally"}
    });
    assert.equal(r.status,2);
    assert.match(r.stderr,/physical devices are forbidden/);
  }
});

const fake=String.raw`#!/usr/bin/env node
import {readFileSync,writeFileSync} from "node:fs";
const file=process.env.GC_TEST_ADB_STATE;
const s=JSON.parse(readFileSync(file,"utf8"));
const [,serial,...a]=process.argv.slice(2);
const cmd=a.join(" ");
s.commands.push(cmd);
const done=(text="")=>{writeFileSync(file,JSON.stringify(s));process.stdout.write(text);};
if(serial!=="emulator-5588")process.exit(50);
if(cmd==="get-state")done("device");
else if(cmd==="shell getprop ro.kernel.qemu")done(s.isEmulator?"1":"0");
else if(cmd==="shell getprop sys.boot_completed")done("1");
else if(cmd==="shell pm path com.goreecloud.ui.samples.interop")done("package:/data/app/mock/base.apk");
else if(cmd==="shell dumpsys package com.goreecloud.ui.samples.interop"&&s.missingPermissions)done("versionName=0.0.0-dev");
else if(cmd==="shell dumpsys package com.goreecloud.ui.samples.interop"&&s.failPackage){done();process.exit(7);}
else if(cmd==="shell dumpsys package com.goreecloud.ui.samples.interop")done(
  "Package: com.goreecloud.ui.samples.interop\nversionName=0.0.0-dev\nrequested permissions:\n"+
  s.permissions.map(p=>"    "+p+"\n").join("")+"install permissions:\n");
else if(cmd==="shell am force-stop com.goreecloud.ui.samples.interop"){s.taps=0;done();}
else if(cmd==="shell am start -W -n com.goreecloud.ui.samples.interop/.IntegrationActivity")done(s.badLaunch?"Status: error":s.slowLaunch?"Status: timeout":"Status: ok\nActivity: com.goreecloud.ui.samples.interop/.IntegrationActivity");
else if(cmd.startsWith("shell am start -W -n com.goreecloud.ui.samples.interop/.IntegrationActivity --es gc_availability_fixture ")){
  s.variant=a.at(-1);done(s.badLaunch?"Status: error":s.slowLaunch?"Status: timeout":"Status: ok\nActivity: com.goreecloud.ui.samples.interop/.IntegrationActivity");
}
else if(cmd.startsWith("shell uiautomator dump /data/local/tmp/gc_ui_smoke_")){
  s.dumps??=[];s.dumps.push(a.at(-1));
  done(s.badDump||(s.retryDump&&s.dumps.length===1)?"ERROR: could not get idle state":"UI hierarchy dumped to: "+a.at(-1));
}
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&!s.dumps?.includes(a.at(-1))){done();process.exit(8);}
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&s.partialXml)done("<hierarchy><node");
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&s.wrongPackage)done('<hierarchy><node package="com.example.other" text="Availability runtime fixture"/></hierarchy>');
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&s.wrongScreen)done('<hierarchy><node package="com.goreecloud.ui.samples.interop" text="GoreeCloud UI integration"/></hierarchy>');
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&s.nestedButton){
  const pkg="com.goreecloud.ui.samples.interop";
  const parent=s.foreignParent?"com.example.other":pkg;
  const label="Backup automation · In Development",message="Backup automation is in development.";
  const node=(text,extra="")=>'<node package="'+pkg+'" text="'+text+'" enabled="true" '+extra+'/>';
  done('<hierarchy>'+node("Availability runtime fixture")+
    '<node package="'+parent+'" clickable="true" enabled="'+(!s.disabledParent)+'" bounds="[20,80][340,200]">'+
    node(label,'clickable="false" bounds="'+(s.outsideBounds?'[400,100][450,160]':'[40,100][300,160]')+'"')+
    '</node>'+(s.taps>0?node(message):"")+'</hierarchy>');
}
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_")&&s.variant){
  const ar=s.variant.includes("-ar"),label=ar?"النسخ الاحتياطي · قيد التطوير":"Backup automation · In Development",message=ar?"النسخ الاحتياطي قيد التطوير.":"Backup automation is in development.";
  done('<hierarchy><node package="com.goreecloud.ui.samples.interop" text="Availability runtime fixture"/>'+
    '<node package="com.goreecloud.ui.samples.interop" text="'+label+'" clickable="true" enabled="true" bounds="[40,100][300,160]"/>'+
    (s.taps>0&&!s.noFeedback?('<node package="com.goreecloud.ui.samples.interop" text="'+message+'"/>').repeat(s.duplicateFeedback?s.taps:1):'')+
    '</hierarchy>');
}
else if(cmd.startsWith("exec-out cat /data/local/tmp/gc_ui_smoke_"))done(
  '<hierarchy><node package="com.goreecloud.ui.samples.interop" text="GoreeCloud UI integration"/>'+
  '<node package="com.goreecloud.ui.samples.interop" text="Local button taps: '+s.taps+'"/>'+
  '<node package="com.goreecloud.ui.samples.interop" text="Count a tap" clickable="true" enabled="true" bounds="[64,422][139,442]"/>'+
  '<node package="com.goreecloud.ui.samples.interop" text="Development-only fixture. No live data or services."/></hierarchy>');
else if(cmd.startsWith("shell input tap ")){const [, , ,x,y]=a; s.taps++;done();}
else if(cmd==="shell cmd uimode night")done("Night mode: no");
else if(cmd.startsWith("shell rm -f /data/local/tmp/gc_ui_smoke_")){
  s.cleaned??=[];s.cleaned.push(a.at(-1));done();
  if(s.failCleanup){console.error("synthetic cleanup failure");process.exit(9);}
}
else {done();console.error("Unexpected fake ADB command: "+cmd);process.exit(51);}
`;

const runWithMock=(overrides,args=[])=>{
  const dir=mkdtempSync(join(tmpdir(),"gc-ui-emulator-contract-"));
  try{
    const adb=join(dir,"fake-adb.mjs"),state=join(dir,"state.json");
    writeFileSync(adb,fake);
    chmodSync(adb,0o700);
    writeFileSync(state,JSON.stringify({
      isEmulator:true,taps:0,commands:[],
      permissions:["com.goreecloud.ui.samples.interop.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"],
      ...overrides
    }));
    const result=spawnSync(process.execPath,[runner.pathname,"--serial","emulator-5588",...args],{
      encoding:"utf8",timeout:20000,
      env:{...process.env,GC_ADB_BIN:adb,GC_TEST_ADB_STATE:state}
    });
    return {result,state:JSON.parse(readFileSync(state,"utf8"))};
  }finally{rmSync(dir,{recursive:true,force:true});}
};

test("real runner requires QEMU and never acts on spoofed emulator serial",()=>{
  const {result,state}=runWithMock({isEmulator:false});
  assert.equal(result.status,1);
  assert.match(result.stderr,/Refusing to operate/);
  assert.equal(state.commands.some(c=>c.includes("am force-stop")),false);
});

test("real runner rejects unexpected merged Android permissions before launch",()=>{
  const {result,state}=runWithMock({permissions:["android.permission.INTERNET"]});
  assert.equal(result.status,1);
  assert.match(result.stderr,/Unexpected merged Android permissions/);
  assert.equal(state.commands.some(c=>c.includes("am force-stop")),false);
});

test("real runner exercises only an installed synthetic app's accessible tap feedback",()=>{
  const {result,state}=runWithMock({});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/native button 0→1/);
  assert.equal(state.taps,1);
  assert.ok(state.commands.some(c=>c.startsWith("shell input tap ")));
  assert.ok(state.commands.some(c=>c.startsWith("shell rm -f /data/local/tmp/gc_ui_smoke_")));
  assert.equal(state.commands.some(c=>/\binstall\b|\buninstall\b|\bdevices\b/.test(c)),false);
  assert.equal(state.commands.some(c=>/wm size|wm density|cmd uimode night yes/.test(c)),false);
});

test("availability mode exercises localized native button and single feedback",()=>{
  for(const variant of ["light-en","dark-ar","dark-en-large","light-ar-large"]){
    const {result,state}=runWithMock({},["--availability",variant]);
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,/single feedback after two taps/);
    assert.equal(state.taps,2);
    assert.equal(state.variant,variant);
    assert.ok(state.commands.some(c=>c.startsWith("shell rm -f /data/local/tmp/gc_ui_smoke_")));
    assert.equal(state.commands.some(c=>/\binstall\b|\buninstall\b|\bdevices\b|wm size|wm density/.test(c)),false);
  }
});
test("availability mode rejects missing or duplicated feedback",()=>{
  for(const fault of [{noFeedback:true},{duplicateFeedback:true}]){
    const {result,state}=runWithMock(fault,["--availability","light-en"]);
    assert.equal(result.status,1);
    assert.match(result.stderr,/feedback/i);
    assert.ok(state.commands.some(c=>c.startsWith("shell rm -f /data/local/tmp/gc_ui_smoke_")));
  }
});
test("availability mode rejects arbitrary fixture names before ADB",()=>{
  const r=spawnSync(process.execPath,[runner.pathname,"--serial","emulator-5588","--availability","unknown"],{encoding:"utf8",timeout:5000,env:{...process.env,GC_ADB_BIN:"/missing-adb-intentionally"}});
  assert.equal(r.status,2);
});


test("runtime reports the failed ADB stage and refuses unverifiable permissions",()=>{
  const failed=runWithMock({failPackage:true});
  assert.equal(failed.result.status,1);
  assert.match(failed.result.stderr,/ADB stage shell dumpsys package failed/);
  for(const fault of [{missingPermissions:true},{permissions:["android.permission.INTERNET"]}]){
    const {result,state}=runWithMock(fault);
    assert.equal(result.status,1);
    assert.match(result.stderr,/permissions/i);
    assert.equal(state.commands.some(c=>c.includes("am force-stop")),false);
  }
});
test("stale or failed hierarchy dumps cannot qualify the fixture",()=>{
  const {result,state}=runWithMock({badDump:true});
  assert.equal(result.status,1);
  assert.match(result.stderr,/fresh hierarchy/);
  assert.equal(state.taps,0);
  assert.equal(state.commands.some(c=>c.startsWith("exec-out cat")),false);
});

test("each hierarchy attempt uses its own shell temporary file and cleans it",()=>{
  const {result,state}=runWithMock({retryDump:true});
  assert.equal(result.status,0,result.stderr);
  assert.equal(state.dumps.length,3);
  assert.equal(new Set(state.dumps).size,3);
  assert.deepEqual(state.cleaned,state.dumps);
  assert.ok(state.dumps.every(p=>/^\/data\/local\/tmp\/gc_ui_smoke_[a-f0-9-]+\.xml$/.test(p)));
  assert.equal(state.commands.some(c=>c.includes("/sdcard/")),false);
});
test("incomplete hierarchy and cleanup failures cannot qualify",()=>{
  const partial=runWithMock({partialXml:true});
  assert.equal(partial.result.status,1);
  assert.match(partial.result.stderr,/Incomplete accessibility hierarchy/);
  assert.equal(partial.state.taps,0);
  assert.deepEqual(partial.state.cleaned,partial.state.dumps);
  const cleanup=runWithMock({failCleanup:true});
  assert.equal(cleanup.result.status,1);
  assert.match(cleanup.result.stderr,/synthetic cleanup failure/);
  assert.equal(cleanup.state.taps,0);
});

test("fixture launch must complete and identify the exact Activity",()=>{
  const {result,state}=runWithMock({badLaunch:true},["--availability","light-en"]);
  assert.equal(result.status,1);
  assert.match(result.stderr,/did not return a recognized launch status/);
  assert.equal(state.taps,0);
  assert.equal(state.commands.some(c=>c.startsWith("shell uiautomator dump")),false);
});
test("a hierarchy from the wrong fixture cannot qualify availability",()=>{
  const {result,state}=runWithMock({wrongScreen:true},["--availability","light-en"]);
  assert.equal(result.status,1);
  assert.match(result.stderr,/Synthetic UI did not become accessible/);
  assert.equal(state.taps,0);
  assert.deepEqual(state.cleaned,state.dumps);
});

test("launch wait timeout is provisional and requires exact-package interaction evidence",()=>{
  const good=runWithMock({slowLaunch:true},["--availability","light-en"]);
  assert.equal(good.result.status,0,good.result.stderr);
  assert.equal(good.state.taps,2);
  assert.match(good.result.stdout,/Launch wait timed out/);
  const wrong=runWithMock({slowLaunch:true,wrongPackage:true},["--availability","light-en"]);
  assert.equal(wrong.result.status,1);
  assert.equal(wrong.state.taps,0);
  assert.match(wrong.result.stderr,/Synthetic UI did not become accessible/);
});

test("nested labels require a unique enabled same-package clickable ancestor with containing bounds",()=>{
  const okay=runWithMock({nestedButton:true},["--availability","light-en"]);
  assert.equal(okay.result.status,0,okay.result.stderr);
  assert.equal(okay.state.taps,2);
  for(const invalid of [{foreignParent:true},{disabledParent:true},{outsideBounds:true}]){
    const bad=runWithMock({nestedButton:true,...invalid},["--availability","light-en"]);
    assert.equal(bad.result.status,1);
    assert.equal(bad.state.taps,0);
    assert.match(bad.result.stderr,/no unique enabled clickable target/);
  }
});
