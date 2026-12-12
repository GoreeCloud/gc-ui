// Bound a cooperative local read. Never treat an abort request as settlement.
export function createPulseDeadline({signal,timeoutMs=5000,onAbort=()=>{}}={}){
 if(!(signal instanceof AbortSignal)||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000||typeof onAbort!=="function")
  throw new TypeError("Invalid Pulse deadline configuration");
 const controller=new AbortController();
 let reason=null,timer,disposed=false;
 function request(cause){
  if(disposed||reason!==null)return false;
  reason=cause;
  clearTimeout(timer);
  try{onAbort(cause);}catch{/* observer cannot suppress cancellation */}
  controller.abort();
  return true;
 }
 const cancel=()=>request("cancelled");
 signal.addEventListener("abort",cancel,{once:true});
 if(signal.aborted)cancel();
 else timer=setTimeout(()=>request("timed-out"),timeoutMs);
 return Object.freeze({
  signal:controller.signal,
  get reason(){return reason;},
  abort:cancel,
  dispose(){
   if(disposed)return;
   disposed=true;
   clearTimeout(timer);
   signal.removeEventListener("abort",cancel);
  }
 });
}
