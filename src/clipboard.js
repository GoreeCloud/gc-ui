/** GoreeCloud UI: explicit, instance-scoped clipboard and editable text actions.
 * No ambient clipboard reads, persistence, network, telemetry or HTML rendering.
 */
import { initActionMenu } from "./menu.js";

const MIME = new Set(["text/plain", "text/html", "text/markdown", "text/uri-list",
  "text/csv", "application/json", "image/png", "image/jpeg", "image/webp"]);
const ACTIONS = new Set(["copy", "cut", "paste", "copy-all", "select-all", "clear-selection"]);
const TEXT_TYPES = new Set(["text", "search", "url", "tel", "textarea"]);
const MAX_BYTES = 16 * 1024 * 1024;
const MAX_TTL = 60 * 60 * 1000;

function boundedInteger(value, max, name) {
  if (!Number.isSafeInteger(value) || value < 1 || value > max) throw new RangeError(name);
  return value;
}

/** Each instance belongs to one app/profile session. Dispose on sign-out or profile switch. */
export function createPrivateClipboard({ maxBytes = 1024 * 1024, ttlMs = 5 * 60 * 1000 } = {}) {
  boundedInteger(maxBytes, MAX_BYTES, "Invalid clipboard byte limit");
  boundedInteger(ttlMs, MAX_TTL, "Invalid clipboard lifetime");
  let entry = null, timer = null, disposed = false;
  const active = () => { if (disposed) throw new Error("Clipboard disposed"); };
  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (entry?.data instanceof Uint8Array) entry.data.fill(0);
    entry = null;
  };
  const read = () => {
    active();
    if (entry && Date.now() >= entry.expiresAt) clear();
    if (!entry) return null;
    return Object.freeze({ mime: entry.mime,
      data: typeof entry.data === "string" ? entry.data : new Uint8Array(entry.data) });
  };
  const write = ({ mime, data, sensitive = false }) => {
    active();
    // Classified secrets are not admitted to this generic clipboard.
    if (sensitive !== false) throw new Error("Sensitive clipboard content refused");
    if (!MIME.has(mime)) throw new TypeError("Unsupported clipboard content");
    const text = !mime.startsWith("image/");
    if (text ? typeof data !== "string" : !(data instanceof Uint8Array)) {
      throw new TypeError("Invalid clipboard representation");
    }
    // Reject oversized input before making a second allocation.
    const size = text ? (data.length > maxBytes ? maxBytes + 1 : new TextEncoder().encode(data).byteLength)
      : data.byteLength;
    if (size > maxBytes) throw new RangeError("Clipboard capacity exceeded");
    const copy = text ? data : new Uint8Array(data);
    clear();
    entry = { mime, data: copy, expiresAt: Date.now() + ttlMs };
    timer = setTimeout(clear, ttlMs);
    timer.unref?.();
  };
  return Object.freeze({
    write, read, clear,
    writeText: text => write({ mime: "text/plain", data: text }),
    readText() {
      const item = read();
      return item?.mime === "text/plain" ? item.data : null;
    },
    dispose() { clear(); disposed = true; }
  });
}

/** Explicit browser bridge. Call methods directly from user-initiated actions only. */
export function createSystemTextClipboard(clipboard) {
  if (!clipboard || typeof clipboard.readText !== "function" ||
      typeof clipboard.writeText !== "function") throw new TypeError("System clipboard unavailable");
  return Object.freeze({
    readText: () => clipboard.readText(),
    writeText(text) {
      if (typeof text !== "string" || text.length > MAX_BYTES ||
          new TextEncoder().encode(text).byteLength > MAX_BYTES) throw new RangeError("Invalid clipboard text");
      return clipboard.writeText(text);
    }
  });
}

