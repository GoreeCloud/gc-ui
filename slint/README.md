# GoreeCloud UI — Slint availability action

| Document control | Value |
| --- | --- |
| Internal document revision | rev.1 |
| External document version | Not assigned (unpublished source) |
| Last edited | 2026-12-11T23:44:17+00:00 |

Source-level development candidate for the approved Slint Linux primary UI
framework. This is not a native SDK release or migration certificate.

Import the shared component from a reviewed pinned source revision into the
consumer's existing Slint theme. Supply localized, meaningful, nonblank text;
the consumer must reject whitespace-only labels before constructing it.

    GoreeUnavailableAction {
        availability-state: "in-development";
        feature-label: @tr("Backup automation");
        status-label: @tr("In Development");
        explanation: @tr("Backup automation is in development.");
    }

The feature label wraps separately from the native status button; the
accessible button name includes both. The three blocked states are planned,
in-development and unavailable. The button has no operational callback.
Feedback is inline and requests polite accessibility announcement; repeated
activation does not duplicate it. Changing the state or any text invalidates
prior feedback. Empty strings and unknown states disable the action. Functional
setup and beta controls remain operational and separately authorized.

The test-only Rust crate pins Slint 1.19.0 and its upstream testing backend.
Its lockfile records registry versions/checksums. Slint's own license
alternatives include GPL-3.0-only, Slint Royalty-free 2.0 and Slint Software 3.0;
review appropriate license and distribution obligations before releasing any
consumer. The test crate is not distributed as part of the web package.
The synthetic test exercises actual pointer input, Tab/Space, accessibility default action, accessible name, polite live-region metadata, minimum target, duplicate feedback prevention and state/copy reset.
No native OS accessibility service, production backend, release or installed
desktop is implied by the synthetic backend.

Run from repository root with an isolated development toolchain:

    SLINT_EMIT_DEBUG_INFO=1 cargo +1.99.1 test --locked --manifest-path slint/Cargo.toml

Do not substitute test-backend results for actual GNOME/KDE/Orca, keyboard,
scaling, visual, packaging, or consumer acceptance.
