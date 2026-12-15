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
    assert.match(info,/versionName=0\.0\.0-dev\b/,
      "Refusing to test anything except the synthetic development fixture");
    const permissions=info.match(/requested permissions:[ \t]*\n([\s\S]*?)\n\s*install permissions:/);
    assert.ok(permissions,"Unable to verify requested permissions in synthetic fixture");
    const requested=permissions[1].split("\n").map(s=>s.trim()).filter(Boolean);
    assert.ok(requested.length<=1&&requested.every(s=>s===guard),
      "Unexpected merged Android permissions in synthetic fixture");

    // Restart only our test fixture; no changes to other apps, system theme,
    // emulator settings, camera, accounts or user data.
    adb("shell","am","force-stop",pkg);
    const launch=adb("shell","am","start","-W","-n",activity,...(availability?["--es","gc_availability_fixture",variant]:[]));
    const launchStatus=launch.match(/^Status: (ok|timeout)\s*$/m)?.[1];
    assert.ok(launchStatus,"Synthetic Activity did not return a recognized launch status");
    const reportedActivity=launch.match(/^Activity: (.+)$/m)?.[1]?.trim();
    if(reportedActivity||launchStatus==="ok"){
      assert.ok(reportedActivity===activity||reportedActivity===pkg+"/"+pkg+".IntegrationActivity",
        "Unexpected launched Activity");
    }
    // Slow software emulation can return a wait timeout before the frame settles.
    // A timeout is provisional, never a pass: every subsequent snapshot must
    // contain the expected title in this exact package, and real taps must pass.
    if(launchStatus==="timeout")console.log("Launch wait timed out; requiring fresh native fixture evidence");
    const fixtureNodes=xml=>(xml.match(/<node\b[^>]*>/g)||[]).filter(n=>n.includes('package="'+pkg+'"'));
    const fixtureText=(xml,value)=>fixtureNodes(xml).filter(n=>n.includes('text="'+value+'"'));
    const snapshot=async()=>{
      // AOSP UIAutomator may need a short moment after Activity recreation.
      for(let attempt=0;attempt<3;attempt++){
        // A new exact path per attempt avoids stale reads and external-storage
        // mount dependencies. The shell-owned temp area needs no extra permissions.
        const remote="/data/local/tmp/gc_ui_smoke_"+randomUUID()+".xml";
        try{
          const dump=adb("shell","uiautomator","dump",remote);
          assert.ok(dump.includes("dumped to: "+remote),"UIAutomator did not report a fresh hierarchy at the requested path"+(slow?": "+dump.replace(/\s+/g," ").slice(0,160):""));
          const xml=adb("exec-out","cat",remote);
          assert.match(xml,/<hierarchy\b[\s\S]*<\/hierarchy>/,"Incomplete accessibility hierarchy");
          if(fixtureText(xml,title).length===1)return xml;
          // Do not log raw hierarchy text. Report only known fixture markers.
          if(slow) console.log("Hierarchy missing expected fixture title: nodes="+
            (xml.match(/<node\b/g)||[]).length+
            ", counter="+xml.includes('text="GoreeCloud UI integration"')+
            ", availability="+xml.includes('text="Availability runtime fixture"')+
            ", fixturePackage="+xml.includes('package="'+pkg+'"'));
        }catch(e){if(attempt===2)throw e;if(slow)console.log("Hierarchy attempt "+(attempt+1)+" failed: "+e.message);}
        finally{
          // Remove only this invocation's generated temporary file. Cleanup failure
          // is a failed qualification, not a silently ignored device error.
          adb("shell","rm","-f",remote);
        }
        await delay(500);
      }
      throw Error("Synthetic UI did not become accessible");
    };
    {
      const initial=await snapshot();
      if(availability){
        const occurrences=(xml,value)=>fixtureText(xml,value).length;
        assert.equal(occurrences(initial,feedback),0,"Feedback must begin hidden");
        const button=fixtureNodes(initial).find(n=>n.includes('text="'+label+'"')&&n.includes('clickable="true"'));
        assert.ok(button,"Localized clickable native Compose button missing");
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
      assert.equal(fixtureText(initial,"Development-only fixture. No live data or services.").length,1);
      const button=fixtureText(initial,"Count a tap").find(n=>n.includes('clickable="true"'));
      assert.ok(button,"Accessible native Compose button label missing");
      const coords=button.match(/bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]"/);
      assert.ok(coords,"Native button has no accessible hit bounds");
      const [,left,top,right,bottom]=coords.map(Number);
      assert.ok(right>left&&bottom>top,"Native button hit rectangle invalid");
      adb("shell","input","tap",String(Math.floor((left+right)/2)),
        String(Math.floor((top+bottom)/2)));
      await delay(500);
      const updated=await snapshot();
      assert.equal(fixtureText(updated,"Local button taps: 1").length,1,
        "Real emulator tap did not update visible Compose state");
      const mode=adb("shell","cmd","uimode","night");
      console.log("PASS Android emulator runtime: "+serial+" / "+
        "synthetic package "+pkg+" / native button 0→1 / "+
        "visible accessibility labels / "+mode.replace(/\s+/g," ").trim());
    }
  };
  try{await body();}catch(err){
    console.error("Emulator smoke FAILED: "+(err?.message||String(err)).slice(0,400));
    process.exitCode=1;
  }
}
