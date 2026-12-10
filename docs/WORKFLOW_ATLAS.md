# Workflow Atlas — experimental content-first reference

Source-only laboratory extension of the [layout contract](CONTENT_FIRST_ADAPTIVE_LAYOUTS.md), not a separate product or runtime dependency. Open `lab/workflow-atlas.html` through the existing local Design Lab server. The page avoids generic cards, reuses existing semantic tokens and native controls, and retains transient in-memory changes across view switches.

## Implemented specimens

| Composition | Local sample behavior |
| --- | --- |
| Document | Editing and live word count |
| List | Completion and filtering |
| Data | Native table, sorting and aria-sort |
| Timeline | Event-type filtering |
| Command | Search, navigation and focus recovery |
| Split workspace | Selection and read-only preview |
| Conversation | Bounded local replies rendered as text, no delivery |
| Calendar | Bounded week navigation, date selection and agenda |
| Monitoring | Illustrative status counts and incident filtering |
| Editorial | Reading-size control and continuous article |

All samples are fictional. No edits are saved to disk or sent to a backend. The CSP prohibits external resource connections and form submissions; replies are appended as text and bounded in length/count. The five unimplemented Atlas specimens are canvas, gallery, immersive, spatial and tool workspace. Existing independent reference labs do not automatically establish Atlas or consumer qualification.

## Verification checkpoint — December 10, 2026

Previous exact PR #233 head c06bb82430ef9ea790b4e11e52934ffcaae5e124 passed all six hosted checks. Revised behavioral source 93bee9afa44b86245d1c5a37a01afa998c2439ed was independently downloaded and tested on the authorized laptop with existing Playwright 1.64.1 and Chromium, Firefox and WebKit binaries. The same regression suite passed 80 combinations per engine: ten layouts, 320/390/900/1440 CSS px, light and dark. 240 total layout combinations, plus interaction, focus, literal-text rendering and retained-state assertions. 20 light screenshots per engine (60 total) generated at 390/1440 CSS px. Representative five new Chromium renders inspected; compact calendar controls were corrected and screenshot recaptured. Calendar revised screenshot SHA-256 dbac56c379f2da3bb394e0bea183fca210203f412b6c7da0f75a2cd5becd5e29. Exact-source screenshots remain local test evidence, not a complete visual audit.

The existing browser smoke harness calls `tests/browser-workflow-atlas.mjs`; the local supplemental cross-engine run used the same assertions. This does not certify Safari, physical devices, real zoom, RTL, screen readers, reduced effects or visual fidelity. VQ-11 and VFS acceptance, product-specific designs, hosted exact-revision qualification, and the remaining five specimens remain open. No consumer migration, native SDK, package change, release or deployment.

The prototype remains stacked on the layout contract in draft PR #233. Preserve independent release gates and the conflicting workspace/media redesign drafts; do not merge or publish ahead of protected review.
