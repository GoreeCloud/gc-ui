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
      "body": "Friday — Arrive and settle in.\nSaturday — Walk the waterfront and visit the local market.\nSunday — Breakfast, pack and head home."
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
      "body": "Next — A short novel.\nIn progress — A history of maps.\nFinished — Essays on nature."
    }
  ]
]);
const appearance = document.querySelector("#appearance");
const filter = document.querySelector("#filter");
const rows = [...document.querySelectorAll("#files > li")];
const count = document.querySelector("#result-count");
const list = document.querySelector("#files");
const sort = document.querySelector("#sort");
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const preview = document.querySelector("#document-preview");
let selected = null;
let kindFilter = "all";
let previewMotion = null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function stopPreviewMotion() {
  previewMotion?.cancel();
  previewMotion = null;
}
reducedMotion.addEventListener("change", stopPreviewMotion);
function enterPreview() {
  if (reducedMotion.matches || typeof preview.animate !== "function") return;
  const style = getComputedStyle(preview);
  const duration = style.getPropertyValue("--gc-motion-base").trim();
  const milliseconds = duration.endsWith("ms") ? parseFloat(duration) : parseFloat(duration) * 1000;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return;
  previewMotion = preview.animate([
    { transform: "translateY(6px)" },
    { transform: "translateY(0)" }
  ], { duration: milliseconds, easing: style.getPropertyValue("--gc-ease").trim() || "ease" });
}
appearance.addEventListener("change", () => {
  if (["light", "dark", "auto"].includes(appearance.value)) document.documentElement.dataset.gcTheme = appearance.value;
});
function select(row, { animate = false } = {}) {
  if (row === selected) return;
  stopPreviewMotion();
  selected = row;
  const button = row?.querySelector("button");
  const sample = button && samples.get(button.dataset.file);
  document.querySelector("#selected-file").textContent = sample ? button.dataset.file : "Select a sample file";
  document.querySelector("#selected-kind").textContent = sample ? button.dataset.kind : "No file selected.";
  document.querySelector("#preview-title").textContent = sample?.title ?? "";
  const lines = (sample?.body ?? "").split("\n").filter(Boolean).map(line => {
    const item = document.createElement("li");
    const separator = line.indexOf(" — ");
    if (separator < 0) {
      item.textContent = line;
    } else {
      const label = document.createElement("strong");
      label.textContent = line.slice(0, separator);
      const detail = document.createElement("span");
      detail.textContent = line.slice(separator + 3);
      item.append(label, detail);
    }
    return item;
  });
  document.querySelector("#preview-text").replaceChildren(...lines);
  document.querySelector("#preview-empty").hidden = Boolean(sample);
  document.querySelector("#preview-icon").setAttribute("href",
    "../assets/gc-icons.svg#gc-icon-" + (button?.dataset.kind === "Folder" ? "folder" : "file"));
  preview.hidden = !sample;
  if (sample && animate) enterPreview();
  for (const item of rows) item.querySelector("button").setAttribute("aria-pressed", String(item === row));
}
function updateFilter() {
  const query = filter.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const row of rows) {
    const button = row.querySelector("button");
    row.hidden = (kindFilter !== "all" && button.dataset.kind !== kindFilter) || !(`${button.dataset.file} ${button.dataset.kind}`.toLocaleLowerCase().includes(query));
    if (!row.hidden) visible++;
  }
  count.textContent = `${visible} sample file${visible === 1 ? "" : "s"}`;
  document.querySelector("#empty-results").hidden = visible !== 0;
  // Never leave the preview implying that a filtered-out item remains selected.
  if (selected?.hidden) select(null);
}
sort.addEventListener("change", () => {
  const ordered = [...rows];
  if (sort.value === "name-asc" || sort.value === "name-desc") {
    const direction = sort.value === "name-asc" ? 1 : -1;
    ordered.sort((a, b) => direction * collator.compare(a.querySelector("button").dataset.file, b.querySelector("button").dataset.file));
  }
  const focused = document.activeElement;
  list.append(...ordered);
  if (focused instanceof HTMLElement && list.contains(focused)) focused.focus({ preventScroll: true });
});
filter.addEventListener("input", updateFilter);
document.querySelector(".cf-kind-filters").addEventListener("click",event=>{
  const button=event.target.closest("[data-kind-filter]");if(!button)return;
  kindFilter=button.dataset.kindFilter;
  for(const item of document.querySelectorAll("[data-kind-filter]"))item.setAttribute("aria-pressed",String(item===button));
  updateFilter();
});
for (const row of rows) row.querySelector("button").addEventListener("click", event => {
  select(row, { animate: true });
  // On compact layouts the reader follows the directory, so a real selection
  // takes the user to the content. Programmatic selection remains non-scrolling.
  if (event.isTrusted && matchMedia("(max-width: 48rem)").matches) {
    document.querySelector("#preview-title").focus({ preventScroll: true });
    document.querySelector(".cf-preview-toolbar").scrollIntoView({ block: "start", behavior: "instant" });
  }
});
document.querySelector(".cf-return").addEventListener("click", event => {
  event.preventDefault();
  const heading = document.querySelector("#files-heading");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start", behavior: "instant" });
});
list.addEventListener("keydown", event => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const buttons = [...list.querySelectorAll("li:not([hidden]) button")];
  const index = buttons.indexOf(event.target);
  if (index < 0) return;
  event.preventDefault();
  const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
    : Math.max(0, Math.min(buttons.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)));
  buttons[next]?.focus();
});
updateFilter();
select(rows.find(row => !row.hidden && row.querySelector("button").dataset.file === "Travel notes.md") ?? null);
