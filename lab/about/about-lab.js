import {createApplicationAbout} from "../application-about.js";
const registry=await (await fetch("../../registry/official-links.v1.json")).json();
// Synthetic metadata for layout review; not a build record.
const info={name:"Example application",externalVersion:"1.2.0",internalVersion:"rev.4",buildId:"example-17",builtAt:"2026-12-22T12:00:00Z",revision:"0123456789abcdef0123456789abcdef01234567",channel:"development",license:"MIT",
 acknowledgments:[],releaseNotes:["Refreshing a list keeps your place."],knownIssues:["Pull to refresh is not yet tested on physical devices."]};
document.getElementById("about").append(createApplicationAbout(document,{info,registry,productId:"gc-ui"}));
document.documentElement.dataset.aboutReady="true";
