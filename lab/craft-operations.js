import {createAsyncFeedback,createTaskProgress} from "../src/feedback.js";
export const OPERATION_STATES=Object.freeze({
 loading:"Loading sample results",ready:"Sample results ready",empty:"No results in this sample",
 offline:"Offline — no request was attempted",error:"Sample operation failed — retry is available",
 stale:"Cached sample results; not current", "permission-denied":"Permission denied — no operation performed",
 "timed-out":"Sample operation timed out",cancelled:"Sample operation cancelled",unknown:"Status unknown"
});
export function operationFeedback(state,doc=globalThis.document){
 if(!Object.hasOwn(OPERATION_STATES,state))throw new RangeError("Invalid operation state");
 return createAsyncFeedback({state,label:OPERATION_STATES[state],rows:3},doc);
}
export const TRACE_STATES=Object.freeze(["review","approved","running","complete","declined","failed","cancelled"]);
const transitions=Object.freeze({
 review:Object.freeze({approve:"approved",decline:"declined",cancel:"cancelled"}),
 approved:Object.freeze({start:"running",cancel:"cancelled"}),
 running:Object.freeze({finish:"complete",fail:"failed",cancel:"cancelled"})
});
export function traceTransition(state,action){
 if(!TRACE_STATES.includes(state))throw new RangeError("Unknown trace state");
 if(action==="reset"&&!["review","running"].includes(state))return "review";
 if(!Object.hasOwn(transitions,state)||!Object.hasOwn(transitions[state],action))throw new RangeError("Action not available");
 return transitions[state][action];
}
export function availableActions(state){
 if(!TRACE_STATES.includes(state))throw new RangeError("Unknown trace state");
 return Object.freeze([...Object.keys(transitions[state]||{}),...(!["review","running"].includes(state)?["reset"]:[])]);
}
export function traceProgress(state,doc=globalThis.document){
 if(!TRACE_STATES.includes(state))throw new RangeError("Unknown trace state");
 const phase=state==="complete"?"complete":state==="running"?"working":state==="failed"?"failed":state==="cancelled"||state==="declined"?"paused":"queued";
 return createTaskProgress({label:"Synthetic execution",phase,confirmed:state==="complete"},doc);
}
