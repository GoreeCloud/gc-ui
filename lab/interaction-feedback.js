import { createBadge, createCountBadge, createStatusIndicator, createAsyncFeedback, readTextStream, initScrollPosition, initAnchoredPopover, createNotificationInbox, initFeedbackTooltip } from "../src/feedback.js";
import { defineCustomElements, openDialog, toast, initDrawer } from "../src/index.js";
import { reviewProgress } from "./feedback-lifecycle.js";
defineCustomElements();
const byId = id => document.getElementById(id);
const appearanceControls = [byId("appearance"),byId("drawer-appearance")];
const transparencyControls = [byId("solid-overlays"),byId("drawer-solid")];
for (const control of appearanceControls) control.addEventListener("change",event=>{
  const value = event.target.value;
  document.documentElement.dataset.gcTheme = value;
  appearanceControls.forEach(item=>item.value=value);
});
for (const control of transparencyControls) control.addEventListener("change",event=>{
  const checked = event.target.checked;
  document.documentElement.dataset.gcTransparency = checked ? "reduce" : "auto";
  transparencyControls.forEach(item=>item.checked=checked);
});
const tooltipController = initFeedbackTooltip(byId("tooltip-trigger"),byId("feedback-tooltip"));
const disposeDrawer = initDrawer(byId("feedback-drawer"),byId("drawer-trigger"),byId("drawer-close"));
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

const inbox = createNotificationInbox([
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
  const unread = inbox.unreadCount;
  byId("mark-all-read").disabled = unread === 0;
  const centerCount = createCountBadge({count:unread,scope:"unread local notices"});
  byId("center-count").replaceChildren(...(centerCount ? [centerCount] : []));
  byId("center-summary").textContent = unread + " unread · " + entries.length + " active";
  const centerList = byId("center-list");
  centerList.replaceChildren();
  for (const item of entries) {
    const li = document.createElement("li");
    li.textContent = item.title + " — " + (item.read ? "Read" : "Unread");
    centerList.append(li);
  }
  if (!entries.length) {
    const li = document.createElement("li");
    li.textContent = "No active notices.";
    centerList.append(li);
  }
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
byId("mark-all-read").addEventListener("click",()=>{
  const changed = inbox.markAllRead();
  byId("inbox-status").textContent = changed + " notices marked read.";
  renderInbox();
  (byId("inbox-list").querySelector("button:not(:disabled)") || byId("sheet-trigger")).focus();
});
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

const center = byId("notification-center");
const centerTrigger = byId("center-trigger");
const centerController = initAnchoredPopover(centerTrigger,center);
byId("center-inbox").addEventListener("click",() => {
  center.hidePopover();
  byId("inbox-heading").focus();
});

const axisWorkspace = byId("axis-workspace");
const axisControllers = [["horizontal","x"],["vertical","y"]].map(([axis,key])=>initScrollPosition(axisWorkspace,{axis,onChange(value){
  byId("axis-"+key).value = value;
  byId("axis-"+key+"-value").textContent = value+"%";
}}));
const sampleDocument = byId("sample-document");
const positionController = initScrollPosition(sampleDocument,{onChange(value) {
  byId("position-meter").value = value;
  byId("position-value").textContent = value + "%";
}});
for(const button of document.querySelectorAll("[data-jump]")) {
  button.addEventListener("click",() => {
    const article = byId(button.dataset.jump);
    sampleDocument.scrollTop += article.getBoundingClientRect().top - sampleDocument.getBoundingClientRect().top - sampleDocument.clientTop;
    sampleDocument.focus({preventScroll:true});
    positionController.refresh();
  });
}

const resources = [{name:"Interaction guide",path:"./feedback-stream-guide.txt"},{name:"Accessibility notes",path:"./feedback-stream-accessibility.txt"}];
const transferRows = resources.map(resource => {
  const row = document.createElement("div");
  row.className = "feedback-transfer-row";
  const title = document.createElement("strong");
  title.textContent = resource.name;
  const state = document.createElement("span");
  state.textContent = "Ready";
  row.append(title,state);
  byId("transfer-list").append(row);
  return state;
});
let transfer = null;
function finishTransfer(controller,message) {
  if (transfer !== controller) return;
  transfer = null;
  byId("stream-region").setAttribute("aria-busy","false");
  byId("transfer-status").textContent = message;
  byId("cancel-transfer").disabled = true;
  byId("start-transfer").disabled = false;
}
byId("start-transfer").addEventListener("click",async () => {
  if (transfer) return;
  const controller = new AbortController();
  transfer = controller;
  const output = byId("stream-output");
  output.textContent = "";
  byId("transfer-progress").value = 0;
  byId("start-transfer").disabled = true;
  byId("cancel-transfer").disabled = false;
  byId("stream-region").setAttribute("aria-busy","true");
  byId("transfer-status").textContent = "Reading local resources.";
  transferRows.forEach(row => row.textContent = "Queued");
  let index = 0;
  try {
    for (;index<resources.length;index++) {
      transferRows[index].textContent = "Reading · 0 bytes";
      output.append(document.createTextNode(resources[index].name + "\n"));
      const response = await fetch(resources[index].path,{signal:controller.signal});
      const result = await readTextStream(response,{signal:controller.signal,onChunk(chunk,bytes) {
        if (transfer !== controller) return;
        output.append(document.createTextNode(chunk));
        transferRows[index].textContent = "Reading · " + bytes + " bytes";
      }});
      if (transfer !== controller) return;
      transferRows[index].textContent = "Read · " + result.bytes + " bytes";
      output.append(document.createTextNode("\n\n"));
      byId("transfer-progress").value = index+1;
    }
    finishTransfer(controller,"Both resources read.");
  } catch {
    if (transfer !== controller) return;
    transferRows[index].textContent = "Failed · partial text may remain";
    for(let i=index+1;i<resources.length;i++) transferRows[i].textContent = "Not started";
    finishTransfer(controller,"Transfer failed. Read local resources to retry.");
  }
});
byId("cancel-transfer").addEventListener("click",() => {
  if (!transfer) return;
  const controller = transfer;
  controller.abort();
  for(const row of transferRows) {
    if (row.textContent.startsWith("Reading")) row.textContent = "Cancelled · partial text may remain";
    else if(row.textContent === "Queued") row.textContent = "Not started";
  }
  finishTransfer(controller,"Transfer cancelled.");
  byId("start-transfer").focus();
});

// Keep bfcache restores functional; clean up only when the page is discarded.
window.addEventListener("pagehide",event=>{
  if(event.persisted) return;
  tooltipController.dispose();
  disposeDrawer();
  centerController.dispose();
  positionController.dispose();
  axisControllers.forEach(controller=>controller.dispose());
  inbox.dispose();
  activeLoad?.abort();
  transfer?.abort();
});
