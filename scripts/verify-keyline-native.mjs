/** Native resource compile/link fixture; no install, signing, or deployment. */
import {mkdtempSync,mkdirSync,writeFileSync,copyFileSync,readdirSync,rmSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
import {writeNativePack} from "./export-keyline-native.mjs";
const variants=["rounded-stroke","rounded-two-tone","rounded-duotone","rounded-fill","sharp-stroke","sharp-two-tone","sharp-duotone","sharp-fill"];
const packs=["finance","photos","video","ai","settings-security","workspace"];
const sdk=process.env.ANDROID_SDK_ROOT||process.env.ANDROID_HOME;
if(!sdk)throw new Error("Set ANDROID_SDK_ROOT or ANDROID_HOME to the reviewed Android SDK");
const aapt=resolve(sdk,"build-tools","36.0.0","aapt2");
const jar=resolve(sdk,"platforms","android-36","android.jar");
const workspace=mkdtempSync(join(tmpdir(),"gc-keyline-native-"));
try{
 const drawable=join(workspace,"res","drawable");mkdirSync(drawable,{recursive:true});
 for(const variant of variants){
   const target=join(workspace,variant),manifest=writeNativePack(target,{packNames:packs,variant});
   assert.equal(manifest.count,58);
   for(const file of readdirSync(join(target,"drawable")))copyFileSync(join(target,"drawable",file),join(drawable,file),1);
 }
 const count=readdirSync(drawable).length;assert.equal(count,464);
 const manifestPath=join(workspace,"AndroidManifest.xml"),archive=join(workspace,"resources.zip"),apk=join(workspace,"resources-only.apk");
 writeFileSync(manifestPath,'<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.goreecloud.keyline.fixture"><uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36"/><application android:hasCode="false"/></manifest>');
 const run=args=>execFileSync(aapt,args,{encoding:"utf8",stdio:["ignore","pipe","inherit"],timeout:120000});
 console.log(run(["version"]).trim());
 run(["compile","--dir",join(workspace,"res"),"-o",archive]);
 run(["link","-I",jar,"--manifest",manifestPath,"-o",apk,archive]);
 assert.ok(statSync(apk).size>0);
 console.log(JSON.stringify({compiledResources:count,variants:variants.length,fixtureBytes:statSync(apk).size,installed:false}));
}finally{rmSync(workspace,{recursive:true,force:true});}
