#!/usr/bin/env node
// Local-only evidence inventory. Do not run in an untrusted or concurrently modified directory.
import {openSync,closeSync,fstatSync,readSync,readdirSync,lstatSync,writeFileSync,constants,readFileSync} from "node:fs";
import {isAbsolute,join} from "node:path";
import {inspectConsumerRun,verifyConsumerRun,verifyConsumerRunDigest,consumerReceiptBytes,getConsumerContract} from "./consumer-run-evidence.mjs";
const args=process.argv.slice(2);
const fail=msg=>{throw new Error(msg)};
function readBounded(path,max){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const st=fstatSync(fd);
    if(!st.isFile()||st.size<1||st.size>max)fail("Expected bounded regular file");
    const bytes=Buffer.alloc(st.size);
    let offset=0;
    while(offset<bytes.length){
      const n=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(n===0)fail("Evidence changed during read");
      offset+=n;
    }
    const end=fstatSync(fd);
    if(end.size!==st.size||end.mtimeMs!==st.mtimeMs||end.ctimeMs!==st.ctimeMs)fail("Evidence changed during read");
    return bytes;
  }finally{closeSync(fd);}
}
try{
  if(args.length!==9||!["record","verify","verify-digest"].includes(args[0])||!isAbsolute(args[4])||!args.slice(6).every(isAbsolute)||(args[0]!=="verify-digest"&&!isAbsolute(args[5])))
    fail("Usage: node scripts/verify-consumer-run.mjs record|verify|verify-digest CONTRACT REPOSITORY SOURCE_SHA HARNESS_FILE RECEIPT_FILE_OR_SHA256 CHROMIUM_DIR FIREFOX_DIR WEBKIT_DIR (absolute file/directory paths)");
  const [mode,contractId,repository,sourceSha,harnessPath,receiptPath,...dirs]=args;
  const registryBytes=readFileSync(new URL("../registry/consumer-run-contracts.v1.json",import.meta.url));
  const c=getConsumerContract(registryBytes,contractId);
  if(repository!==c.repository||sourceSha!==c.sourceSha)fail("Source mismatch");
  const harnessBytes=readBounded(harnessPath,2*1024*1024);
  const engineFiles=new Map();
  for(const [i,engine] of ["chromium","firefox","webkit"].entries()){
    const dir=dirs[i];
    if(!lstatSync(dir).isDirectory())fail("Expected regular evidence directory");
    const names=readdirSync(dir);
    if(names.length>250)fail("Too many evidence files");
    let total=0;
    const files=new Map();
    for(const name of names){
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*\.(json|png)$/.test(name)||name.length>160)fail("Unexpected evidence entry");
      const bytes=readBounded(join(dir,name),name.endsWith(".json")?1024*1024:16*1024*1024);
      total+=bytes.length;
      if(total>128*1024*1024)fail("Evidence exceeds bounded inventory");
      files.set(name,bytes);
    }
    engineFiles.set(engine,files);
  }
  const input={registryBytes,contractId,repository,sourceSha,harnessBytes,engineFiles};
  const result=mode==="record"?inspectConsumerRun(input):mode==="verify-digest"?verifyConsumerRunDigest(input,receiptPath):verifyConsumerRun(input,JSON.parse(readBounded(receiptPath,1024*1024).toString("utf8")));
  if(mode==="record")writeFileSync(receiptPath,consumerReceiptBytes(result),{flag:"wx",mode:0o600});
  console.log(JSON.stringify({mode,contractId,sourceSha,regressionCases:result.regressionCases,screenshotCount:result.screenshotCount,resultFiles:result.resultFiles,provenance:result.provenance,acceptance:result.acceptance}));
}catch(error){
  console.error("Consumer evidence rejected: "+String(error?.message||error));
  process.exitCode=1;
}
