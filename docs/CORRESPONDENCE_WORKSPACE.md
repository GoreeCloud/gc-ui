# Correspondence workspace — experimental web reference

This standalone synthetic lab extends the existing fifteen-layout Workflow Atlas
and the draft content architecture governance work. It is not GoreeCloud Mail
and does not implement message sending, account integration or storage.

- Wide (72rem and above): navigation, message list and continuous reader.
- Medium (48rem to below 72rem): mailbox selector, list and reader.
- Compact (below 48rem): mailbox selector and focused list/detail with Back.
- Native range controls offer bounded pixel widths, real grid-track adjustment,
  keyboard access and explicit reset. Optional vertical separators offer direct
  pointer dragging, Arrow keys (8px), Shift+Arrow (32px), Home/End and Escape
  cancellation. Logical RTL direction is respected; pointer cancellation and
  capture loss restore the original width. The reader retains at least 320 CSS
  pixels at supported multi-pane viewports. Preferred widths remain tab-local
  and recover when space returns.
  Width settings are collapsed disclosures by default, so reading stays primary.
- Per-folder selection and width preferences are tab-local. Focus is restored
  when a control disappears at a breakpoint. Existing GC UI tokens, native
  controls, semantic elements, rounded row actions and content-first primitives
  are reused. A neutral palette identifies this as a generic lab, not an approved
  Mail product identity.
- No network, telemetry, storage, user messages, external resources, dependency
  or Stable API change. CSP disallows connections and form submission.

Open `lab/correspondence-workspace.html` using the existing local Design Lab
server. The browser smoke harness invokes the targeted fixture. The layout
uses viewport breakpoints; embedding, full RTL, screen readers, touch hardware,
real zoom, consumer routing/permissions, actual product data and full visual
acceptance still require separate qualification.

## Optional workspace display modes

A wide-layout sidebar toggle collapses navigation into the existing mailbox
selector without losing the selected mailbox, message or preferred pane widths.
Focus reading is available at all supported widths; it hides collection,
navigation and resize controls, centers a bounded reading measure, and retains
an explicit exit button. Escape exits focus reading; the prior compact
destination and sidebar preference are restored. These preferences are
tab-local and do not enter the published package or persistent user settings.

## Contextual inspector

An optional message-details disclosure follows the current selection, using
only fictional in-memory data. The inspector sits alongside the reader when
the reader itself has at least 42rem of inline space, otherwise it follows the
message in ordinary document flow. This is a nonmodal region, not a dialog or
a fourth viewport-wide pane. The explicit close action and Escape while focus
is inside the inspector return focus to its trigger. The inspector is suspended
in focus reading and compact list views, with its open preference retained.
No source of real message metadata, network request or storage is introduced.

## Density and contextual actions

The collection exposes three explicit tab-local density choices, using shared
spacing tokens and a 44 CSS pixel minimum row target. Reading typography,
message content and navigation geometry are unchanged. Previous/Next follow
the active mailbox without wrapping; boundary buttons remain focusable and
expose aria-disabled, with execution guarded in the handler. A polite status
announces explicit sequential navigation. Actions hide in focus reading.
The inspector and selected-row state update from the same current selection.
No real message changes, persistence or account integration.

## Local command discovery

The correspondence reference consumes the existing GC UI native-dialog
command controller (`src/commands.js`) and command styles, rather than
creating a separate search or action engine. Explicit button and Ctrl/Meta+K
open the palette; native Escape or Close dismiss it. Commands reuse existing
workspace actions, recheck availability at execution and retain appropriate
focus after dismissal. Search is limited to static local action labels and
keywords, not message content, OS indexing or account data. System-wide
search/launching remains GoreeCloud Index's responsibility. No new package
export, persistence, network, permissions or production action is introduced.

## Optional layout profiles

Balanced restores the original 240/320px preferred widths and standard density.
Triage uses 192/384px widths, compact density and an open contextual inspector.
Reading uses a collapsed sidebar, 256px preferred list width and comfortable
density. Personal saves a single explicit in-memory snapshot, including preferred
rather than currently clamped widths. Applying a profile does not alter the
mailbox, selected message, compact destination, theme or focus mode. Manual
changes show Custom when no preset matches. Reset applies Balanced without
discarding the saved personal snapshot. Profile commands are unavailable in
focus reading, and a reload discards the personal snapshot. No persistent
preferences or cross-device sync is introduced.
When a personal snapshot exactly matches a built-in preset, the current layout
label uses the built-in name; the personal snapshot remains available. On
narrow screens the expanded disclosure groups save/reset in a wrapping grid.

## Reusable adaptive pane geometry (deferred lab)

The dependency-free `lab/adaptive-workspace-layout.js` policy separates pane
capacity from DOM state. Consumers supply validated min/default/max bounds,
reader minimum, divider width, requested mode and preferred widths. It returns
the resolved mode, visible tracks, effective widths and maxima, reserved divider
space and remaining reader width without mutating preferences. The current
reference requests a mode from its viewport and explicit display preferences,
then downgrades if its own inline capacity cannot support it: below 792 CSS px
for three panes, below 588 CSS px for two. Restoration uses the original
preferred widths. Selection and focus are still the application's responsibility.

The unit suite exercises two distinct geometry policies (including a hypothetical
document workspace) at every integer capacity 0–1600 with every mode and
min/default/max combination, plus boundary and malformed-input checks. The
correspondence browser suite additionally constrains the container at a fixed
desktop viewport to exercise actual reflow, focus recovery and selection.
This is a lab-only extraction, not a Stable package export, native adapter or
completed consumer integration. Consumer-specific styling, authorization and
accessibility acceptance remain required.

### Cross-engine checkpoint

The 5 Node contract tests cover 115,272 geometry combinations across two
configurations. The same 12-case correspondence regression runs in Chromium,
Firefox and WebKit (36 layout/theme cases), with actual pointer and keyboard
cancellation in each. The portable adapter reuses the existing Playwright lab
runtime and loopback server; the full cross-engine job invokes it when not
filtered to an individual legacy scenario. The local run used installed
Playwright Core 1.65.2, Firefox 159.0 and WebKit 27.2. The hosted runner remains
on its existing pinned runtime and requires independent exact-head evidence.
An initial WebKit run exposed a ResizeObserver notification loop; filtering
inline-size changes and deferring DOM writes to animation frames resolved it.
The repeated three-engine run completed without uncaught page errors in the
portable engines. This is not official Safari, real zoom, physical-device,
screen-reader or independent visual acceptance.
