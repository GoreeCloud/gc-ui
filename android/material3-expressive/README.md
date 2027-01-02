# GoreeCloud UI for Android — Material 3 Expressive

This is the source of the shared Android library. [Releases](https://github.com/GoreeCloud/gc-ui/releases) carry it as
finished files from 1.3.0 on, and source here can be newer. It is not an app or proof that any app has adopted it.

## Build

From this folder (Gradle 9.4.1 / JDK 17 / Android SDK platform 37.1):

    gradle :gc-ui-compose:assembleDebug

Android Studio can open this folder as its own Gradle project. The module uses
Material 3 1.5.0 stable, Compose 1.13.0, AGP 9.2.0 and Kotlin Compose plugin 2.2.10.
The Android CI also executes on-JVM palette contract tests for all ten
legacy reference accent/appearance pairs; it does not substitute for real-device
visual, TalkBack or motion acceptance.

## Release files

The library and the web package share one version, the one in the root `package.json`. From the repository root:

    gradle -p android/material3-expressive checkApi
    node scripts/android-library-release.mjs android/material3-expressive/build/release/files/v<version>

This builds the library, its Gradle and Maven descriptions and its source, then writes `SHA256SUMS`. It publishes
nothing. Hosted checks build the files twice in separate folders and require identical results, then build a
[small app](../../samples/android-library-consumer/README.md) that uses only those files.

[The public API list](gc-ui-compose/api/gc-ui-compose.api) names everything an app may use. `checkApi` fails when the
finished library differs from it. After an intended change, run `writeApi`, review every changed line, and commit it.
From 1.3.0 on, removing or changing a listed line needs a new major version.

Apps need Android SDK 37.1 to build and Android 8 (API 26) or later to run. The library brings Compose 1.13.0 and
Material 3 1.5.0 with it, and needs no extra shrinking rules.

An app can download a release straight from GitHub. Add this to `dependencyResolutionManagement`
in `settings.gradle.kts`, then use `com.goreecloud.ui:gc-ui-compose:<version>`:

    exclusiveContent {
        forRepository {
            ivy {
                url = uri("https://github.com/GoreeCloud/gc-ui/releases/download")
                patternLayout { artifact("v[revision]/[artifact]-[revision](-[classifier]).[ext]") }
                metadataSources { gradleMetadata() }
            }
        }
        filter { includeModule("com.goreecloud.ui", "gc-ui-compose") }
    }

Use an app theme without a title bar, such as `Theme.Material.Light.NoActionBar`, and call `enableEdgeToEdge()`. A
platform title bar covers the top of the screen and blocks taps there.

Pin the checksum with Gradle's dependency verification. Remove the app's own copy of the library source at the same
time, so the two cannot mix.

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

## Frosted glass

In development for 1.4.0. Android 12 or later can show it; older versions stay solid.

    val glass = remember { GoreeFrostedGlassChoice.load(context) }   // startsOn = true to begin with glass
    GoreeCloudExpressiveTheme {
        GoreeFrostedGlass(glass.isOn) {
            GoreeEdgeToEdgeNavigation(destinations, selectedId, onSelect) { padding ->
                LazyColumn(contentPadding = padding) { /* the page */ }
            }
        }
    }

- `GoreeFrostedGlassSetting(glass)` is the switch for the settings screen. The choice is remembered. An app that always
  wants glass passes `true` and leaves the switch out.
- `GoreeEdgeToEdgeNavigation` runs the page behind the floating bar. In your own `Scaffold`, wrap the page in
  `GoreeBehindGlass` and give the padding to the list as `contentPadding`, not to the page as `Modifier.padding`.
- `GoreeGlassSurface` is a floating surface for your own bars and panels. Glass inside the page itself stays solid.
- It turns solid by itself in battery saver, with more contrast or high contrast text, and says so in the setting.
- `GoreeExpressiveMenu`, `GoreeExpressiveBottomSheet` and `GoreeExpressiveDialog` become glass too, wherever they are
  opened from. Material's own menus and dialogs stay solid, so use these.
- `GoreeExpressiveDialog` is for a short question or notice. Set `destructive` when confirming loses something.

## Unfinished features

Use `GoreeCloudUnavailableAction` when a planned feature should be visible but does not work yet:

    GoreeCloudUnavailableAction(
        GoreeUnavailableFeature(
            state = GoreeUnavailableState.InDevelopment,
            label = "Backup automation",
            status = "In development",
            message = "Backup automation is in development."
        )
    )

Pressing it shows the message below the button and announces it politely. It takes no
action callback, so it cannot start the feature, and it is not a permission check. Do
not use it for working features that need setup or access. Localize all the text
together, and set `copyDirection` when the text direction differs from the screen.
Leave room for the button and message to grow. TalkBack acceptance remains required.

## Screenshot setting

Every GoreeCloud app needs a screenshot setting, including sensitive ones. Install it once, and it covers every screen:

    class MyApplication : Application() {
        lateinit var screenshots: GoreeScreenshots
        override fun onCreate() {
            super.onCreate()
            screenshots = GoreeScreenshots.install(this)
        }
    }

- Show `GoreeScreenshotSettings(screenshots)` in the app's settings. It offers Block, Allow until I leave, and
  Always allow. The choice works at once and also covers screen recording and screen sharing.
- Wrap each password, PIN or key screen in `GoreeSecretScreen(screenshots) { … }`, and pass `hasSecretScreens = true`
  to the setting. Do this inside a dialog too, because a dialog is a separate window. These screens start blocked
  and are never more open than the app.
- A sensitive app starts blocked, which is the default. Pass `startsBlocked = false` for other apps.
- An app with an older on/off switch passes the opposite of its old "allow" value as `startsBlocked`, so nobody's
  choice is lost.
- Remove the app's own `FLAG_SECURE` code. This setting controls that flag on every screen.
- Translate all of `GoreeScreenshotText` together.

The setting is adapted from GoreeCloud Mobile Commander (Apache-2.0). The founder approved its reuse here under MIT.

A lasting choice is saved on the device; a temporary one is not. Before Android 13, an app cannot hide only its
picture in recent apps, and the setting says so. This is not a lock and gives no other access.

## AI connection

Every GoreeCloud app has an AI section in its settings, where the person connects a GoreeCloud AI server or an OpenRouter
key. `GoreeAiSettings` is the whole page for it, and `GoreeAi` is the working part behind it.

    val ai = GoreeAi.open(context)      // once, shared across the app
    val access = ai.access()            // just before each request; null means AI is off, so send nothing

- Add a row named AI to the app's settings that opens `GoreeAiSettings(ai, screenshots, onBack)` full screen. It takes the
  app's own colors. An app without an AI feature passes `hasAiFeature = false`, and the page says so. On a tablet, pass
  `GoreeAiText(device = "tablet")`. Translate all of `GoreeAiText` together.
- An app where one person switches between accounts opens each with `GoreeAi.open(context, account)`. Every account has a
  file and an encryption key of its own. When the person asks for it, `ai.copyTo(other)` gives a new account the same
  connections, without handing the secrets to the app.
- AI is off until the person connects one, and nothing is preset. The first connection is used at once. After that,
  only `choose` changes which one is used. When a request fails, tell the person. Never try the other one.
- Send the request to `access.address` plus `/chat/completions`, with `access.secret` as a bearer token. This is the same
  for both. Do not keep, log or show the secret.
- `ai.state` is safe to show. When `mustEnterAgain` is true, the saved details can no longer be opened, so ask for them again.
- `ai.checkOpenRouter(key)` asks OpenRouter about a key. The app needs Android's internet permission for it. A key that
  manages the OpenRouter account is reported, so the app can refuse it.
- `ai.checkServer(address, token)` asks a [GoreeCloud AI server](https://github.com/GoreeCloud/ai/blob/main/docs/SERVER.md)
  about the token. It tells a refused token, a certificate that the device does not trust and another kind of service
  apart. A server address needs HTTPS, except on the device itself.
- An app that builds its own key entry puts it in `GoreeSecretScreen`.

Everything is in one file, encrypted with AES-256-GCM. Android's key storage holds the encryption key and never hands it
out. Backups and moves to a new phone leave the file out.

## Integrations

Every GoreeCloud app has an Integrations section in its settings. It lists everything the app works with today, mandatory
and optional, from GoreeCloud and from others. `GoreeIntegrations` is the whole page for it.

    GoreeIntegrations(
        listOf(server, identity, goreeUiIntegration()) + goreeAiIntegrations(ai), "Notify", screenshots, onBack
    )

- Add a row named Integrations to the app's settings that opens it full screen. Build the list while composing, so that the
  page follows every change.
- List only what works in the app now. Leave out what is planned.
- Mark what the app cannot do without as `mandatory`, and the platform systems that apply to it. Such an entry has no button
  to disconnect it, and its `about` says why.
- `goreeAiIntegrations(ai)` gives the two AI connections. They use the same saved details as the AI page, so nothing is
  entered twice. The AI page stays.
- For anything else that needs an address, token or key, the app implements `GoreeIntegrationConnection` and keeps the
  details encrypted itself. Mark tokens and keys as `secret`: they are hidden, stay out of screenshots and out of the saved
  screen. Examples in the fields are made up. Never preset a real address.
- Opening the page contacts nobody. Only `test` does, and only after a tap. Details that can never work are not saved. Without
  a connection, the person decides.
- Disconnecting asks first, and never switches to something else.
- Use the official logo of a service only when you may. Otherwise give it a line icon.
- On a tablet, pass `GoreeIntegrationText(device = "tablet")`. Translate all of it together.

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
  TalkBack and responsive layouts. No telemetry, credential access or network. Only the
  screenshot setting stores anything: the person's choice, on the device.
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
