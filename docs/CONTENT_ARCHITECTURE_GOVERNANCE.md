# Content architecture governance — development guidance

GoreeCloud UI remains the sole design authority. The [layout catalogue](../registry/content-first-layouts.v1.json) and non-waivable VQ-11 remain unchanged. This is source-only guidance, not a new design framework, an approved consumer inventory or acceptance record.

## Product workflow profiles

[Thirty proposed profiles](../registry/content-architecture-profiles.v1.json) select a primary composition for one representative task, secondary layouts for related tasks, and compact continuity guidance. These are proposals based on product purpose and the existing catalogue; every profile is not-audited. Product naming, workflow ownership, actual source, supported devices and approved design references must be reconciled per consumer before adoption. The list is not exhaustive. A profile does not impose one layout on every screen or imply MIPS integration. Retain app-specific approved identity, platform-native controls, accessibility, privacy and authorization.

## Advisory scanner

`lab/content-layout-audit.js` exports `inspectComposition(root, {maxElements})`, for explicit use in an authorized rendered web page. Import it from a trusted local development build and pass a single element root. It returns only aggregate counts, bounded inspected element count, truncation, reviewRequired and acceptance=not-assessed. No DOM text, element IDs, class strings, attribute values, screenshots, storage, network requests or DOM mutation are emitted by the scanner.

Signals: explicit gc-card/card class, nested cards, three or more rounded bordered/elevated sibling groups, boxed navigation, and declared functional surfaces. Declaration with data-gc-functional-surface is an investigation cue, not a waiver or suppression. The scanner visits the ordinary DOM, not shadow roots or frames; it samples current rendered state, cannot infer visual purpose, detect all disguised cards, measure readability, or establish conformance. Some valid layouts will be flagged; some prohibited layouts will not. No findings never equals acceptance. The scanner is advisory, not a release gate.

Review real source-bound whole-workflow renders across states, devices and appearances; document each isolated surface's functional purpose and alternatives. Never use an audit to bypass independent VQ-11/VFS acceptance or to access unauthorized content.

## Evidence — December 10, 2026

Prior composition PR #234 head 8ea49001ed32bd56cef50d84073c688ba2df2124 passed six hosted jobs. Behavioral revision d726510dffaed6e5f9ccf30fa3a50b328ad8fd93 passed both profile contract tests and the 360 existing Atlas layout combinations plus rendered scanner assertions in Chromium, Firefox and WebKit. Synthetic fixture detects four explicit cards, one nested card, one repeated bounded sibling group and one declared functional surface. Clean document specimen has zero explicit cards. Truncated scans remain advisory. No real consumer was scanned or certified. Package exports, runtime, and release gates are unchanged. Hosted exact-head qualification, calibration against varied fixtures and actual authorized consumer renders, boxed navigation coverage, interactive selector and independent visual acceptance remain outstanding.
