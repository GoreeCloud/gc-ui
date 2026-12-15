import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pngReceipt} from '../scripts/record-browser-evidence.mjs';
import {verifyAndroidVisualEvidence} from '../scripts/verify-android-visual-evidence.mjs';

const source='a'.repeat(40);
const apk=Buffer.from('synthetic unit-test bytes, not an APK');
const apkSha=createHash('sha256').update(apk).digest('hex');
function fixture() {
  // Synthetic header bytes for testing metadata checks, never runtime evidence.
  const png=Buffer.alloc(11000);
  Buffer.from('89504e470d0a1a0a','hex').copy(png);
  png.writeUInt32BE(13,8); png.write('IHDR',12);
  png.writeUInt32BE(1080,16); png.writeUInt32BE(1920,20);
  const name='gc-ui-android-phone-controls-light.png';
  const assets=new Map([[name,png]]);
  const entry={...pngReceipt(name,png),formFactor:'phone',section:'controls',
    appearance:'light',accent:'lagoon',deviceKind:'emulator',androidApi:36,
    densityDpi:420,fontScale:1,direction:'ltr',navigation:'bottom',reducedMotion:false,
    capturedAt:'2026-12-15T13:40:00Z'};
  return {assets,manifest:{schemaVersion:1,kind:'android-visual-lab-evidence',
    status:'development-evidence-not-stable',packageName:'com.goreecloud.ui.samples.interop',
    versionName:'0.0.0-dev',sourceSha:source,apkSha256:apkSha,captures:[entry]}};
}
test('integrity receipt reports partial coverage without qualifying device or release',()=>{
  const {manifest,assets}=fixture();
  const result=verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha);
  assert.deepEqual(result.baselineCoverage.present,['phone/controls/light']);
  assert.equal(result.baselineCoverage.missing.length,11);
  assert.equal(result.integrityVerified,true);
  assert.equal(result.deviceProvenanceVerified,false);
  assert.equal(result.visualAcceptance,false);
  assert.equal(result.stableReleaseReady,false);
});
test('rejects stale, incomplete, altered and mismatched evidence',()=>{
  for(const change of [
    m=>m.sourceSha='b'.repeat(40),m=>m.apkSha256='c'.repeat(64),
    m=>m.status='stable',m=>m.versionName='1.0.0',
    m=>m.captures[0].fontScale=0,m=>delete m.captures[0].navigation,
    m=>m.captures[0].sha256='d'.repeat(64),m=>m.captures[0].width++,
    m=>m.captures[0].name='../outside.png',m=>m.captures[0].appearance='auto'
  ]) {
    const {manifest,assets}=fixture();change(manifest);
    assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha));
  }
  const {manifest,assets}=fixture();
  assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,Buffer.from('wrong'),source,apkSha));
  const data=assets.values().next().value;data[100]=1;
  assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha));
});
test('rejects extra captures, missing files and duplicated receipt rows',()=>{
  const {manifest,assets}=fixture();
  const [name,data]=assets.entries().next().value;
  assets.set('gc-ui-android-extra.png',data);
  assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha));
  manifest.captures.push({...manifest.captures[0]});
  assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha));
  assets.delete(name);
  assert.throws(()=>verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha));
});

test('palette coverage is independent of the viewport baseline and cannot imply acceptance',()=>{
  const {manifest,assets}=fixture();
  const result=verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha);
  assert.deepEqual(result.paletteCoverage.present,['lagoon/light']);
  assert.equal(result.paletteCoverage.missing.length,9);
  const original=manifest.captures[0];
  const data=assets.get(original.name);
  manifest.captures=[];assets.clear();
  for(const accent of ['neutral','iris','lagoon','ember','moss']) {
    for(const appearance of ['light','dark']) {
      const name='gc-ui-android-palette-'+accent+'-'+appearance+'.png';
      assets.set(name,data);
      manifest.captures.push({...original,name,accent,appearance,formFactor:'tablet',navigation:'rail'});
    }
  }
  const complete=verifyAndroidVisualEvidence(manifest,assets,apk,source,apkSha);
  assert.equal(complete.paletteCoverage.present.length,10);
  assert.deepEqual(complete.paletteCoverage.missing,[]);
  assert.equal(complete.baselineCoverage.missing.length,10);
  assert.equal(complete.visualAcceptance,false);
  assert.equal(complete.stableReleaseReady,false);
});