function snapshot(target) {
  const type = target?.tagName === "TEXTAREA" ? "textarea" :
    target?.tagName === "INPUT" ? target.type : "";
  const autocomplete = String(target?.autocomplete || "").toLowerCase().split(/\s+/u);
  if (autocomplete.some(token => ["current-password", "new-password", "one-time-code", "cc-number", "cc-csc"].includes(token)) ||
      !TEXT_TYPES.has(type) || target.disabled || !target.isConnected ||
      typeof target.value !== "string" || !Number.isInteger(target.selectionStart) ||
      !Number.isInteger(target.selectionEnd) || target.selectionStart < 0 ||
      target.selectionEnd < target.selectionStart || target.selectionEnd > target.value.length ||
      typeof target.setRangeText !== "function" || typeof target.setSelectionRange !== "function") return null;
  return { value: target.value, start: target.selectionStart, end: target.selectionEnd,
    editable: !target.readOnly };
}
function unchanged(target, previous) {
  const now = snapshot(target);
  return now && now.value === previous.value && now.start === previous.start &&
    now.end === previous.end && now.editable === previous.editable;
}

/** Plain-text input/textarea adapter. Authorization is mandatory and rechecked on use.
 * The consumer must refuse credential/secret fields, including custom text-based ones.
 * The caller supplies either an app-owned clipboard or an explicit system adapter.
 */
export function createTextClipboardActions(target, { clipboard, authorize, maxPasteBytes = 1024 * 1024 } = {}) {
  if (!clipboard || typeof clipboard.readText !== "function" ||
      typeof clipboard.writeText !== "function" || typeof authorize !== "function") {
    throw new TypeError("Clipboard and authorization callback required");
  }
  boundedInteger(maxPasteBytes, MAX_BYTES, "Invalid paste limit");
  let busy = false, disposed = false;
  const allowed = (action, state) => !disposed && !!state && ACTIONS.has(action) &&
    authorize(action) === true && (
      action === "copy" || action === "clear-selection" ? state.end > state.start :
      action === "cut" ? state.editable && state.end > state.start :
      action === "paste" ? state.editable :
      state.value.length > 0);
  const available = () => {
    if (busy || disposed) return [];
    const state = snapshot(target);
    return [...ACTIONS].filter(action => allowed(action, state));
  };
  const requireCurrent = (action, state, signal) => {
    if (signal?.aborted || !unchanged(target, state) || !allowed(action, snapshot(target))) {
      throw new Error("Clipboard action no longer available");
    }
  };
  const replace = (action, state, text, signal) => {
    requireCurrent(action, state, signal);
    const ViewEvent = target.ownerDocument?.defaultView?.InputEvent;
    if (typeof ViewEvent !== "function") throw new Error("Editing events unavailable");
    const inputType = action === "cut" ? "deleteByCut" : "insertFromPaste";
    const options = { bubbles: true, composed: true, inputType, data: action === "cut" ? null : text };
    if (!target.dispatchEvent(new ViewEvent("beforeinput", { ...options, cancelable: true }))) {
      throw new Error("Clipboard edit cancelled");
    }
    requireCurrent(action, state, signal);
    if (action === "paste" && target.maxLength >= 0 &&
        state.value.length - (state.end - state.start) + text.length > target.maxLength) {
      throw new Error("Paste exceeds field limit");
    }
    target.setRangeText(text, state.start, state.end, "end");
    target.dispatchEvent(new ViewEvent("input", options));
  };
  return Object.freeze({
    available,
    async execute(action, { signal } = {}) {
      const state = snapshot(target);
      if (busy || signal?.aborted || !allowed(action, state)) throw new Error("Clipboard action unavailable");
      busy = true;
      try {
        if (action === "select-all" || action === "clear-selection") {
          target.setSelectionRange(action === "select-all" ? 0 : state.end,
            action === "select-all" ? state.value.length : state.end);
        } else if (action === "paste") {
          const text = await clipboard.readText();
          if (typeof text !== "string") throw new Error("No compatible clipboard text");
          if (text.length > maxPasteBytes || new TextEncoder().encode(text).byteLength > maxPasteBytes) {
            throw new RangeError("Paste exceeds clipboard limit");
          }
          replace(action, state, text, signal);
        } else {
          await clipboard.writeText(action === "copy-all" ? state.value : state.value.slice(state.start, state.end));
          // Failed writes, revoked permissions, stale selections and dismissal never delete.
          if (action === "cut") replace(action, state, "", signal);
        }
      } finally { busy = false; }
    },
    dispose() { disposed = true; }
  });
}

