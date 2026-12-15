# Android Expressive + Compose Multiplatform source integration fixture

**Development-only source, APK compile and emulator smoke, not a product release or signed distribution artifact.**

This isolated Gradle composite build integrates both canonical GoreeCloud UI source modules without inventing Maven publication coordinates:

- `compose-multiplatform/gc-ui-compose`: shared Kotlin semantic colors, panel and action controls.
- `android/material3-expressive/gc-ui-compose`: outer Android Material 3 Expressive theme.
- `app`: Android Activity displaying a themed common panel and a real in-memory tap count.

The fixture pins Gradle 9.4.1, AGP 9.2.0, Kotlin Compose compiler 2.4.21, AndroidX Activity Compose 1.13.0 and SDK 37.1. Composite dependency substitutions use source; both included builds retain their separately governed toolchains, which should be harmonized only after tested compatibility.

From this directory with Gradle, JDK 17 and Android SDK configured:

```sh
gradle :app:assembleDebug --no-daemon
```

## Opt-in emulator runtime smoke

The fixture's shared Kotlin panel and native Android Expressive host can also be
exercised on an **already-running disposable Android emulator**. The smoke command itself
never auto-installs, rejects physical-device serials and checks
the installed development app's package/version/permission contract before
touching anything. It restarts **only the synthetic fixture**, checks actual
Android UIAutomator accessibility labels, taps the real Compose button through
its on-screen bounds, and verifies the local counter changes from zero to one.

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

No network, login, persistence, secret handling or telemetry. The manifest requests no INTERNET permission, disables backup and cleartext traffic, and the sole action updates a local count rather than pretending to save to a service. CI additionally inspects the **merged APK manifest**. It permits only the app-scoped, signature-protected AndroidX dynamic-receiver guard when present, and rejects every other requested permission—including networking or data access—even when injected by a transitive library. CI also verifies debug signing and logs a SHA-256 receipt. Do not ship this demo or treat it as a production application.

**Evidence boundary:** successful CI compilation proves Android source linkage of the two adapters at the pinned versions. A **separate local emulator test** can now verify one real touch interaction and exposed accessibility names for this exact synthetic fixture, but CI compilation alone does not establish runtime. Neither check proves physical-device operation, human TalkBack, production-quality motion/accessibility, consumer migration, release signing or publishing.


## Availability runtime fixture

The existing development-only Activity accepts a fixed `gc_availability_fixture`
variant. The guarded smoke command tests the real Android availability component
with two native taps and requires exactly one localized feedback label after
each tap:

```sh
npm run android:emulator:smoke -- --serial emulator-5554 --availability dark-en-large
```

Cases: light-en, dark-en-large, light-ar-large, dark-ar. Larger cases use a
composition-local 2x font scale; English and Arabic copy use opposite shell
directions. This does not change the device locale or font settings. The
existing counter mode is unchanged. The hosted source-interop workflow now
passes the debug APK only after its compiled permission/signature check to
a separate fresh Ubuntu runner; it verifies the artifact hash, starts its own
disposable API 36 emulator, checks QEMU and API identity, runs the existing
counter and all four availability cases, and captures screenshots. No host
permission changes, user device access, account, or live services. If KVM is
unavailable, boot explicitly opts into the documented TCG software CPU backend
(ANDROID_I_WANT_MY_TCG=yes, required by emulator 37.3+), with a 720-second
boot deadline instead of 480 seconds for hardware acceleration. No change to
KVM access. Early emulator termination prints the diagnostic log.
This is a proposed runtime qualification path until the hosted job and visual
review actually pass, not evidence of a physical device or TalkBack.


The disposable software-emulated job uses a compact 480 × 960 logical-pixel
viewport at 160dpi, a 50-minute overall job limit and explicit 120-second ADB
command limits (normal emulator smoke retains 25 seconds). It logs each
software-mode command stage and rejects missing permission reports and stale
or failed UIAutomator dumps. These changes address performance/diagnostics;
they do not waive any native interaction, localized feedback or screenshot
assertion. The earlier software-mode run booted and installed the verified
APK but timed out before its counter smoke passed.


The shell smoke uses a fresh unique XML file under Android's shell temporary
directory for each UIAutomator attempt. It requires confirmation of the
exact dump path and a complete hierarchy, then removes only that file.
External storage is not required. Cleanup failure fails qualification.
This addresses the observed external-storage preparation failure after
successful boot, APK installation and fixture launch; actual runtime
qualification still requires a successful hosted execution.


The next runtime increment requires a completed, exact Activity launch
(`am start -W`), reports only known fixture markers when a hierarchy lacks
its expected title, and applies safe drawing insets to the availability
fixture. The disposable hosted job captures failed case screens and attempts
all four variants independently, preserving a failing aggregate result.
The earlier run passed the actual counter tap (0→1) and snapshot cleanup
but did not qualify the first availability screen. No local-user screenshots
are collected by this workflow.

A recognized Activity launch-wait timeout is provisional, not a successful
launch. Fresh accessibility snapshots must contain the expected title in the
synthetic fixture's exact package, and all actual button and feedback checks
must succeed. Unknown launch states and a reported different Activity fail.
The previous hosted failure screenshot showed the counter screen after its
launch-completion assertion failed. It does not establish availability
interaction success or production visual acceptance.


Runtime evidence may expose a text label in a child node rather than on
the clickable Compose container itself. The verifier accepts only a unique
exact-package label with an enabled, same-package clickable target whose
bounds contain that label. Foreign, disabled and out-of-bounds targets fail
before a tap. The foreground synthetic Activity requests keep-screen-on
using its own window flag, without new permissions or global settings.
The latest failed run recovered the fixture title and counter zero but
could not identify a clickable label; its screenshot was black. The exact
cause remains unconfirmed until fresh hosted qualification.
