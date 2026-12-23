/** GoreeCloud UI semantic feedback — alpha web DOM primitives (no network/storage). */
import { hasIcon } from "./icons.js";

export const BADGE_FAMILIES = Object.freeze([
  "icon", "achievement", "profile", "status", "role", "verification", "notification", "recognition"
]);
export const FEEDBACK_TONES = Object.freeze(["neutral", "info", "positive", "warning", "negative"]);
export const ASYNC_STATES = Object.freeze([
  "loading", "ready", "empty", "offline", "stale", "error", "permission-denied", "timed-out", "cancelled", "unknown"
]);
export const STATUS_TONES = Object.freeze({
  online: "positive", available: "positive", healthy: "positive", active: "positive", synced: "positive",
  away: "warning", busy: "warning", degraded: "warning", stale: "warning", conflict: "warning",
  failed: "negative", blocked: "negative", error: "negative",
  offline: "neutral", inactive: "neutral", pending: "neutral", queued: "neutral", syncing: "info", unknown: "neutral"
});

function requiredText(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field} must be nonempty text`);
  return value.trim();
}
function allowed(value, choices, field) {
  if (!choices.includes(value)) throw new RangeError(`Unknown ${field}: ${String(value)}`);
  return value;
}
function documentFor(doc) {
  if (!doc || typeof doc.createElement !== "function") throw new TypeError("A document is required");
  return doc;
}
function appendText(doc, parent, text, cls) {
  const item = doc.createElement("span");
  item.className = cls;
  item.textContent = text;
  parent.append(item);
}

/** Static, passive badge. An issuer/reference is metadata, never frontend authorization. */
export function createBadge({ label, family = "status", tone = "neutral", size = "md", icon,
  issuer, evidenceRef, verifiedAt, visibility = "visible" } = {}, doc = globalThis.document) {
  allowed(family, BADGE_FAMILIES, "badge family");
  allowed(tone, FEEDBACK_TONES, "badge tone");
  allowed(size, ["sm", "md"], "badge size");
  allowed(visibility, ["visible", "hidden"], "badge visibility");
  requiredText(label, "badge label");
  if (family === "verification") {
    requiredText(issuer, "verification issuer");
    requiredText(evidenceRef, "verification evidence reference");
    requiredText(verifiedAt, "verification timestamp");
    if (!Number.isFinite(Date.parse(verifiedAt))) throw new TypeError("Invalid verification timestamp");
  }
  const defaultIcons = { achievement: "sparkle", profile: "user", role: "users", verification: "shield", notification: "bell", recognition: "check" };
  icon ??= defaultIcons[family];
  if (icon !== undefined && (typeof icon !== "string" || !hasIcon(icon))) throw new RangeError("Unknown badge icon");
  if (visibility === "hidden") return null;
  const d = documentFor(doc);
  const badge = d.createElement("span");
  badge.className = `gc-badge gc-feedback-badge gc-feedback-badge--${size}`;
  badge.setAttribute("data-gc-family", family);
  badge.setAttribute("data-gc-tone", tone);
  if (icon) {
    const mark = d.createElement("gc-icon");
    mark.setAttribute("name", icon);
    mark.setAttribute("size", "16");
    mark.setAttribute("aria-hidden", "true");
    badge.append(mark);
  }
  appendText(d, badge, label, "gc-feedback-badge__text");
  return badge;
}

/** Presence/health state is intentionally a label and a shape, not color alone. */
export function createStatusIndicator({ state = "unknown", label } = {}, doc = globalThis.document) {
  if (!Object.hasOwn(STATUS_TONES, state)) throw new RangeError("Unknown status state");
  const d = documentFor(doc);
  const el = d.createElement("span");
  el.className = "gc-indicator";
  el.setAttribute("data-gc-state", state);
  el.setAttribute("data-gc-tone", STATUS_TONES[state]);
  const mark = d.createElement("span");
  mark.className = "gc-indicator__mark";
  mark.setAttribute("aria-hidden", "true");
  el.append(mark);
  appendText(d, el, requiredText(label, "status label"), "gc-indicator__label");
  return el;
}

/** Privacy defaults to a generic dot for sensitive counts, with no exact count in the DOM. */
export function createCountBadge({ count, scope, max = 99, sensitive = false, mode = "auto" } = {}, doc = globalThis.document) {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError("count must be a nonnegative safe integer");
  if (!Number.isSafeInteger(max) || max < 1 || max > 999) throw new RangeError("max must be 1–999");
  allowed(mode, ["auto", "count", "dot", "hidden"], "count mode");
  if (typeof sensitive !== "boolean") throw new TypeError("sensitive must be boolean");
  const exposure = mode === "auto" ? (sensitive ? "dot" : "count") : mode;
  if (sensitive && exposure === "count") throw new TypeError("Sensitive count cannot expose an exact count");
  if (!count || exposure === "hidden") return null;
  const d = documentFor(doc);
  const badge = d.createElement("span");
  badge.className = `gc-count-badge gc-count-badge--${exposure}`;
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", sensitive ? "New activity" : `${count} ${requiredText(scope, "count scope")}`);
  badge.textContent = exposure === "dot" ? "" : count > max ? `${max}+` : String(count);
  return badge;
}

/** Native progress avoids invented percentages; completion requires caller confirmation. */
export function createTaskProgress({ label, done, total, phase = "working", confirmed = false, motion = "auto", statusLabel } = {}, doc = globalThis.document) {
  allowed(phase, ["queued", "working", "paused", "failed", "cancelled", "complete"], "task phase");
  allowed(motion, ["auto", "static"], "task motion");
  const status = statusLabel === undefined ? (phase === "complete" ? "Complete" : phase) : requiredText(statusLabel, "task status");
  if (phase === "complete" && confirmed !== true) throw new TypeError("Completion requires confirmation");
  const hasMeasurements = done !== undefined || total !== undefined;
  if (hasMeasurements && (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0 || done < 0 || done > total)) {
    throw new RangeError("Progress must be a measured 0 <= done <= total");
  }
  if (phase === "complete" && hasMeasurements && done !== total) {
    throw new RangeError("Confirmed completion cannot have unfinished measured progress");
  }
  const d = documentFor(doc);
  const region = d.createElement("div");
  region.className = "gc-task-feedback";
  region.setAttribute("data-gc-phase", phase);
  region.setAttribute("role", "group");
  region.setAttribute("aria-label", requiredText(label, "task label"));
  // Preserve measured/confirmed progress; unknown duration is active-only.
  if (hasMeasurements || phase === "complete" || (phase === "working" && motion === "auto")) {
    const progress = d.createElement("progress");
    progress.className = "gc-progress";
    progress.setAttribute("aria-label", label);
    if (hasMeasurements) {
      progress.setAttribute("value", String(done));
      progress.setAttribute("max", String(total));
    } else if (phase === "complete") {
      progress.setAttribute("value", "1");
      progress.setAttribute("max", "1");
    }
    region.append(progress);
  }
  if (statusLabel !== undefined) region.setAttribute("data-gc-custom-status", "");
  appendText(d, region, status, "gc-task-feedback__phase");
  return region;
}

/** Skeleton when layout is predictable; plain fallback for terminal or unknown states. */
export function createAsyncFeedback({ state = "loading", label, rows = 3 } = {}, doc = globalThis.document) {
  allowed(state, ASYNC_STATES, "async state");
  if (!Number.isSafeInteger(rows) || rows < 1 || rows > 20) throw new RangeError("rows must be 1–20");
  const d = documentFor(doc);
  const region = d.createElement("div");
  region.className = "gc-async-feedback";
  region.setAttribute("data-gc-async-state", state);
  region.setAttribute("role", "status");
  region.setAttribute("aria-label", requiredText(label, "async state label"));
  // The label is visible in every state. Placeholders alone say nothing.
  appendText(d, region, label, "gc-async-feedback__message");
  if (state === "loading") {
    for (let i = 0; i < rows; i++) {
      const skeleton = d.createElement("span");
      skeleton.className = "gc-skeleton gc-async-feedback__placeholder";
      skeleton.setAttribute("aria-hidden", "true");
      region.append(skeleton);
    }
  }
  return region;
}

// Advanced preview helpers; caller owns transport and content policy.
export function scrollPercent(top, height, viewport) {
  if (![top,height,viewport].every(Number.isFinite) || height < 0 || viewport < 0) throw new TypeError("Invalid scroll geometry");
  const max = height - viewport;
  return max <= 0 ? 0 : Math.round(100 * Math.min(max,Math.max(0,top))/max);
}

export async function readTextStream(response, {signal, onChunk = () => {}, limit = 65536} = {}) {
  if (!response?.ok || !response.body) throw new Error("Resource unavailable");
  if (!Number.isSafeInteger(limit) || limit <= 0 || limit > 16777216) throw new RangeError("Invalid limit");
  if (typeof onChunk !== "function") throw new TypeError("Expected chunk callback");
  signal?.throwIfAborted();
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let bytes = 0;
  let text = "";
  // Cancellation must unblock the caller even if an underlying source never
  // settles its cancel hook. Cancelling the reader closes pending reads.
  let cancellationRequested = false;
  const cancel = reason => {
    if (cancellationRequested) return;
    cancellationRequested = true;
    void reader.cancel(reason).catch(()=>{});
  };
  const abort = () => cancel(signal.reason);
  signal?.addEventListener("abort",abort,{once:true});
  try {
    signal?.throwIfAborted();
    while (true) {
      const result = await reader.read();
      signal?.throwIfAborted();
      if (result.done) break;
      bytes += result.value.byteLength;
      if (bytes > limit) throw new RangeError("Resource exceeds configured limit");
      const chunk = decoder.decode(result.value,{stream:true});
      text += chunk;
      onChunk(chunk,bytes);
      signal?.throwIfAborted();
    }
    const tail = decoder.decode();
    text += tail;
    if (tail) onChunk(tail,bytes);
    signal?.throwIfAborted();
    return {bytes,text};
  } catch (error) {
    cancel(error);
    throw error;
  } finally {
    signal?.removeEventListener("abort",abort);
    reader.releaseLock();
  }
}

/** Observe native scroll position without altering the scroll surface. */
export function initScrollPosition(region, {onChange, axis = "vertical"} = {}) {
  const view = region?.ownerDocument?.defaultView;
  if (!view || typeof region.addEventListener !== "function" || typeof onChange !== "function") {
    throw new TypeError("Expected scroll region and onChange callback");
  }
  if (!["vertical","horizontal"].includes(axis)) throw new RangeError("Invalid scroll axis");
  let disposed = false;
  let previous;
  const refresh = () => {
    if (disposed) return;
    const value = axis === "vertical"
      ? scrollPercent(region.scrollTop, region.scrollHeight, region.clientHeight)
      : scrollPercent(view.getComputedStyle(region).direction === "rtl" ? -region.scrollLeft : region.scrollLeft, region.scrollWidth, region.clientWidth);
    if (value !== previous) { previous = value; onChange(value); }
  };
  const observer = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(refresh) : null;
  const directionObserver = axis === "horizontal" && typeof view.MutationObserver === "function" ? new view.MutationObserver(refresh) : null;
  // Observe the region and direct content boxes; refresh explicitly after other layout changes.
  try {
    region.addEventListener("scroll", refresh, {passive:true});
    view.addEventListener("resize", refresh);
    observer?.observe(region);
    directionObserver?.observe(region,{attributes:true,attributeFilter:["dir","class","style"]});
    for (const child of region.children) observer?.observe(child);
    refresh();
  } catch (error) {
    region.removeEventListener("scroll", refresh);
    view.removeEventListener("resize", refresh);
    observer?.disconnect();
    directionObserver?.disconnect();
    throw error;
  }
  return Object.freeze({
    refresh,
    dispose() {
      if (disposed) return;
      disposed = true;
      region.removeEventListener("scroll", refresh);
      view.removeEventListener("resize", refresh);
      observer?.disconnect();
      directionObserver?.disconnect();
    }
  });
}

/** Pure layout-viewport positioning, aligned to the inline end of a trigger. */
export function anchoredPopoverPosition(anchor, popup, viewport, {gap = 8, inset = 8, direction = "ltr"} = {}) {
  const numbers = [anchor?.left, anchor?.right, anchor?.top, anchor?.bottom,
    popup?.width, popup?.height, viewport?.width, viewport?.height, gap, inset];
  if (!numbers.every(Number.isFinite) || anchor.right < anchor.left || anchor.bottom < anchor.top ||
      [popup.width,popup.height,viewport.width,viewport.height,gap,inset].some(value=>value<0) ||
      !["ltr","rtl"].includes(direction)) throw new RangeError("Invalid anchor geometry");
  const clamp = (value, size, available) => Math.max(0,Math.min(Math.max(inset,value),Math.max(0,available-size-inset)));
  const below = anchor.bottom+gap;
  const above = anchor.top-gap-popup.height;
  const preferred = below+popup.height <= viewport.height-inset || above<inset ? below : above;
  return {
    left:clamp(direction==="rtl"?anchor.left:anchor.right-popup.width,popup.width,viewport.width),
    top:clamp(preferred,popup.height,viewport.height)
  };
}

/** Position a native auto popover; the browser retains activation, light dismiss and focus semantics.
 * Caller supplies fixed-position, viewport-bounded CSS and owns showing/hiding.
 */
export function initAnchoredPopover(trigger, popup, {gap = 8, inset = 8} = {}) {
  const view = trigger?.ownerDocument?.defaultView;
  if (!view || popup?.ownerDocument !== trigger.ownerDocument ||
      popup.getAttribute?.("popover") !== "auto" || typeof popup.matches !== "function" ||
      typeof trigger.getBoundingClientRect !== "function" || trigger.getAttribute("popovertarget") !== popup.id || !popup.id) {
    throw new TypeError("Expected native trigger and matching auto popover");
  }
  if (![gap,inset].every(value=>Number.isFinite(value)&&value>=0)) throw new RangeError("Invalid spacing");
  const initial = {left:popup.style.left,top:popup.style.top};
  let disposed = false;
  const refresh = () => {
    if (disposed || !popup.matches(":popover-open")) return;
    const position = anchoredPopoverPosition(trigger.getBoundingClientRect(),
      {width:popup.offsetWidth,height:popup.offsetHeight},
      {width:view.innerWidth,height:view.innerHeight},
      {gap,inset,direction:view.getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr"});
    popup.style.left = position.left+"px";
    popup.style.top = position.top+"px";
  };
  const onScroll = event => { if (!event.target?.nodeType || !popup.contains(event.target)) refresh(); };
  const observer = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(refresh) : null;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    popup.removeEventListener("toggle",refresh);
    view.removeEventListener("resize",refresh);
    view.removeEventListener("scroll",onScroll,true);
    observer?.disconnect();
    popup.style.left=initial.left;
    popup.style.top=initial.top;
  };
  try {
    popup.addEventListener("toggle",refresh);
    view.addEventListener("resize",refresh);
    view.addEventListener("scroll",onScroll,{passive:true,capture:true});
    observer?.observe(trigger);
    observer?.observe(popup);
    refresh();
  } catch (error) { dispose(); throw error; }
  return Object.freeze({refresh,dispose});
}

/** Bounded, local notification state. Owning product supplies authorized, redacted content.
 * No transport, persistence, permission checks, or operating-system delivery.
 */
export function createNotificationInbox(items = [], {capacity = 100} = {}) {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 1000) throw new RangeError("Invalid inbox capacity");
  if (!Array.isArray(items) || items.length > capacity) throw new RangeError("Invalid initial inbox");
  const entries = new Map();
  let undoId = null;
  let disposed = false;
  function normalize(item) {
    const {id,title,group,read = false} = item ?? {};
    if (![id,title,group].every(value => typeof value === "string" && value.trim() && value.length <= 512) ||
        typeof read !== "boolean") throw new TypeError("Invalid notification");
    return {id,title,group,read};
  }
  for (const item of items) {
    const entry = normalize(item);
    if (entries.has(entry.id)) throw new RangeError("Duplicate notification");
    entries.set(entry.id,entry);
  }
  // The single undo slot retains its original position without retaining an archive history.
  const active = id => !disposed && id !== undoId ? entries.get(id) : undefined;
  return Object.freeze({
    snapshot() { return [...entries.values()].filter(item=>item.id!==undoId).map(item=>({...item})); },
    get unreadCount() { return [...entries.values()].filter(item=>item.id!==undoId && !item.read).length; },
    get canUndo() { return !disposed && undoId !== null; },
    add(item) {
      if (disposed) return false;
      const entry = normalize(item);
      if (entries.has(entry.id) || entries.size >= capacity) return false;
      entries.set(entry.id,entry);
      return true;
    },
    read(id) {
      const entry = active(id);
      if (!entry || entry.read) return false;
      entry.read = true;
      return true;
    },
    markAllRead() {
      if (disposed) return 0;
      let changed = 0;
      for (const entry of entries.values()) {
        if (entry.id !== undoId && !entry.read) { entry.read = true; changed++; }
      }
      return changed;
    },
    archive(id) {
      if (!active(id)) return false;
      if (undoId !== null) entries.delete(undoId);
      undoId = id;
      return true;
    },
    undo() {
      if (disposed || undoId === null) return false;
      undoId = null;
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      undoId = null;
      entries.clear();
    }
  });
}

/** Supplemental, noninteractive tooltip. Caller provides a named trigger, text-only
 * role=tooltip element, aria-describedby relationship and fixed-position CSS.
 * Essential instructions must also be available without hover.
 */
export function initFeedbackTooltip(trigger, tooltip) {
  const doc = trigger?.ownerDocument;
  const view = doc?.defaultView;
  if (!view || tooltip?.ownerDocument !== doc || !tooltip.id ||
      tooltip.getAttribute("role") !== "tooltip" ||
      !(trigger.getAttribute("aria-describedby") || "").split(/\s+/).includes(tooltip.id) ||
      tooltip.querySelector("a,area,button,input,select,textarea,summary,iframe,object,embed,audio[controls],video[controls],[tabindex],[contenteditable]")) {
    throw new TypeError("Expected described trigger and noninteractive tooltip");
  }
  const initial = {hidden:tooltip.hidden,left:tooltip.style.left,top:tooltip.style.top};
  let disposed = false, focused = false, triggerHover = false, tooltipHover = false, dismissed = false, pinned = false;
  let timer;
  const clearTimer = () => { if (timer !== undefined) { view.clearTimeout(timer); timer = undefined; } };
  const refresh = () => {
    if (disposed || tooltip.hidden) return;
    const rect = trigger.getBoundingClientRect();
    // Do not leave a viewport-clamped tooltip floating after its anchor scrolls away.
    if (!trigger.isConnected || rect.bottom<=0 || rect.top>=view.innerHeight ||
        rect.right<=0 || rect.left>=view.innerWidth) {
      dismissed=true; pinned=false; triggerHover=false; tooltipHover=false;
      hide(); return;
    }
    const position = anchoredPopoverPosition(rect,
      {width:tooltip.offsetWidth,height:tooltip.offsetHeight},
      {width:view.innerWidth,height:view.innerHeight},
      {gap:0,inset:8,direction:view.getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr"});
    tooltip.style.left = position.left+"px";
    tooltip.style.top = (rect.top-tooltip.offsetHeight >= 8 ? rect.top-tooltip.offsetHeight : position.top)+"px";
  };
  const hide = () => { clearTimer(); tooltip.hidden = true; };
  const update = () => {
    if (disposed) return;
    clearTimer();
    if (dismissed) { hide(); return; }
    if (focused || triggerHover || tooltipHover || pinned) {
      tooltip.hidden = false;
      refresh();
    } else {
      // Give a pointer a short opportunity to cross onto the tooltip.
      timer = view.setTimeout(() => { timer = undefined; tooltip.hidden = true; },120);
    }
  };
  const enterTrigger = event => {
    if (event.pointerType === "touch") return;
    triggerHover = true; dismissed = false; update();
  };
  const leaveTrigger = () => { triggerHover = false; update(); };
  const enterTooltip = event => {
    if (event.pointerType === "touch") return;
    tooltipHover = true; update();
  };
  const leaveTooltip = () => { tooltipHover = false; update(); };
  const focus = () => { focused = trigger.matches(":focus-visible"); dismissed = false; update(); };
  const blur = () => { focused = false; pinned = false; update(); };
  const activate = () => {
    pinned = !pinned;
    dismissed = !pinned;
    update();
  };
  const outside = event => {
    if (trigger.contains(event.target) || tooltip.contains(event.target)) return;
    pinned = false; focused = false; triggerHover = false; tooltipHover = false;
    dismissed = true; hide();
  };
  const escape = event => {
    if (event.key !== "Escape" || event.defaultPrevented || tooltip.hidden) return;
    const modal=event.target?.closest?.("dialog:modal");
    if (modal && !modal.contains(trigger)) {
      // A separate native modal owns Escape; never consume its dismissal.
      dismissed=true; pinned=false; tooltipHover=false; hide(); return;
    }
    dismissed = true; pinned = false; tooltipHover = false; hide();
    // Dismiss this supplemental surface before an ancestor handles Escape.
    event.preventDefault(); event.stopPropagation();
  };
  const registrations = [
    [trigger,"pointerenter",enterTrigger],[trigger,"pointerleave",leaveTrigger],
    [tooltip,"pointerenter",enterTooltip],[tooltip,"pointerleave",leaveTooltip],
    [trigger,"focus",focus],[trigger,"blur",blur],[trigger,"click",activate],
    [doc,"pointerdown",outside,true],[doc,"keydown",escape,true],
    [view,"resize",refresh],[view,"scroll",refresh,true]
  ];
  const installed = [];
  const dispose = () => {
    if (disposed) return;
    disposed = true; clearTimer();
    for (const [target,type,fn,capture] of installed) target.removeEventListener(type,fn,capture);
    tooltip.hidden=initial.hidden; tooltip.style.left=initial.left; tooltip.style.top=initial.top;
  };
  try {
    tooltip.hidden = true;
    for (const entry of registrations) {
      installed.push(entry);
      const [target,type,fn,capture] = entry;
      target.addEventListener(type,fn,capture);
    }
  } catch (error) { dispose(); throw error; }
  return Object.freeze({refresh,dispose});
}
