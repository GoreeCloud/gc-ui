/** GoreeCloud Flow — source-only, nonblocking preview transitions.
 * The host commits semantic state first. Flow owns only this element's transform.
 */
const durationMs = value => {
  const match = /^([0-9]+(?:\.[0-9]+)?)(ms|s)$/.exec(value.trim());
  if (!match) return 0;
  const ms = Number(match[1]) * (match[2] === "s" ? 1000 : 1);
  return Number.isFinite(ms) && ms > 0 && ms <= 380 ? ms : 0;
};
const allowedEasing = new Set(["cubic-bezier(.2,.8,.2,1)","cubic-bezier(.16,1,.3,1)"]);
export function createFlow(element) {
  if (!element || typeof element.contains !== "function" || !element.ownerDocument)
    throw new TypeError("Flow requires an owned element");
  const doc = element.ownerDocument, view = doc.defaultView;
  const media = view?.matchMedia?.("(prefers-reduced-motion: reduce)");
  let active = null, disposed = false;
  function cancel() {
    const prior = active;
    active = null;
    try { prior?.cancel(); } catch { /* visual fallback is unanimated */ }
  }
  function eligible() {
    return !disposed && !!media && !media.matches &&
      !view.matchMedia("(prefers-reduced-motion: reduce)").matches && !doc.hidden &&
      element.isConnected && !element.hidden && !element.contains(doc.activeElement);
  }
  function reveal() {
    cancel();
    if (!eligible() || typeof element.animate !== "function") return "skipped";
    try {
      const style = view.getComputedStyle(element);
      const duration = durationMs(style.getPropertyValue("--gc-motion-fast"));
      const easing = style.getPropertyValue("--gc-ease").replace(/\s/g,"");
      if (!duration || !allowedEasing.has(easing) || style.transform !== "none" ||
          style.display === "none" || style.visibility !== "visible") return "skipped";
      const animation = element.animate(
        [{transform:"translateY(4px)"},{transform:"translateY(0px)"}],
        {duration,easing,fill:"none"}
      );
      active = animation;
      animation.id = "gc-flow-reveal";
      const settle = () => { if (active === animation) active = null; };
      // Cancellation rejects finished; both paths are intentionally presentation-only.
      void animation.finished.then(settle,settle);
      return "started";
    } catch { cancel(); return "skipped"; }
  }
  const policyChange = () => { if (!eligible()) cancel(); };
  const focusChange = () => cancel();
  media?.addEventListener?.("change",policyChange);
  doc.addEventListener("visibilitychange",policyChange);
  element.addEventListener("focusin",focusChange);
  return Object.freeze({reveal,cancel,dispose(){
    if(disposed)return;
    disposed=true;cancel();
    media?.removeEventListener?.("change",policyChange);
    doc.removeEventListener("visibilitychange",policyChange);
    element.removeEventListener("focusin",focusChange);
  }});
}
