import { initStudioTypography } from "./studio-typography.js";
import { initStudioSectionFinder, initStudioViewportNavigation } from "./studio-navigation.js";
import { initStudioIconLibrary } from "./studio-icon-library.js";
import { createThemeController, initCommandPalette, initActionMenu, initSortableTable, initTreeView, initCombobox, initBottomNavigation, initNavigationRail, defineCustomElements, initTabs, initAccordion, initToggleGroup, bindRangeOutput, initDrawer, openDialog, closeDialog, toast, initAvailabilityFeedback, initSignalBoard, initWindowCommandNodes, ICON_NAMES } from "../src/index.js";

defineCustomElements();
// A single reusable rail controller owns expansion and route announcements.
// Tablet starts icon-only, desktop shows full labels; the user can override either.
const studioRail = initNavigationRail(document.querySelector(".gc-lab-rail"));
initStudioSectionFinder(document.querySelector(".gc-lab-rail"), studioRail);
initStudioViewportNavigation(document.querySelector(".gc-lab-rail"));
const root = document.documentElement;
// Keep anchor destinations below the actual wrapping sticky toolbar.
const studioToolbar = document.querySelector(".gc-lab-toolbar");
const updateToolbarOffset = () => root.style.setProperty("--gc-lab-toolbar-offset",
  Math.ceil(studioToolbar.getBoundingClientRect().height) + 12 + "px");
updateToolbarOffset();
new ResizeObserver(updateToolbarOffset).observe(studioToolbar);

const appearance = document.querySelector("#appearance");
const accent = document.querySelector("#accent");
const contrast = document.querySelector("#contrast");
const transparency = document.querySelector("#transparency");
const customEnabled = document.querySelector("#demo-custom-accent");
const customColor = document.querySelector("#demo-custom-color");
const themeController = createThemeController(root);
const updateTheme = () => themeController.update({
  mode: appearance.value, accent: accent.value, contrast: contrast.checked ? "more" : "normal",
  transparency: transparency.checked ? "reduce" : "auto",
  customAccent: customEnabled.checked ? customColor.value : null
});
appearance.addEventListener("change", updateTheme);
accent.addEventListener("change", updateTheme);
contrast.addEventListener("change", updateTheme);
transparency.addEventListener("change", updateTheme);
customEnabled.addEventListener("change", () => { customColor.disabled = !customEnabled.checked; updateTheme(); });
customColor.addEventListener("input", updateTheme);
updateTheme();
initTabs(document.querySelector('[role="tablist"]'));
const dialog = document.querySelector("#demo-dialog");
const region = document.querySelector("[data-gc-toasts]");
initAvailabilityFeedback(document, { region });
const dialogChoices = [...dialog.querySelectorAll('input[name="dialog-appearance"]')];
document.querySelector("#open-dialog").addEventListener("click", (event) => {
  for (const choice of dialogChoices) choice.checked = choice.value === appearance.value;
  openDialog(dialog, event.currentTarget);
});
for (const id of ["dialog-cancel","dialog-dismiss"]) document.getElementById(id).addEventListener("click", () => closeDialog(dialog));
document.querySelector("#dialog-confirm").addEventListener("click", () => {
  const value = dialogChoices.find(choice => choice.checked)?.value;
  if (!["light","dark","auto"].includes(value)) return;
  appearance.value = value;
  updateTheme();
  closeDialog(dialog);
  toast("Studio appearance updated for this visit.", { region, kind: "positive" });
});
document.querySelector("#notify").addEventListener("click", () => toast("This is a local GoreeCloud UI notification preview.", { region, kind: "info" }));
for (const button of document.querySelectorAll("[data-demo-toast]")) {
  button.addEventListener("click", () => toast(button.dataset.demoToast, { region }));
}
const workspaceForm = document.querySelector("#demo-form");
const workspaceName = document.querySelector("#demo-name");
const workspaceConfirm = workspaceForm.elements.confirm;
const workspaceResult = document.querySelector("#demo-form-result");
const workspaceStatus = document.querySelector("#demo-form-status");
const validationFields = [[workspaceName,document.querySelector("#demo-name-error")],[workspaceConfirm,document.querySelector("#demo-confirm-error")]];
function clearValidation() {
  for (const [field,error] of validationFields) {
    field.removeAttribute("aria-invalid");error.hidden = true;
  }
  workspaceName.setCustomValidity("");
}
function validateName() {
  workspaceName.setCustomValidity(workspaceName.value && !workspaceName.value.trim() ? "Enter a workspace name." : "");
}
for (const [field,error] of validationFields) {
  field.addEventListener("invalid", () => {
    field.setAttribute("aria-invalid","true");error.hidden = false;
  });
  field.addEventListener("input", () => {
    if (field === workspaceName) validateName();
    if (field.validity.valid) { field.removeAttribute("aria-invalid");error.hidden = true; }
  });
}
workspaceForm.addEventListener("input", () => {
  if (!workspaceResult.hidden) {
    workspaceResult.hidden = true;
    workspaceStatus.textContent = "Preview again to apply your changes.";
  }
});
workspaceForm.addEventListener("reset", () => {
  clearValidation();
  workspaceResult.hidden = true;
  workspaceStatus.textContent = "Nothing is saved or sent.";
});
workspaceForm.addEventListener("submit", event => {
  event.preventDefault();
  validateName();
  if (!workspaceForm.reportValidity()) return;
  clearValidation();
  document.querySelector("#demo-preview-name").textContent = workspaceName.value.trim();
  workspaceResult.dataset.density = document.querySelector("#demo-type").value;
  workspaceResult.hidden = false;
  workspaceStatus.textContent = "Local workspace preview updated. Nothing was saved.";
});
const motionToggle = document.querySelector("#demo-switch");
const motionStatus = document.querySelector("#demo-motion-status");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function updateStudioMotion() {
  // User opt-out and OS reduction both take precedence over entrance effects.
  const enabled = motionToggle.checked && !reducedMotion.matches;
  root.dataset.gcLabMotion = enabled ? "enabled" : "reduced";
  motionStatus.textContent = reducedMotion.matches
    ? "Reduced motion follows your system preference."
    : enabled ? "Studio transitions are enabled for this visit."
      : "Studio transitions are disabled for this visit.";
}
motionToggle.addEventListener("change", updateStudioMotion);
reducedMotion.addEventListener("change", updateStudioMotion);
updateStudioMotion();
for (const chip of document.querySelectorAll("[data-chip]")) {
  chip.addEventListener("click", () => {
    for (const other of document.querySelectorAll("[data-chip]")) other.setAttribute("aria-pressed", String(other === chip));
    toast(chip.textContent.trim() + " example selected.", { region });
  });
}
initStudioIconLibrary(document.querySelector("#gc-studio-icon-library"), ICON_NAMES);
initStudioTypography(document.querySelector("#type-heading").closest("article"));

