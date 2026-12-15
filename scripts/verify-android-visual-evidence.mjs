#!/usr/bin/env node
/** Offline integrity verification only; no device access or release decision. */
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pngReceipt} from './record-browser-evidence.mjs';

const digest = data => createHash('sha256').update(data).digest('hex');
const sha = /^[a-f0-9]{40}$/;
const hash = /^[a-f0-9]{64}$/;
const filename = /^gc-ui-android-[a-z0-9-]{1,90}\.png$/;
const forms = ['phone','tablet'];
const sections = ['controls','text','menus'];
const modes = ['light','dark'];
const accents = ['neutral','iris','lagoon','ember','moss'];
const baseline = forms.flatMap(form=>sections.flatMap(section=>modes.map(mode=>[form,section,mode].join('/'))));
const paletteCases = accents.flatMap(accent=>modes.map(mode=>[accent,mode].join('/')));
function requireCondition(ok, message) { if(!ok) throw new Error(message); }
function boundedNumber(value,min,max) { return Number.isFinite(value)&&value>=min&&value<=max; }

export function verifyAndroidVisualEvidence(manifest, assets, apk, expectedSource, expectedApkSha) {
  requireCondition(sha.test(expectedSource||'')&&hash.test(expectedApkSha||''),'Expected source and APK digest required');
  requireCondition(manifest?.schemaVersion===1&&manifest.kind==='android-visual-lab-evidence'&&
    manifest.status==='development-evidence-not-stable'&&manifest.packageName==='com.goreecloud.ui.samples.interop'&&
    manifest.versionName==='0.0.0-dev','Invalid development fixture receipt');
  requireCondition(manifest.sourceSha===expectedSource&&manifest.apkSha256===expectedApkSha,'Source or APK receipt mismatch');
  requireCondition(Buffer.isBuffer(apk)&&apk.length>0&&apk.length<=128*1024*1024&&
    digest(apk)===expectedApkSha,'APK bytes do not match expected digest');
  const entries=manifest.captures;
  requireCondition(Array.isArray(entries)&&entries.length>0&&entries.length<=64&&
    assets instanceof Map&&assets.size===entries.length,'Missing, unexpected or excessive captures');
  const names=new Set(), covered=new Set(), paletteCovered=new Set();
  for(const entry of entries) {
    requireCondition(entry&&filename.test(entry.name||'')&&!names.has(entry.name),'Invalid or duplicate capture name');
    names.add(entry.name);
    requireCondition(forms.includes(entry.formFactor)&&sections.includes(entry.section)&&modes.includes(entry.appearance)&&
      accents.includes(entry.accent)&&['emulator','physical'].includes(entry.deviceKind)&&
      Number.isInteger(entry.androidApi)&&boundedNumber(entry.androidApi,26,100)&&
      Number.isInteger(entry.densityDpi)&&boundedNumber(entry.densityDpi,80,1000)&&
      boundedNumber(entry.fontScale,0.5,4)&&['ltr','rtl'].includes(entry.direction)&&
      ['bottom','rail'].includes(entry.navigation)&&typeof entry.reducedMotion==='boolean'&&
      typeof entry.capturedAt==='string'&&/^\d{4}-\d\d-\d\dT/.test(entry.capturedAt)&&
      Number.isFinite(Date.parse(entry.capturedAt)),'Incomplete capture configuration');
    const bytes=assets.get(entry.name);
    requireCondition(Buffer.isBuffer(bytes)&&bytes.length<=16*1024*1024,'Missing or oversized screenshot');
    const receipt=pngReceipt(entry.name,bytes);
    for(const field of ['width','height','bytes','sha256']) {
      requireCondition(receipt[field]===entry[field],'Screenshot '+entry.name+' failed '+field+' integrity check');
    }
    covered.add([entry.formFactor,entry.section,entry.appearance].join('/'));
    paletteCovered.add([entry.accent,entry.appearance].join('/'));
  }
  return {
    sourceSha:expectedSource,apkSha256:expectedApkSha,
    verifiedCaptureFiles:entries.length,
    baselineCoverage:{present:baseline.filter(id=>covered.has(id)),missing:baseline.filter(id=>!covered.has(id))},
    paletteCoverage:{present:paletteCases.filter(id=>paletteCovered.has(id)),missing:paletteCases.filter(id=>!paletteCovered.has(id))},
    integrityVerified:true,deviceProvenanceVerified:false,visualAcceptance:false,stableReleaseReady:false
  };
}

function boundedFile(path,max) {
  const stat=lstatSync(path);
  requireCondition(stat.isFile()&&stat.size>0&&stat.size<=max,'Invalid or oversized file: '+path);
  return readFileSync(path);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if(args.length!==10||args[0]!=='--source-sha'||args[2]!=='--apk-sha'||args[4]!=='--apk'||
     args[6]!=='--manifest'||args[8]!=='--screenshots') {
    console.error('Usage: node scripts/verify-android-visual-evidence.mjs --source-sha SHA --apk-sha SHA256 --apk app-debug.apk --manifest receipt.json --screenshots directory');
    process.exitCode=2;
  } else try {
    const manifest=JSON.parse(boundedFile(resolve(args[7]),262144).toString('utf8'));
    const apk=boundedFile(resolve(args[5]),128*1024*1024);
    const dir=resolve(args[9]);
    requireCondition(lstatSync(dir).isDirectory(),'Capture directory must be a real directory');
    const names=readdirSync(dir);
    requireCondition(names.length>0&&names.length<=64,'Invalid capture directory size');
    const assets=new Map(names.map(name=>{
      requireCondition(filename.test(name),'Unexpected capture directory entry: '+name);
      return [name,boundedFile(join(dir,name),16*1024*1024)];
    }));
    console.log(JSON.stringify(verifyAndroidVisualEvidence(manifest,assets,apk,args[1],args[3]),null,2));
  } catch(error) {
    console.error('Android visual evidence rejected: '+error.message);
    process.exitCode=1;
  }
}
