# Universal Support and Bug Reporting — design contract (proposal)

Status: development proposal, not an implemented component, support service or release qualification. Applies to prospective GC UI web and native consumer patterns; each product retains its own authorized data and service boundaries.

## Interface and ownership

A product settings screen exposes a discoverable Support destination, containing Report a bug, Help and troubleshooting, product documentation, official links and version/build information. Security vulnerability reporting is a separate private route when qualified. Headless service owners provide an equivalent authenticated administrative interface and documented CLI/API workflow.

Reuse existing GC UI tokens, controls, navigation and accessible feedback. The existing availability controller (see [availability feedback](AVAILABILITY_FEEDBACK.md)) handles planned controls; it is not a permission boundary. Reuse the official-link registry if and when its proposed integration is qualified; do not establish a second registry. No claim of registry availability or adoption is made.

## Proposed interaction contract

1. Open a local draft. Only the description is required; a summary, reproduction steps, expected behavior and observed behavior are separately labeled when a screen offers them. Product/version/platform metadata must be understandable and editable or removable as appropriate.
2. Diagnostics and attachments start unselected. Never read files, clipboard, logs, device identifiers, credentials or environment variables automatically. The host owns any explicitly requested collection, bounds and sanitization. Warn that free text can itself contain sensitive data.
3. Preview the exact proposed payload and named destination. Clearly distinguish private delivery from public issue publication. Public issue publication requires a distinct explicit action; it is never a fallback.
4. A deliberate confirmation hands only the reviewed payload to an authorized product-owned submission adapter. Prevent repeat submissions while pending. After an ambiguous outcome, first ask the destination for the request number; send the same bytes again only if it answers that they never arrived. A draft edit or destination change invalidates prior confirmation.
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

## Report format, version 3

