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

## Acceptance checklist

- Discoverable settings entry and accessible form labels, errors, focus order, keyboard navigation, screen reader status and native input equivalents.
- Planned actions respond truthfully and never submit. Test that no network or storage side effect occurs on render, draft edit, preview or cancellation.
- Test empty/oversize input, unsafe content, attachment rejection, destination changes, repeat clicks, stale receipts, offline, timeout, ambiguous acceptance and cancellation.
- Verify that only the reviewed data reaches an authorized adapter and that public/private routes never silently interchange.
- Verify that status and receipts are based on trusted adapter evidence, not inferred from button clicks or local UI state.
- Assess all six platform responsibilities, platform-specific accessibility, recovery, source and runtime evidence before claiming functional compliance.

Implementation is pending. First candidate: a bounded local-only draft/preview interaction, with a product-owned adapter contract and synthetic tests before any real submission path. Do not mark a placeholder as functional support or claim deployment based on this document.
