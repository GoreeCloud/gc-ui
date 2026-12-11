import { createBadge, createCountBadge, createStatusIndicator, createAsyncFeedback } from "../src/feedback.js";
import { defineCustomElements, openDialog, toast } from "../src/index.js";
import { createLocalInbox, reviewProgress } from "./feedback-lifecycle.js";
defineCustomElements();
const byId = id => document.getElementById(id);
byId("appearance").addEventListener("change", event => { document.documentElement.dataset.gcTheme = event.target.value; });
for (const [variant, label] of [["default","System default"],["compact","Compact supplementary"],["reserved","Reserved gutter"]]) {
  const specimen = document.createElement("div");
  specimen.className = "specimen";
  const heading = document.createElement("h3");
  heading.textContent = label;
  const region = document.createElement("div");
  region.className = "sample-scroll gc-feedback-scroll" + (variant === "default" ? "" : " gc-feedback-scroll--" + variant);
  region.tabIndex = 0;
  region.setAttribute("role","region");
  region.setAttribute("aria-label", label + " scroll region");
  for (const item of ["Overview","Documents","Photos","Workspace","Activity","Archive"]) {
    const line = document.createElement("p");
    line.textContent = item;
    region.append(line);
  }
  specimen.append(heading,region);
  byId("scroll-examples").append(specimen);
}
byId("semantic-examples").append(
  createBadge({label:"Editor",family:"role"}),
  createBadge({label:"Milestone specimen",family:"achievement"}),
  createCountBadge({count:12,scope:"sample unread items"}),
  createCountBadge({count:1,sensitive:true}),
  createStatusIndicator({state:"degraded",label:"Sample degraded"}),
  createStatusIndicator({state:"offline",label:"Sample offline"})
);
byId("skeleton").append(createAsyncFeedback({state:"loading",label:"Skeleton specimen",rows:3}));
const checks = [...byId("reviews").querySelectorAll("input")];
function updateProgress() {
  const {done, percent} = reviewProgress(checks.map(check => check.checked));
  byId("review-progress").value = done;
  byId("compact-progress").value = done;
  byId("review-summary").textContent = done + " of " + checks.length + " reviewed";
  byId("review-ring").style.setProperty("--review-progress", percent + "%");
  byId("ring-number").textContent = percent + "%";
  [...byId("review-stages").children].forEach((stage,index) => {
    stage.dataset.complete = String(checks[index].checked);
    stage.querySelector("span").textContent = checks[index].checked ? "Reviewed" : "Pending";
  });
}
byId("reviews").addEventListener("change",updateProgress);
const dialog = byId("confirm-dialog");
const invoker = byId("dialog-trigger");
invoker.addEventListener("click",() => { dialog.returnValue = ""; openDialog(dialog,invoker); });
dialog.addEventListener("close",() => {
  if (dialog.returnValue === "clear") {
    for (const check of checks) check.checked = false;
    updateProgress();
  }
});
let currentNotice;
const trigger = byId("toast-trigger");
trigger.addEventListener("click",() => {
  currentNotice?.remove();
  currentNotice = toast("Local notification specimen", {region:document.querySelector("[data-gc-toasts]"),duration:0});
  currentNotice.querySelector("button").addEventListener("click",() => trigger.focus());
});

const inbox = createLocalInbox([
  {id:"review", title:"Review checklist available", group:"Workspace"},
  {id:"notes", title:"Reference notes available", group:"Workspace"},
  {id:"privacy", title:"Local preview only", group:"System"}
]);
function renderInbox(focusId) {
  const entries = inbox.snapshot();
  const list = byId("inbox-list");
  list.replaceChildren();
  const count = createCountBadge({count:entries.filter(item => !item.read).length,scope:"unread local notices"});
  byId("inbox-count").replaceChildren(...(count ? [count] : []));
  byId("undo-archive").disabled = !inbox.canUndo;
  byId("sheet-summary").textContent = entries.length + " active local notices.";
  for (const group of [...new Set(entries.map(item => item.group))]) {
    const title = document.createElement("h3");
    title.textContent = group;
    list.append(title);
    for (const item of entries.filter(item => item.group === group)) {
      const row = document.createElement("div");
      row.className = "feedback-inbox-row";
      const label = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.title;
      const state = document.createElement("small");
      state.textContent = item.read ? "Read" : "Unread";
      label.append(name,state);
      const actions = document.createElement("div");
      actions.className = "actions";
      for (const [verb, text] of [["read","Mark read"],["archive","Archive"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gc-button gc-button--quiet";
        button.textContent = text;
        button.dataset.item = item.id;
        button.dataset.action = verb;
        button.setAttribute("aria-label",text + ": " + item.title);
        button.disabled = verb === "read" && item.read;
        button.addEventListener("click", () => {
          if (!inbox[verb](item.id)) return;
          byId("inbox-status").textContent = item.title + (verb === "read" ? " marked read." : " archived. Undo available.");
          renderInbox(item.id);
        });
        actions.append(button);
      }
      row.append(label,actions);
      list.append(row);
    }
  }
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.textContent = "No active notices.";
    list.append(empty);
  }
  if (focusId) {
    const buttons = [...list.querySelectorAll("button:not(:disabled)")];
    const next = buttons.find(button => button.dataset.item === focusId) || buttons[0] || byId("undo-archive");
    next.focus();
  }
}
renderInbox();
byId("undo-archive").addEventListener("click", () => {
  if (inbox.undo()) {
    byId("inbox-status").textContent = "Last archived notice restored.";
    renderInbox();
    (byId("inbox-list").querySelector("button:not(:disabled)") || byId("sheet-trigger")).focus();
  }
});
byId("sheet-trigger").addEventListener("click", () => openDialog(byId("inbox-sheet"),byId("sheet-trigger")));

let activeLoad = null;
function finishLoad(controller, message, state) {
  if (activeLoad !== controller) return;
  activeLoad = null;
  byId("load-region").setAttribute("aria-busy","false");
  byId("load-placeholder").hidden = true;
  byId("load-placeholder").replaceChildren();
  byId("load-content").hidden = false;
  byId("load-content").textContent = message;
  byId("load-status").textContent = state;
  byId("cancel-sample").disabled = true;
}
async function loadSample(missing) {
  activeLoad?.abort();
  const controller = new AbortController();
  activeLoad = controller;
  byId("load-region").setAttribute("aria-busy","true");
  byId("load-content").hidden = true;
  const placeholder = byId("load-placeholder");
  placeholder.hidden = false;
  placeholder.replaceChildren(createAsyncFeedback({label:"Loading local sample",rows:2}));
  byId("load-status").textContent = "";
  byId("cancel-sample").disabled = false;
  try {
    const response = await fetch(missing ? "./feedback-missing.json" : "./feedback-sample.json",{signal:controller.signal});
    if (!response.ok) throw new Error("Unavailable");
    const data = await response.json();
    if (typeof data.title !== "string" || typeof data.summary !== "string") throw new Error("Invalid sample");
    finishLoad(controller,data.title + " — " + data.summary,"Sample loaded.");
  } catch {
    finishLoad(controller,"Sample unavailable. Use Load sample to retry.","Loading failed.");
  }
}
byId("load-sample").addEventListener("click",() => loadSample(false));
byId("fail-sample").addEventListener("click",() => loadSample(true));
byId("cancel-sample").addEventListener("click",() => {
  if (!activeLoad) return;
  const controller = activeLoad;
  controller.abort();
  finishLoad(controller,"Sample loading cancelled. You can retry.","Loading cancelled.");
  byId("load-sample").focus();
});