/** Reuse the shared native popover; consumer supplies semantic menuitem buttons
 * with unique data-gc-clipboard-action IDs and an explicit action controller.
 * Generic content controllers can expose their own IDs and authorization logic.
 */
export function initClipboardContextMenu(trigger, menu, { surface, controller, openOnSelection = false } = {}) {
  if (!surface || typeof surface.addEventListener !== "function" ||
      !controller || typeof controller.available !== "function" ||
      typeof controller.execute !== "function" || trigger === surface) {
    throw new TypeError("Separate menu trigger, selection surface and action controller required");
  }
  const items = Array.from(menu.querySelectorAll('button[role="menuitem"]'));
  const ids = items.map(item => item.getAttribute("data-gc-clipboard-action"));
  if (!ids.length || ids.some(id => !id || !/^[a-z][a-z0-9-]{0,63}$/.test(id)) ||
      new Set(ids).size !== ids.length) throw new TypeError("Invalid clipboard menu actions");
  const original = items.map(item => ({ hidden: item.hidden, disabled: item.disabled }));
  let disposed = false;
  const refresh = () => {
    if (disposed) return false;
    const available = new Set(controller.available());
    items.forEach((item, index) => {
      item.hidden = original[index].hidden || !available.has(ids[index]);
      item.disabled = original[index].disabled || !available.has(ids[index]);
    });
    return items.some(item => !item.hidden && !item.disabled && item.getAttribute("aria-disabled") !== "true");
  };
  const api = initActionMenu(trigger, menu, {
    onSelect(item, context) {
      const id = ids[items.indexOf(item)];
      if (disposed || !id || !controller.available().includes(id)) throw new Error("Clipboard action unavailable");
      return controller.execute(id, context);
    }
  });
  const prepare = event => {
    if (!refresh()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  const context = event => {
    if (event.defaultPrevented || !refresh()) return;
    event.preventDefault();
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY) &&
        (event.clientX !== 0 || event.clientY !== 0)) api.openAt(event.clientX, event.clientY);
    else api.open();
  };
  const key = event => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        !(event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey))) return;
    context(event);
  };
  const pointer = event => {
    if (event.defaultPrevented || event.button !== 0 || event.pointerType === "touch" ||
        !controller.available().includes("copy") || !refresh()) return;
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) api.openAt(event.clientX, event.clientY);
  };
  trigger.addEventListener("click", prepare, true);
  // Refresh before the existing shared keyboard menu listener, but do not consume unrelated keys.
  const triggerKey = event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    if ((!event.shiftKey && ["ArrowDown", "ArrowUp", "ContextMenu"].includes(event.key)) ||
        (event.key === "F10" && event.shiftKey)) prepare(event);
  };
  trigger.addEventListener("keydown", triggerKey, true);
  surface.addEventListener("contextmenu", context);
  surface.addEventListener("keydown", key);
  if (openOnSelection) surface.addEventListener("pointerup", pointer);
  return Object.freeze({
    openAt(x, y) { if (!refresh()) return false; api.openAt(x, y); return true; },
    open() { if (!refresh()) return false; api.open(); return true; },
    close: api.close,
    dispose() {
      if (disposed) return;
      disposed = true;
      trigger.removeEventListener("click", prepare, true);
      trigger.removeEventListener("keydown", triggerKey, true);
      surface.removeEventListener("contextmenu", context);
      surface.removeEventListener("keydown", key);
      if (openOnSelection) surface.removeEventListener("pointerup", pointer);
      api.dispose();
      items.forEach((item, i) => { item.hidden = original[i].hidden; item.disabled = original[i].disabled; });
    }
  });
}

