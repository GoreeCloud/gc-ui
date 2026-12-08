import { initial, steps, transition } from "./first-run-state.js";
import { continuity } from "./first-run-continuity.js";
const $ = id => document.getElementById(id);
const store = continuity(() => window.sessionStorage);
const restored = store.read();
let state = restored.status === "restored" ? restored.state : {...initial(),
  appearance:matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"};
let remembered = restored.status === "restored";
$("remember").checked = remembered;
const announce = text => { $("continuity-status").textContent = text; };
if (remembered) announce("Demo setup restored in this tab.");
else if (restored.status === "invalid") announce("Saved demo setup could not be verified. Starting fresh.");
else if (restored.status === "unavailable") announce("Tab storage is unavailable. Demo setup will not be remembered.");
function saveProgress() {
  if (remembered && !store.save(state))
    announce("Latest progress could not be saved. Reloading may restore earlier choices.");
  else if (remembered) announce("Demo setup remembered in this tab.");
}
$("remember").addEventListener("change", () => {
  if ($("remember").checked) {
    remembered = store.save(state);
    $("remember").checked = remembered;
    announce(remembered ? "Demo setup remembered in this tab." : "Could not enable tab continuity. Current choices are unchanged.");
  } else {
    // A failed removal must not pretend that the previous record was forgotten.
    if (!store.forget()) {
      $("remember").checked = remembered;
      announce("Could not remove the saved demo setup. Try again; earlier choices may remain.");
      return;
    }
    remembered = false;
    announce("Saved demo setup removed. Current choices are unchanged.");
  }
});
const headings = ["Welcome to Files", "Make it yours", "Set the mood"];
const sampleFiles = ["Family album", "Travel notes.md", "Garden plan.md", "Reading list.md"];
const sections = [...document.querySelectorAll("[data-step]")];
const progress = [...$("steps").children];
function render(focus = false) {
  document.documentElement.dataset.gcTheme = state.appearance;
  for (const input of document.querySelectorAll('input[type="radio"]'))
    input.checked = input.value === state[input.name];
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
  if (before !== state && action !== "filter") saveProgress();
}
for (const radio of document.querySelectorAll('input[type="radio"]')) radio.addEventListener("change", () => { if (radio.checked) act(radio.name, radio.value); });
for (const id of ["next","back","skip","dismiss","replay","clear"]) $(id).addEventListener("click", () => { act(id); if (id === "clear" || id === "replay" || id === "dismiss") $("filter").focus(); });
$("filter").addEventListener("input", e => act("filter", e.target.value));
render();
