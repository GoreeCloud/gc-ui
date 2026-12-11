// Internal Linux registration contract. No filesystem/network access or enrollment authority.
import { createHash } from "node:crypto";
export const REQUIRED_GATES = Object.freeze(["build","package","physicalDesktop","visual","accessibility","security","rollback","integrations"]);
const keys = Object.freeze(["version","consumerId","repository","sourceCommit","frameworkCommit","artifactSha256","platform","adapter","adapterVersion","profileVersion","evidence"]);
const exactKeys = (value, required) => value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === required.length && required.every(k => Object.hasOwn(value,k));
const digest = value => typeof value === "string" && value.length === 64 && /^[0-9a-f]{64}$/.test(value) && !/^0+$/.test(value);
const commit = value => typeof value === "string" && value.length === 40 && /^[0-9a-f]{40}$/.test(value) && !/^0+$/.test(value);
const hash = value => createHash("sha256").update(value,"utf8").digest("hex");

export function parseConsumerRegistration(text) {
    if (typeof text !== "string" || Buffer.byteLength(text,"utf8") > 8192) throw new TypeError("Registration size/type");
    const raw = JSON.parse(text);
    if (!exactKeys(raw,keys) || raw.version !== 1 || raw.profileVersion !== 1 ||
        typeof raw.consumerId !== "string" || !/^[a-z][a-z0-9-]{0,62}$/.test(raw.consumerId) || raw.consumerId.trim() !== raw.consumerId ||
        raw.consumerId === "global" || raw.consumerId.startsWith("preview-") || raw.consumerId.endsWith("-preview") ||
        typeof raw.repository !== "string" || !/^GoreeCloud\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(raw.repository) || raw.repository.trim() !== raw.repository ||
        !commit(raw.sourceCommit) || !commit(raw.frameworkCommit) || !digest(raw.artifactSha256) ||
        raw.platform !== "linux-x64" || raw.adapter !== "qt-quick" || raw.adapterVersion !== "6.12.0" ||
        !exactKeys(raw.evidence,REQUIRED_GATES) || !REQUIRED_GATES.every(k=>digest(raw.evidence[k]))) {
        throw new TypeError("Invalid consumer registration");
    }
    const evidence = Object.freeze(Object.fromEntries(REQUIRED_GATES.map(k=>[k,raw.evidence[k]])));
    const normalized = Object.freeze(Object.fromEntries(keys.map(k=>[k,k==="evidence"?evidence:raw[k]])));
    // V1 requires this exact canonical serialization. Reject duplicates, aliases, extra bytes,
    // alternative key order and whitespace rather than ambiguously hashing parsed JSON.
    if (JSON.stringify(normalized) !== text) throw new TypeError("Noncanonical consumer registration");
    return normalized;
}

// expected is a trusted host-side comparison record, NOT part of the manifest and
// NOT a self-issued certificate. The caller must independently review evidence and
// measure artifact bytes; this function does not authenticate that caller or those inputs.
export function compareConsumerRegistration(text, expected) {
    let parsed;
    try { parsed = parseConsumerRegistration(text); }
    catch { return Object.freeze({status:"invalid-registration",productionAuthorized:false}); }
    const fields = ["consumerId","repository","sourceCommit","frameworkCommit","artifactSha256"];
    if (!exactKeys(expected,[...fields,"registrationSha256"]) || !digest(expected.registrationSha256)) {
        return Object.freeze({status:"review-required",productionAuthorized:false});
    }
    if (!fields.every(k=>expected[k]===parsed[k]) || expected.registrationSha256!==hash(text)) {
        return Object.freeze({status:"identity-mismatch",productionAuthorized:false});
    }
    return Object.freeze({status:"review-record-matched",productionAuthorized:false});
}
