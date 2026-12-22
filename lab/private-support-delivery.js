// Experimental private report handoff. Transport, authorization and verified
// receipts belong to the trusted product host; no built-in network or storage.
import {validateSupportReportEnvelope} from "../src/support-draft.js";
const id=s=>typeof s==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(s);
const exact=(o,keys)=>o&&typeof o==="object"&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(Object.getOwnPropertyDescriptor(o,k)||{},"value"));
const label=s=>typeof s==="string"&&s.length>0&&s.length<=120&&s.trim()===s&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
function requireValue(ok,message){if(!ok)throw new Error(message);}

// Construct only with a product-owned draft and authenticated private route.
// prepare() is local; the host must display the exact returned review and
// obtain deliberate consent before confirm(). No public fallback is allowed.
export function createPrivateSupportDelivery({draft,destination,authorize,send,verifyReceipt,createRequestId}){
  requireValue(draft&&["isCurrentPreview","takeReviewedReport"].every(k=>typeof draft[k]==="function")&&
    [authorize,send,verifyReceipt,createRequestId].every(f=>typeof f==="function"),"Invalid host adapters");
  requireValue(exact(destination,["id","label","visibility"])&&id(destination.id)&&label(destination.label)&&destination.visibility==="private","Private destination required");
  const route=Object.freeze({...destination});
  let original=null,review=null,state=Object.freeze({status:"idle"}),busy=false,locked=false;
  const used=new Set();
  const set=(status,extra={})=>(state=Object.freeze({status,...extra}));
  return Object.freeze({
    read:()=>state,
    prepare(preview){
      requireValue(!busy&&!locked&&draft.isCurrentPreview(preview),"Current unsubmitted draft required");
      const report=validateSupportReportEnvelope(preview);
      const requestId=createRequestId();
      requireValue(id(requestId)&&!used.has(requestId)&&used.size<1000,"Invalid or reused request identifier");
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
        let allowed=false;
        try{allowed=await authorize(envelope)===true;}catch{}
        if(!allowed)return set("denied");
        if(!draft.isCurrentPreview(preview))return set("stale");
        try{draft.takeReviewedReport(preview);}catch{return set("stale");}
        // Once transport is invoked, never infer failure or retry on ambiguity.
        locked=true;set("pending",{requestId:envelope.requestId});
        try {
          const receipt=await send(envelope);
          requireValue(exact(receipt,["requestId","destinationId","status","reference"])&&
            receipt.requestId===envelope.requestId&&receipt.destinationId===route.id&&receipt.status==="accepted"&&id(receipt.reference),"Unmatched receipt");
          const snapshot=Object.freeze({...receipt});
          requireValue(await verifyReceipt(snapshot,envelope)===true,"Unverified receipt");
          return set("accepted",{requestId:envelope.requestId,reference:snapshot.reference});
        }catch{return set("uncertain",{requestId:envelope.requestId});}
      } finally {busy=false;}
    }
  });
}
