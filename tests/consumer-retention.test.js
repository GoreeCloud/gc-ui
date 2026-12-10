import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,unlinkSync,symlinkSync,rmSync,realpathSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,dirname} from "node:path";
import {verifyRetention} from "../scripts/verify-consumer-retention.mjs";
const digest=b=>createHash("sha256").update(b).digest("hex");
const verifierFiles=["scripts/consumer-run-evidence.mjs","scripts/verify-consumer-run.mjs","scripts/consumer-conformance.mjs","scripts/record-browser-evidence.mjs","registry/consumer-run-contracts.v1.json","tests/consumer-run-evidence.test.js","package.json"];
function fixture(t){
 const root=mkdtempSync(join(realpathSync(tmpdir()),"gc-retention-test-"));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const files=[];
 const put=(p,b)=>{mkdirSync(dirname(join(root,p)),{recursive:true});writeFileSync(join(root,p),b);files.push({path:p,bytes:b.length,sha256:digest(b)});};
 for(const p of verifierFiles)put("verifier/"+p,Buffer.from("inert synthetic fixture "+p));
 const receipt=Buffer.from("synthetic receipt");
 put("sample/receipt.json",receipt);put("sample/harness.mjs",Buffer.from("never execute"));
 for(const e of ["chromium","firefox","webkit"])put("sample/"+e+"/"+e+".json",Buffer.from("[]"));
 const m={schema:"gc.consumer-retention.v1",verifierSourceSha:"a".repeat(40),receiptDigests:{sample:digest(receipt)},provenance:"retrospective-caller-supplied",acceptance:"not-assessed",files};
 const pin=()=>{const raw=Buffer.from(JSON.stringify(m));writeFileSync(join(root,"retention-manifest.json"),raw);return digest(raw);};
 const hash=pin();
 return {root,m,hash,pin};
}
test("verifies complete pinned inventory without executing its files",t=>{
 const f=fixture(t);const r=verifyRetention(f.root,f.hash);assert.equal(r.payloadFiles,12);assert.equal(r.totalFiles,13);assert.equal(r.acceptance,"not-assessed");assert.equal(r.consumers,1);
});
test("requires independent manifest digest and rejects changed manifest",t=>{
 const f=fixture(t);assert.throws(()=>verifyRetention(f.root,"0".repeat(64)),/digest mismatch/);f.m.acceptance="pass";f.pin();assert.throws(()=>verifyRetention(f.root,f.hash),/digest mismatch/);
});
test("rejects missing, altered, extra and nonregular payload",t=>{
 const f=fixture(t),p=join(f.root,"sample/harness.mjs"),original=readFileSync(p);
 writeFileSync(p,Buffer.from("changed"));assert.throws(()=>verifyRetention(f.root,f.hash),/integrity mismatch/);
 unlinkSync(p);assert.throws(()=>verifyRetention(f.root,f.hash),/Missing retention file/);
 symlinkSync("receipt.json",p);assert.throws(()=>verifyRetention(f.root,f.hash),/Nonregular/);
 unlinkSync(p);writeFileSync(p,original);writeFileSync(join(f.root,"unexpected"),"extra");assert.throws(()=>verifyRetention(f.root,f.hash),/Unexpected file/);
});
test("rejects duplicate, escaping or unapproved paths even in a newly pinned manifest",t=>{
 const f=fixture(t);const original=f.m.files[0];f.m.files.push(original);assert.throws(()=>verifyRetention(f.root,f.pin()),/Invalid payload/);f.m.files.pop();
 for(const path of ["../outside","sample/../../escape","sample/private.txt"]){f.m.files[0]={...original,path};assert.throws(()=>verifyRetention(f.root,f.pin()),/Invalid payload|Unexpected payload/);}
});
test("rejects forged acceptance and detached receipt digests",t=>{
 const f=fixture(t);f.m.acceptance="passed";assert.throws(()=>verifyRetention(f.root,f.pin()),/Unsupported/);f.m.acceptance="not-assessed";f.m.receiptDigests.sample="0".repeat(64);assert.throws(()=>verifyRetention(f.root,f.pin()),/Missing receipt or harness/);
});
