// An explicit, reviewed feature inventory is required; never infer expected
// features from the same rendered DOM being audited. This is a QA helper,
// not a security boundary or proof of all product features.
export const availabilityFixtureInventory = Object.freeze([
  Object.freeze({id: "sync", state: "planned", label: "Coming Soon"}),
  Object.freeze({id: "backup", state: "in-development", label: "In Development"}),
  Object.freeze({id: "export", state: "unavailable", label: "Unavailable"}),
]);

export function auditAvailabilityInventory(expected, observed) {
  if (!Array.isArray(expected) || !expected.length || !Array.isArray(observed)) {
    throw new TypeError("A nonempty expected inventory and rendered observations are required");
  }
  const errors = [];
  const ids = new Set();
  for (const feature of expected) {
    if (!feature || typeof feature.id !== "string" || !feature.id.trim() ||
        typeof feature.label !== "string" || !feature.label.trim() ||
        !["planned", "unavailable", "in-development"].includes(feature.state) ||
        ids.has(feature.id)) throw new TypeError("Invalid or duplicate expected feature");
    ids.add(feature.id);
    const matches = observed.filter(item => item?.id === feature.id);
    if (matches.length !== 1) {
      errors.push(feature.id + ": expected exactly one rendered control; found " + matches.length);
      continue;
    }
    const item = matches[0];
    if (item.state !== feature.state) errors.push(feature.id + ": incorrect state");
    if (item.label !== feature.label || item.labelVisible !== true) errors.push(feature.id + ": missing or hidden status label");
    if (item.visible !== true || item.focusable !== true) errors.push(feature.id + ": not visible and keyboard-operable");
    if (item.safeButton !== true) errors.push(feature.id + ": not an inert native button");
  }
  for (const item of observed) if (!ids.has(item?.id)) errors.push("Unexpected feature: " + String(item?.id));
  return errors;
}

// Serializable browser-side observation function: no imports or external state.
export function observeAvailabilityFixture() {
  const visible = el => {
    if (!el || ![...el.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) return false;
    // Text must have nonzero layout area, not merely a nonempty DOM value.
    if (el.hasAttribute("data-status-label")) {
      const range = document.createRange();
      range.selectNodeContents(el);
      if (![...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) return false;
      // Range geometry can include clipped glyphs even when the element's
      // content box is empty. Reject this bounded zero-area clipping case
      // explicitly; this is not a general occlusion or clipping algorithm.
      const style = getComputedStyle(el);
      const clips = value => ["hidden", "clip", "scroll", "auto"].includes(value);
      if ((clips(style.overflowX) && el.clientWidth <= 0) ||
          (clips(style.overflowY) && el.clientHeight <= 0)) return false;
    }
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (node.hidden || node.inert || node.getAttribute("aria-hidden") === "true" ||
          style.display === "none" || style.visibility !== "visible" ||
          Number(style.opacity) === 0 || style.contentVisibility === "hidden") return false;
    }
    return true;
  };
  return [...document.querySelectorAll("[data-feature-id]")].map(el => {
    const label = el.querySelector("[data-status-label]");
    return {id: el.dataset.featureId, state: el.dataset.gcAvailability,
      label: label?.textContent.trim(), labelVisible: visible(label), visible: visible(el),
      focusable: el.tabIndex >= 0 && !el.matches(":disabled") && el.getAttribute("aria-disabled") !== "true",
      safeButton: el.tagName === "BUTTON" && el.type === "button" && !el.form &&
        !el.hasAttribute("onclick") && typeof el.onclick !== "function"};
  });
}
