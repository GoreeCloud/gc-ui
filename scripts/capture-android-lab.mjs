#!/usr/bin/env node
/** Opt-in screenshot capture on a dedicated QA emulator, never a consumer app. */
import {execFileSync} from 'node:child_process';
import {writeFileSync, realpathSync, lstatSync} from 'node:fs';
import {dirname, basename, relative, isAbsolute, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {pngReceipt} from './record-browser-evidence.mjs';

const pkg='com.goreecloud.ui.samples.interop';
const dedicatedAvds=new Set(['GC_UI_QA_PHONE_API35','GC_UI_QA_TABLET_API36']);
function check(condition,message) { if(!condition) throw new Error(message); }

export function captureLab({serial, acknowledgement, sourceSha, apkSha256, name}, adb) {
  check(acknowledgement==='dedicated-synthetic-lab','Dedicated synthetic-lab acknowledgement required');
  check(/^emulator-[0-9]{4,5}$/.test(serial||''),'Explicit emulator serial required');
  check(/^[a-f0-9]{40}$/.test(sourceSha||'')&&/^[a-f0-9]{64}$/.test(apkSha256||''),'Trusted source and APK digests required');
  check(/^gc-ui-android-[a-z0-9-]{1,90}\.png$/.test(name||''),'Invalid screenshot name');
  const str=(...args)=>String(adb(...args)).trim();
  check(str('get-state')==='device','Emulator not online');
  check(str('shell','getprop','ro.kernel.qemu')==='1','Physical devices are forbidden');
  check(str('shell','getprop','sys.boot_completed')==='1','Emulator boot incomplete');
  const avd=str('emu','avd','name').split(/\r?\n/)[0].trim();
  check(dedicatedAvds.has(avd),'Not an approved dedicated GC UI QA emulator');
  const info=str('shell','dumpsys','package',pkg);
  check(/^\s*versionName=0\.0\.0-dev[ \t]*$/m.test(info),'Unexpected fixture version');
  const requested=info.match(/requested permissions:[^\S\n]*\n([\s\S]*?)\n[^\S\n]*install permissions:/);
  check(requested,'Unable to verify fixture permission boundary');
  const permissions=requested[1].split('\n').map(s=>s.trim()).filter(Boolean);
  check(permissions.length<=1&&permissions.every(s=>s===pkg+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'),'Unexpected fixture permissions');
  const installed=str('shell','pm','path',pkg);
  const path=installed.match(/^package:(\/data\/app\/[A-Za-z0-9_~./=+-]+\/base\.apk)$/);
  check(path&&!path[1].split('/').includes('..'),'Expected one installed base APK');
  const installedHash=()=>str('shell','sha256sum',path[1]).split(/\s+/)[0];
  check(installedHash()===apkSha256,'Installed APK does not match trusted digest');
  const foreground=()=>{
    const rows=str('shell','dumpsys','activity','activities').split('\n').filter(s=>s.includes('topResumedActivity='));
    check(rows.length===1&&/\bcom\.goreecloud\.ui\.samples\.interop\/(?:\.ExpressiveLabActivity|com\.goreecloud\.ui\.samples\.interop\.ExpressiveLabActivity)(?=\s|\})/.test(rows[0]),'Visual lab must be the sole top resumed activity');
  };
  const androidApi=Number(str('shell','getprop','ro.build.version.sdk'));
  check(Number.isInteger(androidApi)&&androidApi>=26&&androidApi<=100,'Invalid Android API');
  foreground();
  const png=adb('exec-out','screencap','-p');
  foreground();
  check(installedHash()===apkSha256,'Installed APK changed during capture');
  check(Buffer.isBuffer(png)&&png.length<=16*1024*1024,'Invalid or oversized screenshot');
  const screenshot=pngReceipt(name,png);
  return {png,receipt:{sourceSha,apkSha256,avd,androidApi,deviceKind:'emulator',
    capturedAt:new Date().toISOString(),...screenshot,
    configurationReviewRequired:true,visualAcceptance:false,stableReleaseReady:false}};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if(args.length!==8||args[0]!=='--serial'||args[2]!=='--source-sha'||args[4]!=='--apk-sha'||args[6]!=='--output') {
    console.error('Usage: GC_ANDROID_LAB_ACK=dedicated-synthetic-lab node scripts/capture-android-lab.mjs --serial emulator-NNNN --source-sha SHA --apk-sha SHA256 --output /private/path/gc-ui-android-case.png');
    process.exitCode=2;
  } else try {
    const output=resolve(args[7]), parent=realpathSync(dirname(output));
    const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
    const rel=relative(root,parent);
    check(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel),'Output must be outside source checkout');
    check(lstatSync(parent).isDirectory(),'Output directory must already exist');
    const result=captureLab({serial:args[1],sourceSha:args[3],apkSha256:args[5],
      acknowledgement:process.env.GC_ANDROID_LAB_ACK,name:basename(output)},(...adbArgs)=>
      execFileSync(process.env.GC_ADB_BIN||'adb',['-s',args[1],...adbArgs],
        {timeout:30000,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']}));
    writeFileSync(resolve(parent,basename(output)),result.png,{flag:'wx',mode:0o600});
    console.log(JSON.stringify(result.receipt,null,2));
  } catch(error) {
    console.error('Lab capture rejected: '+String(error?.message||error).slice(0,300));
    process.exitCode=1;
  }
}
