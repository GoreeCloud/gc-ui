// Lab-only synthetic content. Never connected to a file or storage service.
const samples = new Map([
  [
    "Family photos",
    {
      "title": "Sample photo collection",
      "body": "Vacation album\nFamily gathering\nGarden photographs\nFavorite moments"
    }
  ],
  [
    "Travel notes.md",
    {
      "title": "Weekend itinerary",
      "body": "Friday — arrive and settle in.\nSaturday — walk the waterfront and visit the local market.\nSunday — breakfast, pack and head home."
    }
  ],
  [
    "Recipe index.md",
    {
      "title": "Recipe index",
      "body": "Breakfast — blueberry oatmeal.\nLunch — roasted vegetable wraps.\nDinner — lemon and herb pasta."
    }
  ],
  [
    "Reading list.md",
    {
      "title": "Reading list",
      "body": "Next — a short novel.\nIn progress — a history of maps.\nFinished — essays on nature."
    }
  ]
]);
const appearance = document.querySelector("#appearance");
const filter = document.querySelector("#filter");
const rows = [...document.querySelectorAll("#files > li")];
const count = document.querySelector("#result-count");
const preview = document.querySelector("#document-preview");
const inspector = document.querySelector("#file-inspector");
const actions = document.querySelector("#preview-actions");
let selected = null;
let reveal = null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) reveal?.cancel();
});
appearance.addEventListener("change", () => {
  if (["light", "dark"].includes(appearance.value)) document.documentElement.dataset.gcTheme = appearance.value;
});
function select(row, { animate = false } = {}) {
  if (row === selected && animate) return;
  reveal?.cancel();
  reveal = null;
  selected = row;
  const button = row?.querySelector("button");
  const sample = button && samples.get(button.dataset.file);
  document.querySelector("#selected-file").textContent = sample ? button.dataset.file : "Select a sample file";
  document.querySelector("#selected-kind").textContent = sample ? button.dataset.kind : "No file selected.";
  document.querySelector("#preview-title").textContent = sample?.title ?? "";
  document.querySelector("#preview-text").textContent = sample?.body ?? "";
  preview.hidden = !sample;
  actions.hidden = !sample;
  inspector.hidden = !sample;
  document.querySelector("#inspector-name").textContent = sample ? button.dataset.file : "";
  document.querySelector("#inspector-kind").textContent = sample ? button.dataset.kind : "";
  document.querySelector("#inspector-lines").textContent = sample ? String(sample.body.split("\n").length) : "";
  if (!sample) inspector.open = false;
  for (const item of rows) item.querySelector("button").setAttribute("aria-pressed", String(item === row));
  // Reveal only after a real selection. Content and selection update immediately;
  // repeated selections, filtering and preference changes cancel the previous motion.
  if (sample && animate && !reducedMotion.matches && typeof preview.animate === "function") {
    const style = getComputedStyle(preview);
    const duration = Number.parseFloat(style.getPropertyValue("--gc-motion-base"));
    const easing = style.getPropertyValue("--gc-ease").trim();
    if (duration > 0 && easing) {
      reveal = preview.animate(
        [{ transform: "translateY(4px)" }, { transform: "none" }],
        { duration, easing }
      );
    }
  }
}
function updateFilter() {
  const query = filter.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const row of rows) {
    const button = row.querySelector("button");
    row.hidden = !(`${button.dataset.file} ${button.dataset.kind}`.toLocaleLowerCase().includes(query));
    if (!row.hidden) visible++;
  }
  count.textContent = `${visible} sample file${visible === 1 ? "" : "s"}`;
  document.querySelector("#empty-results").hidden = visible !== 0;
  // Never leave the preview implying that a filtered-out item remains selected.
  if (selected?.hidden) select(null);
}
document.querySelector("#show-in-browse").addEventListener("click", () => {
  if (selected && !selected.hidden) selected.querySelector("button").focus();
});
document.querySelector("#clear-preview").addEventListener("click", () => {
  // Move focus before hiding the contextual action that was activated.
  filter.focus();
  select(null);
});
filter.addEventListener("input", updateFilter);
for (const row of rows) row.querySelector("button").addEventListener("click", () => select(row, { animate: true }));
updateFilter();
select(rows.find(row => !row.hidden && row.querySelector("button").dataset.file === "Travel notes.md") ?? null);

// Native width control: no drag-only interaction, custom pointer capture or persistence.
const workspace = document.querySelector("#file-workspace");
const widthControl = document.querySelector("#workspace-width");
const widthValue = document.querySelector("#workspace-width-value");
function updateWorkspaceWidth() {
  const width = widthControl.valueAsNumber;
  if (!Number.isFinite(width) || width < 30 || width > 60) return;
  workspace.style.setProperty("--gc-workspace-leading", width + "%");
  widthControl.setAttribute("aria-valuetext", width + " percent");
  widthValue.textContent = width + "%";
}
widthControl.addEventListener("input", updateWorkspaceWidth);
document.querySelector("#workspace-reset").addEventListener("click", () => {
  widthControl.value = "40";
  updateWorkspaceWidth();
});
updateWorkspaceWidth();
document.querySelector("#workspace-controls").hidden = false;

// Density affects spacing only, never hides metadata or reduces body type.
// No persistence; the native select remains keyboard and touch operable.
const density = document.querySelector("#density");
function applyDensity() {
  if (["comfortable","compact"].includes(density.value)) {
    document.querySelector("#files").dataset.gcDensity = density.value;
  }
}
density.addEventListener("change", applyDensity);
applyDensity();
document.querySelector("#density-control").hidden = false;