/** Optional, explicit per-surface keyboard routing. No global listeners or fallback
 * to the system clipboard for a recognized shortcut in a private-clipboard surface.
 * Do not install on credential fields or other protected/non-participating controls.
 */
export function bindTextClipboardShortcuts(surface, { controller, onError = () => {} } = {}) {
  if (!surface || typeof surface.addEventListener !== "function" ||
      !controller || typeof controller.available !== "function" ||
      typeof controller.execute !== "function" || typeof onError !== "function") {
    throw new TypeError("Clipboard shortcut surface and action controller required");
  }
  let active = null, disposed = false;
  const listener = event => {
    if (disposed || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey === event.metaKey || event.target !== surface) return;
    const key = event.key.toLowerCase();
    const action = !event.shiftKey ? ({c:"copy", x:"cut", v:"paste", a:"select-all"})[key] :
      key === "v" ? "paste" : null;
    if (!action || !ACTIONS.has(action)) return;
    event.preventDefault();
    if (active || !controller.available().includes(action)) return;
    const operation = new AbortController();
    active = operation;
    const failure = () => { if (!disposed && !operation.signal.aborted) onError(); };
    try {
      Promise.resolve(controller.execute(action, { signal: operation.signal }))
        .catch(failure).finally(() => { if (active === operation) active = null; });
    } catch {
      active = null;
      failure();
    }
  };
  surface.addEventListener("keydown", listener);
  return () => {
    if (disposed) return;
    disposed = true;
    active?.abort();
    surface.removeEventListener("keydown", listener);
  };
}

/** Read-only, policy-uniform text/code surface; copy-all requires an explicit text projection. */
export function createReadOnlyClipboardActions(surface, { clipboard, authorize, readAll, maxBytes = 1024 * 1024 } = {}) {
  if (!surface || typeof surface.contains !== "function" ||
      typeof clipboard?.writeText !== "function" || typeof authorize !== "function" ||
      (readAll !== undefined && typeof readAll !== "function")) throw new TypeError("Invalid selection controller");
  boundedInteger(maxBytes, MAX_BYTES, "Invalid clipboard byte limit");
  let busy = false, disposed = false;
  const current = () => {
    if (disposed || !surface.isConnected || surface.isContentEditable) return null;
    const selection = surface.ownerDocument.getSelection();
    if (!selection) return null;
    const range = selection.rangeCount === 1 && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    return { selection, range: range && surface.contains(range.startContainer) &&
      surface.contains(range.endContainer) ? range : null };
  };
  const eligible = (action, state) => !!state && authorize(action) === true &&
    (action === "copy" || action === "clear-selection" ? !!state.range :
      action === "select-all" || (action === "copy-all" && !!readAll));
  const ids = ["copy", "copy-all", "select-all", "clear-selection"];
  return Object.freeze({
    available() {
      if (busy) return [];
      const state = current();
      return ids.filter(id => eligible(id, state));
    },
    async execute(action, { signal } = {}) {
      const state = current();
      if (busy || signal?.aborted || !ids.includes(action) || !eligible(action, state)) {
        throw new Error("Clipboard action unavailable");
      }
      busy = true;
      try {
        if (action === "select-all") state.selection.selectAllChildren(surface);
        else if (action === "clear-selection") state.selection.removeAllRanges();
        else {
          const text = action === "copy" ? state.range.toString() : readAll();
          if (typeof text !== "string" || text.length > maxBytes ||
              new TextEncoder().encode(text).byteLength > maxBytes) throw new RangeError("Invalid clipboard text");
          const latest = current();
          if (signal?.aborted || !eligible(action, latest) ||
              (action === "copy" && latest.range.toString() !== text)) throw new Error("Clipboard action no longer available");
          await clipboard.writeText(text);
        }
      } finally { busy = false; }
    },
    dispose() { disposed = true; }
  });
}
