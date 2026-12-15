import test from 'node:test';
import assert from 'node:assert/strict';
import {captureLab} from '../scripts/capture-android-lab.mjs';

const options={serial:'emulator-5556',acknowledgement:'dedicated-synthetic-lab',
  sourceSha:'a'.repeat(40),apkSha256:'b'.repeat(64),name:'gc-ui-android-controls-light.png'};
const pkg='com.goreecloud.ui.samples.interop';
const png=Buffer.alloc(11000);
Buffer.from('89504e470d0a1a0a','hex').copy(png);
png.writeUInt32BE(13,8); png.write('IHDR',12);
png.writeUInt32BE(1080,16); png.writeUInt32BE(1920,20);
function mock(overrides={}) {
  const calls=[];
  let foregroundCount=0;
  const adb=(...args)=>{
    const key=args.join(' '); calls.push(key);
    if(key==='shell dumpsys activity activities') {
      foregroundCount++;
      return overrides.foreground?.(foregroundCount)??'topResumedActivity=ActivityRecord{123 u0 '+pkg+'/.ExpressiveLabActivity t1}';
    }
    const data={
      'get-state':'device','shell getprop ro.kernel.qemu':'1',
      'shell getprop sys.boot_completed':'1','emu avd name':'GC_UI_QA_PHONE_API35\r\nOK',
      ['shell dumpsys package '+pkg]:'versionName=0.0.0-dev\nrequested permissions:\n  '+pkg+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION\ninstall permissions:',
      ['shell pm path '+pkg]:'package:/data/app/~~abc/'+pkg+'-x/base.apk',
      ['shell sha256sum /data/app/~~abc/'+pkg+'-x/base.apk']:options.apkSha256+'  base.apk',
      'shell getprop ro.build.version.sdk':'35','exec-out screencap -p':png
    };
    if(Object.hasOwn(overrides,key)) return overrides[key];
    assert.ok(Object.hasOwn(data,key),'Unexpected ADB operation: '+key);
    return data[key];
  };
  return {adb,calls};
}
test('dedicated lab captures are bound to trusted APK and source, not accepted automatically',()=>{
  const {adb,calls}=mock();
  const result=captureLab(options,adb);
  assert.equal(result.receipt.apkSha256,options.apkSha256);
  assert.equal(result.receipt.width,1080);
  assert.equal(result.receipt.visualAcceptance,false);
  assert.equal(result.receipt.configurationReviewRequired,true);
  assert.equal(calls.filter(x=>x==='exec-out screencap -p').length,1);
  assert.equal(calls.filter(x=>x==='shell dumpsys activity activities').length,2);
});
test('unapproved devices and wrong builds are rejected before capture',()=>{
  for(const overrides of [
    {'shell getprop ro.kernel.qemu':'0'},
    {'emu avd name':'GoreeCloud_AndroidPreview_API36\nOK'},
    {'shell getprop sys.boot_completed':'0'},
    {['shell dumpsys package '+pkg]:'versionName=1.0'},
    {['shell sha256sum /data/app/~~abc/'+pkg+'-x/base.apk']:'c'.repeat(64)},
    {foreground:()=> 'topResumedActivity=ActivityRecord{123 u0 another.app/.MainActivity t1}'}
  ]) {
    const {adb,calls}=mock(overrides);
    assert.throws(()=>captureLab(options,adb));
    assert.ok(!calls.includes('exec-out screencap -p'));
  }
  const {adb,calls}=mock();
  assert.throws(()=>captureLab({...options,acknowledgement:''},adb));
  assert.equal(calls.length,0);
});
test('a foreground change after screenshot prevents returning or saving evidence',()=>{
  const {adb}=mock({foreground:n=>n===1?'topResumedActivity=ActivityRecord{123 u0 '+pkg+'/.ExpressiveLabActivity t1}':'topResumedActivity=ActivityRecord{123 u0 another.app/.MainActivity t1}'});
  assert.throws(()=>captureLab(options,adb),/sole top resumed/);
});
