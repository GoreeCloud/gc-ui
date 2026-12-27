// Report format, version 3. The same file runs in browsers, Node.js and Qt Quick,
// so it keeps to ES2016 without object spread. No network, storage or collection.
//
// A valid report is only well formed. That is no proof that somebody read it,
// that it holds no secrets, or that it may be sent. Text is never markup.
export const REPORT_VERSION = 3;
export const REPORT_BYTES = 65536;
export const REPORT_KINDS = Object.freeze(["bug-report", "help-request", "feature-request", "feedback", "security-report"]);
// Characters, not bytes. Only the description is required.
export const FIELD_LIMITS = Object.freeze({summary: 160, description: 8000, reproduction: 4000, expected: 2000, observed: 2000, benefit: 2000});
const FIELDS = Object.freeze({
  "bug-report": ["summary", "description", "reproduction", "expected", "observed"],
  "help-request": ["summary", "description"],
  "feature-request": ["summary", "description", "benefit"],
  "feedback": ["summary", "description"],
  "security-report": ["summary", "description", "reproduction"]
});
// Chosen by the person, never measured. The interface translates the codes.
export const CONTEXT_CHOICES = Object.freeze({
  connection: Object.freeze(["online", "offline", "unstable", "unknown"]),
  outcome: Object.freeze(["failed", "incomplete", "unexpected", "unknown"]),
  recurrence: Object.freeze(["once", "sometimes", "always", "unknown"])
});
// File kinds that a person can add, with what they may be and how large.
export const EVIDENCE_KINDS = Object.freeze({
  picture: Object.freeze({types: Object.freeze(["image/png", "image/jpeg", "image/webp"]), bytes: 10000000, most: 4}),
  log: Object.freeze({types: Object.freeze(["text/plain"]), bytes: 100000, most: 1})
});
const REPORT_KEYS = ["schemaVersion", "kind", "product", "fields", "context", "device", "steps", "evidence"];
const RECEIPT_KEYS = ["requestId", "destinationId", "status", "reference", "sha256", "receivedAt"];
const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const REQUEST = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DESTINATION = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const MOMENT = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,9})?Z$/;

function need(fine, why) { if (!fine) throw new TypeError(why); }
/** The own data properties of a plain object, and nothing else. Accessors are refused without running them. */
function plain(value, allowed, required, what) {
  need(value !== null && typeof value === "object" && !Array.isArray(value), what + " has to be a record");
  const parent = Object.getPrototypeOf(value);
  need(parent === null || parent === Object.prototype, what + " has to be a plain record");
  const keys = Reflect.ownKeys(value), out = {};
  for (const key of keys) {
    need(typeof key === "string" && allowed.indexOf(key) >= 0, what + " has an unknown entry");
    const entry = Object.getOwnPropertyDescriptor(value, key);
    need(entry !== undefined && Object.prototype.hasOwnProperty.call(entry, "value"), what + " has to hold values");
    out[key] = entry.value;
  }
  for (const key of required) need(Object.prototype.hasOwnProperty.call(out, key), what + " lacks " + key);
  return out;
}
/** Plain text that is the same in UTF-8 everywhere, with its length in characters. Lines end with \n. */
function length(value, lines, what) {
  need(typeof value === "string", what + " has to be text");
  let count = 0;
  for (let i = 0; i < value.length; i += 1) {
    const unit = value.charCodeAt(i);
    need(unit >= 32 || (lines && (unit === 10 || unit === 9)), what + " holds a control character");
    need(unit < 127 || unit > 159, what + " holds a control character");
    if (unit >= 0xd800 && unit <= 0xdfff) {
      const next = value.charCodeAt(i + 1);
      need(unit <= 0xdbff && next >= 0xdc00 && next <= 0xdfff, what + " holds half a character");
      i += 1;
    }
    count += 1;
  }
  return count;
}
function text(value, most, lines, what) {
  const count = length(value, lines, what);
  need(value.trim() !== "", what + " is empty");
  need(count <= most, what + " is too long");
  return value;
}
function list(value, most, what) {
  need(Array.isArray(value) && value.length <= most, what + " has to be a short list");
  const out = [];
  for (let i = 0; i < value.length; i += 1) {
    const entry = Object.getOwnPropertyDescriptor(value, i);
    need(entry !== undefined && Object.prototype.hasOwnProperty.call(entry, "value"), what + " has to hold values");
    out.push(entry.value);
  }
  return out;
}

