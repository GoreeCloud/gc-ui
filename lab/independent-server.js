import { initial, transition, canonicalOrigin } from "./independent-server-state.js";
const $ = id => document.getElementById(id);
document.documentElement.dataset.gcTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
let state = initial();
const input = $("server-origin"), consent = $("server-consent");
function render() {
  $("saved-origin").textContent = state.origin ?? "No server configured.";
  consent.disabled = state.origin === null;
  consent.checked = state.consent;
  $("server-status").textContent = state.consent ? "Sample choice enabled · no connection made" :
    state.origin ? "Server selected · optional sync off" : "Offline sample · not configured";
}
function clearError() { $("server-error").textContent = ""; input.removeAttribute("aria-invalid"); }
$("server-form").addEventListener("submit", event => {
  event.preventDefault();
  const origin = canonicalOrigin(input.value);
  if (!origin) {
    // Do not retain potentially sensitive rejected text in the field.
    input.value = "";
    $("server-error").textContent = "Enter a valid HTTPS server origin without credentials, path, query or fragment.";
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  state = transition(state, "save", origin);
  input.value = origin;
  clearError();
  render();
});
$("clear-server").addEventListener("click", () => {
  state = transition(state, "clear");
  input.value = "";
  clearError();
  render();
  input.focus();
});
input.addEventListener("input", clearError);
consent.addEventListener("change", () => { state = transition(state, "consent", consent.checked); render(); });
render();
$("server-setup").hidden = false;
