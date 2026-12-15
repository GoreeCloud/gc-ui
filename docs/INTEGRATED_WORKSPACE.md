# Atlas — integrated component workspace reference

Atlas is a fictional local document workspace, not a new GoreeCloud product or a service deployment. It demonstrates the component-diversity and navigation-family requirements in a coherent task-oriented interface.

- A single floating primary navigation surface with native hrefs and route-aware current state, same-document navigation and browser history.
- Flat document list and adjoining desktop inspector; a dedicated collection or detail destination on compact screens. No generic dashboard card grid.
- Pill search, IME-aware filtering, compact/comfortable floating view toolbar using the existing toggle controller, state-aware action menu, and local note composer.
- Document selection, archive/restore, undo of the last archive change, note/draft state retained across in-page routes, keyboard action activation, and focus returned to a reachable target after destructive state change.
- Lagoon accent in this reference; the independent Ember component laboratory remains distinct. No new dependency or Stable public export.

All sample records are synthetic, held in page memory. Reload or opening a new tab resets them. Appearance changes are applied in the current document and preserve notes, unsaved drafts, and archive state. No file service, upload, backend, account, persistent storage, actual product migration or production authorization is provided. The archive operation is reversible only within the current page. The reference is deliberately modest in scope and is not final consumer visual acceptance.

## Qualification record — December 11, 2026

