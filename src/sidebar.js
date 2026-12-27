/** GoreeCloud UI: a sidebar for phones, on a native modal dialog.
 * The browser blocks the page behind it, handles Escape and returns focus.
 * No storage, network or telemetry. Links and access control stay the app's own.
 */
import { matchesCommand } from "./commands.js";

const MARK = "gcSidebar";
let count = 0;
// "Crepes" also finds "Crêpes".
const plain = text => text.normalize("NFD").replace(/\p{M}/gu, "");

export function initSidebar(sidebar, opener, { page, aside = false, back = true, stay = false } = {}) {
  if (sidebar?.tagName?.toLowerCase() !== "dialog" || typeof sidebar.showModal !== "function") {
    throw new TypeError("A sidebar needs a native dialog element");
  }
  if (opener?.tagName?.toLowerCase() !== "button") throw new TypeError("A sidebar needs a native button that opens it");
  if (typeof aside !== "boolean" || typeof back !== "boolean") throw new TypeError("aside and back must be true or false");
  if (typeof stay !== "boolean" && !(typeof stay === "string" && stay.trim())) throw new TypeError("stay must be true, false or a media query");
  if (!sidebar.getAttribute("aria-label") && !sidebar.getAttribute("aria-labelledby")) {
    throw new Error("A sidebar needs an accessible name");
  }
  if (!opener.getAttribute("aria-label") && !opener.textContent?.trim()) throw new Error("The button that opens a sidebar needs a name");
  const closer = sidebar.querySelector("button[data-gc-sidebar-close]");
  if (!closer) throw new Error("A sidebar needs a button marked data-gc-sidebar-close");
  const looks = name => sidebar.classList?.contains("gc-sidebar--" + name) ?? false;
  const right = looks("right");
  if (aside && (right || stay)) throw new Error("A page that moves aside needs a sidebar at the start that does not stay open");
  if (aside && (!page?.classList?.contains("gc-sidebar-page") || page.contains(sidebar))) {
    throw new Error("Moving the page aside needs a gc-sidebar-page element beside the sidebar");
  }
  if (looks("pieces") && !sidebar.querySelector(".gc-sidebar__piece,.gc-sidebar__level")) throw new Error("Separate pieces need a gc-sidebar__piece around each part");
  const doc = sidebar.ownerDocument, win = doc.defaultView;
  const branches = [...sidebar.querySelectorAll("button[data-gc-sidebar-branch]")].map(button => {
    const list = doc.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!list || !["true", "false"].includes(button.getAttribute("aria-expanded"))) {
      throw new Error("A folder button needs aria-expanded and the list it controls");
    }
    return { button, list };
  });
  const levels = [...sidebar.querySelectorAll("[data-gc-sidebar-level]")];
  const above = level => levels.find(other => other.id && other.id === level?.getAttribute("data-gc-sidebar-parent"));
  const enters = [...sidebar.querySelectorAll("button[data-gc-sidebar-enter]")];
  if (levels.some(level => level.hasAttribute("data-gc-sidebar-parent") && (!above(level) || !level.querySelector("button[data-gc-sidebar-back]") || !level.querySelector("button[data-gc-sidebar-close]")))
    || enters.some(button => !levels.some(level => level.id && level.id === button.getAttribute("aria-controls")))) {
    throw new Error("A deeper level needs the level above it, a back button and a close button, and a button that enters it");
  }
  let level = levels.find(one => !one.hidden) ?? levels[0];
  const search = sidebar.querySelector("input[data-gc-sidebar-search]");
  const found = search && doc.getElementById(search.getAttribute("aria-controls") ?? "");
  const empty = search && sidebar.querySelector("[data-gc-sidebar-empty]");
  if (search && (!found || empty?.getAttribute("role") !== "status")) {
    throw new Error("Sidebar search needs the list it controls and a status for no results");
  }

  // Newer browsers close a dialog with the back action themselves. The others get one history entry to go back over.
  const steps = back && typeof win.CloseWatcher !== "function";
  const mark = "s" + ++count;
  let stepped = false, leaving = false, pressed = false, drag = null, swiped = false, disposed = false, staying = false;
  const outside = event => {
    const box = sidebar.getBoundingClientRect();
    return event.target === sidebar && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
  };

  const seen = item => item.getClientRects().length > 0;
  const showLevel = (next, from) => {
    if (!next) return false;
    level = next;
    for (const one of levels) one.hidden = one !== level;
    let depth = 0;
    for (let up = above(level); up && depth < 2; up = above(up)) depth++;
    if (depth) sidebar.setAttribute("data-gc-sidebar-depth", String(depth)); else sidebar.removeAttribute("data-gc-sidebar-depth");
    // Going up returns to the row that led down. Going down starts at the way back.
    if (from) (enters.find(button => button.getAttribute("aria-controls") === from.id && level.contains(button)) ?? level.querySelector("button[data-gc-sidebar-back]"))?.focus();
    return true;
  };
  const push = () => {
    const state = win.history.state;
    win.history.pushState({ ...(state && typeof state === "object" ? state : {}), [MARK]: mark }, "");
    stepped = true;
  };
  const open = () => {
    if (disposed || sidebar.open) return false;
    sidebar.showModal();
    // Start where the person is. A search field would bring up the keyboard.
    ([...sidebar.querySelectorAll("a[aria-current]")].find(link => link.getAttribute("aria-current") !== "false" && seen(link)) ?? [...sidebar.querySelectorAll("button[data-gc-sidebar-close]")].find(seen) ?? closer).focus();
    if (aside) {
      page.style.setProperty("--gc-sidebar-shift", sidebar.offsetWidth + 16 + "px");
      page.setAttribute("data-gc-sidebar-aside", "");
    }
    if (steps) push();
    return true;
  };
  const close = () => {
    if (!sidebar.open || staying) return false;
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
    if (sidebar.open && stepped && event.state?.[MARK] !== mark) {
      stepped = false;
      if (showLevel(above(level), level)) push(); else close();
    }
    else if (!sidebar.open && event.state?.[MARK] === mark) win.history.back();
  };
  // Back and Escape leave a deeper level first.
  const onCancel = event => { if (event.target === sidebar && above(level)) { event.preventDefault(); showLevel(above(level), level); } };
  const room = () => {
    beside.style.setProperty("--gc-sidebar-room", sidebar.offsetWidth + 16 + "px");
    beside.setAttribute("data-gc-sidebar-beside", right ? "end" : "start");
  };
  const slimmer = sidebar.querySelector("button[data-gc-sidebar-slim]"), wasSlim = looks("slim"), beside = page ?? doc.body;
  const slim = on => {
    sidebar.classList.toggle("gc-sidebar--slim", on || wasSlim);
    slimmer?.setAttribute("aria-pressed", String(on));
  };
  // Its width changes with the slim button and with the size of text. The page always makes that much room.
  const watcher = stay ? new win.ResizeObserver(() => { if (staying) room(); }) : null;
  const wide = stay ? win.matchMedia(stay === true ? "(min-width: 840px)" : stay) : null;
  const settle = () => {
    if (wide.matches === staying) return;
    if (wide.matches) {
      close();
      const before = doc.activeElement;
      sidebar.setAttribute("data-gc-sidebar-stay", "");
      sidebar.show();
      if (before !== doc.activeElement) { if (before && before !== doc.body && before !== opener) before.focus(); else doc.activeElement?.blur(); }
      staying = true; opener.hidden = true; room();
    } else unstay();
  };
  const unstay = () => {
    staying = false;
    slim(false);
    sidebar.close();
    sidebar.removeAttribute("data-gc-sidebar-stay");
    beside.removeAttribute("data-gc-sidebar-beside");
    beside.style.removeProperty("--gc-sidebar-room");
    opener.hidden = false;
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
    const button = event.target.closest?.("button");
    if (button?.hasAttribute("data-gc-sidebar-close")) { close(); return; }
    if (button && button === slimmer) { slim(button.getAttribute("aria-pressed") !== "true"); return; }
    if (button?.hasAttribute("data-gc-sidebar-enter")) { showLevel(levels.find(one => one.id === button.getAttribute("aria-controls")), level); return; }
    if (button?.hasAttribute("data-gc-sidebar-back")) { showLevel(above(level), level); return; }
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    if (link.getAttribute("aria-disabled") === "true") { event.preventDefault(); return; }
    if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || link.target === "_blank" || link.hasAttribute("download")) return;
    if (staying) return;
    leaving = true;
    close();
  };

  // A swipe toward the edge closes it. The sidebar follows the finger, and up and down still scrolls.
  const onDown = event => {
    pressed = outside(event);
    swiped = false;
    if (event.pointerType === "touch" && event.isPrimary && !pressed && !staying) {
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, on: false, way: (win.getComputedStyle(sidebar).direction === "rtl") !== right ? 1 : -1 };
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
  if (levels.length) showLevel(level);
  opener.setAttribute("aria-haspopup", "dialog");
  const listeners = [
    [opener, "click", open], [sidebar, "close", onClose], [sidebar, "cancel", onCancel], [sidebar, "click", onClick],
    [sidebar, "pointerdown", onDown], [sidebar, "pointermove", onMove], [sidebar, "pointerup", onUp], [sidebar, "pointercancel", onUp],
    ...(steps ? [[win, "popstate", onHistory]] : []), ...(search ? [[search, "input", filter]] : []), ...(wide ? [[wide, "change", settle]] : [])
  ];
  for (const [target, name, run] of listeners) target.addEventListener(name, run);
  // Someone came back to, or reloaded, the entry of a sidebar that was open. Step over it.
  if (steps && win.history.state?.[MARK] === mark) win.history.back();
  watcher?.observe(sidebar);
  if (wide) settle();
  return Object.freeze({
    get isOpen() { return sidebar.open; },
    get stays() { return staying; },
    open, close,
    dispose() {
      if (disposed) return;
      if (staying) unstay();
      close();
      tidy();
      disposed = true;
      watcher?.disconnect();
      for (const [target, name, run] of listeners) target.removeEventListener(name, run);
      if (stepped) { stepped = false; win.history.back(); }
      if (before === null) opener.removeAttribute("aria-haspopup");
      else opener.setAttribute("aria-haspopup", before);
    }
  });
}
