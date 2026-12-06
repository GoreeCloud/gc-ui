// Offline evidence-byte verification. No I/O, signatures, or enrollment authority.
import { createHash } from "node:crypto";
import { REQUIRED_GATES, parseConsumerRegistration, compareConsumerRegistration } from "./consumer-registration.mjs";
export const EVIDENCE_LIMITS = Object.freeze({artifactBytes:256*1024*1024,gateBytes:1024*1024});
const exactKeys = (o, keys) => o !== null && typeof o === "object" && !Array.isArray(o) &&
    Object.keys(o).length === keys.length && keys.every(k=>Object.hasOwn(o,k));
const bytesOk=(bytes,limit)=>Buffer.isBuffer(bytes) && bytes.length>0 && bytes.length<=limit;
// Reject shared backing memory: verification is synchronous, but another worker could
// mutate a SharedArrayBuffer during hashing. Callers provide stable ordinary Buffers.
const stableBytes=(bytes,limit)=>bytesOk(bytes,limit) && !(bytes.buffer instanceof SharedArrayBuffer);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const outcome=(status, gates=[], artifactMatched=false)=>Object.freeze({
    status,artifactMatched,gates:Object.freeze(gates.map(g=>Object.freeze(g))),productionAuthorized:false
});

// The host supplies independently measured/reviewed expected identities from its
// existing release process. The byte buffers are untrusted. No filenames, paths,
// URLs, commands or claimed "approved" flags are accepted from the bundle.
// Matching bytes does not establish the truth of the evidence or authorize access.
export function verifyConsumerEvidenceBundle(registrationText, expected, bundle) {
    const comparison=compareConsumerRegistration(registrationText,expected);
    if(comparison.status!=="review-record-matched") return outcome(comparison.status);
    const record=parseConsumerRegistration(registrationText);
    if(!exactKeys(bundle,["artifact","evidence"]) || !exactKeys(bundle.evidence,REQUIRED_GATES)) {
        return outcome("incomplete-bundle");
    }
    // Validate all lengths/types before hashing any content.
    if(!stableBytes(bundle.artifact,EVIDENCE_LIMITS.artifactBytes) ||
        !REQUIRED_GATES.every(k=>stableBytes(bundle.evidence[k],EVIDENCE_LIMITS.gateBytes))) {
        return outcome("invalid-bundle-bytes");
    }
    const artifactMatched=sha(bundle.artifact)===record.artifactSha256;
    const gates=REQUIRED_GATES.map(id=>({id,matched:sha(bundle.evidence[id])===record.evidence[id]}));
    const matched=artifactMatched && gates.every(g=>g.matched);
    return outcome(matched?"evidence-bytes-matched":"evidence-byte-mismatch",gates,artifactMatched);
}
