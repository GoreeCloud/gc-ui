# GoreeCloud UI — Qt Quick availability source adapter

| Document control | Value |
| --- | --- |
| Internal document revision | rev.1 |
| External document version | Not assigned (unpublished development source) |
| Last edited | 2026-12-11T23:38:32+00:00 |

**Status:** development source candidate, not an SDK release, Linux primary
framework migration, user-device acceptance or production installation.

Use Qt Quick on exactly Qt 6.12.0, within the consuming application's existing
GoreeCloud UI themed Qt Quick Controls palette and normal content-first layout.
Import the directory as a local QML module or use an equivalent reviewed
source integration pinned to a qualified commit. The parent supplies available
width and scrolling where necessary.

    GoreeUnavailableAction {
        availabilityState: "in-development"
        featureLabel: qsTr("Backup automation")
        statusLabel: qsTr("In Development")
        explanation: qsTr("Backup automation is in development.")
    }

The only blocked states are planned, in-development and unavailable.
Localize visible labels and explanations consistently. The control has no
operational callback, real endpoint, storage, or telemetry. Its native button
has a visible text status, keyboard focus, accessible name/description,
minimum 44 logical-pixel height and an inline explanation. It requests a
polite Qt accessibility announcement on first activation; repeated activation
does not duplicate it. Changing state or copy clears old feedback. Invalid
state or blank text disables the control. Text is rendered literally.
Operational setup and beta actions must use real separately verified
controls. This is presentation, not an authorization boundary.

## Qualification

