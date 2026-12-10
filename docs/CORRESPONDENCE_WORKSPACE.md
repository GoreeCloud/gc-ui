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
