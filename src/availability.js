import { toast } from './elements.js';

const BLOCKED_STATES = new Set(['planned', 'unavailable', 'in-development']);

/**
 * Progressive enhancement for visible, not-yet-implemented native actions.
 * Mark intentionally nonfunctional actions with data-gc-availability="planned"
 * and optionally data-gc-feature="Feature name". This is not a permission gate.
 * Never attach a real side-effectful handler to a planned action.
 */
export function initAvailabilityFeedback(root, { region, notify } = {}) {
  if (!root || typeof root.addEventListener !== 'function' ||
      typeof root.removeEventListener !== 'function') {
    throw new TypeError('Availability feedback requires an event root');
  }
  if (notify !== undefined && typeof notify !== 'function') {
    throw new TypeError('Availability notifier must be a function');
  }
  const announce = notify || (message => toast(message, { region, kind: 'info' }));
  let lastMessage = '';
  let lastTime = -Infinity;
  const blockAndAnnounce = (event, element) => {
    // Capture occurs before the form's ordinary submit handlers. This is UX
    // feedback, not a replacement for server-side authorization.
    event.preventDefault();
    event.stopImmediatePropagation();
    const feature = (element.getAttribute('data-gc-feature') || '').trim().slice(0, 80);
    const developing = element.getAttribute('data-gc-availability') === 'in-development';
    const message = developing
      ? (feature ? feature + ' is in development.' : 'In development.')
      : (feature ? feature + ' is not available yet.' : 'Not available yet.');
    const now = Date.now();
    if (message !== lastMessage || now - lastTime >= 1200) {
      lastMessage = message;
      lastTime = now;
      announce(message);
    }
  };
  const onClick = event => {
    // Composed paths expose the actual control inside an open shadow root;
    // event.target alone can be retargeted to its host.
    const path = typeof event.composedPath === 'function' ? event.composedPath() : null;
    const nodes = Array.isArray(path) && path.includes(root)
      ? path.slice(0, path.indexOf(root) + 1)
      : null;
    let element = nodes ? nodes[0] : event.target;
    let index = 0;
    while (element) {
      if (typeof element.getAttribute === 'function') {
        const state = element.getAttribute('data-gc-availability');
        const tag = element.tagName?.toUpperCase();
        const eligible = tag === 'BUTTON' || tag === 'A' ||
          (tag === 'INPUT' && ['button', 'submit', 'reset'].includes(element.type));
        if (BLOCKED_STATES.has(state) && eligible) {
          blockAndAnnounce(event, element);
          return;
        }
      }
      if (element === root) break;
      element = nodes ? nodes[++index] : (element.parentNode || element.host || null);
    }
  };
  // Implicit Enter submissions and form.requestSubmit() can bypass click
  // interception. Handle intentionally planned forms and marked submitters.
  const onSubmit = event => {
    const form = event.target;
    if (form?.tagName?.toUpperCase() !== 'FORM') return;
    const submitter = event.submitter;
    const planned = [submitter, form].find(element =>
      element && typeof element.getAttribute === 'function' &&
      BLOCKED_STATES.has(element.getAttribute('data-gc-availability')));
    if (planned) blockAndAnnounce(event, planned);
  };
  // Register as a transaction. A custom event target may attach a listener
  // and *then* throw, so record every attempt before adding it. Cleanup must
  // try both listeners even when one removal fails.
  const attempted = [];
  const detach = () => {
    const pending = [];
    for (const [name, handler] of attempted) {
      try { root.removeEventListener(name, handler, true); }
      catch { pending.push([name, handler]); }
    }
    // A transient removal failure may leave a capture installed. Allow a
    // second disposal to retry that exact handler; do not touch other events.
    attempted.splice(0, attempted.length, ...pending);
  };
  try {
    for (const [name, handler] of [['click', onClick], ['submit', onSubmit]]) {
      attempted.push([name, handler]);
      root.addEventListener(name, handler, true);
    }
  } catch (error) {
    detach();
    throw error;
  }
  return detach;
}
