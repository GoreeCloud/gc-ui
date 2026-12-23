# Android Expressive + Compose Multiplatform source integration fixture

**Development-only source and APK compile smoke, not a product release or signed distribution artifact.**

This isolated Gradle composite build integrates both canonical GoreeCloud UI source modules without inventing Maven publication coordinates:

- `compose-multiplatform/gc-ui-compose`: shared Kotlin semantic colors, panel, action and task-feedback controls.
- `android/material3-expressive/gc-ui-compose`: outer Android Material 3 Expressive theme.
- `app`: Android Activity displaying a themed content-first surface and a bounded, measured in-memory tap task.

The fixture pins Gradle 9.4.1, AGP 9.2.0, Kotlin Compose compiler 2.4.21, AndroidX Activity Compose 1.13.0 and SDK 37.1. Composite dependency substitutions use source; both included builds retain their separately governed toolchains, which should be harmonized only after tested compatibility.

From this directory with Gradle, JDK 17 and Android SDK configured:

```sh
gradle :app:assembleDebug --no-daemon
```

## Opt-in emulator runtime smoke

The fixture's shared Kotlin controls and native Android Expressive host can also be
exercised on an **already-running disposable Android emulator**. This step is
strictly local, never auto-installs, rejects physical-device serials and checks
the installed development app's package/version/permission contract before
touching anything. It restarts **only the synthetic fixture**, checks actual
Android UIAutomator accessibility labels, taps the real Compose button through
its on-screen bounds, and verifies the local task progresses from zero to three confirmed taps and resets to zero.

From repository root, first build and **explicitly install only on your own test
emulator** (not a user phone), then run:

```sh
adb -s emulator-5554 install -r samples/android-compose-integration/app/build/outputs/apk/debug/app-debug.apk
npm run android:emulator:smoke -- --serial emulator-5554
```

Substitute your own verified emulator serial. The command requires an online
QEMU emulator and already-installed `0.0.0-dev` fixture, never enumerates
devices, never alters system theme/density, and removes its temporary accessibility
XML. The owner should separately verify dark/light, phone/tablet geometry,
touch targets and screenshots; see [runtime QA boundaries](../../docs/ANDROID_EMULATOR_RUNTIME_QA.md).

No network, login, persistence, secret handling or telemetry. The manifest requests no INTERNET permission, disables backup and cleartext traffic, and the fixture actions only update or reset a local count rather than pretending to save to a service. CI additionally inspects the **merged APK manifest**. It permits only the app-scoped, signature-protected AndroidX dynamic-receiver guard when present, and rejects every other requested permission—including networking or data access—even when injected by a transitive library. CI also verifies debug signing and logs a SHA-256 receipt. Do not ship this demo or treat it as a production application.

**Evidence boundary:** successful CI compilation proves Android source linkage of the two adapters at the pinned versions. A **separate local emulator test** can now verify one real touch interaction and exposed accessibility names for this exact synthetic fixture, but CI compilation alone does not establish runtime. Neither check proves physical-device operation, human TalkBack, production-quality motion/accessibility, consumer migration, release signing or publishing.


## Source-bound debug build evidence (development only)

The source-interop workflow retains a verified debug APK, SHA256SUMS and
SOURCE_COMMIT in the short-lived gc-ui-android-interop-debug artifact.
For a particular PR/run, verify the recorded checkout commit against the
intended source revision and run sha256sum -c SHA256SUMS in the extracted
artifact directory before using the APK. Pull-request runs may use a synthetic
merge commit; do not confuse the checkout SHA with a PR head SHA.
Never install the debug artifact on a physical or production device.

The expanded smoke script checks three actual local taps, measured counts,
confirmed completion, and reset. It refuses missing permission evidence and
disabled or foreign accessibility nodes before tapping. Source/mock tests
do not establish emulator execution; an exact verified APK must be explicitly
installed on a disposable emulator before running the test.


Runtime audit, December 11, 2026: the prior PR #254 APK ran on the
GoreeCloud_AndroidPreview_API36 emulator and passed the full 0→3→0
touch/feedback workflow. Its reset-state screenshot exposed low-contrast
system status-bar icons and an oversized enclosing panel. The follow-up
source uses Activity edge-to-edge setup, safe drawing insets and continuous
divider-separated content instead. The revised visual state is not yet
runtime-qualified; the earlier receipt must not be reused for it.

## Android Expressive visual lab (development only)

The existing integration screen provides an explicit **Open Android visual lab**
action to a non-exported Activity. The lab renders the actual in-repo button,
segments, switch, slider, animated shape, search and composer APIs. Switch light
and dark, cycle all five accents, and toggle the explicit reduced-motion policy.
All actions change in-memory synthetic state only. The original tap smoke path
is retained. Build the source-bound APK through the existing interop workflow.
Rendering, accessibility traversal, keyboard interactions and screenshots need
a separate disposable-emulator or physical-device acceptance receipt; this
fixture is not that receipt and must never be shipped as a product.

The expanded lab uses the actual adaptive navigation host with three destinations:
Controls, Text and Menus. The explicit bottom-navigation preference enables
comparison on wider windows. Menus includes a dropdown, searchable command
list, disabled settings action and modal sheet; all receipts are local.
The workspace consumes the adaptive host's insets rather than padding them
twice. Verify phone/tablet layouts, menu dismissal, disabled rows, IME and
large-text behavior on a dedicated emulator before claiming visual acceptance.

## Keyline glyphs

The visual lab's Glyphs screen draws twelve generated Keyline vectors with Android's own
`painterResource` and `Icon`: one symbol in all eight styles, and four chosen by purpose.
`node scripts/generate-keyline-compose-fixture.mjs --check` confirms that the files and the
packaged MIT license match the pinned source; `--write` regenerates them.
