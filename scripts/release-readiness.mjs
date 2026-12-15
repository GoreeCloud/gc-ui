#!/usr/bin/env node
// Maintenance development lane. Historical evidence cannot authorize this source.
import {readFileSync} from "node:fs";
import {REQUIRED_RELEASE_GATES} from "./release-gate-core.mjs";
const read=n=>JSON.parse(readFileSync(new URL("../"+n,import.meta.url),"utf8"));
const args=process.argv.slice(2),strict=args.length===1&&args[0]==="--require-ready";
const status=args.length===1&&args[0]==="--status"||args.length===3&&args[0]==="--status"&&args[1]==="--target"&&args[2]==="1.1.1";
if(!strict&&!status){console.error("Usage: release-readiness.mjs --status [--target 1.1.1] | --require-ready");process.exit(2)}
const pkg=read("package.json"),plan=read("registry/release-plan.v1.json"),t=plan.maintenanceCandidate;
const blockers=["Private numerical qualification is publication-locked; exact-version evidence and release authorization required",...REQUIRED_RELEASE_GATES.map(id=>"Open gate: "+id)];
const g=t?.gates;
if(pkg.version!=="1.1.1"||pkg.private!==true||plan.currentPackageVersion!==pkg.version||
 t?.version!=="1.1.1"||t?.developmentVersion!=="1.1.1-dev.1"||t?.qualificationVersion!==pkg.version||t?.publicationAllowed!==false||t?.status!=="private-numeric-qualification"||
 t?.baselineTag!=="v1.1.0"||t?.baselineSourceSha!=="62ba36999a7adde2636e69a6492d129012029a38"||
 t?.baselineArchiveSha256!=="aa23b330e90803de16d9432a776991b99269197cca62e8f0fe51f5b11dc3d732"||
 !Array.isArray(g)||g.length!==REQUIRED_RELEASE_GATES.length||
 REQUIRED_RELEASE_GATES.some(id=>g.filter(x=>x?.id===id&&x.blocking===true&&x.status==="open"&&Array.isArray(x.evidence)&&x.evidence.length===0).length!==1))
 blockers.push("Maintenance identity or gate inventory invalid");
const report={target:"1.1.1",packageVersion:pkg.version,ready:false,blockers};
if(strict){console.error("Stable 1.1.1 blocked:\n"+blockers.map(s=>"- "+s).join("\n"));process.exitCode=1}
else console.log(JSON.stringify(report,null,2));
