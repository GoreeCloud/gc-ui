# GoreeCloud UI — Slint availability action

| Document control | Value |
| --- | --- |
| Internal document revision | rev.4 |
| External document version | Not assigned (unpublished source) |
| Last edited | 2026-12-13T23:22:06+00:00 |

Source-level development candidate for the approved Slint Linux primary UI
framework. This is not a native SDK release or migration certificate.

Import the shared component from a reviewed pinned source revision into the
consumer's existing Slint theme. Supply localized, meaningful, nonblank text
and bind the new pure `validate-copy` callback to the provided Rust validation
helper (or an equivalent reviewed host implementation). Missing callback,
empty or Unicode whitespace-only copy is not usable; the default result is
false. The callback is presentation validation only, not authorization.

    GoreeUnavailableAction {
        availability-state: "in-development";
        feature-label: @tr("Backup automation");
        status-label: @tr("In Development");
        explanation: @tr("Backup automation is in development.");
        validate-copy(feature, status, explanation) => {
            return root.validate-copy(feature, status, explanation);
        }
    }

The containing component must declare a matching
`pure callback validate-copy(string, string, string) -> bool;`.
Bind its generated Rust callback before first reading any derived validity,
assigning initial copy, or showing the UI:

    ui.on_validate_copy(|feature, status, explanation| {
        validate_availability_copy(feature.as_str(), status.as_str(), explanation.as_str())
    });

The provided source helper is in `src/lib.rs`; integrate it as reviewed
source or implement equivalent Unicode whitespace checks. The helper does
not rewrite localized text. The binding is re-evaluated on changes to
the three copy properties. Do not change the validator during display;
if late binding is needed, recreate the component or establish fresh
copy values before display. The callback must remain side-effect-free.
The existing test-only crate is not a distributed SDK.

The feature label wraps separately from the native status button; the
accessible button name includes both. The three blocked states are planned,
in-development and unavailable. The button has no operational callback.
Feedback is inline and requests polite accessibility announcement; repeated
activation does not duplicate it. Changing the state or any text invalidates
prior feedback. Missing validation, empty or whitespace-only copy and unknown states disable the action. Functional
setup and beta controls remain operational and separately authorized.

The test-only Rust crate pins Slint 1.19.0 and its upstream testing backend.
Its lockfile records registry versions/checksums. Slint's own license
alternatives include GPL-3.0-only, Slint Royalty-free 2.0 and Slint Software 3.0;
review appropriate license and distribution obligations before releasing any
consumer. The test crate is not distributed as part of the web package.
The two tests cover Unicode whitespace and localized copy, and synthetic pointer input, Tab/Space, accessibility default action, accessible name, polite live-region metadata, minimum target, duplicate feedback prevention and state/copy reset.
No native OS accessibility service, production backend, release or installed
desktop is implied by the synthetic backend.

Run from repository root with an isolated development toolchain:

    SLINT_EMIT_DEBUG_INFO=1 cargo +1.99.1 test --locked --manifest-path slint/Cargo.toml

Do not substitute test-backend results for actual GNOME/KDE/Orca, keyboard,
scaling, visual, packaging, or consumer acceptance.

The native status button retains a minimum 44 × 44 logical-pixel target, with 8px separation between feature, action and feedback. The standard widget style controls its actual radius and padding; the generic Button interface does not expose overrides. This adapter intentionally preserves native interaction semantics rather than emulate a button. Localized Arabic name and feedback are covered by the test backend; visual direction, font scaling, approved rounded theme parity and desktop AT remain independent acceptance gates.

The vertical layout is start-aligned to avoid expanding the native status button through unused window height. The test-only backend enables its existing pinned software renderer for a snapshot regression checking ordinary English and Arabic status controls stay content-sized (44–96 logical px in the synthetic 320 × 480 fixture), preserve feedback and produce nonblank snapshots. Local Material-style before/after captures exposed and confirmed the correction. These are software-rendered fixture results, not actual desktop or full appearance/scaling acceptance.
