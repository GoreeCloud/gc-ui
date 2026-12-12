/** Advanced preview: local action coordination; no permission or backend authority. */
import { matchesCommand } from "../src/commands.js";
const surfaces = new Set(["palette", "toolbar", "menu", "shortcut", "bulk", "lens"]);
const states = new Set(["enabled", "disabled", "planned", "in-development", "unavailable", "hidden"]);
const bounded = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max && v.trim() === v;
const validId = v => bounded(v, 80) && /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(v);
const result = status => Object.freeze({ status });

export function createActionRegistry({ actions, availability } = {}) {
  if (!Array.isArray(actions) || actions.length > 256 || typeof availability !== "function")
    throw new TypeError("Invalid action registry configuration");
  const entries = new Map();
  const active = new Set();
  for (const a of actions) {
    if (!a || !validId(a.id) || entries.has(a.id) || !bounded(a.label, 160) ||
        (a.keywords !== undefined && (typeof a.keywords !== "string" || a.keywords.length > 512)) ||
        !Array.isArray(a.surfaces) || a.surfaces.length === 0 || a.surfaces.length > surfaces.size ||
        a.surfaces.some(s => !surfaces.has(s)) || new Set(a.surfaces).size !== a.surfaces.length ||
        typeof a.run !== "function") throw new TypeError("Invalid or duplicate action descriptor");
    entries.set(a.id, Object.freeze({ id: a.id, label: a.label, keywords: a.keywords ?? "",
      surfaces: Object.freeze([...a.surfaces]), run: a.run }));
  }
  // Trusted synchronous presentation provider. Never use this as authorization.
  const stateFor = a => {
    try {
      const s = availability(a.id);
      // Prevent accidental unhandled rejection when an async provider is supplied.
      if (s instanceof Promise) void s.catch(() => {});
      return states.has(s) ? s : "hidden";
    } catch { return "hidden"; }
  };
  function list({ surface, query = "" } = {}) {
    if (!surfaces.has(surface) || typeof query !== "string" || query.length > 256)
      throw new TypeError("Invalid action list request");
    const visible = [];
    for (const a of entries.values()) {
      if (!a.surfaces.includes(surface)) continue;
      const state = stateFor(a);
      if (state === "hidden" || !matchesCommand(query, a.label, a.keywords)) continue;
      visible.push(Object.freeze({ id: a.id, label: a.label, keywords: a.keywords, state, busy: active.has(a.id) }));
    }
    return Object.freeze(visible);
  }
  async function invoke(id, { surface, signal } = {}) {
    if (!validId(id) || !surfaces.has(surface) || (signal !== undefined && !(signal instanceof AbortSignal)))
      throw new TypeError("Invalid action invocation");
    const a = entries.get(id);
    if (!a || !a.surfaces.includes(surface)) return result("unavailable");
    const state = stateFor(a);
    if (state === "hidden") return result("unavailable");
    if (state !== "enabled") return result(state);
    if (signal?.aborted) return result("cancelled");
    if (active.has(id)) return result("busy");
    const executionSignal = signal ?? new AbortController().signal;
    active.add(id);
    try {
      const outcome = await a.run({ signal: executionSignal });
      // A trusted host can confirm local cancellation independently of the surface signal.
      return result(executionSignal.aborted || outcome === "cancelled" ? "cancelled" : "completed");
    } catch {
      return result(executionSignal.aborted ? "cancelled" : "failed");
    } finally {
      // An advisory abort is not proof that the underlying operation stopped.
      active.delete(id);
    }
  }
  return Object.freeze({ list, invoke });
}

/** Native command palette callback: only confirmed completion closes the dialog. */
export function createPaletteActionHandler(registry) {
  if (!registry || typeof registry.invoke !== "function") throw new TypeError("Action registry required");
  return async (button, { signal } = {}) => {
    const id = button?.getAttribute?.("data-gc-command");
    if (!validId(id)) throw new Error("Action could not be completed");
    const outcome = await registry.invoke(id, { surface: "palette", signal });
    if (outcome.status !== "completed") throw new Error("Action could not be completed");
  };
}
