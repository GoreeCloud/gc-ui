/** Experimental local-only support draft model. No network, storage or automatic diagnostic collection. */
const LIMITS = Object.freeze({
  summary: 160,
  description: 8000,
  reproduction: 4000,
  expected: 2000,
  observed: 2000,
});
const KEYS = Object.keys(LIMITS);
const SHORT_KEYS = Object.freeze(["summary", "description"]);
const KINDS = Object.freeze(["bug-report", "feature-request", "feedback"]);
const keysForKind = kind => kind === "bug-report" ? KEYS : SHORT_KEYS;
const blank = (keys = KEYS) => Object.fromEntries(keys.map(key => [key, ""]));

// Deliberately restricted to user-described, non-identifying observations.
// No paths, device identifiers, credentials, logs, or host probes.
const CONTEXT = Object.freeze({
  connection: Object.freeze({ label: "Connection state", choices: Object.freeze(["Online", "Offline", "Intermittent", "Unknown"]) }),
  outcome: Object.freeze({ label: "Operation outcome", choices: Object.freeze(["Failed", "Incomplete", "Unexpected result", "Unknown"]) }),
  recurrence: Object.freeze({ label: "Frequency", choices: Object.freeze(["Once", "Occasionally", "Every time", "Unknown"]) }),
});

/** Validate explicitly chosen context. Omitted and empty choices are excluded. */
export function reviewSupportContext(record) {
  if (!record || typeof record !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(record))) {
    throw new TypeError("A plain context record is required");
  }
  const result = {};
  for (const key of Reflect.ownKeys(record)) {
    if (typeof key !== "string" || !Object.hasOwn(CONTEXT, key)) {
      throw new TypeError("Unknown support context field");
    }
    const descriptor = Object.getOwnPropertyDescriptor(record, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("Context fields must be data properties");
    }
    const value = descriptor.value;
    if (value === "") continue;
    if (!CONTEXT[key].choices.includes(value)) {
      throw new TypeError("Invalid support context choice");
    }
    result[key] = value;
  }
  return Object.freeze(result);
}

function checkedPatch(patch, allowed = KEYS) {
  if (!patch || typeof patch !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(patch))) {
    throw new TypeError("A plain draft field record is required");
  }
  const values = {};
  for (const key of Reflect.ownKeys(patch)) {
    if (typeof key !== "string" || !allowed.includes(key) || !Object.hasOwn(LIMITS, key)) {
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
 * Validate and copy a version-1 local review envelope into a canonical,
 * deeply frozen value. Structural validity is NOT evidence of user review,
 * sanitization, identity, destination authorization, or delivery.
 */
export function validateSupportReportEnvelope(input) {
  const keys = ["schemaVersion", "kind", "destination", "fields", "context"];
  if (!input || typeof input !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
      Reflect.ownKeys(input).length !== keys.length) {
    throw new TypeError("Invalid support report envelope");
  }
  const record = {};
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("Invalid support report envelope property");
    }
    record[key] = descriptor.value;
  }
  if (!KINDS.includes(record.kind) || record.schemaVersion !== (record.kind === "bug-report" ? 1 : 2) || record.destination !== null) {
    throw new TypeError("Unsupported local support report envelope");
  }
  const allowed = keysForKind(record.kind);
  const fields = checkedPatch(record.fields, allowed);
  if (Object.keys(fields).length !== allowed.length || !fields.summary.trim() || !fields.description.trim()) {
    throw new TypeError("Required complete report fields are missing");
  }
  const context = reviewSupportContext(record.context);
  if (Reflect.ownKeys(record.context).length !== Object.keys(context).length ||
      (record.kind !== "bug-report" && Object.keys(context).length !== 0)) {
    throw new TypeError("Unselected context must be omitted");
  }
  return Object.freeze({
    schemaVersion: record.schemaVersion,
    kind: record.kind,
    destination: null,
    fields: Object.freeze(Object.fromEntries(allowed.map(key => [key, fields[key]]))),
    context: Object.freeze(Object.fromEntries(Object.keys(CONTEXT)
      .filter(key => Object.hasOwn(context, key)).map(key => [key, context[key]]))),
  });
}

/**
 * In-memory review state only. A preview is not submission consent, an
 * authorization token, redaction proof, or receipt. The caller owns safe
 * rendering and must never use report text as HTML. No destination is selected.
 */
