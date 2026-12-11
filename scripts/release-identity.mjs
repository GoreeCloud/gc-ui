// Current operational publication boundary; historical gate metadata is not authority.
import {REQUIRED_RELEASE_GATES} from "./release-gate-core.mjs";
const published=Object.freeze({"1.0.0":"31513cd3fd72c760b4540cd864fd0e0d87446d95","1.1.0":"62ba36999a7adde2636e69a6492d129012029a38"});
const has=(o,k)=>Object.hasOwn(o,k);
export function enforceReleaseIdentity(result,plan,pkg){
 const add=message=>{result.ready=false;if(!result.blockers.includes(message))result.blockers.push(message)};
 const records=plan?.publishedBaselines;
 if(!Array.isArray(records)||records.length!==Object.keys(published).length||
 Object.entries(published).some(([version,sha])=>records.filter(r=>r?.version===version&&r.tag==="v"+version&&r.sourceSha===sha).length!==1))
  add("Published Stable identity inventory missing or changed");
 if(has(published,result.target)||has(published,pkg?.version))
  add("Published Stable versions are immutable; historical approval cannot authorize a new publication");
 if(result.target==="1.1.1"||pkg?.version==="1.1.1"){
  const t=plan?.maintenanceCandidate,g=t?.gates;
  add("1.1.1 maintenance is planning-only; a distinct exact-version release verifier and independent evidence are required");
  if(t?.version!=="1.1.1"||t?.status!=="planning-only"||t?.publicationAllowed!==false||
   t?.baselineTag!=="v1.1.0"||t?.baselineSourceSha!==published["1.1.0"]||
   t?.scopeId!=="deferred-stable-foundation-maintenance"||t?.backlogUrl!=="https://github.com/GoreeCloud/gc-ui/issues/202"||
   !Array.isArray(g)||g.length!==REQUIRED_RELEASE_GATES.length||
   REQUIRED_RELEASE_GATES.some(id=>g.filter(x=>x?.id===id&&x.blocking===true&&x.status==="open"&&Array.isArray(x.evidence)&&x.evidence.length===0).length!==1))
   add("1.1.1 maintenance plan invalid or changed");
 }
 return result;
}
