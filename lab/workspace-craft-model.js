/* Synthetic, local-only reference data. No production account or service. */
export const PERIODS=Object.freeze({
  week:Object.freeze([12,18,16,24,20,28,26]),
  prior:Object.freeze([9,13,17,14,19,22,18])
});
export function summarize(period) {
  if(!Object.hasOwn(PERIODS,period))throw new RangeError("Unknown period");
  const values=PERIODS[period];
  return Object.freeze({values,total:values.reduce((a,b)=>a+b,0),peak:Math.max(...values)});
}
export function nextReview(state,action) {
  if(!["pending","approved","declined"].includes(state))throw new RangeError("Unknown state");
  if(action==="reset")return "pending";
  if(state==="pending"&&["approved","declined"].includes(action))return action;
  throw new RangeError("Invalid review transition");
}
