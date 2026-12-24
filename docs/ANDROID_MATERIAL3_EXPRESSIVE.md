# Android design foundation — Material 3 Expressive

**Founder's directive: 20 November 2026.** Material 3 Expressive is the required
Android presentation foundation for all GoreeCloud Android-targeting applications.
GoreeCloud UI remains the sole design authority for semantic palette, materials,
shapes, navigation, accessibility, branding and visual-quality acceptance.

## Official Android standard — reaffirmed 15 December 2026

The founder reaffirms Material 3 Expressive as the mandatory Android presentation
foundation. GoreeCloud UI owns the visual identity and component contract; Google
Material provides native behavior and platform conventions, not a replacement
brand. This applies to new Android interfaces and to existing interfaces as they
are maintained, with migration tracked until independently qualified.

- Prefer Kotlin and Jetpack Compose for Android-only applications. Preserve the
  approved alternative stacks below; supported equivalents require evidence.
- Use a single outer expressive theme and shared semantic tokens. Give each app
  a distinct, purpose-appropriate default identity while respecting explicit user
  choices; wallpaper-derived colors remain opt-in. Do not impose a global hue.
- Prefer content-first workspaces, flat reading surfaces, purposeful grouping and
  accurate functional glyphs. Generic card-first pages, nested card grids,
  oversized navigation and decorative motion are prohibited.
- Use expressive typography, rounded shape roles, meaningful shape transitions
  and spring motion where supported. Honor system animation preferences; provide
  static or reduced-motion alternatives and solid, readable Lens fallbacks.
- Keep compact phone navigation floating and inset where primary destinations
  warrant it. Adapt to tablet and foldable window sizes, posture and input;
  preserve IME/gesture insets and Android back behavior.
- Use at least 48 dp interactive touch targets on Android, semantic labels and
  state descriptions, TalkBack traversal, scalable text, RTL and contrast.
  Test light/dark, explicit accent and dynamic color, and reduced motion.
- Use stable, compatible upstream dependencies by default. Experimental APIs
  require isolated evaluation and a tested fallback; no dependency bump is
  mandated by this directive alone.

### Release acceptance

Every Android consumer must record the exact GC UI revision, resolved framework
versions, build/test evidence, and rendered phone/tablet/foldable evidence where
applicable. Verify real actions, navigation and recovery states with TalkBack,
text scaling and system animation settings. A source integration or a green
compile job alone is not device acceptance. Failures block qualification of the
affected revision; keep source, runtime, visual acceptance and release statuses
separate. Do not claim a published native SDK from source-only adapters.

