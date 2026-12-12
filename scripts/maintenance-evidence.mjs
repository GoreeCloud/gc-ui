#!/usr/bin/env node
// Read-only, offline evidence inventory inspection. Never a release command.
import {execFileSync} from "node:child_process";
import {readFileSync,createReadStream,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {inspectMaintenanceEvidence} from "./maintenance-evidence-core.mjs";
const args=process.argv.slice(2);
if(args.length!==4||args[0]!=="--record"||args[2]!=="--archive"){
 console.error("Usage: node scripts/maintenance-evidence.mjs --record <external-json> --archive <tarball>");
 process.exit(2);
}
try{
 const root=fileURLToPath(new URL("../",import.meta.url));
 const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
 if(!statSync(args[1]).isFile()||statSync(args[1]).size>1048576||
    !statSync(args[3]).isFile()||statSync(args[3]).size>100*1024*1024)throw Error("Input exceeds inventory limits or is not a regular file");
 const record=JSON.parse(readFileSync(args[1],"utf8"));
 const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
 const before=git("rev-parse","HEAD");
 const cleanBefore=git("status","--porcelain","--untracked-files=all")==="";
 const hash=createHash("sha256");
 for await(const chunk of createReadStream(args[3]))hash.update(chunk);
 const report=inspectMaintenanceEvidence(record,{packageName:pkg.name,packageVersion:pkg.version,
  sourceSha:before,archiveSha256:hash.digest("hex"),cleanTree:cleanBefore&&
  git("rev-parse","HEAD")===before&&git("status","--porcelain","--untracked-files=all")===""});
 console.log(JSON.stringify(report,null,2));
 if(!report.inventoryComplete)process.exitCode=1;
}catch(error){console.error("Evidence inspection failed: "+error.message);process.exitCode=2;}
