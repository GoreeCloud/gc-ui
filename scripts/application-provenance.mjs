// Local evidence provenance companion to application-assessment.mjs.
// No network, storage, private keys, key enrollment or release authorization.
import {createHash,verify,KeyObject} from "node:crypto";
import {verifyApplicationAssessment} from "./application-assessment.mjs";
const identityKeys=["repository","platform","sourceSha","externalVersion","internalVersion","buildId","artifactSha256"];
const maxBytes=2*1024*1024;
const maxAge=30*24*60*60;
const idPattern=/^[a-zA-Z0-9_-]{1,80}$/;
const criterionPattern=/^AS-(0[1-9]|1[0-5])$/;
function requireValue(ok,msg){if(!ok)throw new Error(msg);}
function exact(o,keys){
  requireValue(o!==null&&typeof o==="object"&&!Array.isArray(o)&&
    Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),"Invalid fields");
}
const seconds=n=>Number.isSafeInteger(n)&&n>=0;
// Stable ordered JSON array, domain separated, signed as UTF-8. Only call
// with validated record and metadata; a signature is not a runtime result.
export function applicationReviewBytes(record,{keyId,reviewedAt,policyId}){
  return Buffer.from(JSON.stringify(["gc.application-review.ed25519.v1",policyId,keyId,reviewedAt,
    record.id,record.status,...identityKeys.map(k=>record.build[k]),record.evidenceSha256,record.reason]),"utf8");
}

// All trust inputs must originate outside the submitted assessment. The
// caller owns authenticated policy, key binding, revocation and clock.
// evidenceBytes is a map of criterion -> exact bytes (never raw user data).
export function verifyApplicationProvenance(report,{expectedBuild,signedReviews,evidenceBytes,trust,policyId,now,maxReviewAgeSeconds}){
  requireValue(typeof policyId==="string"&&idPattern.test(policyId)&&seconds(now)&&seconds(maxReviewAgeSeconds)&&
    maxReviewAgeSeconds>0&&maxReviewAgeSeconds<=maxAge,"Invalid trusted policy or clock");
  requireValue(signedReviews instanceof Map&&signedReviews.size<=15&&evidenceBytes instanceof Map&&
    evidenceBytes.size===signedReviews.size&&trust instanceof Map&&trust.size<=100,"Invalid bounded inputs");
  const reviewedRecords=new Map();
  for(const [id,envelope] of signedReviews){
    exact(envelope,["record","keyId","reviewedAt","signature"]);
    requireValue(typeof id==="string"&&criterionPattern.test(id)&&envelope.record?.id===id,"Invalid review criterion");
    reviewedRecords.set(id,envelope.record);
  }
  const result=verifyApplicationAssessment(report,{expectedBuild,reviewedRecords});
  for(const [id,envelope] of signedReviews){
    const {record,keyId,reviewedAt,signature}=envelope;
    requireValue(typeof keyId==="string"&&idPattern.test(keyId)&&seconds(reviewedAt)&&reviewedAt<=now&&
      now-reviewedAt<=maxReviewAgeSeconds,"Stale or invalid review");
    const grant=trust.get(keyId);
    exact(grant,["publicKey","repository","platform","criteria","allowExclusion","validFrom","validUntil","revoked"]);
    requireValue(grant.publicKey instanceof KeyObject&&grant.publicKey.type==="public"&&grant.publicKey.asymmetricKeyType==="ed25519"&&
      grant.repository===expectedBuild.repository&&grant.platform===expectedBuild.platform&&Array.isArray(grant.criteria)&&
      grant.criteria.length<=15&&grant.criteria.every(x=>typeof x==="string"&&criterionPattern.test(x))&&
      new Set(grant.criteria).size===grant.criteria.length&&grant.criteria.includes(id)&&
      typeof grant.allowExclusion==="boolean"&&(record.status!=="not-applicable"||grant.allowExclusion)&&
      grant.revoked===false&&seconds(grant.validFrom)&&seconds(grant.validUntil)&&
      grant.validFrom<=reviewedAt&&reviewedAt<=now&&now<=grant.validUntil,"Reviewer not authorized");
    const bytes=evidenceBytes.get(id);
    requireValue(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=maxBytes&&
      createHash("sha256").update(bytes).digest("hex")===record.evidenceSha256,"Evidence bytes missing or mismatched");
    requireValue(typeof signature==="string"&&/^[A-Za-z0-9+/]{86}==$/.test(signature),"Invalid signature encoding");
    const sig=Buffer.from(signature,"base64");
    requireValue(sig.length===64&&sig.toString("base64")===signature&&
      verify(null,applicationReviewBytes(record,{keyId,reviewedAt,policyId}),grant.publicKey,sig),"Invalid review signature");
  }
  return {...result,verifiedSignedReviews:signedReviews.size,verifiedEvidenceDigests:evidenceBytes.size,
    provenanceGateSatisfied:result.coverageGateSatisfied,releaseApproval:false};
}
