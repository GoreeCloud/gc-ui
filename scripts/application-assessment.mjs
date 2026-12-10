// Supplemental consumer acceptance evidence; not a release approval or runtime test.
const labels=[
  "semantic color","official GitHub links","official social links","grouped settings",
  "support","bug reporting","feature feedback","application version","build identification",
  "about","release information","accessibility","privacy and security","ecosystem integration",
  "first-party reuse"
];
export const applicationCriteria=Object.freeze(labels.map((label,i)=>Object.freeze({
  id:"AS-"+String(i+1).padStart(2,"0"),label
})));
const ids=new Set(applicationCriteria.map(x=>x.id));
const statuses=new Set(["pass","fail","blocked","not-assessed","not-applicable"]);
const identityKeys=["repository","platform","sourceSha","externalVersion","internalVersion","buildId","artifactSha256"];
const sha256=/^[a-f0-9]{64}$/;
const nonempty=(s,n=200)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=n&&!/[\x00-\x1f\x7f]/.test(s);
function requireValue(ok,message){if(!ok)throw new Error(message);}
function exact(o,keys){
  requireValue(o!==null&&typeof o==="object"&&!Array.isArray(o)&&
    Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),"Invalid fields");
}
function validateIdentity(i){
  exact(i,identityKeys);
  requireValue(identityKeys.every(k=>nonempty(i[k]))&&/^GoreeCloud\/[A-Za-z0-9_.-]+$/.test(i.repository)&&
    /^[a-f0-9]{40}$/.test(i.sourceSha)&&sha256.test(i.artifactSha256),"Invalid build identity");
}
function sameIdentity(a,b){return identityKeys.every(k=>a[k]===b[k]);}

// expectedBuild and reviewedRecords must come from the trusted release/evidence
// workflow independently of the report. Do not derive them from report contents.
// This checks coverage and binding only; it does not verify reviewer identity,
// evidence bytes, signatures, actual behavior, or publication authorization.
export function verifyApplicationAssessment(report,{expectedBuild,reviewedRecords}){
  exact(report,["schema","build","rows"]);
  requireValue(report.schema==="gc.application-assessment.v1","Unsupported schema");
  validateIdentity(expectedBuild); validateIdentity(report.build);
  requireValue(sameIdentity(report.build,expectedBuild),"Build mismatch");
  requireValue(Array.isArray(report.rows)&&report.rows.length===ids.size&&reviewedRecords instanceof Map&&
    reviewedRecords.size<=ids.size,"Incomplete coverage or invalid review input");
  const seen=new Set(),used=new Set(),open=[];
  for(const row of report.rows){
    exact(row,["id","status","evidenceSha256","reason"]);
    requireValue(ids.has(row.id)&&!seen.has(row.id)&&statuses.has(row.status),"Unknown or duplicate criterion/status");
    seen.add(row.id);
    if(row.status==="pass"||row.status==="not-applicable"){
      requireValue(typeof row.evidenceSha256==="string"&&sha256.test(row.evidenceSha256),"Missing evidence digest");
      requireValue(row.status==="pass"?row.reason===null:nonempty(row.reason,500),"Invalid applicability reason");
      const r=reviewedRecords.get(row.id);
      exact(r,["id","status","build","evidenceSha256","reason"]);
      validateIdentity(r.build);
      requireValue(r.id===row.id&&r.status===row.status&&sameIdentity(r.build,expectedBuild)&&
        r.evidenceSha256===row.evidenceSha256&&r.reason===row.reason,"Unmatched independent review");
      used.add(row.id);
    }else{
      requireValue(row.evidenceSha256===null||(typeof row.evidenceSha256==="string"&&sha256.test(row.evidenceSha256)),"Invalid evidence digest");
      requireValue(row.reason===null||nonempty(row.reason,500),"Invalid reason");
      open.push(row.id);
    }
  }
  requireValue(seen.size===ids.size&&used.size===reviewedRecords.size,"Unmatched criterion or review");
  return {schema:report.schema,coverage:seen.size,reviewed:used.size,
    openCriteria:open.sort(),coverageGateSatisfied:open.length===0,
    releaseApproval:false};
}
