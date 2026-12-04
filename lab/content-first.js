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
let selected = null;
appearance.addEventListener("change", () => {
  if (["light", "dark"].includes(appearance.value)) document.documentElement.dataset.gcTheme = appearance.value;
});
function select(row) {
  selected = row;
  const button = row?.querySelector("button");
  const sample = button && samples.get(button.dataset.file);
  document.querySelector("#selected-file").textContent = sample ? button.dataset.file : "Select a sample file";
  document.querySelector("#selected-kind").textContent = sample ? button.dataset.kind : "No file selected.";
  document.querySelector("#preview-title").textContent = sample?.title ?? "";
  document.querySelector("#preview-text").textContent = sample?.body ?? "";
  preview.hidden = !sample;
  for (const item of rows) item.querySelector("button").setAttribute("aria-pressed", String(item === row));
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
filter.addEventListener("input", updateFilter);
for (const row of rows) row.querySelector("button").addEventListener("click", () => select(row));
updateFilter();
select(rows.find(row => !row.hidden && row.querySelector("button").dataset.file === "Travel notes.md") ?? null);
