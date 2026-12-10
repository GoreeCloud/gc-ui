#!/usr/bin/env node
// Offline comparison against an independently retained digest. Never executes archived code.
import {createHash} from "node:crypto";
import {lstatSync,realpathSync,readFileSync,readdirSync} from "node:fs";
import {isAbsolute,resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {validateSource,snapshotBuild,unchanged} from "./run-consumer-execution.mjs";
import {inspectConsumerRun,consumerReceiptBytes,getConsumerContract} from "./consumer-run-evidence.mjs";
const insist=(ok,msg)=>{if(!ok)throw new Error(msg)};
const digest=b=>createHash("sha256").update(b).digest("hex");
const hash=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const engines=["chromium","firefox","webkit"];
function regularDirectory(p){
  insist(isAbsolute(p)&&resolve(p)===p&&realpathSync(p)===p&&lstatSync(p).isDirectory(),"Expected regular absolute directory");
}
function read(p,max=16*1024*1024){
  const s=lstatSync(p);
  insist(s.isFile()&&s.size>0&&s.size<=max,"Expected bounded regular file");
  const b=readFileSync(p),end=lstatSync(p);
  insist(b.length===s.size&&end.size===s.size&&end.mtimeMs===s.mtimeMs&&end.ctimeMs===s.ctimeMs,"File changed during read");
  return b;
}
export function readPinnedExecution(bytes,expectedDigest){
  insist(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=1024*1024&&hash(expectedDigest)&&digest(bytes)===expectedDigest,"Execution receipt digest mismatch");
  const j=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  insist(j.schema==="gc.consumer-execution-receipt.v1"&&j.provenance==="local-execution-observed"&&j.signed===false&&j.acceptance==="not-assessed","Unsupported execution receipt");
  insist(["calendar-web-phase10","database-web-phase15"].includes(j.contractId),"Unsupported execution contract");
  const steps=j.contractId==="calendar-web-phase10"?["vite",...engines]:["typescript","vite",...engines];
  insist(Array.isArray(j.steps)&&j.steps.length===steps.length&&j.steps.every((s,i)=>s.label===steps[i]&&s.exitCode===0),"Unexpected execution steps");
  insist(hash(j.inputManifestSha256)&&hash(j.registrySha256)&&hash(j.consumerReceiptSha256),"Invalid receipt linkage");
  insist(Array.isArray(j.sources)&&Array.isArray(j.build),"Missing source/build evidence");
  return j;
}
export function compareExecution(j,{inputBytes,registryBytes,sources,build,consumerReceipt}){
  insist(digest(inputBytes)===j.inputManifestSha256&&digest(registryBytes)===j.registrySha256,"Registry binding mismatch");
  const c=getConsumerContract(registryBytes,j.contractId);
  insist(c.repository===j.repository&&c.sourceSha===j.sourceSha,"Contract binding mismatch");
  unchanged(j.sources,sources,"Source inventory");
  unchanged(j.build,build,"Build inventory");
  insist(digest(consumerReceiptBytes(consumerReceipt))===j.consumerReceiptSha256,"Consumer evidence receipt mismatch");
  insist(consumerReceipt.contractId===j.contractId&&consumerReceipt.repository===j.repository&&consumerReceipt.sourceSha===j.sourceSha&&consumerReceipt.regressionCases===j.regressionCases&&consumerReceipt.screenshotCount===j.screenshotCount&&consumerReceipt.resultFiles===j.resultFiles,"Execution counts or identity mismatch");
  return {contractId:j.contractId,sourceSha:j.sourceSha,sources:sources.length,buildArtifacts:build.length,regressionCases:j.regressionCases,screenshots:j.screenshotCount,resultFiles:j.resultFiles,provenance:j.provenance,signed:false,acceptance:"not-assessed",verification:"retained-bytes-matched"};
}
export function verifyExecution(sourceRoot,buildRoot,evidenceRoot,expectedDigest){
  for(const p of [sourceRoot,buildRoot,evidenceRoot])regularDirectory(p);
  const execution=readPinnedExecution(read(join(evidenceRoot,"execution-receipt.json"),1024*1024),expectedDigest);
  const inputBytes=readFileSync(new URL(execution.contractId==="calendar-web-phase10"?"../registry/calendar-execution-inputs.v1.json":"../registry/consumer-execution-inputs.v1.json",import.meta.url));
  const registryBytes=readFileSync(new URL("../registry/consumer-run-contracts.v1.json",import.meta.url));
  insist(digest(inputBytes)===execution.inputManifestSha256&&digest(registryBytes)===execution.registrySha256,"Registry binding mismatch");
  const m=JSON.parse(inputBytes);
  insist(m.contractId===execution.contractId&&m.repository===execution.repository&&m.sourceSha===execution.sourceSha,"Input manifest binding mismatch");
  const sources=validateSource(sourceRoot,m),build=snapshotBuild(buildRoot),engineFiles=new Map();
  for(const engine of engines){
    const dir=join(evidenceRoot,engine);regularDirectory(dir);
    const names=readdirSync(dir);insist(names.length<=250,"Too many evidence files");
    let total=0;const files=new Map();
    for(const name of names){
      insist(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(png|json)$/.test(name)&&name.length<=160,"Unexpected evidence entry");
      const b=read(join(dir,name),name.endsWith(".json")?1024*1024:16*1024*1024);
      total+=b.length;insist(total<=128*1024*1024,"Evidence exceeds bound");files.set(name,b);
    }
    engineFiles.set(engine,files);
  }
  const receipt=inspectConsumerRun({registryBytes,contractId:m.contractId,repository:m.repository,sourceSha:m.sourceSha,harnessBytes:read(join(sourceRoot,m.harnessPath)),engineFiles});
  insist(read(join(evidenceRoot,"consumer-receipt.json"),1024*1024).equals(consumerReceiptBytes(receipt)),"Retained consumer receipt mismatch");
  return compareExecution(execution,{inputBytes,registryBytes,sources,build,consumerReceipt:receipt});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2);insist(args.length===4,"Usage: node scripts/verify-consumer-execution.mjs ABS_SOURCE ABS_BUILD ABS_EVIDENCE TRUSTED_EXECUTION_SHA256");
    console.log(JSON.stringify(verifyExecution(...args)));
  }catch(e){console.error("Execution verification rejected: "+String(e?.message||e));process.exitCode=1;}
}
