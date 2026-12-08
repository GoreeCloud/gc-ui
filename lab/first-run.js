import { initial, steps, transition } from "./first-run-state.js";
let state = initial();
const $ = id => document.getElementById(id);
const headings = ["Welcome to Files", "Make it yours", "Set the mood"];
const sampleFiles = ["Family album", "Travel notes.md", "Garden plan.md", "Reading list.md"];
const sections = [...document.querySelectorAll("[data-step]")];
const progress = [...$("steps").children];
function render(focus = false) {
  document.documentElement.dataset.gcTheme = state.appearance;
  $("wizard").hidden = state.completed;
  $("workspace").hidden = !state.completed;
  if (!state.completed) {
    $("step-heading").textContent = headings[state.step];
    $("progress").textContent = "Step " + (state.step + 1) + " of " + steps.length;
    sections.forEach((el, i) => { el.hidden = i !== state.step; });
    progress.forEach((el, i) => { if (i === state.step) el.setAttribute("aria-current","step"); else el.removeAttribute("aria-current"); });
    $("back").hidden = state.step === 0;
    $("skip").hidden = state.step !== 2;
    $("next").textContent = state.step === 2 ? "Finish setup" : "Continue";
    if (focus) $("step-heading").focus();
  } else {
    $("workspace").dataset.density = state.density;
    $("tip").hidden = !["filter","clear"].includes(state.tip);
    $("tip-text").textContent = state.tip === "filter" ? "Try typing garden in Search sample files. The list will filter as you type." : state.tip === "clear" ? "Use Clear to restore the whole sample list." : "";
    if ($("filter").value !== state.query) $("filter").value = state.query;
    const rows = sampleFiles.filter(name => name.toLowerCase().includes(state.query.trim().toLowerCase()));
    $("results").replaceChildren(...rows.map(name => { const li = document.createElement("li"); li.textContent = name; return li; }));
    $("count").textContent = rows.length + " of " + sampleFiles.length + " sample files" + (state.tip === "done" ? " · Search practice complete" : "");
    if (focus) $("workspace-heading").focus();
  }
}
function act(action, value) {
  const before = state;
  state = transition(state, action, value);
  if (action === "next" && before === state && !state.completed && state.step === 1) {
    $("validation").textContent = "Choose a workspace density before continuing.";
    for (const input of document.querySelectorAll('[name="density"]')) input.setAttribute("aria-invalid","true");
    document.querySelector('[name="density"]').focus();
    return;
  }
  $("validation").textContent = "";
  for (const input of document.querySelectorAll('[name="density"]')) input.removeAttribute("aria-invalid");
  render(before.step !== state.step || before.completed !== state.completed);
}
for (const radio of document.querySelectorAll('input[type="radio"]')) radio.addEventListener("change", () => { if (radio.checked) act(radio.name, radio.value); });
for (const id of ["next","back","skip","dismiss","replay","clear"]) $(id).addEventListener("click", () => { act(id); if (id === "clear" || id === "replay" || id === "dismiss") $("filter").focus(); });
$("filter").addEventListener("input", e => act("filter", e.target.value));
render();