export function createSupportDraft(kind = "bug-report") {
  if (!KINDS.includes(kind)) throw new TypeError("Unsupported draft kind");
  const allowed = keysForKind(kind);
  let draft = blank(allowed);
  let context = Object.freeze({});
  let reviewed = null;
  const read = () => Object.freeze({ ...draft });
  return Object.freeze({
    read,
    readContext: () => context,
    updateContext(record) {
      const next = reviewSupportContext(record);
      if (kind !== "bug-report" && Reflect.ownKeys(record).length !== 0) throw new TypeError("Troubleshooting context is bug-report only");
      context = next;
      reviewed = null;
      return context;
    },
    update(patch) {
      const values = checkedPatch(patch, allowed);
      draft = { ...draft, ...values };
      reviewed = null;
      return read();
    },
    preview() {
      if (!draft.summary.trim() || !draft.description.trim()) {
        throw new Error("Summary and description are required");
      }
      reviewed = validateSupportReportEnvelope({ schemaVersion: kind === "bug-report" ? 1 : 2, kind, destination: null, fields: read(), context });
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
      const envelope = reviewed;
      reviewed = null;
      return envelope;
    },
    clear() {
      draft = blank(allowed);
      context = Object.freeze({});
      reviewed = null;
    },
  });
}

/**
 * Experimental Settings > Support view. Mount outside any host form.
 * This is a local draft/review surface, not a submission or export interface.
 * The host owns placement, localization, and qualified support links.
 */