export function fieldsOf(kind) {
  need(REPORT_KINDS.indexOf(kind) >= 0, "Unknown kind of report");
  return FIELDS[kind].slice();
}
export function checkContext(value) {
  const names = Object.keys(CONTEXT_CHOICES), given = plain(value, names, [], "Context"), out = {};
  for (const name of names) {
    if (given[name] === undefined) { need(!Object.prototype.hasOwnProperty.call(given, name), "Context has to hold choices"); continue; }
    need(CONTEXT_CHOICES[name].indexOf(given[name]) >= 0, "Unknown choice for " + name);
    out[name] = given[name];
  }
  return Object.freeze(out);
}
function checkDevice(value) {
  if (value === null) return null;
  const given = plain(value, ["appVersion", "system"], [], "Device"), out = {};
  if (Object.prototype.hasOwnProperty.call(given, "appVersion")) out.appVersion = text(given.appVersion, 40, false, "App version");
  if (Object.prototype.hasOwnProperty.call(given, "system")) out.system = text(given.system, 60, false, "System");
  need(Object.keys(out).length > 0, "Device is empty");
  return Object.freeze(out);
}
function checkEvidence(value) {
  const counts = {}, seen = [], out = [];
  for (const item of list(value, 5, "Evidence")) {
    const given = plain(item, ["kind", "type", "size", "sha256", "label"], ["kind", "type", "size", "sha256"], "Evidence");
    need(typeof given.kind === "string" && Object.prototype.hasOwnProperty.call(EVIDENCE_KINDS, given.kind), "Unknown kind of evidence");
    const rule = EVIDENCE_KINDS[given.kind];
    need(rule.types.indexOf(given.type) >= 0, "This type of file is not accepted");
    need(Number.isInteger(given.size) && given.size > 0 && given.size <= rule.bytes, "The size of a file is not accepted");
    need(typeof given.sha256 === "string" && SHA256.test(given.sha256) && seen.indexOf(given.sha256) < 0, "Every file needs its own checksum");
    seen.push(given.sha256);
    counts[given.kind] = (counts[given.kind] || 0) + 1;
    need(counts[given.kind] <= rule.most, "Too many files of one kind");
    const kept = {kind: given.kind, type: given.type, size: given.size, sha256: given.sha256};
    if (Object.prototype.hasOwnProperty.call(given, "label")) kept.label = text(given.label, 200, false, "Description of a file");
    out.push(Object.freeze(kept));
  }
  return Object.freeze(out);
}

/** Checks a report and gives a frozen copy with its entries in the one right order. What was not filled in is left out. */
export function checkReport(value) {
  const given = plain(value, REPORT_KEYS, REPORT_KEYS, "Report");
  need(given.schemaVersion === REPORT_VERSION, "Unknown version of the report format");
  const names = fieldsOf(given.kind), fields = {}, filled = plain(given.fields, names, ["description"], "Fields");
  need(given.product === null || (typeof given.product === "string" && NAME.test(given.product)), "Unknown product name");
  for (const name of names) {
    if (Object.prototype.hasOwnProperty.call(filled, name)) fields[name] = text(filled[name], FIELD_LIMITS[name], name !== "summary", name);
  }
  const context = checkContext(given.context), steps = list(given.steps, 40, "Steps");
  // Names of actions from a fixed list in the app. Typed text can't look like this.
  for (const step of steps) need(typeof step === "string" && NAME.test(step), "A step has to be the name of an action");
  need(given.kind === "bug-report" || (Object.keys(context).length === 0 && steps.length === 0), "Only a bug report has context and steps");
  const report = Object.freeze({
    schemaVersion: REPORT_VERSION, kind: given.kind, product: given.product, fields: Object.freeze(fields), context: context,
    device: checkDevice(given.device), steps: Object.freeze(steps), evidence: checkEvidence(given.evidence)
  });
  need(bytesOf(JSON.stringify(report)) <= REPORT_BYTES, "The report is too long");
  return report;
}
function bytesOf(body) {
  let count = 0;
  for (let i = 0; i < body.length; i += 1) {
    const unit = body.charCodeAt(i);
    if (unit < 128) count += 1;
    else if (unit < 2048) count += 2;
    else if (unit >= 0xd800 && unit <= 0xdbff) { count += 4; i += 1; }
    else count += 3;
  }
  return count;
}
/** The exact text that is sent and stored, and whose checksum the receipt names. Send it as UTF-8. */
export function encodeReport(value) { return JSON.stringify(checkReport(value)); }

export function isRequestId(value) { return typeof value === "string" && REQUEST.test(value); }
export function isDestinationId(value) { return typeof value === "string" && DESTINATION.test(value); }
export function isSha256(value) { return typeof value === "string" && SHA256.test(value); }
/** A receipt for exactly this request, destination and checksum. Everything else is an error. */
export function checkReceipt(value, requestId, destinationId, sha256) {
  const given = plain(value, RECEIPT_KEYS, RECEIPT_KEYS, "Receipt");
  need(isRequestId(requestId) && given.requestId === requestId, "The receipt is for another request");
  need(isDestinationId(destinationId) && given.destinationId === destinationId, "The receipt comes from another destination");
  need(isSha256(sha256) && given.sha256 === sha256, "The receipt is for another report");
  need(given.status === "accepted", "The report was not accepted");
  need(typeof given.reference === "string" && REFERENCE.test(given.reference), "The receipt has no ticket number");
  need(typeof given.receivedAt === "string" && MOMENT.test(given.receivedAt), "The receipt has no time");
  return Object.freeze({requestId: given.requestId, destinationId: given.destinationId, status: "accepted", reference: given.reference, sha256: given.sha256, receivedAt: given.receivedAt});
}
/** The answer "this request never arrived". It has to name the request and destination, so that an error page can't pass for it. */
export function isUnknownRequest(value, requestId, destinationId) {
  try {
    const keys = ["requestId", "destinationId", "status"], given = plain(value, keys, keys, "Answer");
    return isRequestId(requestId) && isDestinationId(destinationId) && given.requestId === requestId && given.destinationId === destinationId && given.status === "unknown";
  } catch (error) { return false; }
}
