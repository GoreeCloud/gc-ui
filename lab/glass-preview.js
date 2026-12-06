import { drawSyntheticLens, shaderAllowed } from "./glass-shader.js";
const root = document.documentElement;
const dark = document.querySelector("#dark");
const reduce = document.querySelector("#reduce");
const conserve = document.querySelector("#conserve");
const status = document.querySelector("#status");
const shader = document.querySelector("#shader");
const canvas = document.querySelector("#shader-canvas");
const shaderStatus = document.querySelector("#shader-status");
const queries = {
  reduced: matchMedia("(prefers-reduced-transparency: reduce)"),
  forced: matchMedia("(forced-colors: active)"),
  contrast: matchMedia("(prefers-contrast: more)"),
  reducedMotion: matchMedia("(prefers-reduced-motion: reduce)"),
  reducedData: matchMedia("(prefers-reduced-data: reduce)")
};
function updateShader() {
  const preferences=Object.fromEntries(Object.entries(queries).map(([k,v])=>[k,v.matches]));
  preferences.reduced ||= reduce.checked;
  preferences.contrast ||= root.dataset.gcContrast==="more";
  const allowed=shaderAllowed({...preferences,requested:shader.checked,conserve:conserve.checked});
  let drawn=false;
  if(allowed) {
    try { drawn=drawSyntheticLens(canvas,dark.checked); } catch { drawn=false; }
  }
  canvas.hidden=!drawn;
  shaderStatus.textContent=drawn?"GPU refraction preview active.":allowed?"GPU unavailable; solid fallback.":"Shader off; solid fallback.";
}
canvas.addEventListener("webglcontextlost",event=>{
  event.preventDefault();
  canvas.hidden=true;
  shaderStatus.textContent="GPU context lost; solid fallback.";
});
canvas.addEventListener("webglcontextrestored",updateShader);
for(const query of Object.values(queries))query.addEventListener("change",updateShader);
function update() {
  root.dataset.gcTheme = dark.checked ? "dark" : "light";
  root.dataset.gcTransparency = reduce.checked ? "reduce" : "auto";
  root.dataset.gcResourceMode = conserve.checked ? "conserve" : "normal";
  status.textContent = (dark.checked ? "Dark" : "Light") + " appearance. " +
    (reduce.checked || conserve.checked ? "Solid surfaces requested." : "System transparency preference.");
  updateShader();
}
for (const input of [dark, reduce, conserve, shader]) input.addEventListener("change", update);
update();
