// Supplemental source-only evidence. Never a substitute for visual-review.mjs or human approval.
import {createHash} from "node:crypto";
const sha=/^[0-9a-f]{40}$/;
const pathPattern=/^[A-Za-z0-9_][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_][A-Za-z0-9_.-]*)*$/;
const text=(s,max=500)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
function requireValue(ok,message){if(!ok)throw new Error(message);}
function fields(object,keys){
  requireValue(object!==null&&typeof object==="object"&&!Array.isArray(object),"Invalid object");
  requireValue(Object.keys(object).length===keys.length&&keys.every(key=>Object.hasOwn(object,key)),"Unexpected or missing fields");
}
export function gitBlobSha(bytes){
  requireValue(Buffer.isBuffer(bytes)&&bytes.length<=2*1024*1024,"Bounded source bytes required");
  return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
}
export function verifySourceConformance(report,{repository,sourceSha,files,profiles}){
  fields(report,["schema","repository","sourceSha","product","profile","scope","criterion","acceptance","observations","sources"]);
  requireValue(report.schema==="gc.consumer-source-conformance.v1"&&report.scope==="source-only"&&report.criterion==="VQ-11"&&report.acceptance==="not-assessed","Source evidence cannot establish visual acceptance");
  requireValue(/^GoreeCloud\/[A-Za-z0-9_.-]+$/.test(repository)&&report.repository===repository&&sha.test(sourceSha)&&report.sourceSha===sourceSha,"Repository or revision mismatch");
  requireValue(text(report.product,100)&&Array.isArray(profiles)&&profiles.some(p=>p.id===report.profile&&p.name===report.product),"Unrecognized product profile");
  requireValue(Array.isArray(report.sources)&&report.sources.length>0&&report.sources.length<=50&&files instanceof Map,"Invalid source inventory");
  const seen=new Map();
  for(const source of report.sources){
    fields(source,["path","blobSha","sha256"]);
    requireValue(typeof source.path==="string"&&source.path.length<=250&&pathPattern.test(source.path)&&!seen.has(source.path)&&sha.test(source.blobSha)&&/^[0-9a-f]{64}$/.test(source.sha256),"Invalid or duplicate source path/blob");
    const bytes=files.get(source.path);
    requireValue(Buffer.isBuffer(bytes)&&gitBlobSha(bytes)===source.blobSha&&createHash("sha256").update(bytes).digest("hex")===source.sha256,"Missing or mismatched source blob: "+source.path);
    seen.set(source.path,new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  }
  requireValue(files.size===seen.size,"Unexpected supplied source files");
  requireValue(Array.isArray(report.observations)&&report.observations.length>0&&report.observations.length<=100,"Invalid observations");
  const ids=new Set();
  for(const o of report.observations){
    fields(o,["id","kind","summary","evidence"]);
    requireValue(typeof o.id==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(o.id)&&!ids.has(o.id),"Invalid or duplicate observation ID");
    ids.add(o.id);
    requireValue(["observed","review-needed"].includes(o.kind)&&text(o.summary),"Invalid observation");
    requireValue(Array.isArray(o.evidence)&&o.evidence.length>0&&o.evidence.length<=10,"Missing source anchors");
    for(const e of o.evidence){
      fields(e,["path","anchor"]);
      requireValue(seen.has(e.path)&&text(e.anchor,300)&&seen.get(e.path).includes(e.anchor),"Missing source anchor");
    }
  }
  return {schema:report.schema,repository,sourceSha,verifiedSources:seen.size,observations:ids.size,reviewNeeded:report.observations.filter(o=>o.kind==="review-needed").length,acceptance:"not-assessed",visualReviewRequired:true};
}