// Pattern controllers enhance semantic native elements; clean up when a host SPA unmounts them.
initAccordion(document.querySelector("#demo-accordion"), { single: true });
initToggleGroup(document.querySelector("#demo-toggle-group"), {
  onChange(button) {
    toast(button.textContent.trim() + " layout selected locally.", { region, kind: "info" });
  }
});
bindRangeOutput(document.querySelector("#demo-radius"), document.querySelector("#demo-radius-value"), { format: value => value + "px" });
document.querySelector("#demo-radius").addEventListener("input", (event) => {
  document.querySelector("#demo-radius-preview").style.borderRadius = event.currentTarget.value + "px";
});
initDrawer(document.querySelector("#demo-drawer"), document.querySelector("#demo-drawer-open"), document.querySelector("#demo-drawer-close"));

for (const link of document.querySelectorAll("#demo-drawer a[href^='#']")) {
  link.addEventListener("click", () => document.querySelector("#demo-drawer").close());
}


// Local actions: no backend calls, persistence or simulated account mutations.
initCommandPalette(document.querySelector("#command-dialog"), {
  trigger:document.querySelector("#open-command"),
  onSelect(button) {
    const command=button.getAttribute("data-gc-command");
    if (command==="notify") {
      toast("The command palette opened this local notification.",{region,kind:"info"});
      return;
    }
    if (["light","dark","system"].includes(command)) {
      appearance.value=command==="system"?"auto":command;
      updateTheme();
      toast("Lab appearance updated to "+appearance.value+".",{region,kind:"positive"});
    }
  }
});


