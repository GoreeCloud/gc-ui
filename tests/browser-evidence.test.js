import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pngReceipt,verifyScreenshotManifest,MAX_SCREENSHOTS,MAX_SCREENSHOT_BYTES,MAX_ARCHIVE_BYTES } from "../scripts/record-browser-evidence.mjs";
const signature=Buffer.from("89504e470d0a1a0a","hex");
const png=(width,height)=>{const b=Buffer.alloc(10200);signature.copy(b,0);b.writeUInt32BE(13,8);b.write("IHDR",12,"ascii");b.writeUInt32BE(width,16);b.writeUInt32BE(height,20);return b;};
const sha="540c3e049048e08edc7aec316b059cf02534f342";
const familyFrames=Object.fromEntries(["buttons","composers","search","menus","styles","menu-open","composer-email","composer-note","search-scoped","menu-descriptive","menu-grouped","style-lens","split-open","composer-media","composer-reply","context-open","toolbars","toolbar-selection"].flatMap(f=>[[1440,900],[390,844],[320,760]].map(([w,h])=>["gc-ui-families-"+f+"-"+w+".png",[w,h]])));
Object.assign(familyFrames,Object.fromEntries(["buttons","composers","search","menus","styles","toolbars"].map(f=>["gc-ui-families-rtl-"+f+".png",[390,844]])));
const navFrames=Object.fromEntries(["top","segmented","inline","stacked","path","rail","viewport","window"].flatMap(p=>[[1440,900],[390,844],[320,760]].map(([w,h])=>["gc-ui-nav-"+p+"-"+w+".png",[w,h]])));
Object.assign(navFrames,Object.fromEntries(["top","segmented","inline","stacked","path","rail","viewport","window"].map(p=>["gc-ui-nav-rtl-text-"+p+".png",[p==="rail"?820:390,900]])));
const workspaceFrames=Object.fromEntries([[1440,900],[390,844],[320,760]].flatMap(([w,h])=>[["gc-ui-workspace-"+w+".png",[w,h]],["gc-ui-workspace-selected-"+w+".png",[w,h]]]));workspaceFrames["gc-ui-workspace-rtl.png"]=[390,844];workspaceFrames["gc-ui-workspace-empty-390.png"]=[390,844];workspaceFrames["gc-ui-workspace-selected-rtl.png"]=[390,844];
const contentFirst={"gc-ui-content-first-320-light-browse.png":[320,844],"gc-ui-content-first-320-light-selected.png":[320,844],"gc-ui-content-first-390-light-browse.png":[390,844],"gc-ui-content-first-390-light-selected.png":[390,844],"gc-ui-content-first-390-dark-browse.png":[390,844],"gc-ui-content-first-390-dark-selected.png":[390,844],"gc-ui-content-first-900-dark-browse.png":[900,844],"gc-ui-content-first-900-dark-selected.png":[900,844],"gc-ui-content-first-1440-light-browse.png":[1440,844],"gc-ui-content-first-1440-light-selected.png":[1440,844],"gc-ui-content-first-1440-dark-browse.png":[1440,844],"gc-ui-content-first-1440-dark-selected.png":[1440,844]};
test("browser QA screenshot receipts hash real PNG bytes and validate reference pixel dimensions",()=>{
 const x=pngReceipt("gc-ui-light-desktop.png",png(1440,900));
 assert.equal(x.width,1440);assert.equal(x.height,900);
 assert.match(x.sha256,/^[a-f0-9]{64}$/);
 assert.throws(()=>pngReceipt("gc-ui-light-desktop.png",png(100,100)),/viewport/);
 assert.throws(()=>pngReceipt("gc-ui-light-mobile-320.png",png(390,760)),/viewport/);
 assert.throws(()=>pngReceipt("../escape.png",png(320,760)),/file name/);
 assert.throws(()=>pngReceipt("gc-ui-dark-mobile.png",Buffer.alloc(100)),/PNG/);
 const bad=png(390,844);bad[0]=0;
 assert.throws(()=>pngReceipt("gc-ui-dark-mobile.png",bad),/PNG/);
});
test("manifest requires exact source, actual Chromium version, baseline frames and broad coverage",()=>{
 const names=["gc-ui-light-desktop.png","gc-ui-dark-mobile.png","gc-ui-light-mobile-320.png",
   ...Object.keys(contentFirst),...Object.keys(familyFrames),...Object.keys(navFrames),...Object.keys(workspaceFrames),...Array.from({length:50},(_,i)=>"gc-ui-extra-"+i+".png")];
 const files=names.map((name,i)=>pngReceipt(name,i===0?png(1440,900):i===1?png(390,844):i===2?png(320,760):png(...(contentFirst[name]??familyFrames[name]??navFrames[name]??workspaceFrames[name]??[390,844]))));
 const scope={sourceSha:sha,browserVersion:"Chromium 141.0.7000.0",files};
 assert.equal(verifyScreenshotManifest(scope),true);
 const expanded=[...files,...Array.from({length:MAX_SCREENSHOTS-files.length},(_,i)=>({...files[0],name:"gc-ui-expanded-"+i+".png"}))];
 assert.equal(expanded.length,320);
 assert.equal(verifyScreenshotManifest({...scope,files:expanded}),true);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:[...expanded,{...files[0],name:"gc-ui-over-limit.png"}]}),/bounded limit/);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:files.map(f=>({...f,bytes:MAX_SCREENSHOT_BYTES}))}),/byte budget/);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:files.map((f,i)=>i?f:{...f,bytes:MAX_SCREENSHOT_BYTES+1})}),/size metadata/);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:files.map((f,i)=>i?f:{...f,width:100})}),/viewport/);
 assert.equal(MAX_ARCHIVE_BYTES,256*1024*1024);
 assert.throws(()=>verifyScreenshotManifest({...scope,sourceSha:"wrong"}),/Source commit/);
 assert.throws(()=>verifyScreenshotManifest({...scope,browserVersion:"unknown"}),/Browser version/);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:files.slice(0,3)}),/coverage floor/);
 assert.throws(()=>verifyScreenshotManifest({...scope,files:[...files.slice(0,52),files[0]]}),/Duplicate/);
 for(const name of Object.keys({...contentFirst,...familyFrames,...navFrames,...workspaceFrames})){
   assert.throws(()=>verifyScreenshotManifest({...scope,files:files.filter(x=>x.name!==name)}),/Missing required reference viewport/);
   assert.throws(()=>pngReceipt(name,png(100,100)),/viewport/);
 }
});
test("CI captures Chromium version and screenshot hashes after browser/installed-package checks",()=>{
 const ci=readFileSync(new URL("../.github/workflows/ci.yml",import.meta.url),"utf8");
 const a=ci.indexOf("Exercise offline-installed foundation inside Chromium");
 const b=ci.indexOf("Record exact Chromium binary and PNG hashes");
 const c=ci.indexOf("Preserve generated screenshots");
 assert.ok(a!==-1&&b>a&&c>b,"Manifest recording follows successful browser checks");
 assert.match(ci,/qa\/browser-evidence\.json/);
 assert.match(ci,/node scripts\/record-browser-evidence\.mjs/);
});
