// Synthetic, tab-local workflows. No storage, fetch, telemetry or external actions.
const byId = id => document.getElementById(id);
const choice = byId("workflow");
const sections = [...document.querySelectorAll("[data-workflow]")];
function showWorkflow(id, moveFocus = false) {
  const target = sections.find(section => section.id === id);
  if (!target) return;
  for (const section of sections) section.hidden = section !== target;
  choice.value = id;
  if (moveFocus) {
    const heading = target.querySelector("h2");
    heading.tabIndex = -1;
    heading.focus();
  }
}
choice.addEventListener("change", () => showWorkflow(choice.value));
const theme = byId("atlas-theme");
theme.addEventListener("change", () => {
  if (["light", "dark", "auto"].includes(theme.value)) document.documentElement.dataset.gcTheme = theme.value;
});
const note = byId("note");
function countWords() {
  const count = note.value.trim().split(/\s+/u).filter(Boolean).length;
  byId("word-count").textContent = count + (count === 1 ? " word" : " words");
}
note.addEventListener("input", countWords);
countWords();
const taskList = byId("task-list");
const taskFilter = byId("task-filter");
const tasks = [...taskList.querySelectorAll("li")];
function updateTasks() {
  let completed = 0;
  let visible = 0;
  for (const row of tasks) {
    const done = row.querySelector("input").checked;
    if (done) completed++;
    row.hidden = taskFilter.value === "open" ? done : taskFilter.value === "done" ? !done : false;
    if (!row.hidden) visible++;
  }
  byId("task-count").textContent = completed + " of " + tasks.length + " complete";
  byId("tasks-empty").hidden = visible !== 0;
}
taskList.addEventListener("change", event => {
  const row = event.target.closest("li");
  updateTasks();
  // Filtering may hide the focused checkbox. Return focus to the view selector.
  if (row?.hidden) taskFilter.focus();
});
taskFilter.addEventListener("change", updateTasks);
updateTasks();
const sort = byId("sort-records");
const records = byId("records");
sort.addEventListener("change", () => {
  const rows = [...records.rows];
  const bySize = sort.value === "size";
  rows.sort((a,b) => bySize ? Number(b.dataset.size) - Number(a.dataset.size) : a.cells[0].textContent.localeCompare(b.cells[0].textContent, "en"));
  for (const row of rows) records.append(row);
  byId("name-column").removeAttribute("aria-sort");
  byId("size-column").removeAttribute("aria-sort");
  byId(bySize ? "size-column" : "name-column").setAttribute("aria-sort", bySize ? "descending" : "ascending");
});
const eventFilter = byId("event-filter");
const events = [...byId("events").children];
function updateEvents() {
  let count = 0;
  for (const event of events) {
    event.hidden = eventFilter.value !== "all" && event.dataset.kind !== eventFilter.value;
    if (!event.hidden) count++;
  }
  byId("event-count").textContent = count + (count === 1 ? " event" : " events");
}
eventFilter.addEventListener("change", updateEvents);
updateEvents();
const actionFilter = byId("action-filter");
const actions = byId("actions");
const actionRows = [...actions.children];
function updateActions() {
  const query = actionFilter.value.trim().toLocaleLowerCase("en");
  let matches = 0;
  for (const row of actionRows) {
    row.hidden = !row.textContent.toLocaleLowerCase("en").includes(query);
    if (!row.hidden) matches++;
  }
  byId("actions-empty").hidden = matches !== 0;
}
actionFilter.addEventListener("input", updateActions);
actions.addEventListener("click", event => {
  const action = event.target.closest("button[data-action]");
  if (action && !action.closest("li").hidden) showWorkflow(action.dataset.action, true);
});
updateActions();
showWorkflow(choice.value);
