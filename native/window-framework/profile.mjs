// Experimental GWF profile contract. No I/O, OS access, or Stable web exports.
const defaults = Object.freeze({
  version: 1, style: "standard", appearance: "system", radius: "xl",
  density: "comfortable", toolbar: true, statusBar: true,
  effects: "system", motion: "system"
});
const allowed = Object.freeze({
  style: ["standard", "unified", "compact", "floating", "immersive", "studio"],
  appearance: ["system", "light", "dark"],
  radius: ["sm", "md", "lg", "xl"],
  density: ["compact", "comfortable"],
  effects: ["system", "solid"], motion: ["system", "reduced"]
});
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
export const DEFAULT_PROFILE = defaults;
export function parseWindowProfile(text) {
  if (typeof text !== "string" || text.length > 4096) throw new TypeError("Invalid profile size or type");
  const data = JSON.parse(text);
  if (data === null || Array.isArray(data) || typeof data !== "object" || data.version !== 1) {
    throw new TypeError("Unsupported window profile");
  }
  // Inspect every JSON string token, including escaped property names.
  // JSON.parse alone silently accepts duplicate names.
  const tokens = text.match(/"(?:[^"\\]|\\[\s\S])*"|[^\s]/g) || [];
  const seen = new Set();
  for (let i = 0; i + 1 < tokens.length; i++) {
    if (tokens[i][0] === '"' && tokens[i+1] === ":") {
      const key = JSON.parse(tokens[i]);
      if (seen.has(key)) throw new TypeError("Duplicate profile field");
      seen.add(key);
    }
  }
  const profile = Object.assign({}, defaults);
  for (const [key, value] of Object.entries(data)) {
    if (!own(defaults, key)) throw new TypeError("Unknown profile field");
    if (key === "version") continue;
    if (key === "toolbar" || key === "statusBar") {
      if (typeof value !== "boolean") throw new TypeError("Invalid visibility");
    } else if (!own(allowed, key) || !allowed[key].includes(value)) {
      throw new TypeError("Invalid profile value");
    }
    profile[key] = value;
  }
  return Object.freeze(profile);
}
// Capabilities must come from a trusted adapter, never a persisted profile.
// Native decoration is the safe default; supported actions remain host-owned.
export function resolveWindowChrome(profileText, capabilities = {}) {
  const profile = parseWindowProfile(profileText);
  const custom = capabilities.customChrome === true &&
    capabilities.close === true && capabilities.minimize === true &&
    capabilities.maximizeRestore === true && capabilities.moveResize === true &&
    capabilities.accessibleControls === true;
  return Object.freeze({
    profile, decoration: custom ? "goreecloud" : "native",
    commandNodes: custom ? "official-right-glyph-free" : "native",
    motion: capabilities.reducedMotion === true ? "reduced" : profile.motion,
    effects: capabilities.reducedTransparency === true ? "solid" : profile.effects,
    startup: "normal"
  });
}
