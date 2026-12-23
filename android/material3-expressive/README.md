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
legacy reference accent/appearance pairs; it does not substitute for real-device
visual, TalkBack or motion acceptance. No Maven publication is configured. Include the module source in a consuming
app's Gradle project; do not pretend an AAR is published.

## Compose usage

    GoreeCloudExpressiveTheme(customAccent = androidx.compose.ui.graphics.Color(0xFFB13571)) {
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
The compact bar uses canonical corner radii and a centered, content-sized surface (480dp maximum),
60dp minimum destination width and 52dp minimum height, always-visible labels,
scrollable overflow, tab selection semantics and navigation-bar insets. Larger
text may increase the height. Runtime and TalkBack acceptance remain required.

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
- Any opaque sRGB accent seed is supported using the customAccent overload.
  Named enum values and the old Lagoon default are retained only for existing
  callers. No dedicated palettes, allowed-hue list or mandatory app color.
  The custom overload derives readable brand and on-brand roles in both
  appearances using neutral non-brand reference roles. Transparent colors and
  arbitrary surface/gradient styling remain app-owned, with rendered contrast review.
- With wallpaper colors disabled, Material tertiary, inverse, error-container,
  fixed and surface roles also resolve to canonical palettes. Fixed colors use
  the light brand-container pair in both appearances; inverse colors use the
  opposite appearance. No ungoverned vendor hue is used for these roles.
- Wallpaper color is **opt-in** on Android 12+ and may override GC UI brand colors.
- Consumer-supplied reduceMotion selects zero-delay snap specs for all six
  Material spatial/effect channels instead of standard animated motion.
  Consumers must still honor Android user/system animation preferences and use
  the same policy for app-owned animations outside the Material theme.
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

## Expressive type scale

The outer native theme uses `GoreeExpressiveTypography`, a system-font Material
type scale with 15 standard and 15 matching emphasized roles. Display sizes
57/45/36 sp, headlines 32/28/24 sp, titles 22/16/14 sp, body 16/14/12 sp and
labels 14/12/11 sp preserve familiar Material metrics; weight changes establish
hierarchy. Emphasized roles retain size and leading so emphasis does not change
the prescribed line metrics. Prefer bodyLarge for reading, use small labels
only for secondary information, and never disable platform font scaling.
Real layouts must still be tested at large font sizes, in RTL and with TalkBack;
unit tests do not establish rendered fit or accessibility acceptance.

## Expressive motion and shape transitions

The outer theme selects `GoreeMotion.scheme(reduceMotion)`. The default uses
Material Expressive springs; explicit reduced motion uses immediate finite
animation specs for all three spatial and three effect speeds. The reusable
`goreeAnimatedShape(emphasized)` helper animates only the corner radius from
18 dp to 26 dp by default, inheriting the theme's fast spatial spec. It can be
passed as a shape to a real stateful control. It never changes control size,
focus, semantics or actions. Keep essential state changes immediate even when
motion is enabled. These are source/JVM guarantees about the supplied specs;
components with independent animation specs, system motion settings, runtime
transitions and device visual acceptance still need separate verification.

## Adaptive Android navigation

`GoreeAdaptiveNavigation` hosts one selected destination state and switches
between the existing floating bottom bar and a rounded leading Material rail.
The initial rail threshold is a bounded available width and height of at least
600 dp and font scale no higher than 1.3. Smaller or shorter windows, larger
font scales, and an explicit `preferBottom` use the bottom bar. Host apps retain
routing, back behavior and hinge/posture handling; supply the usable pane bounds.
The wrapper applies and consumes Scaffold content insets; its content should
not repeat them. The bottom bar also consumes horizontal safe-area and IME
insets. Use 3–5 concise, meaningful destination labels. These layout
candidates need rendered tests at real sizes, including very narrow windows,
large text, RTL, IME and physical foldables; automatic hinge handling and
accessibility certification are not claimed.
