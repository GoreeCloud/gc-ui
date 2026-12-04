/** Local typography reference; no font downloads, persistence or network. */
export function initStudioTypography(root) {
  const input = root?.querySelector("#gc-type-preview");
  const reset = root?.querySelector("#gc-type-reset");
  const rows = [...(root?.querySelectorAll("[data-type-role]") ?? [])];
  if (!input || !reset || rows.length !== 7) throw new Error("Typography reference is incomplete");
  const win = root.ownerDocument.defaultView;
  const samples = rows.map(row => {
    const text = row.querySelector("[data-type-text]");
    const measure = row.querySelector(".gc-type-measure");
    return { text, measure, original: text.textContent };
  });
  function measure() {
    for (const sample of samples) {
      const size = win.getComputedStyle(sample.text).fontSize;
      if (sample.measure.textContent !== size) sample.measure.textContent = size;
    }
  }
  function update() {
    const value = input.value.trim();
    for (const sample of samples) sample.text.textContent = value || sample.original;
    reset.disabled = input.value === "";
    measure();
  }
  function clear() { input.value = ""; update(); input.focus(); }
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  for (const sample of samples) observer.observe(sample.text);
  input.addEventListener("input", update);
  reset.addEventListener("click", clear);
  win.addEventListener("resize", measure);
  update();
  return Object.freeze({ dispose() {
    observer.disconnect();
    input.removeEventListener("input", update);
    reset.removeEventListener("click", clear);
    win.removeEventListener("resize", measure);
  }});
}
