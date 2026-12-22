# Universal Support and Bug Reporting — design contract (proposal)

Status: development proposal, not an implemented component, support service or release qualification. Applies to prospective GC UI web and native consumer patterns; each product retains its own authorized data and service boundaries.

## Interface and ownership

A product settings screen exposes a discoverable Support destination, containing Report a bug, Help and troubleshooting, product documentation, official links and version/build information. Security vulnerability reporting is a separate private route when qualified. Headless service owners provide an equivalent authenticated administrative interface and documented CLI/API workflow.

Reuse existing GC UI tokens, controls, navigation and accessible feedback. The existing availability controller (see [availability feedback](AVAILABILITY_FEEDBACK.md)) handles planned controls; it is not a permission boundary. Reuse the official-link registry if and when its proposed integration is qualified; do not establish a second registry. No claim of registry availability or adoption is made.

## Proposed interaction contract

1. Open a local draft. Required fields are summary and description; reproduction steps, expected behavior and observed behavior are separately labeled. Product/version/platform metadata must be understandable and editable or removable as appropriate.
2. Diagnostics and attachments start unselected. Never read files, clipboard, logs, device identifiers, credentials or environment variables automatically. The host owns any explicitly requested collection, bounds and sanitization. Warn that free text can itself contain sensitive data.
3. Preview the exact proposed payload and named destination. Clearly distinguish private delivery from public issue publication. Public issue publication requires a distinct explicit action; it is never a fallback.
4. A deliberate confirmation hands only the reviewed payload to an authorized product-owned submission adapter. Prevent repeat submissions while pending; no silent retry after an ambiguous outcome. A draft edit or destination change invalidates prior confirmation.
5. Show a success reference only for a verified receipt. On offline, rejected, cancelled, timed-out or uncertain delivery, explain the state truthfully, preserve the user's unsent text when safe, and provide an appropriate recovery action. Cancellation does not promise reversal of an already accepted submission.
6. Local export requires explicit action and a clear sensitivity warning. No background telemetry, default persistent storage, network call or implicit synchronization by a UI primitive.

## Responsibility boundary

GC UI owns presentation and accessible interaction. Product-owned adapters own authorized routing, transport, receipt verification, data handling and application-specific lifecycle. Mesh coordinates qualified integrations; Identity controls access; Open Sync may synchronize explicitly authorized support state; Wardveil governs secure handling; GoreeShield governs consent and minimization. No new endpoint, credential, identity scope, storage policy or third-party dependency is introduced by this proposal.

## Package boundary — 2026-12-22

The support model and view stay in `lab/` and are not shipped in the package: there is no delivery route, and no application uses them yet. A test keeps them out of `src/`. Moving them into the package needs an adopting application, a qualified private route and a fresh source review. A source review on this date found no network, storage, clipboard, log or device access; free text can still contain sensitive information.

The settings reference is one flat list of native disclosures with `lab/application-settings.css`, not cards. Embedded views take `headingLevel` and `showTitle` so the page keeps one heading outline.

## Acceptance checklist

- Discoverable settings entry and accessible form labels, errors, focus order, keyboard navigation, screen reader status and native input equivalents.
- Planned actions respond truthfully and never submit. Test that no network or storage side effect occurs on render, draft edit, preview or cancellation.
- Test empty/oversize input, unsafe content, attachment rejection, destination changes, repeat clicks, stale receipts, offline, timeout, ambiguous acceptance and cancellation.
- Verify that only the reviewed data reaches an authorized adapter and that public/private routes never silently interchange.
- Verify that status and receipts are based on trusted adapter evidence, not inferred from button clicks or local UI state.
- Assess all six platform responsibilities, platform-specific accessibility, recovery, source and runtime evidence before claiming functional compliance.

## First experimental implementation

The internal `lab/support-draft.js` model now implements bounded in-memory fields, required-field validation, immutable local previews, review invalidation on accepted edits, cancellation, and a one-use reviewed-field handoff. `tests/support-draft.test.js` covers 11 focused cases including atomic validation failures, forged and stale previews, and absence of implicit browser storage, clipboard or network access. The reviewed data remains plain text; this model does not sanitize free text or authorize sending it. No recipient, diagnostics, attachment handling, persistence, public package export or submission adapter is implemented yet. The model is an experimental source-level component, not a complete support feature. Full CI and downstream product adoption remain pending.


