import { createBadge, createCountBadge, createStatusIndicator, createAsyncFeedback } from "../src/feedback.js";
import { defineCustomElements, openDialog, toast } from "../src/index.js";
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
  const done = checks.filter(check => check.checked).length;
  byId("review-progress").value = done;
  byId("compact-progress").value = done;
  byId("review-summary").textContent = done + " of " + checks.length + " reviewed";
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
