# Planned action availability feedback (alpha)

| Document control | Value |
| --- | --- |
| Internal document revision | rev.9 |
| External document version | Not assigned — prior edition unnumbered |
| Last edited | 2026-12-13T22:02:53+00:00 |

This browser progressive-enhancement utility implements the founder's requirement that intended but not-yet-implemented controls remain visible and respond truthfully. It is **not** a replacement for application permissions, backend enforcement or a complete application inventory.

Import the GC UI stylesheet and controller:

~~~js
import { initAvailabilityFeedback } from '@goreecloud/ui';

const dispose = initAvailabilityFeedback(document, {
  region: document.querySelector('[data-gc-toasts]'),
});
// Call dispose() when the owning view unmounts.
~~~

Author a **native** keyboard-operable action and identify its state:

~~~html
<button type="button" class="gc-button"
  data-gc-availability="planned"
  data-gc-feature="Mesh integrations">
  <span class="gc-availability-copy" dir="auto">
    Mesh integrations · <span data-status-label>Coming Soon</span>
  </span>
</button>
<div class="gc-toast-region" data-gc-toasts aria-live="polite"></div>
~~~

The controller intercepts clicks on buttons, links and button-like input elements marked **planned**, **unavailable**, or **in-development** during capture, prevents their default click/navigation behavior, and announces a concise informational toast with an accessible status role. Native button and link keyboard activation generates clicks automatically. Rapid identical announcements are coalesced for 1.2 seconds. Unmarked implemented actions are untouched. A host-specific native implementation can inject a trusted notifier through the optional notify callback.

### Visible feature lifecycle

Use a visible text label (not color alone) before activation; keep the native control in its intended location. A status label does not establish functionality or release readiness.

| State | Example visible label | Activation |
| --- | --- | --- |
| `planned` | Coming Soon | Existing not-available feedback |
| `in-development` | In Development | State-specific feedback; no real action |
| `unavailable` | Unavailable | Existing not-available feedback |
| Operational beta | Beta | Real, separately verified action |
| Setup required | Setup Required | Real setup workflow, if implemented |
| Implemented | Available (where useful) | Real, separately verified action |

For operational beta and setup workflows, do not rely on this controller to enforce permissions or readiness. If a setup action itself is unfinished, mark that action with a blocked state instead. The controller only intercepts the three documented blocked states; other labels are presentation guidance, not new authorization states. Keep planned feature inventory and implementation evidence separate. Do not attach real side effects or sensitive destinations to blocked controls. If activation is unsafe, provide a visible accessible explanation instead.

For a **planned form**, mark the `<form data-gc-availability="planned" data-gc-feature="...">` itself. The controller also captures `submit` (including Enter and `requestSubmit()`), preventing accidental navigation and announcing availability. Individual planned submitters are intercepted even within an otherwise implemented form. Direct `form.submit()` does not dispatch a submit event and is not intercepted; do not leave real write handlers or unsafe form actions in planned UI.

**Safety and scope:** Do **not** attach side-effectful handlers, submit real forms, or attach sensitive destinations to planned actions. Capture interception is UX feedback, not a security boundary: earlier capture handlers, programmatic invocation, server endpoints and other event types still require independent protection. Prefer explicit backend authorization, fail-closed feature flags and removal of real writes before marking something planned. The feature name is passed to the shared toast as text, never HTML. This utility neither authenticates users nor stores/transmits data.

**Acceptance still pending:** human screen-reader and physical-device testing, full browser zoom and multitheme reviews, native OS adapters, and all consumer migrations. Node contract tests cover interception, safe input boundaries, notification coalescing, and teardown; Chromium lab coverage must be checked separately. Do not represent this alpha utility as Stable or universally adopted.


### Planned-feature completeness acceptance (synthetic web fixture)

The test-only inventory helper in `tests/availability-inventory.mjs` compares an independently declared list of expected planned native buttons with observations from the rendered UI. Missing, duplicate, unexpected, hidden, incorrectly labelled, non-focusable and non-native controls fail the comparison. The dedicated fixture runs through the existing Chromium and Firefox/WebKit runners and checks blocked activation, status feedback and normal working-action behavior. The inventory is deliberately limited to the three synthetic feature controls; use a reviewed product-specific inventory and verify real user workflows before claiming application compliance. DOM inspection does not prove screen-reader behavior, backend permission enforcement, absence of arbitrary JavaScript handlers or actual product adoption.

The fixture auditor requires literal boolean evidence, nonzero layout area for controls and status text, checks ancestor content suppression and effective native disabled state, and rejects aria-disabled controls and inline/property click handlers. Synthetic browser negative cases cover opacity, zero-area labels, and Chromium disabled/handler mutations; the restored positive fixture is checked again. This is not a general visibility, occlusion, contrast, keyboard-order, listener or security proof.


The cross-engine negative fixture explicitly constrains flex sizing and tests
both zero border-box area and a zero content box with a nonzero border.
Range rectangles may include clipped glyphs; an empty clipped client box
must not count as visible status text. Negative assertions identify engine,
scenario, mutation and measured geometry. This bounded check is not a general
occlusion, clipping, contrast or human visual acceptance algorithm.

The reduced-motion mobile scenario exposed a near-zero CSS transition racing
the opacity observation. Disable transitions/animations only on the mutated
synthetic label; restore its prior inline style and allow two animation frames
before re-observing. Production motion behavior remains unchanged.


### Readable availability copy

Use the opt-in `gc-availability-copy` wrapper for feature and status text.
The phrase participates in normal wrapping as one flex item, and dir=auto
preserves the language direction of the localized phrase inside an RTL shell.
This avoids competing narrow flex columns that split ordinary words at large
text sizes. Emergency wrapping remains available for unbroken long strings.
Use localized complete phrases, not separately reversed status fragments.
Browser acceptance checks actual word ranges at the known fixture sizes;
this does not certify arbitrary translations or real browser zoom.

The shared toast message uses native automatic text direction so localized
LTR and RTL sentences retain their punctuation order independently of the
host layout. This does not translate the message or dismiss label; consumers
remain responsible for localized copy and actual assistive technology review.

Toast typography explicitly resolves the existing scalable body token. This
prevents a newly inserted notification retaining the previous inherited font
size on WebKit after dynamic root text resizing. The regression inserts a new
notice at 100%, 200%, 400%, then 100% and checks computed message and dismiss
sizes against body text. This is CSS root text scaling, not native browser
zoom or complete extreme-scale layout acceptance.

Compact notifications bound the message viewport at enlarged text sizes
without shrinking type. Their message is keyboard-focusable for scrolling,
including in engines without native scroll-focus support. The dismiss action
remains separate. This adds a message tab stop; native zoom, multiple stacked
notices, long localized dismiss labels and human AT still need review.

Availability phrases and nested status labels explicitly use the scalable body
token to avoid WebKit retaining stale inherited font sizes after dynamic root
resizing. Both phrase and status must match the standard fixture button at
100%, 200%, 400% and back to 100%. The wrapper is intended for standard
body-size buttons; arbitrary custom button size variants are not certified.

The notification region bounds the entire stack to the viewport and scrolls
when necessary. Timed messages pause while keyboard focus or pointer hover
remains inside them, and restart a full configured reading interval only
after both leave. Explicit dismissal clears the timer; duration zero remains
persistent. This is not a guarantee of screen-reader virtual cursor detection,
user-adjustable timing or acceptance of every extreme viewport.
