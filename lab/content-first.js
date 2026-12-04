const appearance = document.querySelector("#appearance");
const filter = document.querySelector("#filter");
const rows = [...document.querySelectorAll("#files > li")];
const count = document.querySelector("#result-count");
appearance.addEventListener("change", () => {
  if (["light", "dark"].includes(appearance.value)) document.documentElement.dataset.gcTheme = appearance.value;
});
function updateFilter() {
  const query = filter.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const row of rows) {
    row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
    if (!row.hidden) visible++;
  }
  count.textContent = `${visible} sample file${visible === 1 ? "" : "s"}`;
}
filter.addEventListener("input", updateFilter);
for (const row of rows) {
  const button = row.querySelector("button");
  button.addEventListener("click", () => {
    document.querySelector("#selected-file").textContent = button.dataset.file;
    document.querySelector("#selected-kind").textContent = button.dataset.kind;
    for (const item of rows) item.querySelector("button").setAttribute("aria-pressed", String(item === row));
  });
  button.setAttribute("aria-pressed", "false");
}
updateFilter();
