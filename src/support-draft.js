/** Experimental local-only support draft model. No network, storage or diagnostics. */
const LIMITS = Object.freeze({
  summary: 160,
  description: 8000,
  reproduction: 4000,
  expected: 2000,
  observed: 2000,
});
const KEYS = Object.keys(LIMITS);
const blank = () => Object.fromEntries(KEYS.map(key => [key, ""]));

function checkedPatch(patch) {
  if (!patch || typeof patch !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(patch))) {
    throw new TypeError("A plain draft field record is required");
  }
  const values = {};
  for (const key of Reflect.ownKeys(patch)) {
    if (typeof key !== "string" || !Object.hasOwn(LIMITS, key)) {
      throw new TypeError("Unknown support draft field");
    }
    const descriptor = Object.getOwnPropertyDescriptor(patch, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("Draft fields must be data properties");
    }
    const value = descriptor.value;
    if (typeof value !== "string" || value.length > LIMITS[key] ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) {
      throw new TypeError("Invalid support draft field: " + key);
    }
    values[key] = value;
  }
  return values;
}

/**
 * In-memory review state only. A preview is not submission consent, an
 * authorization token, redaction proof, or receipt. The caller owns safe
 * rendering and must never use report text as HTML. No destination is selected.
 */
export function createSupportDraft() {
  let draft = blank();
  let reviewed = null;
  const read = () => Object.freeze({ ...draft });
  return Object.freeze({
    read,
    update(patch) {
      const values = checkedPatch(patch);
      draft = { ...draft, ...values };
      reviewed = null;
      return read();
    },
    preview() {
      if (!draft.summary.trim() || !draft.description.trim()) {
        throw new Error("Summary and description are required");
      }
      reviewed = Object.freeze({ destination: null, fields: read() });
      return reviewed;
    },
    isCurrentPreview(preview) {
      return reviewed !== null && reviewed === preview;
    },
    cancelPreview() {
      reviewed = null;
    },
    // Explicit local handoff only; does not copy, save, route or send anything.
    takeReviewedReport(preview) {
      if (reviewed === null || reviewed !== preview) {
        throw new Error("A current review is required");
      }
      const fields = reviewed.fields;
      reviewed = null;
      return fields;
    },
    clear() {
      draft = blank();
      reviewed = null;
    },
  });
}
