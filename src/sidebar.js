/** GoreeCloud UI: a sidebar for phones, on a native modal dialog.
 * The browser blocks the page behind it, handles Escape and returns focus.
 * No storage, network or telemetry. Links and access control stay the app's own.
 */
import { matchesCommand } from "./commands.js";

const MARK = "gcSidebar";
let count = 0;
// "Crepes" also finds "Crêpes".
const plain = text => text.normalize("NFD").replace(/\p{M}/gu, "");

export function initSidebar(sidebar, opener, { page, aside = false, back = true } = {}) {
  if (sidebar?.tagName?.toLowerCase() !== "dialog" || typeof sidebar.showModal !== "function") {
    throw new TypeError("A sidebar needs a native dialog element");
  }
  if (opener?.tagName?.toLowerCase() !== "button") throw new TypeError("A sidebar needs a native button that opens it");
  if (typeof aside !== "boolean" || typeof back !== "boolean") throw new TypeError("aside and back must be true or false");
  if (!sidebar.getAttribute("aria-label") && !sidebar.getAttribute("aria-labelledby")) {
    throw new Error("A sidebar needs an accessible name");
  }
  if (!opener.getAttribute("aria-label") && !opener.textContent?.trim()) throw new Error("The button that opens a sidebar needs a name");
  const closer = sidebar.querySelector("button[data-gc-sidebar-close]");
  if (!closer) throw new Error("A sidebar needs a button marked data-gc-sidebar-close");
  if (aside && (!page?.classList?.contains("gc-sidebar-page") || page.contains(sidebar))) {
    throw new Error("Moving the page aside needs a gc-sidebar-page element beside the sidebar");
  }
  const doc = sidebar.ownerDocument, win = doc.defaultView;
  const branches = [...sidebar.querySelectorAll("button[data-gc-sidebar-branch]")].map(button => {
    const list = doc.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!list || !["true", "false"].includes(button.getAttribute("aria-expanded"))) {
      throw new Error("A folder button needs aria-expanded and the list it controls");
    }
    return { button, list };
  });
  const search = sidebar.querySelector("input[data-gc-sidebar-search]");
  const found = search && doc.getElementById(search.getAttribute("aria-controls") ?? "");
  const empty = search && sidebar.querySelector("[data-gc-sidebar-empty]");
  if (search && (!found || empty?.getAttribute("role") !== "status")) {
    throw new Error("Sidebar search needs the list it controls and a status for no results");
  }

  // Newer browsers close a dialog with the back action themselves. The others get one history entry to go back over.
  const steps = back && typeof win.CloseWatcher !== "function";
  const mark = "s" + ++count;
  let stepped = false, leaving = false, pressed = false, drag = null, swiped = false, disposed = false;
  const outside = event => {
    const box = sidebar.getBoundingClientRect();
    return event.target === sidebar && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
  };

  const open = () => {
    if (disposed || sidebar.open) return false;
    sidebar.showModal();
    // Start where the person is. A search field would bring up the keyboard.
    ([...sidebar.querySelectorAll("a[aria-current]")].find(link => link.getAttribute("aria-current") !== "false" && link.getClientRects().length) ?? closer).focus();
    if (aside) {
      page.style.setProperty("--gc-sidebar-shift", sidebar.offsetWidth + 16 + "px");
      page.setAttribute("data-gc-sidebar-aside", "");
    }
    if (steps) {
      const state = win.history.state;
      win.history.pushState({ ...(state && typeof state === "object" ? state : {}), [MARK]: mark }, "");
      stepped = true;
    }
    return true;
  };
  const close = () => {
    if (!sidebar.open) return false;
    sidebar.close();
    return true;
  };
  const tidy = () => {
    page?.removeAttribute("data-gc-sidebar-aside");
    sidebar.style.removeProperty("transform");
    drag = null;
    if (search) { search.value = ""; filter(); }
  };
  const onClose = event => {
    if (event.target !== sidebar) return;
    tidy();
    // After a link, the new page follows this entry, so going back now would undo the link.
    if (stepped && !leaving) win.history.back();
    stepped = leaving = false;
  };
  const onHistory = event => {
    if (sidebar.open && stepped && event.state?.[MARK] !== mark) { stepped = false; close(); }
    else if (!sidebar.open && event.state?.[MARK] === mark) win.history.back();
  };
  const onClick = event => {
    if (swiped) { swiped = false; event.preventDefault(); return; }
    if (outside(event)) { if (pressed) close(); return; }
    const branch = branches.find(({ button }) => button.contains(event.target));
    if (branch) {
      const show = branch.list.hidden;
      branch.list.hidden = !show;
      branch.button.setAttribute("aria-expanded", String(show));
      return;
    }
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    if (link.getAttribute("aria-disabled") === "true") { event.preventDefault(); return; }
    if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || link.target === "_blank" || link.hasAttribute("download")) return;
    leaving = true;
    close();
  };

  // A swipe toward the edge closes it. The sidebar follows the finger, and up and down still scrolls.
  const onDown = event => {
    pressed = outside(event);
    swiped = false;
    if (event.pointerType === "touch" && event.isPrimary && !pressed) {
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, on: false, way: win.getComputedStyle(sidebar).direction === "rtl" ? 1 : -1 };
    }
  };
  const onMove = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = (event.clientX - drag.x) * drag.way, y = Math.abs(event.clientY - drag.y);
    if (!drag.on) {
      if (y > 10 && y >= x) { drag = null; return; }
      if (x < 10 || x < 1.5 * y) return;
      drag.on = true;
      sidebar.setPointerCapture?.(drag.id);
    }
    drag.moved = Math.max(0, x);
    sidebar.style.setProperty("transform", `translateX(${drag.moved * drag.way}px)`);
  };
  const onUp = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { on, moved = 0, at } = drag;
    drag = null;
    if (!on) return;
    swiped = event.type === "pointerup";
    const fast = moved > 40 && moved / Math.max(1, event.timeStamp - at) > 0.5;
    if (swiped && (fast || moved > sidebar.offsetWidth / 3)) close();
    else sidebar.style.removeProperty("transform");
  };

  const rows = found ? [...found.querySelectorAll("a[href]")].map(link => [link, plain((link.querySelector(".gc-sidebar__label") ?? link).textContent.trim())]) : [];
  const groups = found ? [...found.querySelectorAll("[data-gc-sidebar-group]")] : [];
  function filter() {
    let shown = 0;
    for (const [link, label] of rows) if (!(link.hidden = !matchesCommand(plain(search.value), label))) shown++;
    for (const group of groups) group.hidden = !rows.some(([link]) => !link.hidden && group.contains(link));
    empty.hidden = shown > 0;
    // Filled only when it is needed, so a screen reader announces it.
    empty.textContent = shown ? "" : empty.getAttribute("data-gc-sidebar-empty") || "Nothing found";
  }

  const before = opener.getAttribute("aria-haspopup");
  for (const { button, list } of branches) list.hidden = button.getAttribute("aria-expanded") !== "true";
  if (search) filter();
  opener.setAttribute("aria-haspopup", "dialog");
  const listeners = [
    [opener, "click", open], [closer, "click", close], [sidebar, "close", onClose], [sidebar, "click", onClick],
    [sidebar, "pointerdown", onDown], [sidebar, "pointermove", onMove], [sidebar, "pointerup", onUp], [sidebar, "pointercancel", onUp],
    ...(steps ? [[win, "popstate", onHistory]] : []), ...(search ? [[search, "input", filter]] : [])
  ];
  for (const [target, name, run] of listeners) target.addEventListener(name, run);
  // Someone came back to, or reloaded, the entry of a sidebar that was open. Step over it.
  if (steps && win.history.state?.[MARK] === mark) win.history.back();
  return Object.freeze({
    get isOpen() { return sidebar.open; },
    open, close,
    dispose() {
      if (disposed) return;
      close();
      tidy();
      disposed = true;
      for (const [target, name, run] of listeners) target.removeEventListener(name, run);
      if (stepped) { stepped = false; win.history.back(); }
      if (before === null) opener.removeAttribute("aria-haspopup");
      else opener.setAttribute("aria-haspopup", before);
    }
  });
}