Agreed with [GoreeCloud Support](https://github.com/GoreeCloud/support) on December 26, 2026. It replaces versions 1 and 2, which no application ever used. It is a format and a tested model, not a finished feature: no application uses it yet and nothing here sends anything.

| File | For |
| --- | --- |
| [`report.mjs`](../lab/support/report.mjs) | Browsers, Node.js and Qt Quick, from one source |
| [`SupportReport.kt`](../lab/support/android/SupportReport.kt) | Android |
| [`examples.json`](../lab/support/examples.json) | 11 right and 58 wrong reports, and 14 receipts. Every platform and the server have to agree on each one |

A report has these entries, always all of them and in this order:

| Entry | Holds |
| --- | --- |
| `schemaVersion` | `3` |
| `kind` | `bug-report`, `help-request`, `feature-request`, `feedback` or `security-report` |
| `product` | The app it is about, such as `drive`, or `null` |
| `fields` | `description`, and what else was filled in. A bug may have `summary`, `reproduction`, `expected` and `observed`; an idea may have `benefit`, "why it would help you"; a security report may have `reproduction`. Empty ones are left out |
| `context` | Answers that the person chose: `connection`, `outcome` and `recurrence`. Only for a bug |
| `device` | `appVersion` and `system`, such as "Android 17", or `null`. Nothing that identifies the device |
| `steps` | Up to 40 names of actions from a fixed list in the app. Only for a bug. Typed text can't look like one |
| `evidence` | Up to four pictures (PNG, JPEG, WebP) and one log in plain text. Each has its kind, type, size and SHA-256, and may have a description. No file name |

- **Everything optional starts empty.** An item appears only after the person turned it on. A picture is described only after its hidden parts are painted over, so its checksum belongs to what was shown.
- **The bytes are part of the contract.** `encodeReport` gives the exact JSON text. The receipt names its SHA-256, and because the text names the checksum of each file, that one number covers everything. A server refuses a report whose bytes differ from its own encoding of it, and gives a receipt only when every file has arrived too.
- **A report is at most 65,536 bytes.** Lengths of fields are counted in characters.
- **No destination is inside.** It stands beside the report in the review, and names the kinds that it accepts. A private security report goes only to one that names `security-report`.

### Sending, and the unclear result

[`private-support-delivery.js`](../lab/private-support-delivery.js) shows the order for all platforms. The product supplies the sign-in, checksum, transport and storage.

| State | What happened | What may follow |
| --- | --- | --- |
| `review` | The person sees the exact report and destination | Confirm or cancel |
| `denied`, `stale`, `not-kept` | Nothing was sent: no permission, edited meanwhile, or the request could not be kept | A new review |
| `pending` | On its way | Wait |
| `accepted` | A receipt for this request, destination and checksum was verified | Done |
| `uncertain` | The connection broke. It may have arrived | `check` only |
| `not-stored` | The destination said by name that this request never arrived | `resend`: the same number and the same bytes |

- The request number is a random UUID. It is kept before the first byte leaves, so that it survives a crash. After a restart the state is `uncertain`.
- `resend` needs no new confirmation, because neither the report nor the destination can have changed. The sign-in is checked again.
- An error page, silence or an answer about something else never counts as "never arrived".

A receipt is `{requestId, destinationId, status: "accepted", reference, sha256, receivedAt}`, with the ticket number in `reference` and the time in UTC. The answer for a request that never arrived is `{requestId, destinationId, status: "unknown"}`.

## First experimental implementation

The internal `lab/support-draft.js` model implements bounded in-memory fields, required-field validation, immutable local previews, review invalidation on accepted edits, cancellation, and a one-use reviewed-field handoff. `tests/support-draft.test.js` covers 11 focused cases including atomic validation failures, forged and stale previews, and absence of implicit browser storage, clipboard or network access. The reviewed data remains plain text; this model does not sanitize free text or authorize sending it. It can describe details and files that the host adds, but does not collect or read any. No recipient, persistence, public package export or submission adapter is implemented yet. The model is an experimental source-level component, not a complete support feature. Full CI and downstream product adoption remain pending.


## Experimental rendered review surface

The internal `createSupportDraftView(document)` in `lab/support-draft.js` constructs a Support section with native labeled fields, visible bounds, a local preview, status announcements, focus management, and two-step draft discard. It uses literal text rendering and existing GC UI classes. The caller must mount outside a form, supply the qualified product placement and official help links, and call `dispose()` on unmount. There is no destination or send action, and no report export or diagnostic access. Local draft disposal clears the view and removes listeners; it is not guaranteed memory erasure. Mock-DOM interaction tests exercise these boundaries; actual browser, assistive-technology, native and consumer qualification are still required. This internal source is not a public package API or completed product-level Settings integration.

## Support-specific browser acceptance — 2026-12-08

The previous revision `e09018e` passed all six general CI jobs; that is not evidence of direct Support-view browser coverage. The new isolated fixture `tests/support-browser.html` forbids connections and form actions with a restrictive CSP. `tests/browser-support-acceptance.mjs` is integrated into the existing Chromium smoke gate and exercises synthetic review/discard transitions, literal text rendering, focus, accessible names, hidden confirmation, viewport reflow, and unchanged browser storage and navigation across 1440 px light, 390 px dark and 320 px forced-colors scenarios. A focused local attempt using the existing installed Chromium binary stopped at a CDP Page.navigate timeout before assertions; feature-specific browser qualification remains pending hosted CI. No live recipient or native/screen-reader acceptance is claimed.

Official links remain a separate experimental source projection in PR #224. Do not infer pending URLs or duplicate the registry; Support Center link activation requires qualified destinations and a reviewed integration.

## Offline Support Center help — 2026-12-08

The existing Support view includes four native disclosure topics for safe troubleshooting, uncertain service operations, privacy-preserving bug reports, and private vulnerability reporting. These static resources work offline, do not read host state, do not invoke commands, and do not activate external destinations. Product-specific version information, documentation and official links are explicitly identified as host-supplied and unconfigured; this is not a replacement official-links registry. Product integration and secure report delivery remain unimplemented. Hosted Chromium job 147547541033 on revision `6f1a98f` passed all three dedicated Support scenarios before this change; the expanded view requires its own qualification.

## Optional structured troubleshooting context — 2026-12-08

The local view now allows users to select connection state, operation outcome and frequency from bounded enumerations. All choices default to Not included. Only selected observations appear in the local preview; changing a choice invalidates the review, and discard or disposal clears the selections. The internal `reviewSupportContext` validator rejects arbitrary values, unrecognized keys and accessor properties, and the report holds codes such as `offline` instead of words in one language. These are user-described observations, not measured system diagnostics, redaction proof or permission to collect logs. Actual host-supplied diagnostic collection, attachments, export, recipient selection and delivery remain unimplemented. No host probe, identity, persistence or network behavior is introduced. The previous offline-help revision `c601a7b` passed hosted Chromium smoke, three Node.js source checks and cross-node reproducibility; cross-engine lab was still pending at inspection. This new revision requires its own browser and release qualification.