Combined the green navigation source (PR #246, 6eb2133) and component source (PR #247, 9fa4ad5) on a separate integration branch; resolved six overlapping source/evidence conflicts without dropping either evidence family. Both parent branches independently passed six hosted CI jobs. The combined local targeted Chromium matrix passed 32 navigation, 24 component and four workspace scenarios, and generated 99 required new-family frames. The shell reported browser exit 0; the remote process wrapper reported inconsistent exit 1. Re-ran the four workspace cases after refinements; shell again reported 0. The source/contract suite passed 354 tests. Reviewed seven workspace frames, including revised mobile selected states showing the complete note, reduced header spacing, clearer search placeholder, and synthetic RTL/200% root-font-size. Verified in-page route state, note retention, archive visibility, undo and browser history. Evidence tests require all 32 navigation, 60 component and seven workspace frames; the previous gates remain intact. Hosted combined CI, actual browser zoom, translated UI, independent device and visual acceptance, native integration and downstream adoption remain unverified.

### Integration stabilization — December 11, 2026

Hosted run 48728334968 for 2665dd7 completed browser interactions and installed-package checks, but the screenshot recorder rejected an inventory over its historical 200-image maximum. The error misleadingly described a coverage-floor failure. The bound is now 320 images, with distinct count/floor errors, 16 MiB maximum per PNG and 256 MiB aggregate bytes enforced both at producer and verifier, including pre-read checks. Required filenames, dimensions, minimum coverage, hashes, source binding and independent verification remain mandatory. A 216-image synthetic archive passes the independent verifier; 321 entries, an oversized image, wrong reference dimensions, and over-budget aggregate metadata fail closed. This is a deliberately bounded capacity adjustment, not an accepted Stable evidence result.

The Atlas mobile inspector now focuses the selected document heading and provides a visible Back to results action returning focus to the selected document. The desktop split view remains unchanged. Empty search results have a meaningful explanation. The appearance control changes theme in the current page, retaining saved and unsaved notes and archive state without storage, and updates route links and history. Additional tests cover real arrow-key density switching in LTR/RTL, mobile focus transfer, saved and unsaved state during theme changes, archive/undo/restore round trip and backward/forward history. The four updated workspace scenarios passed locally via the CDP keyboard path; the shell printed BROWSER_EXIT=0 while the remote wrapper again inconsistently reported exit 1. Nine revised workspace screenshots were inspected, including the new empty and RTL selected states. The combined family evidence requirement is now 101 frames (32 navigation, 60 components, nine workspace), in addition to existing baseline evidence. No public package export, external data, persistence or runtime dependency change. All three draft PRs remain open until combined hosted verification; use #248 as the integrated candidate rather than merging its parent drafts independently. Independent acceptance, native adapters, physical testing and consumer adoption remain outstanding.

### Consumer package boundary — December 11, 2026

Combined commit 04797f3 passed all six hosted jobs in run 48729254684, including screenshot integrity and cross-Node package reproducibility. The integration candidate adds three opt-in deferred preview package paths for the two family stylesheets and typed local attachment selection. The installed-package browser fixture now checks actual layout styles and a local File selection/removal workflow from an offline tarball. The existing foundation entry, exact package version and mandatory release gates are unchanged. No publication or Stable designation.

### Adaptive pane controller — December 11, 2026

The deferred reference controller in `lab/adaptive-pane.js` accepts distinct
primary/detail elements, a Back control, a focusable heading, a dynamic
return-target callback and explicit primary fallback and a MediaQueryList. It owns only visibility and focus;
selection, search, document drafts, archive/undo and browser history remain
owned by the consumer. `setAvailable`, `showPrimary`, `showDetail` and
`destroy` provide the local lifecycle. In compact mode only one pane is
visible; the hidden pane is excluded from normal keyboard navigation and
accessibility exposure. Wide mode retains both. Resize follows the focused
pane, and focus on the hidden Back control recovers to the detail heading.
Escape dismisses the current compact detail only after a nested popover is
closed; modified and composing events are ignored. A pre-hide hook closes
transient detail UI. Archive/restore returns to the library and Undo; history
changes from a pane recover to the search field rather than a removed row.

The existing Chromium workspace matrix and nine required evidence filenames
remain intact. Added reciprocal 760/761 CSS px resize, actual Enter and Escape,
mutually exclusive pane visibility, nested action-menu dismissal, undo and
history focus assertions. The opt-in `node tests/browser-workspace-portable.mjs`
uses the same workspace test with inspected absolute GC_PLAYWRIGHT_CORE_MODULE,
GC_FIREFOX_BIN and GC_WEBKIT_BIN paths, a loopback GET-only server and external
request blocking; additional local captures go to qa/workspace-portable, not
the mandatory Chromium evidence inventory. The script installs nothing.
Chromium, Firefox 159.0 and WebKit 27.2 passed four workspace scenarios each
plus breakpoint/keyboard/history tests. A WebKit programmatic scroll/popover
race in the test was corrected by settling scroll and asserting menu focus
before keyboard activation. The normal npm test lifecycle passed all 354
source tests; direct invocation without pretest generation lacked generated
platform resources, so the supported lifecycle was rerun. Nine Chromium
workspace renders inspected, with all eighteen additional Firefox/WebKit
frames reviewed in contact sheets. No new dependency, public export, package
release, real data, consumer migration or production deployment. Forced-color
emulation is not physical-device acceptance; RTL and 200% root-font stress
are not translated UI or native zoom. Independent visual/AT/native acceptance
and full hosted exact-head qualification remain separate.

### Cross-engine and repository consolidation — December 11, 2026

Package integration commit 42847c0 passed all six hosted checks (run 48729897746). Added required Atlas workflows in the existing Linux Firefox/WebKit job; the previous original lab checks are retained. Local eight new cases and eight original cases passed, with revised search alignment and eight workspace screenshots inspected. The consolidated branch contains both earlier PR heads as ancestors; #248 is the canonical integration review, while #246 and #247 can be closed as superseded without deleting their branches or evidence. GitHub CLI readback confirms main is protected with strict five required checks, PR enforcement, enforced administrators and disabled force pushes/deletion. Cross-engine-lab is not one of those five mandatory branch contexts. The separate release-controls script lacked authentication and a negative merge test remains unverified; no policy settings changed. Stable publication remains blocked and the consolidated branch remains draft pending new hosted CI and acceptance.

Concurrent remote commit 6ba16fa arrived during this increment. Preserved its adaptive pane and portable checks through a normal merge, resolving only the overlapping documentation and adapting the cross-engine assertions to hidden-pane semantics. Reconciled source passed 356/356 source tests and all sixteen Linux cross-engine scenarios with exit 0; eight revised Atlas frames reviewed. Local precommit results remain development evidence, not new hosted acceptance.

### Adaptive pane lifecycle hardening — December 11, 2026

The lab-only controller now validates connected same-document HTML elements,
callback types and the media-query contract. A pane has one owner; duplicate
initialization is rejected. The consumer supplies a return-target function
and a reachable primary fallback rather than performing focus itself. The
controller rejects detached, foreign, hidden or inert return targets and
verifies actual focus before accepting a target. Explicit return invokes the
callback once. Initialization failure restores original hidden attributes and
releases ownership. Destroy is idempotent, removes listeners, restores
original visibility, and permits remounting. The consumer must provide valid
focusable heading/fallback elements and nonthrowing callbacks during normal
operation; nested controller ownership is not qualified.

The shared browser lifecycle fixture checks duplicate ownership, unavailable
selection, exactly-once return, detached/foreign targets, resize preservation,
selection invalidation, modified Escape, cleanup, remount and failed-init
rollback. The existing four Atlas scenarios and this lifecycle fixture passed
in Chromium, Firefox and WebKit using the local portable harness. Existing
mandatory hosted evidence remains unchanged. No new public API, dependency,
package release, consumer migration or production change.

### Adaptive lifecycle and release identity — December 11, 2026

The integrated baseline ff81123 passed all six hosted jobs (run 48731126002). The reference pane controller now rejects simultaneous ownership of the same pane, validates same-document elements and media lifecycle, rolls back partial initialization after a throwing hook, and reliably releases listeners and original visibility on teardown even if a consumer hook throws. Three dedicated source tests cover exclusive ownership, breakpoint focus, unavailable detail, idempotent disposal, nested overlays, modified/composing Escape and error cleanup. Portable local captures are ignored rather than mixed into release evidence. No public export or runtime dependency change.

GitHub's existing v1.1.0 Stable release was published 2026-12-04T17:02:31Z at 62ba36999a7adde2636e69a6492d129012029a38. It contains a tarball and SHA256/SHA512 receipts and is an ancestor of main. This development checkout retains the historical 1.1.0 package string for existing exact-version test contracts; its newer source and exports are NOT the published v1.1.0 artifact. Never replace that tag or release asset. Before any public distribution of these additions, establish a distinct next-version candidate and rerun all applicable gates against its exact source and artifact. The previous wording about an unpublished 1.1.0 referred to this development checkout, not the already existing release. No published release or version tag was changed.

The cross-engine-lab check is now required on protected main, pinned to the verified GitHub Actions app and preserving all five earlier contexts and other protection settings. Authenticated release-controls readback has zero configuration blockers; the actual negative merge test remains outstanding. No release acceptance or publication is implied.

Local quality suite passed 359/359. The complete portable workspace matrix passed four Firefox and four WebKit viewport scenarios plus reciprocal breakpoint and nested-menu keyboard tests, with exit 0, zero page errors and zero blocked requests. All eighteen local reference screenshots reviewed; enlarged RTL still requires vertical scrolling and synthetic English text is not translation acceptance. Latest hosted exact-head result remains separate.

Concurrent commit 2822e29 independently introduced a more complete same-document adaptive pane owner, including a validated returnTarget/fallback and browser-level lifecycle fixture. Preserved that implementation during ordinary merge, adapted the three dedicated source tests to its interface, and retained all release-control improvements. Reconciled 359 source tests and both complete portable browser matrices (eight viewport cases plus lifecycle/resize/keyboard checks) passed with exit 0. No force push or release tag changes.

Additional lifecycle regression coverage verifies hidden, inert and disabled
return-target fallback, exact hidden-attribute restoration, and ownership
release even when the teardown hook throws.

### Distinct development identity — December 11, 2026

The synchronized dc0c2c4 baseline passed all six hosted checks. Advanced the local package and release-plan version to 1.2.0-dev.1, a development preview, not an RC or Stable release. The proposed next minor scope is additive web component diversity and adaptive workspace; native adapters remain separate future qualification. Preserved the original historical 1.0/1.1 verifier paths and records, and recorded published v1.1.0 as the rollback baseline. New development gate inventory retains all eight mandatory gates, with unconditional publication denial for unsupported/prerelease version identities even if a complete synthetic external approval is provided. A future exact 1.2.0 Stable verifier requires explicit scope review; merely editing the version cannot enable publication. No tag, release asset, published package, foundation export, runtime dependency or native support claim was changed. Updated README and changelog to distinguish development source from the published artifact.

The targeted release tests passed 17/17. Initial full quality run exposed one remaining historical version assertion in the publish-guard test; updated it to require the current package version and explicit development publication denial. Final full quality run passed 360/360. Offline installation verified 34 public specifiers, 55 packed files and SHA512 integrity; strict release verification exited nonzero with the development publication lock, all eight open gates and missing independent VFS evidence. The actual published artifact and tags are unchanged. New hosted checks must qualify the distinct version before integration.

### Maintenance lane and immutable publication identities — December 11, 2026

The concurrent 1.2.0-dev.1 package identity is preserved. The deferred 1.1.1
maintenance backlog (#202) has a separate planning-only record in the release
plan with all eight gates open and the exact published v1.1.0 baseline pinned.
It is not a version bump, release branch, qualification or permission to publish.
Use `npm run release:status -- --target 1.1.1` for its blocked status;
`--target 1.2.0` reports the distinct minor target. The operational release
command rejects both already-published identities even if historical metadata
would otherwise validate; the pure historical evaluator is retained for
regression tests. Published baseline inventory is checked against pinned tags
and source commits. The local guard cannot prevent deliberately bypassing npm
lifecycle scripts or direct GitHub release administration. Independent review,
protected-main enforcement and exact-version qualification remain mandatory.

### Reusable adaptive pane package boundary — December 11, 2026

The ef1f272 development-version baseline passed all six hosted checks (run 48732812340). Moved the existing controller into src/adaptive-pane.js without changing its behavior, with a compatibility re-export for the old lab path. Added a typed direct deferred preview export, registered it in the source security inventory without closing the review gate, and pointed Atlas and lifecycle tests at the canonical implementation. No root/foundation export, version or dependency change. The installed offline package fixture now tests actual controller initialization, availability, focus, reciprocal compact/wide state, return, teardown and remount. Local Chromium installed-tarball fixture passed; the extra unpinned Firefox package launch failed because its matching binary was absent. The pinned portable source harness independently passed all eight Firefox/WebKit viewport scenarios and lifecycle/breakpoint checks with exit 0, no page errors or blocked requests. Reviewed all eighteen regenerated Atlas frames and the functional Chromium fixture capture (not a visual acceptance artifact; scrolled to focus in the unstyled test fixture). The 360 source tests passed. No independent device/AT, product adoption, public distribution or Stable promotion. New exact-head CI is required.

### Installed-package browser qualification and studio identity — December 11, 2026

The interrupted package/maintenance reconciliation completed at df6935a; all 364 local source tests and all six hosted checks (run 48733259285) passed. Added offline-installed Firefox/WebKit qualification at c707680 using reviewed Core 1.64.1 with explicit runtime paths. Both engines passed the installed fixture, real viewport transitions and keyboard interaction, all sixteen source-lab/workspace scenarios passed, and the combined recorder verified twenty PNGs plus the matching source-bound installed-package receipt. Package verification confirmed 35 public specifiers, 57 files and archive integrity. All twenty source frames were reviewed. The visual audit identified obsolete 1.1.0 development labels and a WebKit dark-heading/accessibility-label paint defect. Updated all three Studio labels to the actual 1.2.0-dev.1 version, explicitly applied the existing semantic text token, and removed balanced wrapping on the affected identity heading. Both targeted mobile-dark runs passed and the corrected renders were inspected. Added source regression coverage for the version labels. This remains nonpublishing development qualification; no new runtime dependency, Stable contract, production adoption or independent visual acceptance.

### Studio compact navigation and bidirectional identity — December 11, 2026

The 07aa37d baseline passed all six hosted jobs (run 48733922653). Corrected the English prerelease status, rail and footer labels using explicit LTR direction within the synthetic RTL test. The compact Studio dock now uses tighter intrinsic spacing, 44px minimum inline targets, moderate label weight, rounded-rectangle destination selection and the existing solid Lens token for legible separation from scrolling content. The enclosing capsule, viewport insets, actual links, native focus scrolling, safe-area clearance, short-height behavior and forced-colors fallback are retained. This is a lab-specific refinement, not a change to the frozen shared component contract. Initial tighter layout passed; a later spacing experiment overflowed by seven pixels in Firefox at 200% text and was corrected without reducing text size. Cross-engine assertions now require all four short destinations to fit simultaneously at 320px normal and 390px normal/200% synthetic RTL, with full labels, minimum 44px targets and no internal scroll at those tested sizes. Extreme scaling and longer labels retain intrinsic scrolling. Actual translation, human accessibility, consumer and native acceptance remain separate.

### December 15 integration reconciliation

Reconciled the frozen 79ecb44 preview with main ff56d6f and subsequent
af339ee via ordinary merges. Preserved flat identity/semantic application
icon standards, native feedback, package footprint budgets, both browser
test families and all existing evidence requirements. Combined Studio
moderate enlarged-text paired dock remains Studio-specific; generic
opt-in dock stress uses the actual links/controller without Studio
ID-specific layout. Both paths tested, including translated German/Arabic
and extreme English labels. Initial combined WebKit run reported an
undelivered ResizeObserver notification after dynamic text changes.
Coalesced toolbar, paired-layout and clearance updates outside observer
delivery, avoided redundant clearance writes and canceled pending
controller frames on disposal. Added source regression coverage.
The targeted RTL/200–400% test then passed in both engines with zero
page errors. No published version, release authorization, new dependency
or native/consumer acceptance claim. Exact merged-head checks required.

### December 15 table focus forward-port

Maintenance fix fca3fcd (PR #303) passed all six hosted jobs. Forward-ported
the identical table controller and unit regressions, merged main 74516b9's
semantic icon reference additions, and retained the existing 26-frame
browser evidence contract plus six mandatory focused-table PNGs.
The new tests exercise actual Tab, Shift+Tab and Enter with full fitting
column containment in compact LTR and enlarged RTL fixtures. No new
public exports or runtime dependencies; publication remains locked.