The test-only Linux x86_64 CPython 3.12 wheel lock is reused unchanged from
[GoreeCloud Index source](https://github.com/GoreeCloud/index/blob/944c04a2d544408547666da21e90714e83d8a380/tools/qtquick-linux-x86_64.requirements.txt).
It pins only official Essentials and shiboken binary wheels by SHA-256; do
not substitute a different Qt version or use this lock on another platform.
The test verifies runtime version and license metadata, not redistribution
compliance. Qt licensing/packaging acceptance remains separate.

In an isolated, reviewed development environment (no global installation):

    python -m venv /tmp/gc-ui-qt-test
    /tmp/gc-ui-qt-test/bin/python -m pip install --require-hashes --only-binary=:all: -r qtquick/requirements-linux-x86_64.txt
    QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software /tmp/gc-ui-qt-test/bin/python -m unittest discover -s qtquick/tests -p 'test_*.py' -v

The tests exercise native synthetic key/pointer events, accessible name,
visible feedback, invalid data, state reset and compact enlarged text.
They do not certify Orca, human visual acceptance, actual installed Linux
runtime, packaging, consumer adoption or all layout/scaling combinations.
Do not promote other approved frameworks or consumers to compliant based on
this test. For Qt announcement API see the [Qt Accessible documentation](https://doc.qt.io/qt-6/qml-qtquick-accessible.html).

## Native action coordination — Fluid Experience FE-04 (rev.2)

This dependent development increment extends the Qt Quick source candidate
in PR #258. Its web counterpart is PR #260 (head a270546a5658be0a264a278bf109a9afd4b4b1b9,
all six hosted checks passed in run 48904320088). It does not import the web
package or claim complete API parity. The exact Linux Qt 6.12.0 test-only wheel
lock and hosted test discovery are reused unchanged.

Use one GoreeActionCoordinator per owning workspace, with trusted local
definitions (id, translated label, permitted surfaces), a synchronous
availability callback, and host dispatch/cancellation callbacks. Host state
changes must call refresh(). Invoke with an explicit surface. A started
result is only dispatch acceptance, not proof of success. Every accepted
request has a unique local token; call finish(id, token, outcome) with
completed, failed or cancelled only after the host knows the outcome.
The coordinator locks the action across surfaces until confirmed settlement,
rejects stale/duplicate/invalid completions and scopes cancellation to its
token. A cancellation request does not unlock or overwrite a confirmed
completion. If the host never settles, the action remains busy; consumers
must provide bounded, recoverable operation lifecycles. Disposal requests
cancellation of outstanding work and suppresses late completion. No
authorization, durable idempotency, remote rollback, external endpoint or
persistent state is provided. Keep descriptors and callbacks trusted and
separate account/workspace contexts.

GoreeActionButton uses the native Qt Button interaction and focus behavior,
literal translated text, state labels, a minimum 44 logical-pixel height,
existing radius-sm geometry (12 logical pixels) and the host's semantic
palette. Host provides visible reasons for unavailable actions; the
existing GoreeUnavailableAction remains available for explanatory-only
interaction. The synthetic ActionFixture uses a compact wrapping toolbar,
native menu, scoped shortcut, local review membership and polite settlement
announcement. It uses the existing neutral light/dark colors, not a new
product palette. Planned sync is explicitly disconnected.

### Local verification and remediation

Exact Qt 6.12.0, PySide6 Essentials and shiboken from the existing reviewed
test environment: 10/10 native tests (7 action tests plus 3 inherited
availability tests). Coverage: native pointer, keyboard, menu and shortcut,
accessible label, busy lock, advisory cancellation, truthful completed
outcome after cancellation, stale and invalid settlement, planned/unknown
actions, disposal and compact enlarged button text. The full repository
source/contract suite on this independent parent branch passed 368/368.
Six final native software/offscreen screenshots were inspected at 680px
light, 360px dark, and 300px light with the primary action font enlarged
to 24 points, each in ready and completed states. These are fixture
captures, not actual device screenshots. The first compact Flow revision
had a self-width binding, and the first capture used square Basic buttons
and a palette that did not actually render dark. Corrected the layout fill
binding, reused rounded geometry, applied the reference palette explicitly
and eliminated palette binding loops; reran native tests and inspected all
six corrected captures. Also avoided a duplicate QQuickStyle setup warning
in shared test discovery.

Remaining: exact successor hosted CI, full native visual design and human
acceptance, actual Wayland/X11/input/scaling/assistive-technology testing,
Qt packaging/license qualification, native command palette, shared history
parity, actual consumer migration. This source-only candidate is not a
Stable SDK, production installation or released platform. Rollback is revert
of these new source files and their documentation; parent availability
adapter and web Stable remain unaffected.

## Native command discovery and palette — FE-04 (rev.3)

Preceding native head 66139aa2c46295043b08c7d9b16d790f9da296ac passed all seven hosted checks; the separate web candidate a270546a5658be0a264a278bf109a9afd4b4b1b9 passed all six. This source-only successor extends the coordinator with bounded surface-filtered discovery, literal keyword matching, case/combining-accent normalization and hidden-action exclusion. Discovery is a fresh projection of trusted host definitions and availability; invocation independently rechecks state. The settlement signal now carries the request token (third argument) for session correlation. This is an unpublished source-preview contract change, not a released API.

GoreeCommandPalette is a native modal Qt Quick Dialog with a rounded semantic surface, searchable scrollable results, explicit planned/disabled/busy labels, keyboard up/down and unmodified Return, accessible search name, polite result feedback, explicit Close and Escape dismissal. The fixture opens it by button or Ctrl+K; completion closes it only after confirmed host settlement. Failure stays visible. Dismissal requests cancellation but retains the coordinator lock until settlement. Reopened sessions ignore old completions, and the fixture suppresses its review shortcut while the palette is open. Host must preserve trustworthy synchronous dispatch acceptance, bounded settlement, permission checks and context ownership. No network, persistence, OS-wide search, ranking, global shortcut registration or external rollback is provided.

Local exact Qt 6.12.0: 15/15 runtime tests (five new discovery/palette scenarios, seven preceding action tests, three inherited availability tests); 368/368 repository source/contract tests. Five scenarios cover hidden/normalized/bounded discovery, native typed search and keyboard navigation, focus restoration, unavailable/failed outcomes, cancellation with duplicate lock, asynchronous completion and modified Return protection. Initial test used a QWidget-only QTest typing helper; corrected to individual native QWindow key events. Capture inspection found the dark search placeholder lacked contrast and the default header was square; fixed explicit host-palette text, rounded header composition and a more compact reference height. Removed invalid Accessible attachment to non-Item Dialog and deprecated signal injection; regression warnings are checked. Nine corrected native screenshots inspected: 680px light, 360px dark, 300px light with 22-point search field, each all-results/planned/busy. Enlarged text is targeted, not whole-application scaling or human accessibility acceptance. Reuses exact existing runtime/test discovery, no dependency or package export change. Remaining: native history parity, device/Wayland/X11, human and AT acceptance, actual consumer integration, Qt licensing/packaging, parent PR #258 and successor hosted qualification. Rollback is revert of this increment, including token-signal extension; web and Stable remain unaffected.

## Native reversible history and Action Trail — FE-04 (rev.4, December 12, 2026)

The preceding native command-palette commit 4e23edac7edad47174a5601683006dcdb22f5d0d passed all seven hosted checks. The separate web candidate at a270546a5658be0a264a278bf109a9afd4b4b1b9 and availability parent #258 also passed seven hosted checks at this review. This increment ports the bounded local membership model from the web candidate to Qt Quick's JavaScript library format, preserving revision checks, atomic set changes, immutable snapshots, capacity (32 operations by default, 1–64 configurable), redo invalidation, disposal and original-target reversal. The source is intentionally duplicated across the independent preview branches, with the original web revision recorded in MembershipHistory.js; later shared-source consolidation requires a separately qualified integration and must not change the frozen Stable API.

GoreeActionTrail is a reusable, quiet, content-first change summary driven by a trusted history snapshot. It displays the most recent reversible operation and, when available, the next redo. It is not a persistent audit log, a timeline of all activities, or evidence of external operation rollback. The synthetic review fixture consumes the same history through native toolbar, menu, searchable command palette and Linux keyboard bindings. A host-owned pending-operation record includes action ID, request token and captured history revision. It prevents conflicting local mutations while settlement is pending; cancellation retains original state unless the host confirms completion. Stale and invalid settlements cannot mutate the fixture's local history. A fixture-only reset helper is used by isolated tests, not exposed as a consumer operation.

Local exact Qt 6.12.0 offscreen suite: 19/19 tests (4 new history/runtime scenarios, 15 inherited). Coverage includes atomic multi-item change, stale revision, no-op redo preservation, capacity eviction, frozen snapshots, disposal, undo independent of current selection, toolbar/menu/palette execution, Linux Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, redo-branch invalidation and conflicting pending mutation protection. The first redo test exposed the default single standard-key binding difference; explicit Linux redo chords and all standard Undo sequences resolved it. Repository source/contract checks 368/368; offline package verification performed on the clean commit. Six native captures were inspected at 680px light, 360px dark, and 300px light with 24-point Undo control, before and after undo. The compact toolbar wraps; enlarged controls require additional vertical scrolling. This is targeted control scaling, not whole-app scaling, physical device or human visual acceptance.

Remaining: exact successor hosted CI; parent promotion; independent human, assistive-technology, Wayland/X11 and real-device acceptance; consumer and licensing/packaging qualification; Flutter/Compose/Slint counterparts. No new dependency, package export, persistent state, external rollback, network execution or production deployment. Rollback is revert of this increment.

## Native Action Lens — FE-04 (rev.5, December 12, 2026)

Preceding native Action Trail head 4ba4c378cc9d4b3005be8422e5ddad9736e5d4f9 and web Action Lens head 738fe4696a67f6b6056c5b4c7b16c37b5429050b passed all seven hosted checks at preflight. This source-only native counterpart adds the explicit lens surface to GoreeActionCoordinator, deterministic bounded discovery through ActionLens.js and the inline GoreeActionLens component. It consumes trusted host rules, a monotonic context key and context kind; maximum 32 rules and three relevant enabled suggestions, in declared order. Hidden, planned, disabled and busy commands are excluded. The context key must change whenever the selected target or relevant state changes (including select/deselect/reselect). The component's rules are fixed for its lifetime; recreate it for a different rule set. Providers must be synchronous and side-effect free. Literal labels and reasons, rounded native controls and explicit activation preserve the existing action coordinator's authority and settlement contract. No telemetry, automatic execution, persistence or network connection.

The native implementation retains at most 16 issued immutable projection identities. Fresh context and availability are checked before dispatch; forged or evicted projections are unavailable and a retained projection with a changed key is stale. Native dispatch acceptance is not completion. The reference supplies the history revision and selection revision, uses the same local review membership and undo/redo operations, and moves focus to the host command trigger before hiding a focused suggestion. Pointer press captures the original projection; keyboard and accessibility activation use the displayed projection. Host authorization and immutable asynchronous operation targeting remain independent requirements. Disposal invalidates future lens invocation, not existing host operations.

Initial regression execution exposed a native SIGSEGV during existing palette/history operations. GDB located QV4::Value::sameValueZero in the native JavaScript runtime. Replaced weak projection tracking with a bounded strict-identity list and coalesced presentation refresh through Qt.callLater, outside dispatch/settlement callbacks. The exact upstream root cause is not established; the failure no longer reproduced in three consecutive complete native suite runs after these changes. Qt Repeater delegates are retrieved via an explicit component lookup in tests instead of assuming QObject child ownership.

Verification: exact Qt 6.12.0 software/offscreen runtime, 22/22 native tests in each of three full runs (66 test executions), including three new scenarios for context, keyboard and pointer activation, accessible description, focus recovery, ABA selection changes, stale/forged projection, busy/hidden suppression and cancelled settlement. Repository source/contract checks 368/368. Nine actual native renders inspected in contact sheets at 680x850 light, 360x850 dark and 300x850 light with 24-point primary suggestion font, for selected/reviewed/history-only states. The reference is intentionally simple; toolbar redundancy, full-app large-text/RTL, focus with external modal workflows, physical-device, Wayland/X11 and assistive-technology qualification remain open. No public package exports, new dependency, released SDK or consumer migration. Rollback: revert this increment. Exact-head hosted checks and dependent parent #258 acceptance remain mandatory.

## Native GoreeCloud Flow — FE-05 (December 12, 2026)

Preflight: preceding native head 11a91a738a89c844bf7f524c0a6b1ace0dfc0e1d passed all seven hosted checks; web Flow head 6aaf7f7cd9b37f3ca84c45be6a9457571ea9fb2a passed six. OpenCloud craftsmanship standard was read and digest-verified. GoreeFlow is a source-only native counterpart to the web reveal controller, using a dedicated Translate and native NumberAnimation. The existing 120ms fast token and cubic-bezier(.2,.8,.2,1) curve are mirrored as native constants; no new global design tokens. Four logical pixels vertically to rest, with no opacity fade, geometry animation or input delay. Host attaches the owned translation to one noninteractive presentation item, commits semantic state immediately and calls reveal only on meaningful state changes. Supersession stops the existing animation before restarting; cancel/dispose reset displacement to zero. This is restart-based interruption, not velocity-preserving spring retargeting.

The default is deliberately fail-static (reducedMotion=true, motionAllowed=false). Host must explicitly supply motion preferences, active-window/presentation policy and target lifetime; native OS preference integration has not been implemented. The review reference supplies a visible session-local Reduce optional motion checkbox and suppresses motion while its palette/menu is open, window hidden, presentation inactive or target focused/hidden. Preference changes cancel but never replay an old transition. The reference moves only its review status label, not the entire workspace or interactive controls. Hosts must not attach a second animation to the same transform; this source preview does not scan descendant focus or certify complex interactive targets.

Verification: exact Qt 6.12.0 software/offscreen suite 25/25 in two complete runs (50 test executions; three new Flow scenarios), 368/368 source/contract tests on this separate branch. Coverage includes default static behavior, immediate state commit, finite settlement, supersession, live preference and host policy changes, focus, target visibility, modal suppression and disposal. Nine native captures reviewed in contact sheets at 680x850 light, 360x850 dark and 300x850 light with 24-point status text, reduced/transition/settled states. Immediate transition capture can show the prior Action Lens suggestions for the existing deferred refresh interval; stale invocation remains guarded by context checks. Static captures do not prove temporal smoothness or GPU performance. Native full-application scaling, physical device/Wayland/X11, automatic OS accessibility preference mapping, measured timing/frame pacing, human/AT acceptance, parent #258 qualification and production consumers remain outstanding. No dependency, public package export, released SDK or backend change. Rollback is revert of this increment.

## Native Adaptive Workspace split geometry — FE-03 (December 12, 2026)

GoreeWorkspaceSplit is an unpublished source-preview counterpart to the web split in PR #260 at a6c0ad96b3a59e017c7bd2f6084bc9b3e5800af5. Preflight confirmed preceding native Flow aeddcd1a722c8acec964b761903bb542e67a6e10 passed all seven hosted checks; web split had five of six checks passed, cross-engine-lab still running. The OpenCloud craftsmanship standard was read and digest-verified. This is independent of the separate compact master/detail navigation controller on PR #248. The native component accepts host-owned browse and detail content, preserving item identity and application state during width changes. It uses a 44 logical-pixel draggable separator, native focus and accessible splitter name/description, RTL-aware arrow keys in 5-point steps, Home/End bounds, native Slider alternative and Reset layout. Ratio is bounded to 30–55 percent of available width excluding divider, default 40. Native threshold is 720 logical pixels of actual component width (web also has a media breakpoint). Below threshold, panes stack, resize controls hide and focus returns to the supplied host control. The last ratio survives responsive transitions during the component lifetime, not across launches. Pointer cancellation or compacting during drag restores its starting ratio. The content slots expect host items sized to their pane width, normal layout height and origin; there is no independent pane scrolling, persistent preference, docking, native window management or action coordination API change. The reference uses a scrollable local Files fixture, exclusive file selection, filter and literal preview text, existing neutral palette and rounded controls. No network, storage integration, new dependencies, or public exports.

Verification: exact Qt 6.12.0 software/offscreen runtime, 28/28 native tests in two complete runs (three new scenarios). Tests include accessible name, keyboard limits, RTL direction, actual mouse drag and measured width, native slider keyboard input, reset, actual selection and repeated selection, compact focus recovery, retained selection/filter/ratio on resize round trip. Source/contract checks 368/368 on separate native parent branch; exact-source offline package verification after commit. Five final native screenshots inspected in contact sheet: 1100x780 light default, dark resized, RTL desktop, 360x780 dark compact, 300x780 light RTL with selected controls enlarged to 24-point font. Initial captures showed a weak dark slider indicator; the native Slider now uses a rounded semantic palette track and visible thumb outline, with mirrored control arrangement, then full suite and captures were rerun. This minimal reference has only three sample documents; large empty desktop region and English-only text in RTL mode do not establish production design acceptance or localization. Remaining: hosted exact successor, parent promotion, actual touch drag, keyboard layouts and native AT, platform window and scaling/forced-contrast testing, human visual acceptance, durable workspace restoration, consumer integration and packaging/license qualification. No released Stable change or deployment. Rollback: revert this increment.

## Native GoreeCloud Continuum — FE-03 (December 12, 2026)

Native source-only counterpart to web Continuum at 6462a737e9529e960d60b67665b6ef7e9a8e6016. Preflight: native split cc25aee1e041b913408507017eb136713f02b6c9 passed all seven hosted checks; web Continuum had five of six checks passed, cross-engine-lab in progress. OpenCloud craftsmanship standard was read and digest-verified. GoreeContinuum.qml exposes explicit Save layout and Forget saved layout, status, and bounded restoration through a host-injected synchronous storage adapter. The reference PySide6 ContinuumStore requires a dedicated absolute path in an existing trusted private directory; no default account, global settings, or automatic writes. QSaveFile uses atomic replacement with direct-write fallback disabled, followed by readback; forget removes only that file and checks absence. No claim of crash-proof durability or concurrency isolation. Record contains version 1 and integer-valued ratio 30–55; reads are bounded to 97 bytes, with 96-byte maximum accepted. Missing, invalid, and unavailable records fall back to 40 without overwriting. Forget retains current width. Restore never persists document selection, filter, contents, history, identity, or appearance. Host must scope path and permissions per app/account, avoid shared/untrusted locations, and retain adapter lifetime; concurrent writers may overwrite each other. Native split exposes committedRatio so a save during an active divider drag does not persist tentative geometry. The reference uses an injected store; without one, controls truthfully report unavailable storage. No production path is configured.

Verification: exact Qt 6.12.0 software/offscreen native suite 35/35 in two complete runs (70 executions), including seven new tests (four storage, three native integration). Coverage includes fresh adapter and window recreation, scoped deletion, bounded invalid records, invalid input, real unavailable directory target, actual button clicks, compact restore, selection/filter reset and committed width during pointer drag. Source/contract suite 368/368. Six actual renders inspected in contact sheet (desktop light, compact dark, compact RTL with selected controls enlarged to 24-point font; restored/invalid states). Large-text content requires scrolling and desktop sample remains sparse; English RTL geometry is not full localization. Temporary directories were used for all storage tests and captures. No new dependencies or public package exports. Remaining: exact successor hosted CI, human visual/AT/device acceptance, production app/account scoping, real process restart and concurrent-write qualification, cross-device synchronization, parent promotion. Offline package verification after commit; rollback is revert of increment. No Stable or production deployment change.

## Native GoreeCloud Pulse — FE-05 (December 12, 2026)

Native source-preview lifecycle projection corresponding to web Pulse at 59af33f775656c122bd292b4b7c2d71540814e93. Preflight confirmed native Continuum 31dd9645809676990d0b4776719c04bb2e2b9c8a passed all seven hosted checks; web Pulse initially had four of six checks passed with two running. OpenCloud craftsmanship standard was read and digest-verified. GoreePulse.qml supplies a native measured progress bar, literal task status and explicit cancellation control. Host supplies the label, messages, focus fallback and monotonic positive safe-integer coordinator token. One active operation, bounded 1–256 checks, nondecreasing measured progress, no terminal completion before all checks, rejection of duplicate/older tokens and post-disposal events. Cancellation is advisory; measured work and confirmed success may still arrive while cancelling. The host owns execution, authorization, actual settlement and cancellation policy. The reference uses the existing native action coordinator without modifying it: checks represent revision validation and successful local review membership/history mutation. It does not perform the web queue resource read, and no timer invents progress. Test hold/failure controls are reference-only. Pending actions retain the existing coordinator lock; failed/cancelled outcomes retain the previous review state. Explicit cancellation routes through the same coordinator as palette cancellation; focus is recovered before the cancel button disappears. Existing settlement announcements use the Pulse label, and duplicated visual feedback is hidden through an explicit presentation flag. No transport, persistence, new dependency, public export or production integration.

Verification: exact Qt 6.12.0 software/offscreen full native suite 38/38 in two complete runs (76 executions, three new Pulse scenarios); separate native-branch source/contract suite 368/368. Tests cover measured completion, invalid progress, duplicate/late tokens, actual keyboard cancel, focus recovery, advisory cancellation followed by committed completion, confirmed cancellation, failure/retry and disposal. Fifteen actual native captures inspected in contact sheets: working/cancelling/cancelled/failed/complete at 680x1050 light, 360x1050 dark and 300x1050 light with selected controls enlarged to 24-point font. The existing reference is sparse; its compact toolbar and large-text vertical extent require further production refinement. This is lifecycle parity only, not identical web refresh workflow, native OS notifications or a unified activity center. Full localization, physical touch, real accessibility/assistive-technology and contrast qualification, parent and exact-successor hosted checks, human visual acceptance and production consumer integration remain open. Offline package verification after commit. Rollback: revert increment. No Stable release change or deployment.

## Native GoreeCloud Inspector — FE-03 (December 12, 2026)

Source-only counterpart to web Inspector f54b37c3568e0c3a0ac79190b9a33386e5f00f06. Both preceding web and native heads passed six and seven hosted checks respectively. OpenCloud craftsmanship standard read and digest-verified. Developed in an isolated detached worktree based on native Pulse ee186e4ee9c814ee7aab42ed77b502dbd62d446c to preserve concurrent work. GoreeInspector provides an initially collapsed inline utility disclosure, literal name/kind/preview-line count/favorite projection, empty-selection recovery, accessible toggle description, scoped Escape and explicit close with focus recovery. No third navigation pane, overlay, persistence, file service, new global tokens or package export. Invalid host metadata fails to empty presentation. The native Files fixture now reconciles filtered-out selection and uses existing bounded MembershipHistory for local favorite and undo operations. Inspector observes the host snapshot only; it is not an executor or second history engine. The fixture actions are direct local calls, not new native action coordinator registrations. Property layout stacks below 360 logical pixels and retains open state during adaptive split changes.

Verification: exact Qt 6.12.0 software/offscreen suite 41/41 on three complete runs (123 executions; three new Inspector tests), final source/contract check 368/368, exact-source package verification after commit. New tests exercise keyboard activation, accessible expanded/collapsed descriptions, Escape and explicit close, focus recovery, actual favorite/undo controls, selected metadata, filter-cleared selection, compact RTL geometry and width round trip. Six initial renders reviewed; initial audit identified square default favorite/undo controls, replaced with rounded wrapping controls using existing palette, then reran full native tests. Eight final captures inspected (desktop light, compact dark, compact RTL with selected text and controls at 24-point font, selected/empty and scrolled portions). The reference remains sparse at desktop width and verbose when enlarged; visual correction required for overall compact density, not human acceptance. Screenshot fixtures intentionally use no storage adapter and display truthful unavailable layout storage. Native AT, physical devices, full localization, production action integration, independent visual approval and hosted exact successor qualification remain outstanding. Existing Stable 1.1.1 independent gate disposition remains separate. Plane writes and OpenCloud document synchronization remain unresolved. No dependency, released API, production deployment or Stable promotion. Rollback: revert this increment.

## FE-03 — Native workspace composition refinement (December 12, 2026)

Preflight: native Inspector 7b4fe24423311734391e4628d60fe927d849f472 passed all seven hosted checks and web Inspector f54b37c3568e0c3a0ac79190b9a33386e5f00f06 passed six. OpenCloud craftsmanship standard read and digest-verified. Isolated detached worktree from native predecessor. The Files reference places layout saving/forgetting in a default-closed header disclosure with accessible state/status description and scoped Escape/focus recovery, retaining Continuum restoration even while controls are hidden. Document text now precedes optional Inspector, with larger 16-pixel default text and 1.35 proportional line spacing. Empty preview body is hidden; local action widths are at least 44 logical pixels when available. No new persistence, global token, card, dependency or public package export. Inspector audit exposed a pre-existing zero-width collapsed toggle caused by maximum width depending on its initially zero root width. Explicit minimum/preferred layout sizes resolve it; leading alignment avoids the prior LTR jump between collapsed and expanded. Native preview only; this does not change the web reference.

Measured native preview top (logical pixels from window top), with Inspector expanded and default layout preferences, before/after: desktop 1100x780 630/316; compact dark 360x780 901/507; 300x780 RTL with selected controls/content enlarged to 24-point 1104/578. Final preview top remains identical across Inspector disclosure states (316, 507, 578). Collapsed baseline positions were 434,625,700. The final preview bottom is 389,580,870 respectively; the last still needs scroll. Larger readable text increases the document's height, and total expanded split height is not reduced; these are content placement improvements, not a general scroll elimination or runtime speed measurement. Actual collapsed button width was zero before fix in compact; final measured 65.3 logical pixels normal text and 147.6 enlarged. Final captures: six baseline and eleven corrected after captures inspected in contact sheets, including compact scrolled content and layout preferences. Sparse desktop sample and enlarged RTL scrolling remain visual correction/independent acceptance items; English RTL geometry is not localization.

Verification: final Qt 6.12.0 software/offscreen full native suite 42/42, including one new composition test with layout disclosure, actual Escape/focus recovery, preview position invariance, toggle hit width and leading alignment; previous two full runs also passed before final alignment refinement. Continuum regression tests now explicitly open the layout disclosure before clicking save/forget. Node 24 final source/contract checks 368/368; exact-source offline package verification after commit. Existing 1.1.1 gate separate and no promotion. Remaining: consumer action coordinator integration, full device/AT/localization/human acceptance, hosted successor, OpenCloud synchronization and Plane write access. Rollback: revert this increment. No production data or deployment change.

## FE-05 — Native Pulse cooperative deadline (December 12, 2026)

Source-only increment from native workspace refinement 41942694805e209130cde42494bcd05bc177ce9f (seven hosted checks passed). OpenCloud craftsmanship standard digest-verified; isolated detached worktree. GoreePulse adds opt-in deadlineMs (zero disabled, positive integer milliseconds up to 60000), one-shot Qt Timer and token-correlated deadlineRequested signal. Reference host chooses 5000 ms and routes the request through the existing action coordinator. User cancellation stops the timer; a deadline is a distinct advisory request, not a settlement. The coordinator retains its lock until the actual host outcome. Host-confirmed cancellation following a deadline is presented as timed-out; actual completion (requiring all measured checks) or failure remains truthful even after a request. Stop timer on settlement, manual cancel and disposal. No forced thread interruption, rollback, real-time guarantee, new executor, persistence, dependency or public package export. Existing fixture models a held local membership mutation, not a remote read; this is behavior parity, not web transport parity. Corrected Cancel control's zero-width risk with explicit minimum/preferred width and wrapping text.

Verification: exact Qt 6.12.0 offscreen/software focused action suite 28/28; full native suite 45/45 on two runs (90 executions), including three deadline regressions using accelerated 60–80 ms policies, first-cause arbitration, busy retention, focus recovery, stale token rejection, actual completed/failed/cancelled outcomes, disabled policy retry and disposal cleanup. Node 24 source suite 368/368. Ten actual screenshots inspected: working/requested/confirmed timeout in desktop light, compact dark and narrow light with selected controls at 24-point text, plus scrolled enlarged working view. The latter confirmed cancel bounds 832–880 logical pixels within the 900-pixel window after scrolling. Reference remains sparse on desktop and requires scrolling at enlarged sizes; independent contrast, localization/RTL, physical-device, AT and human acceptance pending. Default five-second interval is configured but focused deadline tests use shorter intervals; no real-time or production qualification. OpenCloud documentation synchronization, Plane writes, separate Stable gates and successor hosted CI outstanding. Offline exact-source package verification after commit; rollback revert increment. No production change or Stable promotion.

## FE-03 — Native shared disclosure controller (December 12, 2026)

Source-only consolidation based on de79b352b0c0a5a28cc9c2c56fc9eaf52ee6b1a1, which passed seven hosted checks. OpenCloud craftsmanship standard read and digest-verified. Isolated detached worktree. GoreeDisclosure is a nonvisual QtObject controller used by Inspector and the Files fixture's Layout preferences, preserving independent states, existing styling, default collapse, selection, history and Continuum storage behavior. Host retains panel visibility binding and accessible descriptions; keyboard handling is scoped to panel descendants through Qt Keys propagation. setOpen(false) returns focus only if active focus is within the panel, while explicit dismissal returns it to a visible, enabled trigger. Already accepted key events are ignored by the handler; full input-method behavior is not independently qualified. Existing writable expanded aliases retained for fixture compatibility; use setOpen rather than direct assignment for focus-safe programmatic closing. Qt ownership manages object lifetime; no global listeners, new storage, dependencies, public exports or visual redesign.

Verification: exact Qt 6.12.0 software/offscreen focused Inspector suite 5/5, full native suite 46/46 twice (92 executions), one new integration regression covering simultaneous open, independent Escape, outside focus retention, inside focus restoration and selection preservation. Node 24 source/contract tests 368/368. Eleven actual captures inspected: desktop light, compact dark and 300px RTL with selected controls at 24-point font, closed/both/Inspector states and compact scrolled views. Compact layouts still require vertical scrolling, desktop sample remains sparse, and capture fixture has no configured layout storage. Web predecessor e106422f97c71f539342d128fd3ce7e7220de90c has five successful hosted checks and one failed cross-engine-lab check at time of verification; separate investigation required, no claim of green web qualification. Stable issue #202 remains open. Physical-device, localization, input-method/AT, human visual acceptance, OpenCloud document synchronization and Plane writes remain outstanding. Exact-source offline package verification after commit; rollback revert increment. No Stable promotion or production deployment.
