#!/usr/bin/env node
// Offline package and inventory verification, never release authorization.
import {execFileSync} from "node:child_process";
import {closeSync,constants,fstatSync,lstatSync,openSync,readSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {inspectMaintenanceEvidence} from "./maintenance-evidence-core.mjs";
import {assertCleanGitCheckout} from "./source-checkout-provenance.mjs";

const args=process.argv.slice(2);
if(args.length!==4||args[0]!=="--record"||args[2]!=="--archive"||!args[1]||!args[3]){
 console.error("Usage: node scripts/maintenance-evidence.mjs --record <external-json> --archive <tarball>");
 process.exit(2);
}

const bound=1024*1024;
function readInventory(path){
 const same=(a,b)=>a.isFile()&&a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&
  a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
 let fd;
 try{
  const before=lstatSync(path,{bigint:true});
  if(!before.isFile()||before.size<1n||before.size>BigInt(bound))throw Error();
  fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  if(!same(before,fstatSync(fd,{bigint:true})))throw Error();
  const data=Buffer.alloc(Number(before.size)+1);
  let n=0;
  while(n<data.length){
   const size=readSync(fd,data,n,data.length-n,n);
   if(size===0)break;
   n+=size;
  }
  if(n!==Number(before.size)||!same(before,fstatSync(fd,{bigint:true}))||
    !same(before,lstatSync(path,{bigint:true})))throw Error();
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data.subarray(0,n)));
 }catch{
  throw Error("Inventory must be stable, bounded UTF-8 JSON in a regular file");
 }finally{
  if(fd!==undefined)closeSync(fd);
 }
}

try{
 const root=fileURLToPath(new URL("../",import.meta.url));
 const sourceSha=assertCleanGitCheckout(root);
 const record=readInventory(resolve(args[1]));
 if(!["1.1.1-dev.1","1.1.1"].includes(record?.packageVersion)||record.sourceSha!==sourceSha)
  throw Error("Inventory version or exact source does not match the maintenance checkout");
 let audit;
 try{
  audit=JSON.parse(execFileSync(process.execPath,[
   fileURLToPath(new URL("./verify-package.mjs",import.meta.url)),
   "--json","--archive",resolve(args[3]),"--expect-version",record.packageVersion
  ],{cwd:root,encoding:"utf8",timeout:120000,maxBuffer:1024*1024,stdio:["ignore","pipe","pipe"]}));
 }catch{
  throw Error("Offline package audit failed: check version, generated assets and supplied archive bytes");
 }
 if(audit?.checks?.suppliedArchiveMatchesSourcePack!==true||audit.checks.installedOffline!==true||
   audit.sourceSha!==sourceSha||assertCleanGitCheckout(root)!==sourceSha)
  throw Error("Offline package audit did not verify the exact clean revision");
 const report=inspectMaintenanceEvidence(record,{packageName:audit.package.name,
  packageVersion:audit.package.version,sourceSha,archiveSha256:audit.package.sha256,cleanTree:true});
 console.log(JSON.stringify({...report,packageAuditVerified:true},null,2));
 if(!report.inventoryComplete)process.exitCode=1;
}catch(error){console.error("Evidence inspection failed: "+error.message);process.exitCode=2;}
