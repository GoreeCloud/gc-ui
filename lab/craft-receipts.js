/** Presentation-only receipt reducer. Host must authenticate/authorize reports.
 * Bounded identifiers only; never render arbitrary payloads, logs or secrets.
 */
const ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const allowed=Object.freeze({
 review:["approved","declined","cancelled"],
 approved:["running","cancelled"],
 running:["complete","failed","cancelled"]
});
const states=["review","approved","running","complete","failed","declined","cancelled"];
function id(value){if(typeof value!=="string"||!ID.test(value))throw new TypeError("Invalid receipt identifier");return value;}
export function beginReceipt(operationId){
 return Object.freeze({operationId:id(operationId),revision:0,state:"review",evidenceId:null,done:null,total:null});
}
export function applyReceipt(current,report){
 if(!current||!states.includes(current.state)||!Number.isSafeInteger(current.revision)||current.revision<0)throw new TypeError("Invalid current receipt");
 if(!report||id(report.operationId)!==current.operationId)throw new TypeError("Operation mismatch");
 if(!Number.isSafeInteger(report.revision)||report.revision!==current.revision+1)throw new RangeError("Out-of-order receipt");
 if(!(allowed[current.state]||[]).includes(report.state)&&!(current.state==="running"&&report.state==="running"))throw new RangeError("Invalid receipt transition");
 const evidenceId=report.evidenceId==null?null:id(report.evidenceId);
 if(report.state==="complete"&&!evidenceId)throw new TypeError("Completion requires host evidence reference");
 let done=report.done??null,total=report.total??null;
 if(report.state==="running"&&done===null&&total===null&&current.done!==null){
  done=current.done;total=current.total;
 }
 if(report.state==="complete"&&current.done!==null&&(done===null||total!==current.total))throw new RangeError("Completion must reconcile prior measurement");
 if((done!==null||total!==null)&&(!Number.isSafeInteger(done)||!Number.isSafeInteger(total)||total<=0||done<0||done>total))throw new RangeError("Invalid measurement");
 if(report.state==="complete"&&done!==null&&done!==total)throw new RangeError("Completion measurement unfinished");
 if(report.state==="running"&&current.done!==null&&done!==null&&(total!==current.total||done<current.done))throw new RangeError("Nonmonotonic measurement");
 return Object.freeze({operationId:current.operationId,revision:report.revision,state:report.state,evidenceId,done,total});
}