Upstream: [Material 3](https://m3.material.io/),
[Compose Material 3](https://developer.android.com/develop/ui/compose/designsystems/material3),
[adaptive layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive).

## Framework compatibility

This foundation **does not supersede** the canonical Drive Android framework
standard's four allowed application stacks: Jetpack Compose + Kotlin (preferred
for Android-only apps), Flutter, React Native + Expo, and Kotlin Multiplatform +
Compose Multiplatform. For non-Compose stacks, implement supported expressive
equivalents and shared GoreeCloud UI roles. No web-view wrapper qualifies merely
by looking similar. Avoid rewriting a working client without a controlled plan.

## Required integration contract

1. Import semantic roles from tokens/gc.tokens.json and support light/dark.
   Any application or user color is permitted; no fixed palette or hue allowlist.
   Existing named accents are compatibility fixtures only. Preserve explicit user
   selection. Use arbitrary custom colors where supported and qualify actual
   foreground/background contrast. No hue, including purple, is prohibited.
2. Use native Material 3 Expressive components and purposeful expressive motion.
   Respect reduced motion, Android system settings and appropriate fallbacks.
3. Preserve GC UI shapes: 12/18/26/36 logical units and pill geometry; no
   unintentional square app-owned controls.
4. Primary Android navigation must be rounded, visibly floating, safely inset
   and content-aware. Phone layouts generally have 3–5 labeled destinations;
   tablets and foldables require responsive navigation selection.
5. Implement TalkBack, accessible state labels and focus, useful touch targets,
   scalable typography, bidirectional text, screen resizing, keyboard/gesture
   behavior, dark/light and high contrast, and non-obscured scrolling.
6. Use Cloud Canvas/Surface for reading surfaces; Cloud Lens is appropriate for
   elevated navigation but requires an opaque fallback.
7. No silent telemetry, wallpaper tracking, credentials access or persistence.
   GoreeShield privacy, Wardveil security, Identity and Mesh remain distinct.
8. Validate every consuming app individually before declaring compliance or a
   release. A library commit does not establish downstream adoption.

## Current implementation evidence

- Shared Kotlin library: android/material3-expressive, released as finished files from 1.3.0 on.
- Deterministic color bridge from canonical tokens; run npm test or generator --check.
- Native theme with MaterialTheme and MotionScheme.expressive, optional wallpaper
  colors, a consumer-exposed reduced-motion mode and floating phone navigation.
- Android native compile CI and the separate Compose Multiplatform Android compile workflow passed on merged source. A source-linked Android development fixture compiled both modules into one debug APK in [run 44705429234](https://github.com/GoreeCloud/gc-ui/actions/runs/44705429234). Runtime/device acceptance is still open.
- Multiple verified **source-level downstream integrations** are now merged, including
  Photos, Locations, Database, Backup and Keyboard (Compose), plus Metrics and Teams
  via the dedicated Flutter Material 3 equivalent source adapter. See current
  targeted snapshot in `registry/design-authority.v1.json`. Consumer PR/CI
  validation is not emulator/physical-device visual or accessibility acceptance.
- React Native/Expo source adapter, full Flutter native Expressive parity,
  product releases, all-ecosystem migration and device certification are open.

The Compose Material 3 version was verified as stable 1.5.0 on 2026-11-18.
Sources: https://developer.android.com/jetpack/androidx/releases/compose-material3
and https://developer.android.com/develop/ui/compose/designsystems/material3.

## Rollout checklist per consuming application

Inspect actual build, UI framework, theme, navigation, screen sizes, release status
and accessibility behavior. Design a safe migration. Integrate this native module
or an equivalent in the approved stack, test both appearances and the actual application colors,
validate device insets and reduced-motion/contrast behavior, and migrate through
the application's own reviewable PR/CI workflow. Record actual test, release and
deployment evidence separately. Preserve offline operation and user data.


## Compose Multiplatform shared toolkit

The newly added [Compose Multiplatform Kotlin toolkit](COMPOSE_MULTIPLATFORM.md)
provides a common-first component and palette foundation, not a replacement
Android host. Android apps use the GoreeCloudExpressiveTheme adapter as their
outer Material theme and consume portable controls without a nested baseline
theme. Both Kotlin builds use the same deterministic token-generator output;
their plugin versions and Android target runtime must be reconciled and tested
in a real consumer before qualifying integrated adoption.


## Flutter source adapter — partial Expressive parity

Flutter clients can consume the new source-level [GC UI Flutter adapter](../flutter/gc_ui_expressive/README.md). Its eight light/dark accent palettes are generated deterministically from canonical tokens, with rounded Material 3 controls and floating compact navigation. Flutter's official Expressive component ecosystem is still evolving; this adapter does not claim full native Compose motion, spring or widget parity. Consumer apps must apply reduced-motion preferences, test platform insets and accessibility, and validate visuals on real devices. Source availability alone is not a verified downstream migration.


## Targeted downstream validation snapshot — 25 November 2026

Merged app integrations (source-level, not production releases):

| App | Framework | Source/CI evidence |
| --- | --- | --- |
| Photos | Kotlin/Compose | [PR #54](https://github.com/GoreeCloud/photos/pull/54) |
| Locations | Kotlin/Compose | [PR #33](https://github.com/GoreeCloud/locations/pull/33) |
| Database | Kotlin/Compose | [PR #33](https://github.com/GoreeCloud/database/pull/33) |
| Backup | Kotlin/Compose | [PR #55](https://github.com/GoreeCloud/backup/pull/55) |
| Keyboard | Kotlin/Compose | [PR #7](https://github.com/GoreeCloud/keyboard/pull/7) — reduced-motion/CI hardening on existing imported adapter |
| DNS | Kotlin/Compose Multiplatform + Android Material 3 Expressive | [PR #28](https://github.com/GoreeCloud/DNS/pull/28) — first-party source pinned to `gc-ui` commit `f501d92`, Android build and five PR CI jobs plus post-merge CI passed; no resolver deployment or device acceptance |
| AI | Kotlin/Compose Multiplatform + Android Material 3 Expressive | [PR #35](https://github.com/GoreeCloud/AI/pull/35) — pinned shared Kotlin source and Android Expressive host, all four workflow jobs passed on final reviewed source; no live-provider or physical-device acceptance |
| Metrics | Flutter Material 3 equivalent | [PR #38](https://github.com/GoreeCloud/metrics/pull/38) |
| Teams | Flutter Material 3 equivalent | [PR #43](https://github.com/GoreeCloud/teams/pull/43) |

[Vault PR #32](https://github.com/GoreeCloud/vault/pull/32) is **closed but not GitHub-merged** following connector timeouts. The reviewed source landed on `vault/main` at [00979f1](https://github.com/GoreeCloud/vault/commit/00979f1343576feec3826b1f12d4d97a3390eb4a); the merged-main and tested-PR Git trees are identical. Six [app CI jobs](https://github.com/GoreeCloud/vault/actions/runs/45647577022) and [CodeQL](https://github.com/GoreeCloud/vault/actions/runs/45647576997) passed. This verifies source integration only, not device acceptance or an approved production credential manager. The [Android Defaults Dialer Compose migration](https://github.com/GoreeCloud/android-defaults/issues/84) remains unimplemented; its existing programmatic Views must not be represented as Compose compliance. No device accessibility, physical display, certified keyboard or telecom acceptance, signed APK or production rollout is established by these source-level merges. The listed statuses are **dated evidence**, not a live monitoring service.
