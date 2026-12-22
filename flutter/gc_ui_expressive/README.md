# GoreeCloud UI Flutter Material 3 expressive-equivalent

| Document control | Value |
| --- | --- |
| Internal document revision | rev.3 |
| External document version | Not assigned — prior edition unnumbered |
| Last edited | 2026-12-13T22:20:04+00:00 |

This Flutter package is a **source-level, unpublished** adapter for the
founder-approved Flutter Android stack (and its shared Linux/iOS targets).

It uses Flutter's supported Material 3 controls with canonical GoreeCloud UI
light/dark semantic roles, arbitrary app/user accent colors, rounded controls
and a compact floating, inset-aware navigation component. It is **not**
the full native Jetpack Compose Material 3 Expressive implementation: Flutter's
official expressive motion/component library remains in development.

## Source integration

Copy this directory into the consumer repository from a reviewed and pinned
gc-ui source commit. Retain MIT provenance and add a local path dependency:

    dependencies:
      goreecloud_ui_expressive:
        path: ../vendor/gc_ui_expressive

Consumer code:

Any opaque sRGB accent seed is supported. Named enum identifiers are
compatibility fixtures, not a hue allowlist. The custom color overrides
the legacy accent selection and derives readable action roles.

    MaterialApp(
      theme: GoreeCloudFlutterTheme.build(brightness: Brightness.light, customAccent: const Color(0xFFB13571)),
      darkTheme: GoreeCloudFlutterTheme.build(brightness: Brightness.dark, customAccent: const Color(0xFFB13571)),
      themeMode: ThemeMode.system,
    )

A consumer may render GoreeCloudFloatingNavigation in
Scaffold.bottomNavigationBar for 2–5 genuinely useful primary destinations.
Do not create fake routes. The consumer must select appropriate expanded
navigation for tablets/foldables and test keyboard focus, RTL and screen readers.

GoreeCloudMotion.reduced(context) reports the OS animation preference.
**Consumers must apply the preference** to their own animated workflows:
the theme alone does not disable all Flutter animations.

## Visible unfinished features (development candidate)

Use the shared availability action for a planned, in-development or unavailable native control. It remains focusable and uses a real Material button to reveal local-only inline feedback. No operational callback is accepted.

    GoreeCloudUnavailableAction(
      state: GoreeUnavailableState.inDevelopment,
      label: 'Backup automation',
      status: 'In Development',
      message: 'Backup automation is in development.',
    )

Localize the label, status and explanation consistently. Supply optional `copyDirection` when the localized phrase and explanation use a different direction from the interface (for example, English fallback copy in an RTL shell). It preserves the ambient direction when omitted; it does not automatically detect or translate language. Use the existing operational controls for functioning beta, setup and implemented actions, and enforce authorization separately. The native action uses the shared 18dp button radius, 16dp horizontal and 12dp vertical content padding, centered wrapping label, and 8dp clearance before inline feedback. Consumer containers must allow vertical growth. The widget is not a permission gate or proof of a working feature. The source-level widget tests exercise tap, keyboard, semantics, repeat activation, status changes, RTL and enlarged text. Android/Linux physical-device and assistive-technology acceptance, real consumer integration and platform packaging remain separate obligations.

## Token authority and testing

Canonical source: tokens/gc.tokens.json. Generate and verify from repository
root using these nonprivileged, offline commands:

    node scripts/generate-flutter-tokens.mjs --write
    node scripts/generate-flutter-tokens.mjs --check

Flutter CI runs analyzer and widget tests on Flutter 3.27.4, while Node checks
the exact generated token values. No remote API, credentials, storage, analytics
or app-level user-data access is added by this adapter.

Flutter source testing is not device visual acceptance, a signed APK,
material-expressive feature parity certification, or a consumer migration.

References:
- https://docs.flutter.dev/release/breaking-changes/material-3-default
- https://flutter.dev/blog/decoupling-material-cupertino
- https://github.com/GoreeCloud/gc-ui/blob/main/docs/ANDROID_MATERIAL3_EXPRESSIVE.md

## Canonical text contrast and motion tests

Source-level Flutter tests now verify **WCAG 2 AA 4.5:1 or better** for seven opaque reading/text semantic color pairs in every Iris/Lagoon/Ember/Moss light/dark palette. Additional widget tests check the OS disabled-animation preference helper and the inset, floating navigation container. These tests require no network or customer data and run with the dedicated Flutter CI workflow. This is **token and widget-level evidence** only: rendered large-font, right-to-left, TalkBack, screenreader, high-contrast settings, navigation keyboard focus and physical-device appearance still require downstream acceptance.

## Task feedback — advanced native source preview

Use GoreeTaskFeedback and GoreeCloudTaskFeedback to render a real operation's
phase, measured count (when available), and optional recovery action in a
content-first flow. The model rejects invalid measurements and requires
explicit confirmation for completion. Example:

    GoreeCloudTaskFeedback(
      state: GoreeTaskFeedback(
        phase: GoreeFeedbackPhase.failed, done: 1, total: 3,
      ),
      label: 'Document review',
      status: 'Unable to load the next document',
      actionLabel: 'Retry',
      onAction: retryFromConsumer,
    )

All copy is supplied and localized by the consumer; it must describe the
actual phase. The adapter does not execute tasks, authenticate, persist,
deliver system notifications, or implement retries itself. Unknown-duration
animation is restricted to active work and omitted when reduced motion or
accessible navigation is requested. Visible counts and status text are not
dependent on color; high-contrast mode outlines the track. Consumers own
screen-reader announcements and actual operation cancellation.

Local Flutter 3.27.4 / Dart 3.6.2 analyzer and all 24 unit/widget tests passed,
including measurement validation, a 280-logical-pixel surface with 200% text,
RTL and high contrast, reduced motion, semantics label and real retry callback.
Dependency resolution used the existing offline cache; no dependencies added.
This is widget-level evidence, not actual platform execution, screenshot
acceptance, human AT testing, or a published native SDK.

## Notification lifecycle — native source preview

GoreeNotification is immutable caller-authorized local metadata.
GoreeNotificationInbox is an owning-isolate session model, not a widget,
notification transport, permission authority or persistent service.

Create an inbox with capacity 1–1000 (default 100) and unique initial
items. IDs, titles and groups must be nonblank and at most 512 UTF-16 code
units. Read and bulk-read operate only on active entries. Archiving
retains exactly one undo entry, including its original order and read
state. Archiving another entry discards the previous undo entry.
Capacity includes retained undo; additions never silently evict items.
Snapshots contain immutable entries and cannot alter internal state.
Dispose clears all entries and disables future mutations. Caller owns
UI rebuilds, privacy filtering, authorization, delivery and retention.

The shared test/fixtures/notification_lifecycle.json trace is consumed by
both the web and Flutter tests. It checks 17 successive operation results,
active IDs/order, unread count and undo availability. Additional Flutter
tests verify snapshot isolation and bounds. This is behavioral model
evidence only, not visual, device, OS notification or consumer acceptance.
