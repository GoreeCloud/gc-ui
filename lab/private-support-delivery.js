// Experimental private report handoff. Transport, authorization, checksums and
// verified receipts belong to the trusted product host; no built-in network or storage.
import {checkReceipt,checkReport,encodeReport,isDestinationId,isRequestId,isSha256,isUnknownRequest,REPORT_KINDS} from "./support/report.mjs";
const exact=(o,keys)=>o&&typeof o==="object"&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(Object.getOwnPropertyDescriptor(o,k)||{},"value"));
const label=s=>typeof s==="string"&&s.length>0&&s.length<=120&&s.trim()===s&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
function requireValue(ok,message){if(!ok)throw new Error(message);}

// Construct only with a product-owned draft and authenticated private route.
// prepare() is local; the host must display the exact returned review and
// obtain deliberate consent before confirm(). No public fallback is allowed.
//
// destination.kinds names what this route accepts. A private security report
// goes only where "security-report" is named.
// digest(body) gives the SHA-256 of the body in UTF-8, as 64 digits from 0 to f.
// remember(outgoing), if given, keeps the request before anything is sent. If it
// fails, nothing is sent. After a restart, give the same record as `resume`.
export function createPrivateSupportDelivery({draft,destination,authorize,digest,send,lookup,verifyReceipt,createRequestId,remember=null,resume=null}){
  requireValue(resume!==null||(draft&&["isCurrentPreview","takeReviewedReport"].every(k=>typeof draft[k]==="function")&&typeof createRequestId==="function"),"Invalid host adapters");
  requireValue([authorize,digest,send,lookup,verifyReceipt].every(f=>typeof f==="function")&&(remember===null||typeof remember==="function"),"Invalid host adapters");
  requireValue(exact(destination,["id","label","visibility","kinds"])&&isDestinationId(destination.id)&&label(destination.label)&&destination.visibility==="private"&&
    Array.isArray(destination.kinds)&&destination.kinds.length>0&&destination.kinds.every(k=>REPORT_KINDS.includes(k)),"Private destination required");
  const route=Object.freeze({...destination,kinds:Object.freeze([...destination.kinds])});
  let original=null,review=null,state=Object.freeze({status:"idle"}),busy=false,locked=false,outgoing=null;
  const used=new Set();
  const set=(status,extra={})=>(state=Object.freeze({status,...extra}));
  const about=()=>({requestId:outgoing.requestId});
  const permitted=async envelope=>{try{return await authorize(envelope)===true;}catch{return false;}};
  if(resume!==null){
    // What was confirmed before a restart. It may have arrived, so ask before sending.
    requireValue(exact(resume,["requestId","destinationId","body","sha256"])&&isRequestId(resume.requestId)&&resume.destinationId===route.id&&isSha256(resume.sha256)&&typeof resume.body==="string","Invalid saved request");
    const report=checkReport(JSON.parse(resume.body));
    requireValue(encodeReport(report)===resume.body&&route.kinds.includes(report.kind),"Invalid saved request");
    outgoing=Object.freeze({...resume});
    review=Object.freeze({requestId:resume.requestId,destination:route,report});
    locked=true;set("uncertain",about());
  }
  // Once transport is invoked, never infer failure or retry on ambiguity.
  async function transmit(envelope){
    set("pending",about());
    try {return await settle(await send(envelope,outgoing),envelope);}
    catch{return set("uncertain",about());}
  }
  async function settle(answer,envelope){
    const receipt=checkReceipt(answer,outgoing.requestId,route.id,outgoing.sha256);
    requireValue(await verifyReceipt(receipt,envelope)===true,"Unverified receipt");
    review=null;
    return set("accepted",{...about(),reference:receipt.reference,receivedAt:receipt.receivedAt});
  }
  return Object.freeze({
    read:()=>state,
    prepare(preview){
      requireValue(!busy&&!locked&&draft.isCurrentPreview(preview),"Current unsubmitted draft required");
      const report=checkReport(preview);
      requireValue(route.kinds.includes(report.kind),"This destination does not accept this kind of report");
      const requestId=createRequestId();
      requireValue(isRequestId(requestId)&&!used.has(requestId)&&used.size<1000,"Invalid or reused request identifier");
      used.add(requestId);
      review=Object.freeze({requestId,destination:route,report});
      // Retain original preview identity separately from canonical copy.
      original=preview;
      set("review");
      return review;
    },
    cancel(){
      if(busy||locked)return false;
      review=null;original=null;set("idle");return true;
    },
    async confirm(candidate){
      requireValue(!busy&&!locked&&review!==null&&candidate===review&&draft.isCurrentPreview(original),"Current explicit confirmation required");
      const envelope=review,preview=original;
      review=null;original=null;busy=true;set("authorizing");
      try {
        // Host authorization is the trust boundary, including Identity,
        // destination policy, consent, privacy and data minimization.
        if(!await permitted(envelope))return set("denied");
        const body=encodeReport(envelope.report);
        let record;
        try{
          const sha256=await digest(body);
          requireValue(isSha256(sha256),"Invalid checksum");
          record=Object.freeze({requestId:envelope.requestId,destinationId:route.id,body,sha256});
        }catch{return set("not-kept");}
        // From here on this exact report is confirmed. Later edits make a new draft,
        // so nothing outdated can be kept and sent after a restart.
        try{draft.takeReviewedReport(preview);}catch{return set("stale");}
        if(remember!==null){try{requireValue(await remember(record)===true,"Not kept");}catch{return set("not-kept");}}
        outgoing=record;review=envelope;locked=true;
        return await transmit(envelope);
      } finally {busy=false;}
    },
    // Asks whether the report arrived. It sends nothing and changes nothing there.
    async check(){
      requireValue(!busy&&state.status==="uncertain","Only an unclear result can be checked");
      const envelope=review;
      busy=true;set("checking",about());
      try {
        const answer=await lookup(outgoing.requestId,route.id);
        if(isUnknownRequest(answer,outgoing.requestId,route.id))return set("not-stored",about());
        return await settle(answer,envelope);
      }catch{return set("uncertain",about());}
      finally {busy=false;}
    },
    // Sends the same bytes under the same request number, and only after the
    // destination said that it does not have them. The confirmation still stands,
    // because neither the report nor the destination can have changed.
    async resend(){
      requireValue(!busy&&state.status==="not-stored","Ask first whether the report arrived");
      const envelope=review;
      busy=true;
      try {
        if(!await permitted(envelope))return set("not-stored",{...about(),denied:true});
        return await transmit(envelope);
      } finally {busy=false;}
    }
  });
}
