/** Experimental content refresh: caller owns data, transport and authorization. */
const activeBindings = new WeakSet();
const outcomes = new Set(["updated", "unchanged", "offline", "permission-denied", "error"]);
const messages = Object.freeze({
  idle: "", pulling: "Pull to refresh", ready: "Release to refresh",
  refreshing: "Refreshing content", updated: "Content updated",
  unchanged: "Content is up to date", offline: "Offline — try again when connected",
  "permission-denied": "Refresh not authorized", error: "Refresh failed — try again",
  "timed-out": "Refresh timed out — try again", cancelled: "Refresh cancelled"
});

export function createRefreshController({ load, commit, onState = () => {}, timeoutMs = 15000 } = {}) {
  if (typeof load !== "function" || typeof commit !== "function" || typeof onState !== "function") {
    throw new TypeError("load, commit and onState must be functions");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) throw new RangeError("Invalid timeout");
  let active = null, disposed = false, state = "idle";
  function publish(next) {
    state = next;
    try { onState(next); } catch { /* Observer errors cannot strand the request. */ }
  }
  function refresh() {
    if (disposed) return Promise.resolve("cancelled");
    if (active) return active.promise;
    const abort = new AbortController();
    let settle;
    const promise = new Promise(resolve => { settle = resolve; });
    const operation = { abort, promise, finish: null };
    const finish = (next, shouldAbort = false) => {
      if (active !== operation) return;
      clearTimeout(timer);
      active = null;
      if (!disposed) publish(next);
      if (shouldAbort) abort.abort();
      settle(next);
    };
    operation.finish = finish;
    active = operation;
    const timer = setTimeout(() => finish("timed-out", true), timeoutMs);
    publish("refreshing");
    Promise.resolve().then(async () => {
      if (active !== operation) return;
      try {
        const result = await load({ signal: abort.signal });
        if (active !== operation || abort.signal.aborted) return;
        if (!result || !outcomes.has(result.state) || (result.state === "updated" && !Object.hasOwn(result, "value"))) throw new TypeError("Explicit refresh outcome required");
        if (result.state === "updated") {
          // Must be synchronous: only this controller may authorize application of current data.
          const applied = commit(result.value);
          if (applied && typeof applied.then === "function") {
            Promise.resolve(applied).catch(() => {});
            throw new TypeError("commit must be synchronous");
          }
        }
        finish(result.state);
      } catch {
        finish("error");
      }
    });
    return promise;
  }
  function cancel() { active?.finish("cancelled", true); }
  function dispose() { if (disposed) return; disposed = true; cancel(); state = "cancelled"; }
  return { refresh, cancel, dispose, get state() { return state; }, get busy() { return !!active; } };
}

function blockedTarget(event, region) {
  for (const el of event.composedPath()) {
    if (el === region) return false;
    if (typeof el.matches !== "function") continue;
    if (el.matches("button,a,input,textarea,select,[contenteditable],[role=button],[role=slider],[data-gc-no-pull]")) return true;
    const style = region.ownerDocument.defaultView.getComputedStyle(el);
    if (/(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight) return true;
  }
  return true;
}

/** Content that keeps itself up to date, without a button. Never intercepts document/body or native scrolling. */
export function initContentRefresh({ region, status, load, commit, timeoutMs, every = 0, threshold = 72, touch = false, labels = {} } = {}) {
  const doc = region?.ownerDocument;
  if (!doc || region === doc.body || region === doc.documentElement ||
      !status || status === region || status.contains(region) || region.contains(status) ||
      status.ownerDocument !== doc ||
      status.getAttribute("role") !== "status") {
    throw new TypeError("Require an internal region and separate role=status element");
  }
  if (!Number.isFinite(threshold) || threshold < 32 || threshold > 160) throw new RangeError("Invalid gesture threshold");
  if (every !== 0 && (!Number.isSafeInteger(every) || every < 15000)) throw new RangeError("Invalid interval");
  if (activeBindings.has(region) || activeBindings.has(status)) throw new Error("Refresh already bound");
  const localized = { ...messages };
  for (const [key, value] of Object.entries(labels)) {
    if (!Object.hasOwn(messages, key) || typeof value !== "string" || (key !== "idle" && !value.trim())) throw new TypeError("Invalid refresh label");
    localized[key] = value;
  }
  let gesture = null, disposed = false;
  const render = state => {
    status.dataset.gcRefreshState = state;
    if (status.textContent !== localized[state]) status.textContent = localized[state];
  };
  // An update nobody asked for stays silent while it runs and when nothing is new.
  let quiet = false;
  const controller = createRefreshController({ load, commit, timeoutMs, onState: state => {
    if (quiet && (state === "refreshing" || state === "unchanged")) return;
    render(state);
  } });
  const reset = () => { gesture = null; render(controller.state); };
  const refresh = () => { gesture = null; quiet = false; return controller.refresh(); };
  const view = doc.defaultView;
  const update = () => {
    if (doc.hidden || controller.busy || gesture) return;
    quiet = true;
    void controller.refresh();
  };
  const top = () => region.scrollTop >= -1 && region.scrollTop <= 1;
  const start = e => {
    if (controller.busy || e.touches.length !== 1 || !top() ||
        region.scrollHeight <= region.clientHeight || blockedTarget(e, region)) return reset();
    const t = e.touches[0];
    gesture = { id: t.identifier, x: t.clientX, y: t.clientY };
  };
  const qualifies = (t, g) => {
    const dx = Math.abs(t.clientX - g.x), dy = t.clientY - g.y;
    return dy >= threshold && dy > dx * 1.5;
  };
  const move = e => {
    if (!gesture) return;
    if (e.touches.length !== 1 || !top()) return reset();
    const t = e.touches[0], dx = Math.abs(t.clientX - gesture.x), dy = t.clientY - gesture.y;
    if (t.identifier !== gesture.id || dy < -8 || (dx > 12 && dx > Math.max(0, dy))) return reset();
    if (dy > 8) render(qualifies(t, gesture) ? "ready" : "pulling");
    else render(controller.state);
  };
  const end = e => {
    if (!gesture) return;
    const g = gesture;
    const t = Array.from(e.changedTouches).find(t => t.identifier === g.id);
    const ready = e.touches.length === 0 && t && top() && qualifies(t, g);
    reset();
    if (ready) void refresh();
  };
  const passive = { passive: true };
  const listeners = [["touchstart", start], ["touchmove", move], ["touchend", end], ["touchcancel", reset]];
  for (const el of [region, status]) activeBindings.add(el);
  doc.addEventListener("visibilitychange", update);
  view.addEventListener("online", update);
  const timer = every ? view.setInterval(update, every) : 0;
  if (touch) for (const [name, fn] of listeners) region.addEventListener(name, fn, passive);
  render("idle");
  return { refresh, cancel() { reset(); controller.cancel(); },
    get busy() { return controller.busy; },
    dispose() {
      if (disposed) return;
      disposed = true; gesture = null; controller.dispose();
      doc.removeEventListener("visibilitychange", update);
      view.removeEventListener("online", update);
      if (timer) view.clearInterval(timer);
      if (touch) for (const [name, fn] of listeners) region.removeEventListener(name, fn, passive);
      for (const el of [region, status]) activeBindings.delete(el);
      render("idle");
    }
  };
}
