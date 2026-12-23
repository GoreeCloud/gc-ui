#!/usr/bin/env node
// Opt-in, local-only Android emulator runtime smoke. No installation,
// device discovery, account access, network, telemetry or physical-device use.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";

const pkg="com.goreecloud.ui.samples.interop";
const activity=pkg+"/.IntegrationActivity";
const guard=pkg+".DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION";
const argv=process.argv.slice(2);
const variants=new Set(["light-en","dark-en-large","light-ar-large","dark-ar"]);
const availability=argv.length===4&&argv[2]==="--availability"&&variants.has(argv[3]);
if((argv.length!==2&&!availability)||argv[0]!=="--serial"||!/^emulator-[0-9]{4,5}$/.test(argv[1])) {
  console.error("Usage: node scripts/verify-android-emulator.mjs --serial emulator-NNNN [--availability CASE]");
  console.error("An existing, explicitly named test emulator is REQUIRED; physical devices are forbidden.");
  process.exitCode=2;
} else {
  const serial=argv[1];
  const variant=availability?argv[3]:null;
  const arabic=variant?.includes("-ar");
  const title=availability?"Availability runtime fixture":"GoreeCloud UI integration";
  const label=arabic?"النسخ الاحتياطي · قيد التطوير":"Backup automation · In Development";
  const feedback=arabic?"النسخ الاحتياطي قيد التطوير.":"Backup automation is in development.";
  const adbBin=process.env.GC_ADB_BIN||"adb";
  const slow=process.env.GC_ANDROID_SOFTWARE_EMULATION==="1";
  const adb=(...args)=>{
    const timeout=slow?120_000:25_000;
    const stage=args.slice(0,args[0]==="shell"?3:2).join(" ");
    const start=Date.now();
    try {
      const result=execFileSync(adbBin,["-s",serial,...args],{
        encoding:"utf8",timeout,maxBuffer:4_000_000,stdio:["ignore","pipe","pipe"]
      }).trim();
      if(slow) console.log("ADB stage "+stage+" completed in "+(Date.now()-start)+"ms");
      return result;
    } catch(err) {
      const detail=String(err.stderr||"").replace(/\s+/g," ").trim().slice(0,180);
      throw new Error("ADB stage "+stage+" failed after "+(Date.now()-start)+"ms: "+(err.code||err.signal||("exit "+err.status))+(detail?" / "+detail:""),{cause:err});
    }
  };

  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const body=async()=>{
    assert.equal(adb("get-state"),"device","Selected emulator must be online");
    assert.equal(adb("shell","getprop","ro.kernel.qemu"),"1",
      "Refusing to operate on anything but an Android emulator");
    assert.equal(adb("shell","getprop","sys.boot_completed"),"1",
      "Refusing to test before emulator boot completes");
    assert.match(adb("shell","pm","path",pkg),/^package:\/data\/app\//,
      "Dev fixture must already be installed; this command NEVER installs packages");
    const info=adb("shell","dumpsys","package",pkg);
    assert.match(info,/^[ \t]*versionName=0\.0\.0-dev[ \t]*$/m,
      "Refusing to test anything except the synthetic development fixture");
    const permissionBlock=info.match(/requested permissions:[^\S\n]*\n([\s\S]*?)\n[^\S\n]*install permissions:/);
    assert.ok(permissionBlock,"Unable to verify merged permission boundary");
    const permissions=permissionBlock[1];
    const requested=permissions.split("\n").map(s=>s.trim()).filter(Boolean);
    assert.ok(requested.length<=1&&requested.every(s=>s===guard),
      "Unexpected merged Android permissions in synthetic fixture");

    // Restart only our test fixture; no changes to other apps, system theme,
    // emulator settings, camera, accounts or user data.
    adb("shell","am","force-stop",pkg);
    assert.match(adb("shell","am","start","-n",activity),/Starting:|Warning:/);
    const snapshot=async(predicate=()=>true)=>{
      // AOSP UIAutomator may need a short moment after Activity recreation.
      for(let attempt=0;attempt<3;attempt++){
        // A new exact path per attempt avoids stale reads and external-storage
        // mount dependencies. The shell-owned temp area needs no extra permissions.
        const remote="/data/local/tmp/gc_ui_smoke_"+randomUUID()+".xml";
        try{
          const dump=adb("shell","uiautomator","dump",remote);
          assert.ok(dump.includes("dumped to: "+remote),"UIAutomator did not report a fresh hierarchy at the requested path"+(slow?": "+dump.replace(/\s+/g," ").slice(0,160):""));
          const xml=adb("exec-out","cat",remote);
          if(xml.includes('text="GoreeCloud UI integration"') && predicate(xml))return xml;
        }catch(e){if(attempt===2)throw e;}
        await delay(500);
      }
      throw Error("Expected synthetic accessibility state did not become available");
    };
    {
      const initial=await snapshot();
      if(availability){
        const occurrences=(xml,value)=>fixtureText(xml,value).length;
        assert.equal(occurrences(initial,feedback),0,"Feedback must begin hidden");
        const button=findButton(initial,label);
        const bounds=button.match(/bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]"/);
        assert.ok(bounds,"Localized native button hit bounds missing");
        const [,l,t,r,b]=bounds.map(Number);
        assert.ok(r>l&&b>t,"Native button hit rectangle invalid");
        const tap=()=>adb("shell","input","tap",String(Math.floor((l+r)/2)),String(Math.floor((t+b)/2)));
        tap();await delay(500);
        assert.equal(occurrences(await snapshot(),feedback),1,"Real tap must reveal exactly one feedback label");
        tap();await delay(500);
        assert.equal(occurrences(await snapshot(),feedback),1,"Repeated activation must not duplicate feedback");
        console.log("PASS Android availability runtime: "+variant+" / localized native button / single feedback after two taps");
        return;
      }
      assert.equal(fixtureText(initial,title).length,1);
      assert.equal(fixtureText(initial,"Local button taps: 0").length,1,
        "Restarted fixture did not begin with truthful zero state");
      assert.match(initial,/text="Development-only fixture\. No live data or services\."/);
      assert.match(initial,/text="Local task feedback"/);
      assert.match(initial,/text="Ready to count"/);
      assert.match(initial,/text="0 \/ 3"/);
      const tap=(xml,label)=>{
        const button=xml.match(new RegExp('<node\\b[^>]*\\btext="'+label+'"[^>]*>'))?.[0];
        assert.ok(button,"Accessible native Compose button label missing: "+label);
        assert.ok(button.includes('package="'+pkg+'"') && button.includes('enabled="true"'),
          "Refusing to tap a disabled or foreign UI node");
        const coords=button.match(/bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]"/);
        assert.ok(coords,"Native button has no accessible hit bounds");
        const [,left,top,right,bottom]=coords.map(Number);
        assert.ok(right>left&&bottom>top,"Native button hit rectangle invalid");
        adb("shell","input","tap",String(Math.floor((left+right)/2)),
          String(Math.floor((top+bottom)/2)));
      };
      let updated=initial;
      for(let count=1;count<=3;count++){
        tap(updated,"Count a tap");
        await delay(350);
        updated=await snapshot(xml=>xml.includes('text="Local button taps: '+count+'"'));
        assert.ok(updated.includes('text="'+count+' / 3"'),"Measured feedback does not match local count");
        assert.ok(updated.includes('text="'+(count===3?"Three taps confirmed":"Counting taps")+'"'),
          "Task phase does not match measured work");
      }
      tap(updated,"Reset count");
      const reset=await snapshot(xml=>xml.includes('text="Local button taps: 0"'));
      assert.match(reset,/text="Ready to count"/);
      assert.match(reset,/text="0 \/ 3"/);
      const mode=adb("shell","cmd","uimode","night");
      console.log("PASS Android emulator runtime: "+serial+" / "+
        "synthetic package "+pkg+" / native task 0→3→0 / "+
        "visible accessibility labels / "+mode.replace(/\s+/g," ").trim());
    }
  };
  try{await body();}catch(err){
    console.error("Emulator smoke FAILED: "+(err?.message||String(err)).slice(0,400));
    process.exitCode=1;
  }
}
