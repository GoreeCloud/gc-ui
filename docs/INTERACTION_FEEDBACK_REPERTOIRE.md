# Mandatory interaction and feedback repertoire

Founder directive, December 11, 2026. GoreeCloud applications and services must provide a purpose-specific repertoire of scrolling, notifications, pop-ups, badges, indicators, alerts, progress and loading patterns. This extends, rather than replaces, the existing semantic feedback and component diversity rules. Not every screen must use every variant. Select the least intrusive effective pattern.

| Family | Required repertoire | Selection rule |
| --- | --- | --- |
| Scrollbars | System default, compact native, reserved-gutter native, horizontal, bidirectional, long-content position/section navigation | Preserve platform input, scrollbar visibility preferences, native keyboard and touch scrolling; never hide a functional scrollbar or emulate dragging unnecessarily. |
| Notifications | In-app toast, action/undo snackbar, persistent inbox item, grouped notification, OS notification | Nonurgent status is polite, critical events persist; privacy and delivery belong to the product; OS notifications require permission and real delivery. |
| Pop-ups | Anchored popover, tooltip, context menu, modal confirmation, drawer, mobile sheet | Use a native semantic control; Escape, focus return and visible alternate access; reserve modal interruption for decisions requiring it. |
| Badges | Icon, achievement, profile, status, role, verification, count/dot, recognition | Reuse existing badge families and provenance requirements; do not infer trust or expose sensitive counts. |
| Indicators | Presence, health, sync, unread, connection, recording, activity, selection and freshness | Show textual meaning; never signal success, recording or connectivity without real source evidence. |
| Alerts | Inline validation, contextual notice, persistent warning banner, critical alert, destructive confirmation | Reserve assertive announcements for urgent events; give meaningful recovery actions, not fake buttons. |
| Progress | Linear measured, compact measured, indeterminate, circular measured, multi-stage, transfer queue | Use actual measured work and verified milestones, no invented percentages or unconfirmed success. |
| Loading | Skeleton, inline spinner, full-view busy state, streaming, background sync | Preserve surrounding content where practical, support cancel/retry when real, end loading on terminal state. |
| Adjacent feedback | Empty, offline, stale, permission denied, timeout, cancelled, undo and completion | Provide honest state and an actionable path when available. |

## Design and accessibility requirements

- Rounded, restrained, non-card-first layout; compact controls, meaningful hierarchy, accurate glyphs, app-specific accents and semantic status colors.
- Native scrolling and focus, logical directions, zoom/reflow, touch access, readable contrast, forced colors, reduced motion and reduced transparency. Do not remove platform scroll controls or focus outlines. Honor system scroll behavior; compact scrollbars are opt-in only for supplementary regions.
- Notifications must not steal focus, conceal essential content, leak private data or duplicate announcements. Timed notices must not be the only place to recover important information. A persistent notice is required for important action or failure.
- Status and progress reflect real product state. Distinguish queued, active, paused, failed and confirmed completion. No automatic fake progress, fabricated success, or unending skeleton after failure.
- Reuse the existing feedback, menu, dialog and notification APIs. Keep source previews, package release, native adapters, deployment and consumer acceptance distinct.
- Each consumer records chosen variants, real data source, privacy, priority, lifecycle, accessibility and evidence. Visual acceptance requires actual screenshots in representative modes and device/assistive-technology testing.

## Initial development preview

The standalone lab at `lab/interaction-feedback.html` demonstrates native default/compact/reserved-gutter scrolling and horizontal scrolling, persistent notification and local toast, native popover and modal, existing semantic badges and indicators, inline alert and warning banner, measured linear/compact progress, indeterminate progress, skeleton and a new inline busy indicator. Measured progress is the count of selected sample review tasks; the busy examples are explicitly labeled static specimens. No real delivery, persistence, backend or OS integration. CSS is isolated to the source preview; no public export, dependency or release identity changes. Additional notification/undo lifecycle, circular and staged progress, tooltip/drawer/sheet, native adapters and consumer adoption remain unqualified.

## Local evidence — December 11, 2026

The existing full source/contract suite passed 351/351 and all three targeted Chromium cases passed (1440px light, 390px dark/reduced motion, 320px forced colors/reduced motion). Keyboard scrolling, measured progress, native confirmation/reset and focus return, popover Escape dismissal, toast dismissal, reduced-motion spinner and page-width checks passed. The first dialog test needed to wait for the native asynchronous close event. Visual inspection of the initial three full-page captures identified invisible forced-color progress and skeleton tracks; preview-only system-color outlines corrected the issue, and the revised three captures were inspected. Native overlay scrollbar visibility follows the browser/system. Indeterminate forced-color visual treatment is a static outlined track with text; further active-state visual testing and real assistive-technology/device review remain pending. The source lab is a functional specimen, not a polished production app or a Stable API.

Reproduce from the repository root with an existing Playwright installation: `GC_PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/browser-interaction-feedback.mjs`. Optionally set `GC_FEEDBACK_SCREENSHOT_DIR` to an existing output directory. No new package dependency is required.

## Advanced lifecycle increment — December 11, 2026

The preceding commit 519765b passed all six hosted CI jobs (run 48740136389). This source-only increment adds a grouped notification inbox with scoped unread count, read/archive and single-level undo retaining read state; a responsive native modal that becomes a bottom sheet on narrow screens; circular and staged progress derived from actual review selections; and real local fetch loading with abort, missing-resource failure, retry and stale-result suppression. No new dependency, package API, persistent account state or external notification delivery. The loading cancellation test intercepts a request to hold it in flight; the shipped preview does not insert artificial delays. The ring is decorative alongside native accessible progress and stage text. No new trust claims.

Local source/contract suite passed 354/354, including three lifecycle model tests; all three expanded Chromium scenarios passed twice. Twelve full-page/modal captures were visually inspected across 1440px light, 390px dark and 320px forced colors. The initial review identified native green progress inconsistent with the accent ring and weak inbox hierarchy; corrected both and rechecked. Broader browser/assistive-technology and physical-device acceptance, production visual refinement, native and consumer integration, and exact-head hosted CI remain pending. Undo intentionally restores only the most recent archived local notice.

## Stream, position and activity center increment — December 11, 2026

The preceding d941f2d passed all six hosted CI jobs. The source preview now includes a native anchored activity popover sharing the inbox state, document section jumps and a measured scroll-position meter (not a reading-completion claim), and a sequential two-resource text stream with actual decoded response-byte counts and resource-completion progress. The stream reader validates UTF-8, bounds each resource to 64 KiB, handles multibyte chunk boundaries, cancels in-flight reads, suppresses stale results and distinguishes failed/cancelled/queued/read states. No external destinations, disk download, network-speed estimate, byte-total percentage, backend delivery or package API added.

Local source/contract suite passed 358/358; the expanded three Chromium viewport scenarios passed twice after correcting a scroll-event dismissal race in the activity center. Eighteen full-page/popover/modal captures were inspected across desktop light, phone dark and forced colors, including the revised stream copy without duplicate headings. Tests exercise section jumps, popover bounds, Escape, inbox focus, transfer cancellation, missing second resource, retry, and stale-response suppression. The preview is not a production download manager or native notification service; physical devices, assistive technology, translated RTL, additional engine coverage for the new preview and independent product visual acceptance remain open. Hosted exact-head CI required before merge.
