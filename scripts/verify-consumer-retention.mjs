#!/usr/bin/env node
// Offline verification of a previously pinned private retention manifest.
// Run against a stable owner-controlled directory, never an adversarial filesystem.
import {createHash} from "node:crypto";
import {openSync,closeSync,fstatSync,readSync,lstatSync,readdirSync,realpathSync,constants} from "node:fs";
import {isAbsolute,resolve,join} from "node:path";
import {pathToFileURL} from "node:url";

const insist=(ok,message)=>{if(!ok)throw new Error(message)};
const digest=b=>createHash("sha256").update(b).digest("hex");
const hash=s=>typeof s==="string"&&/^[0-9a-f]{64}$/.test(s);
const pathOk=s=>typeof s==="string"&&s.length<=250&&/^[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*$/.test(s);
const aliasOk=s=>typeof s==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(s)&&s!=="verifier";
const maxFile=16*1024*1024,maxManifest=2*1024*1024,maxTotal=512*1024*1024,maxFiles=5000;
function fields(o,keys){
  insist(o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),"Unexpected manifest fields");
}
function readBounded(path,max){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const before=fstatSync(fd);
    insist(before.isFile()&&before.size>0&&before.size<=max,"Expected bounded regular file");
    const b=Buffer.alloc(before.size);
    let offset=0;
    while(offset<b.length){
      const n=readSync(fd,b,offset,b.length-offset,null);
      insist(n>0,"File changed during read");offset+=n;
    }
    const after=fstatSync(fd);
    insist(after.size===before.size&&after.mtimeMs===before.mtimeMs&&after.ctimeMs===before.ctimeMs,"File changed during read");
    return b;
  }finally{closeSync(fd);}
}
const requiredVerifier=["verifier/scripts/consumer-run-evidence.mjs","verifier/scripts/verify-consumer-run.mjs","verifier/scripts/consumer-conformance.mjs","verifier/scripts/record-browser-evidence.mjs","verifier/registry/consumer-run-contracts.v1.json","verifier/tests/consumer-run-evidence.test.js","verifier/package.json"];
export function verifyRetention(root,expectedDigest){
  insist(typeof root==="string"&&isAbsolute(root)&&root===resolve(root)&&realpathSync(root)===root&&lstatSync(root).isDirectory(),"Expected absolute regular retention directory");
  insist(hash(expectedDigest),"Trusted manifest SHA-256 required");
  const raw=readBounded(join(root,"retention-manifest.json"),maxManifest);
  insist(digest(raw)===expectedDigest,"Retention manifest digest mismatch");
  const m=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw));
  fields(m,["schema","verifierSourceSha","receiptDigests","provenance","acceptance","files"]);
  insist(m.schema==="gc.consumer-retention.v1"&&typeof m.verifierSourceSha==="string"&&/^[a-f0-9]{40}$/.test(m.verifierSourceSha)&&m.provenance==="retrospective-caller-supplied"&&m.acceptance==="not-assessed","Unsupported retention manifest");
  insist(m.receiptDigests&&typeof m.receiptDigests==="object"&&!Array.isArray(m.receiptDigests),"Invalid receipt digest index");
  const aliases=Object.keys(m.receiptDigests);
  insist(aliases.length>0&&aliases.length<=50&&aliases.every(a=>aliasOk(a)&&hash(m.receiptDigests[a])),"Invalid receipt digest index");
  insist(Array.isArray(m.files)&&m.files.length>0&&m.files.length<=maxFiles,"Invalid payload inventory");
  const expected=new Map();let total=0;
  for(const f of m.files){
    fields(f,["path","bytes","sha256"]);
    insist(pathOk(f.path)&&f.path!=="retention-manifest.json"&&!expected.has(f.path)&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=maxFile&&hash(f.sha256),"Invalid payload path, size or digest");
    const allowed=requiredVerifier.includes(f.path)||aliases.some(a=>f.path===a+"/receipt.json"||f.path===a+"/harness.mjs"||new RegExp("^"+a+"/(?:chromium|firefox|webkit)/[a-z0-9]+(?:-[a-z0-9]+)*\\.(?:png|json)$").test(f.path));
    insist(allowed,"Unexpected payload class");
    total+=f.bytes;insist(total<=maxTotal,"Payload exceeds retention bound");expected.set(f.path,f);
  }
  for(const path of requiredVerifier)insist(expected.has(path),"Missing verifier input");
  for(const a of aliases){
    insist(expected.get(a+"/receipt.json")?.sha256===m.receiptDigests[a]&&expected.has(a+"/harness.mjs"),"Missing receipt or harness");
    for(const engine of ["chromium","firefox","webkit"])insist(expected.has(a+"/"+engine+"/"+engine+".json"),"Missing engine result");
  }
  const actual=new Set(),dirs=new Set();
  for(const path of [...expected.keys(),"retention-manifest.json"]){
    const parts=path.split("/");
    for(let i=1;i<parts.length;i++)dirs.add(parts.slice(0,i).join("/"));
  }
  function walk(dir,prefix=""){
    for(const name of readdirSync(dir)){
      const path=prefix+name;
      insist(pathOk(path),"Unexpected filesystem entry");
      const st=lstatSync(join(dir,name));
      if(st.isDirectory()){
        insist(dirs.has(path),"Unexpected directory");walk(join(dir,name),path+"/");
      }else{
        insist(st.isFile(),"Nonregular retention entry");
        insist(path==="retention-manifest.json"||expected.has(path),"Unexpected file");
        actual.add(path);
      }
    }
  }
  walk(root);
  insist(actual.size===expected.size+1&&actual.has("retention-manifest.json")&&[...expected.keys()].every(p=>actual.has(p)),"Missing retention file");
  for(const [path,f] of expected){
    const b=readBounded(join(root,path),maxFile);
    insist(b.length===f.bytes&&digest(b)===f.sha256,"Payload integrity mismatch: "+path);
  }
  insist(digest(readBounded(join(root,"retention-manifest.json"),maxManifest))===expectedDigest,"Manifest changed during verification");
  return {schema:"gc.consumer-retention-verification.v1",manifestSha256:expectedDigest,verifierSourceSha:m.verifierSourceSha,payloadFiles:expected.size,totalFiles:actual.size,payloadBytes:total,consumers:aliases.length,provenance:m.provenance,acceptance:"not-assessed"};
}
function main(){
  try{
    const args=process.argv.slice(2);
    insist(args.length===2,"Usage: node scripts/verify-consumer-retention.mjs /absolute/private/retention-directory TRUSTED_MANIFEST_SHA256");
    console.log(JSON.stringify(verifyRetention(...args)));
  }catch(e){console.error("Retention verification rejected: "+String(e?.message||e));process.exitCode=1;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
