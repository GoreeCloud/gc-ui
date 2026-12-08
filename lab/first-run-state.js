// Experimental lab state only. No storage, network, account or permission authority.
export const steps = Object.freeze(["welcome", "density", "appearance"]);
export const initial = () => ({ step: 0, density: null, appearance: "light", completed: false, tip: "filter", query: "" });
export function transition(s, action, value) {
  switch (action) {
    case "density":
      return !s.completed && s.step === 1 && ["comfortable", "compact"].includes(value) ? {...s, density: value} : s;
    case "appearance":
      return ["light", "dark"].includes(value) ? {...s, appearance: value} : s;
    case "back":
      return !s.completed && s.step > 0 ? {...s, step: s.step - 1} : s;
    case "next":
      if (s.completed || (s.step === 1 && !s.density)) return s;
      return s.step === steps.length - 1 ? {...s, completed: true} : {...s, step: s.step + 1};
    case "skip":
      return !s.completed && s.step === 2 ? {...s, completed: true} : s;
    case "filter":
      return s.completed && typeof value === "string" ? {...s, query: value, tip: s.tip === "filter" && value.trim() ? "clear" : s.tip} : s;
    case "clear":
      return s.completed ? {...s, query: "", tip: s.tip === "clear" ? "done" : s.tip} : s;
    case "dismiss":
      return s.completed ? {...s, tip: "dismissed"} : s;
    case "replay":
      return s.completed ? {...s, tip: "filter"} : s;
    default: return s;
  }
}