## Experimental rendered review surface

The internal `createSupportDraftView(document)` in `lab/support-draft.js` constructs a Support section with native labeled fields, visible bounds, a local preview, status announcements, focus management, and two-step draft discard. It uses literal text rendering and existing GC UI classes. The caller must mount outside a form, supply the qualified product placement and official help links, and call `dispose()` on unmount. There is no destination or send action, and no report export or diagnostic access. Local draft disposal clears the view and removes listeners; it is not guaranteed memory erasure. Mock-DOM interaction tests exercise these boundaries; actual browser, assistive-technology, native and consumer qualification are still required. This internal source is not a public package API or completed product-level Settings integration.

## Support-specific browser acceptance — 2026-12-08

The previous revision `e09018e` passed all six general CI jobs; that is not evidence of direct Support-view browser coverage. The new isolated fixture `tests/support-browser.html` forbids connections and form actions with a restrictive CSP. `tests/browser-support-acceptance.mjs` is integrated into the existing Chromium smoke gate and exercises synthetic review/discard transitions, literal text rendering, focus, accessible names, hidden confirmation, viewport reflow, and unchanged browser storage and navigation across 1440 px light, 390 px dark and 320 px forced-colors scenarios. A focused local attempt using the existing installed Chromium binary stopped at a CDP Page.navigate timeout before assertions; feature-specific browser qualification remains pending hosted CI. No live recipient or native/screen-reader acceptance is claimed.

Official links remain a separate experimental source projection in PR #224. Do not infer pending URLs or duplicate the registry; Support Center link activation requires qualified destinations and a reviewed integration.

## Offline Support Center help — 2026-12-08

The existing Support view includes four native disclosure topics for safe troubleshooting, uncertain service operations, privacy-preserving bug reports, and private vulnerability reporting. These static resources work offline, do not read host state, do not invoke commands, and do not activate external destinations. Product-specific version information, documentation and official links are explicitly identified as host-supplied and unconfigured; this is not a replacement official-links registry. Product integration and secure report delivery remain unimplemented. Hosted Chromium job 147547541033 on revision `6f1a98f` passed all three dedicated Support scenarios before this change; the expanded view requires its own qualification.

## Optional structured troubleshooting context — 2026-12-08

The local view now allows users to select connection state, operation outcome and frequency from bounded enumerations. All choices default to Not included. Only selected observations appear in the local preview; changing a choice invalidates the review, and discard or disposal clears the selections. The internal `reviewSupportContext` validator rejects arbitrary values, unrecognized keys and accessor properties. These are user-described observations, not measured system diagnostics, redaction proof or permission to collect logs. Actual host-supplied diagnostic collection, attachments, export, recipient selection and delivery remain unimplemented. No host probe, identity, persistence or network behavior is introduced. The previous offline-help revision `c601a7b` passed hosted Chromium smoke, three Node.js source checks and cross-node reproducibility; cross-engine lab was still pending at inspection. This new revision requires its own browser and release qualification.

## Local support report envelope v1 — 2026-12-08

The internal draft model now binds report fields and optional user-described troubleshooting context into one deeply frozen versioned review object: `{schemaVersion:1, kind:"bug-report", destination:null, fields, context}`. All five bounded text fields are present; context contains only selected enumerated observations. No recipient, product identity, timestamp, device identifier, attachment, credential, authorization or receipt is inferred. `updateContext` replaces the context atomically and invalidates the whole prior review, just as a text edit does. `takeReviewedReport` returns the exact current envelope once, rather than a fields-only object; this is a deliberately revised experimental internal contract, not a public package API. The view renders context from that same envelope. `validateSupportReportEnvelope` rejects unknown versions, additional properties, non-null routing and malformed fields, producing a canonical immutable copy; structural validation of a serialized object does not recreate review identity or authorize delivery. Free-text sanitization and production routing remain outside this model. Previous revision `1d21434` passed all six CI jobs (workflow 48088079367); the new envelope requires its own qualification.
