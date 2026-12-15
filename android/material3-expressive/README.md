# GoreeCloud Material 3 Expressive — Android source adapter

| Document control | Value |
| --- | --- |
| Internal document revision | rev.1 (first explicitly numbered baseline) |
| External document version | Not assigned — prior edition unnumbered |
| Last edited | 2026-12-11T23:26:26+00:00 |

This is an alpha Kotlin / Jetpack Compose library source module, **not** a released
binary, SDK, signed APK or proof that consuming applications have adopted it.

## Build

From this folder (Gradle 9.4.1 / JDK 17 / Android SDK platform 37.1):

    gradle :gc-ui-compose:assembleDebug

Android Studio can open this folder as its own Gradle project. The module uses
Material 3 1.5.0 stable, Compose 1.13.0, AGP 9.2.0 and Kotlin Compose plugin 2.2.10.
The Android CI also executes on-JVM palette contract tests for all ten
canonical accent/appearance pairs; it does not substitute for real-device
visual, TalkBack or motion acceptance. No Maven publication is configured. Include the module source in a consuming
app's Gradle project; do not pretend an AAR is published.

## Compose usage

    GoreeCloudExpressiveTheme(accent = GoreeAccent.Lagoon) {
        // Standard Material 3 components
    }

For apps with 3–5 primary destinations, place GoreeFloatingNavigationBar in a
Scaffold bottomBar, reserve scaffold contentPadding for scrolling content,
and use the supplied onDestinationSelected callback for real navigation.
Destination IDs must be distinct and nonblank, labels must be nonblank, and
selectedId must identify an existing destination. A tap on the already-selected
destination does not emit another navigation event. The host still enforces
route authorization and pending-action availability; this UI does not grant access.
Changing the destination list requires selecting a valid ID before composition.

## Visible unfinished features (development candidate)

Use the shared native control for intended functionality that is not yet implemented:

    GoreeCloudUnavailableAction(
        feature = GoreeUnavailableFeature(
            state = GoreeUnavailableState.InDevelopment,
            label = "Backup automation",
            status = "In Development",
            message = "Backup automation is in development."
        )
    )

Localize all copy together. Supply optional `copyDirection` (Compose TextDirection) when the localized copy differs from the surrounding interface; null preserves the ambient text style. The action uses the medium theme shape (18dp under GoreeCloudExpressiveTheme), 16dp horizontal and 12dp vertical content padding, centered wrapping, 8dp feedback separation and a minimum 48dp target. Consumers must allow vertical growth. Direction is not automatic translation; device rendering and TalkBack remain separate acceptance gates. The Material button reveals a persistent polite live-region explanation and has no operational callback. The state is not a permission boundary. Keep real setup and beta controls on their operational paths with separate authorization. Unit tests check the data contract; compile and device/TalkBack acceptance are separate, and consumer integration is not implied.

## Contracts

- Canonical JSON: ../../tokens/gc.tokens.json
- Rebuild generated Kotlin: node scripts/generate-compose-tokens.mjs --write
  (run from the repository root).
- Check reproducibility: node scripts/generate-compose-tokens.mjs --check.
- Accents: Iris, Lagoon, Ember, Moss; light and dark are supported.
- Wallpaper color is **opt-in** on Android 12+ and may override GC UI brand colors.
- Consumer-supplied reduceMotion uses standard Material motion instead of Expressive;
  the consumer must additionally honor its Android user/system animation preferences.
- Keep Cloud Lens floating with a solid fallback; retain rounded shapes, safe insets,
  TalkBack and responsive layouts. No storage, telemetry, credential access or network.
- Color candidates remain provisional until founder visual and device acceptance.

Other approved Android stacks (Flutter, React Native + Expo, Kotlin Multiplatform +
Compose Multiplatform) must implement the same GC UI and expressive behavior through
compatible supported components. This Kotlin module does **not** satisfy their
framework or runtime requirements by itself.


## Compose Multiplatform interoperation

The in-repository [shared Kotlin UI module](../../compose-multiplatform/README.md)
provides common palette, panels, buttons and navigation primitives. Android apps
must use GoreeCloudExpressiveTheme from **this** module as the outer Material
theme and may render those portable components underneath it. Avoid nesting
GoreeCloudMultiplatformTheme on Android; that would replace the Android expressive
motion/appearance host. The separate Gradle builds declare different Kotlin/plugin versions; the
[development-only Android interop fixture](../../samples/android-compose-integration/README.md)
compiled both actual source modules into one debug APK in
[CI run 44705429234](https://github.com/GoreeCloud/gc-ui/actions/runs/44705429234).
A production consumer must still verify its own dependency graph, runtime,
device behavior and accessibility. No consumer adoption is claimed.

## Functional glyph resources (preview)

Use the [Keyline native vector exporter](../../docs/ICONOGRAPHY.md#native-vector-resource-export) to select vector XML resources for a consumer's drawable directory. Tint through the existing Material 3 Expressive theme, preserve upstream licensing, and label controls accurately. The converter and Android resource compile/link fixture do not certify consumer or device acceptance.
