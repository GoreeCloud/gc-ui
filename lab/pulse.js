// Source-only lifecycle projection for one host-owned operation, not an executor.
export function createPulse(onChange=()=>{}){
 if(typeof onChange!=="function")throw new TypeError("Observer required");
 let current=Object.freeze({phase:"idle",done:0,total:0}),token=null,disposed=false;
 const publish=(phase,done=current.done,total=current.total)=>{
  current=Object.freeze({phase,done,total});
  try{onChange(current);}catch{/* presentation cannot interrupt settlement */}
 };
 const accepts=t=>!disposed&&token!==null&&t===token;
 return Object.freeze({
  snapshot:()=>current,
  begin(total){
   if(disposed||token!==null)return null;
   if(!Number.isSafeInteger(total)||total<1||total>256)throw new RangeError("Invalid measured total");
   token=Object.freeze({});publish("working",0,total);return token;
  },
  measure(t,done){
   if(!accepts(t)||current.phase!=="working"||!Number.isSafeInteger(done)||done<current.done||done>current.total)return false;
   if(done!==current.done)publish("working",done);return true;
  },
  requestCancel(t,reason="cancelled"){
   if(!accepts(t)||current.phase!=="working"||!["cancelled","timed-out"].includes(reason))return false;
   publish(reason==="timed-out"?"timing-out":"cancelling");return true;
  },
  settle(t,phase){
   if(!accepts(t)||!["complete","failed","cancelled","timed-out"].includes(phase))return false;
   if(phase==="complete"&&current.done!==current.total)return false;
   if(phase==="timed-out"&&current.phase!=="timing-out")return false;
   token=null;publish(phase);return true;
  },
  dispose(){disposed=true;token=null;}
 });
}
