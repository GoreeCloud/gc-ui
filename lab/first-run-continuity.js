// Optional, synthetic lab-only continuity. Browser storage is not an authorization boundary.
export const key = "goreecloud.ui.lab.first-run.v1";
const fields = ["version","step","density","appearance","completed","tip"];
const density = x => x === "comfortable" || x === "compact";
function valid(r) {
  return r !== null && typeof r === "object" && !Array.isArray(r) &&
    Object.keys(r).length === fields.length && fields.every(k => Object.hasOwn(r,k)) &&
    r.version === 1 && Number.isInteger(r.step) && r.step >= 0 && r.step <= 2 &&
    (r.density === null || density(r.density)) &&
    (r.step !== 2 || density(r.density)) &&
    ["light","dark"].includes(r.appearance) &&
    typeof r.completed === "boolean" &&
    (!r.completed || (r.step === 2 && density(r.density))) &&
    ["filter","done","dismissed"].includes(r.tip) &&
    (r.completed || r.tip === "filter");
}
export function encode(state) {
  // Search text is never retained; an unfinished search exercise resumes at its first action.
  const r = {version:1,step:state.step,density:state.density,appearance:state.appearance,
    completed:state.completed,tip:state.tip === "clear" ? "filter" : state.tip};
  if (!valid(r)) throw new TypeError("Invalid lab setup record");
  return JSON.stringify(r);
}
export function decode(raw) {
  if (typeof raw !== "string" || raw.length > 512) return null;
  try {
    const r = JSON.parse(raw);
    if (!valid(r)) return null;
    return {step:r.step,density:r.density,appearance:r.appearance,completed:r.completed,tip:r.tip,query:""};
  } catch { return null; }
}
// Resolve storage lazily because even access to the browser getter can throw.
export function continuity(resolveStorage) {
  return {
    read() {
      try {
        const raw = resolveStorage().getItem(key);
        if (raw === null) return {status:"empty"};
        const state = decode(raw);
        return state ? {status:"restored",state} : {status:"invalid"};
      } catch { return {status:"unavailable"}; }
    },
    save(state) {
      try { resolveStorage().setItem(key,encode(state)); return true; }
      catch { return false; }
    },
    forget() {
      try { resolveStorage().removeItem(key); return true; }
      catch { return false; }
    }
  };
}
