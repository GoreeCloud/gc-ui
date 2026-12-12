/** Structural evidence inventory only. It cannot grant independent acceptance. */
import {REQUIRED_RELEASE_GATES,parseReleaseEvidenceTimestamp} from "./release-gate-core.mjs";
export const MAINTENANCE_BASELINE=Object.freeze({
 tag:"v1.1.0",sourceSha:"62ba36999a7adde2636e69a6492d129012029a38",
 archiveSha256:"aa23b330e90803de16d9432a776991b99269197cca62e8f0fe51f5b11dc3d732"
});
const sha=(value,length)=>typeof value==="string"&&value.length===length&&!/[^a-f0-9]/.test(value);
const object=value=>!!value&&typeof value==="object"&&!Array.isArray(value);
function safeUrl(value){
 if(typeof value!=="string"||value.length>2048)return false;
 try{
  const u=new URL(value);
  return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname&&
   !["localhost","example.com","example.net","example.org"].includes(u.hostname)&&
   !u.hostname.endsWith(".invalid");
 }catch{return false;}
}
export function inspectMaintenanceEvidence(record,context={},now=Date.now()){
 const problems=[],missing=[];
 const {packageName,packageVersion,sourceSha,archiveSha256,cleanTree}=context??{};
 const validContext=packageName==="@goreecloud/ui"&&["1.1.1-dev.1","1.1.1"].includes(packageVersion)&&
  sha(sourceSha,40)&&sha(archiveSha256,64)&&cleanTree===true;
 if(!validContext)problems.push("Exact maintenance package, source, archive or clean-tree context invalid");
 if(!object(record)||record.schemaVersion!==1||record.targetVersion!=="1.1.1"||
  record.packageName!==packageName||record.packageVersion!==packageVersion||
  record.sourceSha!==sourceSha||record.archiveSha256!==archiveSha256||
  record.baselineTag!==MAINTENANCE_BASELINE.tag||record.baselineSourceSha!==MAINTENANCE_BASELINE.sourceSha||
  record.baselineArchiveSha256!==MAINTENANCE_BASELINE.archiveSha256)
  problems.push("Evidence identity or rollback baseline mismatch");
 const gates=Array.isArray(record?.gates)?record.gates:[];
 if(gates.length!==REQUIRED_RELEASE_GATES.length||gates.some(g=>!REQUIRED_RELEASE_GATES.includes(g?.id)))
  problems.push("Unexpected gate inventory");
 for(const id of REQUIRED_RELEASE_GATES){
  const matches=gates.filter(g=>g?.id===id);
  if(matches.length!==1){problems.push("Missing or duplicate gate: "+id);continue;}
  const gate=matches[0],items=gate.evidence;
  if(!Array.isArray(items)||items.length>100||!["open","evidence-collected"].includes(gate.status)){
   problems.push("Invalid inventory state: "+id);continue;
  }
  if(gate.status==="open"){
   missing.push(id);
   if(items.length)problems.push("Open gate contains unclassified evidence: "+id);
   continue;
  }
  if(!items.length){problems.push("Missing evidence: "+id);continue;}
  if(items.some(e=>!object(e)||e.sourceSha!==sourceSha||e.archiveSha256!==archiveSha256||
   !safeUrl(e.url)||typeof e.summary!=="string"||e.summary.trim().length<15||e.summary.length>2000||
   parseReleaseEvidenceTimestamp(e.testedAt,now)===null))
   problems.push("Invalid or stale evidence: "+id);
 }
 return {target:"1.1.1",packageVersion:packageVersion??null,sourceSha:sourceSha??null,
  archiveSha256:archiveSha256??null,valid:problems.length===0,
  inventoryComplete:problems.length===0&&missing.length===0,
  missing,problems,ready:false,publicationAllowed:false,
  qualification:"Inventory metadata only; independent evidence and release approval required"};
}
