import {initAvailabilityFeedback} from "../src/availability.js";
initAvailabilityFeedback(document,{region:document.querySelector("[data-gc-toasts]")});
// Synthetic counter only: proves ordinary target handlers do not execute.
const counter = document.querySelector("#effect-count");
for (const button of document.querySelectorAll("main > button")) {
  button.addEventListener("click", () => {counter.value = String(Number(counter.value)+1);});
}
document.documentElement.dataset.availabilityReady = "true";
