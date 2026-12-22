// Experimental UI state; no connection, credentials, persistence or authorization.
export function canonicalOrigin(raw) {
  if (typeof raw !== "string" || raw.length > 300) return null;
  const value = raw.trim();
  const match = /^https:\/\/([A-Za-z0-9.-]{1,253})(?::([0-9]{1,5}))?\/?$/i.exec(value);
  if (!match || match[0] !== value) return null;
  const host = match[1].toLowerCase(), labels = host.split(".");
  if (!labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
      !/^[a-z][a-z0-9-]*$/.test(labels.at(-1)) || /^0x/i.test(labels.at(-1))) return null;
  const port = match[2] === undefined ? 443 : Number(match[2]);
  if (port < 1 || port > 65535 || (match[2] !== undefined && String(port) !== match[2])) return null;
  return "https://" + host + (port === 443 ? "" : ":" + port);
}
export const initial = () => Object.freeze({ origin: null, consent: false });
export function transition(state, action, value) {
  // Only states issued by the demonstration host are expected; validate rather
  // than trust stored/caller supplied flags. Never treat this as authorization.
  if (!state || (state.origin !== null && canonicalOrigin(state.origin) !== state.origin) ||
      typeof state.consent !== "boolean" || (state.origin === null && state.consent)) return initial();
  switch (action) {
    case "save": {
      const origin = canonicalOrigin(value);
      if (!origin) return state;
      // Even saving the same origin requires a fresh affirmative decision.
      return Object.freeze({ origin, consent: false });
    }
    case "clear": return initial();
    case "consent":
      return Object.freeze({ origin: state.origin, consent: state.origin !== null && value === true });
    default: return state;
  }
}