export function createSupportDraftView(doc = globalThis.document, kind = "bug-report", { headingLevel = 2, showTitle = true } = {}) {
  if (!Number.isInteger(headingLevel) || headingLevel < 2 || headingLevel > 5 || typeof showTitle !== "boolean") {
    throw new TypeError("Invalid support view presentation");
  }
  const subheading = "h" + (headingLevel + 1);
  if (!doc || typeof doc.createElement !== "function") {
    throw new TypeError("A document is required");
  }
  const model = createSupportDraft(kind);
  const bug = kind === "bug-report";
  const allowed = keysForKind(kind);
  const title = bug ? "Support" : kind === "feature-request" ? "Feature request" : "Application feedback";
  const make = (tag, text, className) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const button = (text, variant = "") => {
    const el = make("button", text, "gc-button" + (variant ? " gc-button" + variant : ""));
    el.type = "button";
    return el;
  };
  const root = make("section", undefined, "gc-support-draft");
  root.setAttribute("aria-label", title);
  const heading = make("h" + headingLevel, title, "gc-section-title");
  const intro = make("p", (bug ? "Report a bug locally." : "Prepare " + title.toLowerCase() + " locally.") + " Delivery is not configured. Do not enter passwords, recovery keys or other sensitive information.");
  const editor = make("div", undefined, "gc-support-draft__part");
  const actions = make("div", undefined, "gc-support-draft__actions");
  editor.append(make(subheading, bug ? "Report a bug" : kind === "feature-request" ? "Describe the requested improvement" : "Describe your experience", "gc-heading"));
  const fields = new Map();
  const contextFields = new Map();
  const labels = {
    summary: "Summary (required)",
    description: "Description (required)",
    reproduction: "Steps to reproduce",
    expected: "Expected behavior",
    observed: "Actual behavior",
  };
  const listeners = [];
  const listen = (target, type, fn) => {
    target.addEventListener(type, fn);
    listeners.push([target, type, fn]);
  };
  const status = make("p", "Draft not submitted.", "gc-field__hint");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const previewButton = button(bug ? "Review report" : kind === "feature-request" ? "Review feature request" : "Review feedback");
  const discard = button("Discard draft", "--outline");
  const confirm = button("Confirm discard");
  const keep = button("Keep draft");
  const setHidden = (el, hidden) => {
    el.hidden = hidden;
    el.style.display = hidden ? "none" : "";
  };
  setHidden(confirm, true);
  setHidden(keep, true);
  const review = make("div", undefined, "gc-support-draft__review");
  setHidden(review, true);
  const reviewHeading = make(subheading, bug ? "Local report preview" : "Local " + title.toLowerCase() + " preview", "gc-heading");
  reviewHeading.tabIndex = -1;
  const reviewNotice = make("p", "Destination: none. Nothing has been sent.");
  const reviewFields = make("dl");
  const edit = button("Back to editing");
  review.append(reviewHeading, reviewNotice, reviewFields, edit);
  let disposed = false;
  const announce = message => { status.textContent = message; };
  const hideReview = () => {
    model.cancelPreview();
    reviewFields.replaceChildren();
    setHidden(review, true);
  };
  const cancelDiscard = () => { setHidden(confirm, true); setHidden(keep, true); };
  const reset = () => {
    hideReview();
    model.clear();
    for (const field of fields.values()) {
      field.value = "";
      field.removeAttribute("aria-invalid");
    }
    for (const field of contextFields.values()) field.value = "";
    cancelDiscard();
  };
  const sync = () => {
    const patch = {};
    let firstInvalid;
    for (const [key, field] of fields) {
      const value = field.value;
      const invalid = typeof value !== "string" || value.length > LIMITS[key] ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value) ||
        (field.required && !value.trim());
      if (invalid) {
        field.setAttribute("aria-invalid", "true");
        firstInvalid ??= field;
      } else {
        field.removeAttribute("aria-invalid");
      }
      patch[key] = value;
    }
    if (firstInvalid) {
      announce("Check the marked fields. Required text cannot be empty and must fit its length limit.");
      firstInvalid.focus();
      return false;
    }
    model.update(patch);
    return true;
  };
  for (const key of allowed) {
    const label = make("label", undefined, "gc-field");
    const caption = make("span", labels[key]);
    const input = make(key === "summary" ? "input" : "textarea", undefined, key === "summary" ? "gc-input" : "gc-textarea");
    if (key === "summary") input.type = "text";
    else input.rows = 3;
    input.maxLength = LIMITS[key];
    input.required = key === "summary" || key === "description";
    input.autocomplete = "off";
    label.append(caption, make("span", "Up to " + LIMITS[key] + " characters", "gc-support-draft__hint"), input);
    editor.append(label);
    fields.set(key, input);
    listen(input, "input", () => {
      hideReview();
      cancelDiscard();
      input.removeAttribute("aria-invalid");
      announce("Draft changed. Review again before any later handoff.");
    });
    // The host must mount outside a form; prevent accidental Enter submission
    // from the single-line input even if a consumer violates that boundary.
    if (key === "summary") listen(input, "keydown", event => {
      if (event.key === "Enter" && !event.isComposing) event.preventDefault();
    });
  }
  if (bug) {
  const context = make("fieldset", undefined, "gc-support-draft__part");
  context.append(make("legend", "Optional troubleshooting context"));
  context.append(make("p", "Nothing is collected automatically. Choose only observations you want included in the local preview.", "gc-field__hint"));
  for (const [key, config] of Object.entries(CONTEXT)) {
    const label = make("label", undefined, "gc-field");
    const select = make("select", undefined, "gc-select");
    for (const choice of ["", ...config.choices]) {
      const option = make("option", choice || "Not included");
      option.value = choice;
      select.append(option);
    }
    select.value = "";
    label.append(make("span", config.label), select);
    context.append(label);
    contextFields.set(key, select);
    listen(select, "change", () => {
      hideReview();
      cancelDiscard();
      announce("Optional context changed. Review again.");
    });
  }
  editor.append(context);
  }
  actions.append(previewButton, discard, confirm, keep);
  editor.append(actions);
  // Built-in offline help: no network, provider assumptions or destructive remedies.
  const help = make("div", undefined, "gc-support-draft__part");
  help.append(make(subheading, "Help and troubleshooting", "gc-heading"));
  for (const [question, answer] of [
    ["Something is not working", "Keep any unsaved work safe. Note what you were doing, the expected result and what actually happened. Try again only if the action is safe to repeat."],
    ["A service is unavailable", "Check your connection and the service status through your authorized administration tools. Do not repeatedly submit an action if its outcome is uncertain."],
    ["What should I include in a bug report?", "Include the steps to reproduce the issue and the expected and actual behavior. Remove personal information, credentials and unrelated family data before sharing anything."],
    ["How do I report a security or privacy issue?", "Use a separately verified private reporting route supplied by the product owner. Do not include secrets or publish vulnerability details in a public issue. A private reporting destination is not configured in this view."],
  ]) {
    const topic = make("details");
    topic.append(make("summary", question), make("p", answer));
    help.append(topic);
  }
  help.append(make(subheading, "Product resources", "gc-heading"));
  help.append(make("p", "Product documentation, official links and version information must be supplied by the host application. No external destination is configured here."));
  if (showTitle) root.append(heading);
  root.append(intro, editor, status, review);
  if (bug) root.append(help);
  listen(previewButton, "click", () => {
    hideReview();
    cancelDiscard();
    if (!sync()) return;
    try {
      model.updateContext(Object.fromEntries(
        [...contextFields].map(([key, field]) => [key, field.value])
      ));
    } catch {
      announce("Optional context is invalid. Select a listed choice.");
      return;
    }
    const snapshot = model.preview();
    for (const key of allowed) {
      const term = make("dt", labels[key]);
      const value = make("dd", snapshot.fields[key] || "(Not provided)");
      value.style.whiteSpace = "pre-wrap";
      value.style.overflowWrap = "anywhere";
      reviewFields.append(term, value);
    }
    for (const [key, value] of Object.entries(snapshot.context)) {
      reviewFields.append(make("dt", CONTEXT[key].label + " (user-described)"), make("dd", value));
    }
    setHidden(review, false);
    announce("Local preview ready. Nothing has been sent.");
    reviewHeading.focus();
  });
  listen(edit, "click", () => {
    hideReview();
    announce("Back to editing. Draft retained.");
    previewButton.focus();
  });
  listen(discard, "click", () => {
    hideReview();
    setHidden(confirm, false);
    setHidden(keep, false);
    announce("Discard this local draft? This cannot be undone.");
    keep.focus();
  });
  listen(keep, "click", () => {
    cancelDiscard();
    announce("Draft retained.");
    discard.focus();
  });
  listen(confirm, "click", () => {
    if (confirm.hidden) return;
    reset();
    announce("Local draft discarded.");
    fields.get("summary").focus();
  });
  return Object.freeze({
    element: root,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const [target, type, fn] of listeners) target.removeEventListener(type, fn);
      reset();
      root.remove();
    },
  });
}