// Native popover with local, authorized demonstration actions only.
const demoActionTrigger = document.querySelector("#demo-action-trigger");
const demoActionMenu = initActionMenu(demoActionTrigger,
  document.querySelector("#demo-action-menu"), {
    onSelect(item) {
      const action = item.getAttribute("data-gc-local-action");
      if (action === "preview") {
        toast("The native action menu opened this local notification.", { region, kind:"info" });
      } else if (action === "system") {
        appearance.value = "auto";
        updateTheme();
        toast("Lab appearance now follows the operating system.", { region, kind:"positive" });
      }
    }
  });


// Context-menu invocation is an alternative to the visible native button.
demoActionTrigger.addEventListener("contextmenu", event => {
  event.preventDefault();
  demoActionMenu.open();
});
demoActionTrigger.addEventListener("keydown", event => {
  if (event.isComposing || (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10"))) return;
  event.preventDefault();
  demoActionMenu.open();
});

// Browser-native semantic table; only the three displayed example rows are sorted.
const sortStatus = document.querySelector("#demo-sort-status");
const sorted = initSortableTable(document.querySelector("#demo-sort-table"), {
  onSort({column,direction}) {
    sortStatus.textContent = column === null ? "Original order" :
      "Local rows sorted by column " + (column + 1) + ", " + direction;
  }
});
document.querySelector("#demo-sort-reset").addEventListener("click", () => sorted.reset());


// Hierarchical keyboard navigation over local inert sample data.
const demoTreeStatus = document.querySelector("#demo-tree-status");
initTreeView(document.querySelector("#demo-tree"), {
  onSelect(item) {
    demoTreeStatus.textContent = item.getAttribute("data-gc-tree-label") + " selected locally.";
  },
  onActivate(item) {
    const label = item.getAttribute("data-gc-tree-label");
    toast(label + " example activated locally. No file was opened.", { region, kind:"info" });
  }
});


// Local-only accessible editable combobox. Selects the already-supported accent family.
initCombobox(document.querySelector("#demo-combobox"),
  document.querySelector("#demo-combobox-list"), {
    onSelect(option, value) {
      if (!["iris","lagoon","ember","moss"].includes(value)) return;
      accent.value=value;
      customEnabled.checked=false;
      customColor.disabled=true;
      updateTheme();
      document.querySelector("#demo-combobox-status").textContent=
        option.textContent.trim()+" accent selected in this preview.";
    }
  });

// Real local hash destinations; the floating dock tracks URL history automatically.
initBottomNavigation(document.querySelector("#demo-bottom-nav"), { content:document.querySelector("#main") });
initBottomNavigation(document.querySelector("#demo-window-nav"));

// Signal Constellation reads illustrative DOM records only; no live service polling.
initSignalBoard(document.querySelector("#signal-constellation"));


// Local-only Window Command Nodes preview: no native OS or browser-window calls.
const previewWindow=document.querySelector("#demo-window");
const previewRestore=document.querySelector("#demo-window-restore");
const previewStatus=document.querySelector("#demo-window-status");
const previewWcn=initWindowCommandNodes(previewWindow.querySelector(".gc-window__command-nodes"),{
  onDismiss(){
    previewWindow.hidden=true;
    previewRestore.hidden=false;
    previewRestore.textContent="Reopen dismissed local preview";
    previewStatus.textContent="Local preview dismissed. Your desktop window is unchanged.";
    previewRestore.focus();
  },
  onDock(){
    previewWindow.hidden=true;
    previewRestore.hidden=false;
    previewRestore.textContent="Restore docked local preview";
    previewStatus.textContent="Local preview docked. Your actual desktop dock is unchanged.";
    previewRestore.focus();
  },
  onExpand({maximized}){
    const next=!maximized;
    previewWindow.classList.toggle("gc-window--maximized",next);
    previewStatus.textContent=next
      ?"Local preview expanded; no OS window was maximized."
      :"Local preview restored; no OS window was changed.";
    return next;
  },
  onError(){previewStatus.textContent="Local preview action unavailable.";}
});
previewRestore.addEventListener("click",()=>{
  previewWindow.hidden=false;
  previewRestore.hidden=true;
  previewWindow.classList.remove("gc-window--maximized");
  previewWcn.setMaximized(false);
  previewStatus.textContent="Local preview reopened. Your desktop window remains unchanged.";
  previewWindow.querySelector('[data-gc-window-command="dismiss"]').focus();
});
