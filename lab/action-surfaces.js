/** Advanced preview. Presentation adapters, not a permission boundary. */
const surfaces = new Set(["palette", "toolbar", "menu", "shortcut", "bulk", "lens"]);
const validId = id => typeof id === "string" && id.length <= 80 && /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(id);
const unavailable = () => Object.freeze({status:"unavailable"});
const failure = () => new Error("Action could not be completed");

export function createActionSurfaceAdapter(registry, {onChange = () => {}} = {}) {
  if (!registry || typeof registry.list !== "function" || typeof registry.invoke !== "function" ||
      typeof onChange !== "function") throw new TypeError("Invalid action surface adapter");
  // A presentation observer cannot change the outcome or interrupt cleanup.
  const changed = () => { try { onChange(); } catch { /* host presentation fault */ } };
  async function invoke(id, {surface, signal} = {}) {
    if (!validId(id) || !surfaces.has(surface)) return unavailable();
    const pending = registry.invoke(id, {surface, signal});
    changed();
    try { return await pending; } finally { changed(); }
  }
  function handler(surface, attribute) {
    if (!surfaces.has(surface) || !["data-gc-command","data-aw-action","data-gc-action"].includes(attribute))
      throw new TypeError("Invalid action binding");
    return async (button, {signal} = {}) => {
      try {
        const result = await invoke(button?.getAttribute?.(attribute), {surface, signal});
        if (result.status !== "completed") throw failure();
      } catch { throw failure(); }
    };
  }
  // Only author-owned controls supplied by the consumer are changed. Absent
  // actions are cleared and disabled (and hidden); no untrusted markup.
  function project(surface, bindings, {stateText, busyText = "Working…"} = {}) {
    if (!surfaces.has(surface) || !Array.isArray(bindings) || !stateText ||
        typeof busyText !== "string") throw new TypeError("Invalid action projection");
    const visible = new Map(registry.list({surface}).map(action => [action.id,action]));
    for (const {id,button,label,detail} of bindings) {
      if (!validId(id) || !button || typeof button.setAttribute !== "function" ||
          !label) throw new TypeError("Invalid action control");
      const action = visible.get(id);
      button.hidden = !action;
      button.setAttribute("aria-busy", String(action?.busy === true));
      // The palette controller must not count or activate absent commands.
      if (surface === "palette") {
        if (action) button.setAttribute("data-gc-command", id);
        else {
          button.removeAttribute("data-gc-command");
          const row = button.closest("li");
          if (row) row.hidden = true;
        }
      }
      button.setAttribute("aria-disabled", String(!action || action.busy || action.state !== "enabled"));
      label.textContent = action?.label ?? "";
      if (detail) detail.textContent = !action ? "" : action.busy ? busyText : (stateText[action.state] ?? "Unavailable");
    }
  }
  return Object.freeze({invoke,handler,project});
}

/**
 * Scope keyboard actions to a host-owned workspace. Only explicit modified
 * chords are accepted; text editing, IME, repeat and overlays take precedence.
 * Native platform/browser reserved keys may not be delivered to a page.
 */
export function bindActionShortcuts(root, adapter, {bindings, isActive = () => true, onOutcome = () => {}} = {}) {
  if (!root || typeof root.addEventListener !== "function" || typeof root.removeEventListener !== "function" ||
      typeof root.contains !== "function" || typeof adapter?.invoke !== "function" ||
      !Array.isArray(bindings) || bindings.length > 32 || typeof isActive !== "function" ||
      typeof onOutcome !== "function") throw new TypeError("Invalid shortcut configuration");
  const keys = new Map(), active = new Set();
  let disposed = false;
  for (const binding of bindings) {
    const {id,key,shift = false} = binding ?? {};
    if (!validId(id) || typeof key !== "string" || !/^(?:Enter|[A-Za-z0-9])$/.test(key) ||
        typeof shift !== "boolean") throw new TypeError("Invalid shortcut binding");
    const chord = (shift ? "shift+" : "") + key.toLowerCase();
    if (chord === "k") throw new TypeError("Command palette shortcut is reserved");
    if (keys.has(chord)) throw new TypeError("Duplicate shortcut binding");
    keys.set(chord,id);
  }
  function onKey(event) {
    if (disposed || event.defaultPrevented || event.repeat || event.isComposing ||
        event.keyCode === 229 || event.altKey || event.getModifierState?.("AltGraph") ||
        Boolean(event.ctrlKey) === Boolean(event.metaKey)) return;
    const path = event.composedPath?.() ?? [event.target];
    if (!path.includes(root) && !root.contains(event.target)) return;
    if (path.some(el => el?.isContentEditable ||
      el?.matches?.('textarea, select, [role="textbox"], [role="combobox"], [role="spinbutton"], input:not([type="checkbox"]):not([type="radio"])'))) return;
    try { if (!isActive()) return; } catch { return; }
    const id = keys.get((event.shiftKey ? "shift+" : "") + String(event.key).toLowerCase());
    if (!id) return;
    event.preventDefault();
    const controller = new AbortController();
    active.add(controller);
    void (async () => {
      let outcome;
      try { outcome = await adapter.invoke(id,{surface:"shortcut",signal:controller.signal}); }
      catch { outcome = Object.freeze({status:"failed"}); }
      finally { active.delete(controller); }
      if (!disposed && !controller.signal.aborted) {
        try { onOutcome(outcome,id); } catch { /* host presentation fault */ }
      }
    })();
  }
  root.addEventListener("keydown",onKey);
  return Object.freeze({dispose(){
    if (disposed) return;
    disposed = true;
    root.removeEventListener("keydown",onKey);
    for (const controller of active) controller.abort();
    active.clear();
  }});
}
