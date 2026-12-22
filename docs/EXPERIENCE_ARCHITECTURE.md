# Purpose-first experience architecture (GCXA)

Status: implementation candidate, December 20, 2026. This extends the founder's existing mandatory content-first direction, not a competing design language or a release claim.

Each consumer must identify its dominant user workflow and choose a purpose-first composition. The [family registry](../registry/experience-families.v1.json) defines 32 starting points; these are patterns, not a live application inventory. New families and hybrids are allowed when justified by real workflows. Do not infer a user's color preferences from family membership.

## Mandatory design rules

- Share semantic tokens, accessible primitives, glyph semantics, material roles, platform conventions and safety behavior; do not mandate a shared page shell.
- Distinguish applications by primary surface, navigation topology, action placement, information density, typography, motion and independently chosen identity. Color alone does not establish distinction. Any hue remains permitted subject to rendered contrast.
- No generic card-first layouts, nested decorative panels or indiscriminate glass. A functional discrete content surface or modal may be justified.
- Preserve DOM reading order, keyboard access, focus visibility, accessible names, safe areas, text scaling, responsive reflow, reduced motion and forced colors. Never convey state solely by color.
- Chat-first separates AI turn streaming, cancellation, provenance and tool consent from human messaging delivery, presence and group membership. Photo-first prioritizes the actual media and its accessible alternatives, rather than a dashboard.
- A family may share components with others, but must not merely recolor another app. For each consumer, document the main task, distinct topology and behavior, platform-specific compact/expanded layouts and representative workflow evidence.
- Review actual screens and workflows at supported sizes and appearances under existing visual, security and release gates. Cross-app comparison must verify substantive layout and interaction differences. Registry checks do not establish visual or native acceptance.

## Implementation sequence

1. Web lab: chat-first, message-first, photo-first prototypes. Local fixtures only; no live AI, communications or photo service.
2. Add workflow-specific reusable patterns with accessible state machines and platform parity.
3. Expand to document, finance, calendar, task and file families; add remaining families incrementally.
4. Adopt in verified active consumers only after source-linked visual, functional and accessibility review.

Open [experience lab](../lab/experiences.html) through a local static server rooted at the repository. These demonstrations intentionally avoid the shared application shell. They are not production clients.


## Studio refinement (December 20, 2026)

The lab now uses independent full-screen routes with scoped custom accent examples (plum AI, teal messaging, amber dark gallery). These are illustrative, not mandatory or reserved hues. Each workspace has a different topology and workflow: a long-form prompt composer with isolated thread drafts; a searchable human conversation directory with per-conversation unsent text; and a media grid with album filters, density, local favorites and collection-aware modal navigation. No state persists beyond the page and no real service is connected.

Run the Chromium integration test with `npm run browser:experience` (Node 22 or later, Chromium installed). It serves this checkout on loopback; set GCXA_URL to test another local server. The hosted browser-smoke job runs it on every change. Set GCXA_OUTPUT to a local evidence directory to capture screenshots. The test exercises routes, draft isolation, messaging search and preview, gallery filtering, favorite toggling, viewer navigation, density and overflow at 320px, 390px and 1280px. This does not replace keyboard, screen-reader, real-device, alternate appearance, contrast and independent visual qualification.

## Stabilization

Compact chat history is expandable; selection returns focus to its disclosure. A measured Studio header and independently scrollable conversations keep both composers reachable at normal mobile sizes, while short viewports retain document scrolling. Browser checks assert composer bounds and disclosure state. The Studio overview contract explicitly includes the three supported reference destinations rather than assuming an obsolete two-link count. Visual/device acceptance remains separate.

## Long conversations (December 22, 2026)

Screenshot review and a 30-item probe found that at tablet and desktop widths the composer and newest item left the viewport as a conversation grew; only phone widths bounded the panes. Panes are now bounded at every width when the viewport is at least 36rem tall, and each list scrolls in its own region. Shorter viewports scroll the document and bring the composer back into view after posting. The browser test covers six viewport sizes for both prototypes. This is Chromium evidence only; screen-reader and physical-device acceptance remain open.
