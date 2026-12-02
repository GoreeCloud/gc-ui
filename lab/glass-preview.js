const root = document.documentElement;
const dark = document.querySelector("#dark");
const reduce = document.querySelector("#reduce");
const conserve = document.querySelector("#conserve");
const status = document.querySelector("#status");
function update() {
  root.dataset.gcTheme = dark.checked ? "dark" : "light";
  root.dataset.gcTransparency = reduce.checked ? "reduce" : "auto";
  root.dataset.gcResourceMode = conserve.checked ? "conserve" : "normal";
  status.textContent = (dark.checked ? "Dark" : "Light") + " appearance. " +
    (reduce.checked || conserve.checked ? "Solid surfaces requested." : "System transparency preference.");
}
for (const input of [dark, reduce, conserve]) input.addEventListener("change", update);
update();
