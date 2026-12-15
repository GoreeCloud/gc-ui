# GoreeCloud Material 3 Expressive — Android source adapter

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

## Contracts

- Canonical JSON: ../../tokens/gc.tokens.json
- Rebuild generated Kotlin: node scripts/generate-compose-tokens.mjs --write
  (run from the repository root).
- Check reproducibility: node scripts/generate-compose-tokens.mjs --check.
- Accents: Iris, Lagoon, Ember, Moss, and explicitly selectable Neutral;
  light and dark are supported. Lagoon remains the compatibility default.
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
