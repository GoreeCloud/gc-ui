# Compose + Android Expressive — emulator runtime QA

**Status:** development-only synthetic fixture test. Does not certify a physical
Android device, TalkBack, Android release signing, production app installation or
consumer adoption. GoreeCloud UI still follows the independent Stable release
and founder visual/assistive-technology acceptance gates.

## Tested on November 20, 2026

- Source revision: protected main `1c2db317afa0a8e8132d6b6639b25fa5dd0a78de`.
- Fixture: `samples/android-compose-integration`, one Android Gradle composite that
  imports both in-repository Compose Multiplatform controls and the Android
  Material 3 Expressive outer theme.
- An isolated Linux offline Gradle 9.5.0 build assembled the dev APK after
  reviewing the in-repository source; hosting CI builds use pinned Gradle 9.4.1.
  Local file SHA-256:
  `3f4113408d1640a98d85d1cf004e0a8dd91ff75d4accc0d65cec3dcf624b9fa3`.
  Size: 12,933,585 bytes. Package
  `com.goreecloud.ui.samples.interop`, version `0.0.0-dev`.
- APK verified with Android SDK `apksigner`; the merged manifest requests
  only the app-specific signature-protected AndroidX
  `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. It does not request INTERNET,
  contacts, camera, microphone or storage access. CI separately guards this
  permission boundary on compiled APKs.
- A hardware-accelerated Android API 36 x86_64 AVD
  `GC_UI_QA_TABLET_API36` was run in read-only, no-snapshot, no-window,
  no-metrics mode. It is an emulator, **not** a physical Android phone.
- At 1280×800 and density 160 in light mode, the Activity launched, its
  native Compose accessibility tree exposed the local title, count, button
  and no-live-services disclaimer. Two real input taps changed the displayed
  counter from 0 to 2; no matching FATAL EXCEPTION was found in sampled logs.
- At 1080×1920 and density 420 in dark mode, the same Activity and labels
  rendered and a tap changed the count from 0 to 1; the screenshot was
  visually inspected for legible text, canonical colors, button shape and
  clipped/obscured content. The screenshot demonstrated the fixture, not a
  final designed consumer app. Changing device configuration re-creates
  in-memory fixture state; no data persistence is claimed.

## Reproducible, fail-closed developer test

From a verified `gc-ui` checkout:

```sh
gradle -p samples/android-compose-integration :app:assembleDebug --no-daemon
# Explicitly install only on your own disposable emulator, never a user phone:
adb -s emulator-5554 install -r samples/android-compose-integration/app/build/outputs/apk/debug/app-debug.apk
npm run android:emulator:smoke -- --serial emulator-5554
```

The script `scripts/verify-android-emulator.mjs` requires an explicitly named
already-online `emulator-NNNN` and kernel `ro.kernel.qemu=1`. It fails closed
for a physical/ambiguous device, unfinished boot, absent/wrong-version fixture,
or unrelated merged permissions. It never discovers devices, installs an APK,
mutates user data, toggles system colors, launches network services or saves
telemetry. It restarts only its known synthetic test Activity, reads the native
accessibility hierarchy, touches the visible Compose button and verifies the
counter changed 0→1 in the original fixture. Its uniquely named temporary Android XML file is removed
after use. Source-only contract tests use a fake ADB executable so ordinary
Node CI cannot touch a real device.

Do not run the smoke command on an emulator containing valuable data; it
intentionally restarts the synthetic fixture. The emulator owner is responsible
for startup/shutdown, safe display settings, and snapshot protection. No
emulator is launched automatically by the npm command.

## Remaining acceptance

Independent device, platform/browser and assistive-technology acceptance
remains **OPEN**: actual Android handset/tablet runtime, TalkBack exploration,
rotation/insets across device manufacturers, screen zoom and font magnification,
user-facing onboarding/navigation and real consumer route/data behavior,
battery/performance, and founder visual approval. The source CI and emulator
smoke do not themselves satisfy Stable 1.0 release controls or app adoption.


## December 11, 2026 feedback integration increment (draft)

The fixture now consumes the shared Compose feedback API under the Android
Expressive outer theme. Three bounded local tap actions update the measured
count from 0 through 3; only the third confirms completion. The recovery
action resets the local session. Safe-area padding and native vertical
scrolling keep the fixture usable on smaller displays. No network, storage,
new permissions, or published app are introduced.

The updated smoke runner rejects unparseable permission evidence and refuses
disabled or foreign-package button nodes. It checks the actual count/status
at each step and after reset. The native CI job retains the existing merged
manifest, debug signature and SHA-256 checks and uploads short-lived
source-bound debug evidence for explicitly authorized emulator QA. Local
mock and source-contract tests are not evidence that the new APK has run.
The previous November runtime record remains historical evidence only.

### Verified emulator receipt — initial PR #254 source

- PR head: 6258d802f224fa6218179d66af9d32106c755f39.
- Hosted source-interop run: 48859243817; artifact 16562157238.
- Recorded synthetic checkout: dbbf06ed9200e25ec9f7d0c35deed47b4fc469a1.
  Its Git tree was independently matched to the PR head tree.
- APK SHA-256: 34658cf6d626dcf7e90a825ac3b0ce55a031890921e03c98c270126014bd163c.
- Independently checked SHA-256, debug signature, exact dev package and
  version, allowed AndroidX permission; the hosted job also verified its
  signature protection. Fresh install only on verified QEMU API 36
  emulator-5554 (GoreeCloud_AndroidPreview_API36), 1080x2340, density 440,
  light mode. No existing fixture was replaced.
- Actual smoke exit 0: 0→1→2→3→0, visible measured counts and task
  status, enabled fixture-owned buttons, completion and reset.
- Reset screenshot inspected: content was readable and unclipped, but
  system status-bar icons had low contrast against the light background,
  and the enclosing generic panel was visually oversized. This is NOT
  independent premium visual acceptance.
- Follow-up source correction: Activity enableEdgeToEdge before setContent,
  retained safeDrawingPadding, divider-separated content without the panel.
  This requires a new hosted build and runtime screenshot audit.
- Evidence is for the original APK only; no physical device, TalkBack,
  production consumer, iOS runtime or Stable release claim.

## December 15, 2026 consolidation review

The three commits from #253 and #254 were applied without conflicts to
current main a8581576dd03e63dd13cca66e51d73291c128f5b in a separate review
worktree, preserving both original branches and PRs. The native source,
sample, emulator runner and interoperability workflow paths are identical
to the previously verified 5ba0c861040d522ca54750bb63717ef8e8ea68c0 revision.
Full local source suite: 390/390; targeted native source/mock tests: 13/13;
offline package verification: 31 public specifiers, 51 files, SHA-512
rechecked. No dependency, version or publication-lock changes.

Prior exact-revision runtime receipt (not current-head build evidence):
[hosted Android build 48860198113](https://github.com/GoreeCloud/gc-ui/actions/runs/48860198113),
[artifact and appearance evidence](https://github.com/GoreeCloud/gc-ui/issues/8#issuecomment-7632467704).
Original revised checkout e9687842554012ca2c20c79921771b9591e39fe4,
APK SHA-256 ebf2aac795a3f0106f5c2945f69cb16ad215d5f9a121a61ac3cc3df92af6d3ba.
Both API 36 emulator light/dark 0→3→0 runs passed, with eight real touch
actions and two reset screenshots reviewed; system-bar contrast corrected
and generic outer panel removed. Screenshot SHA-256 values independently
rechecked on December 15:
- light: 5aea342f212db51ca8503a8efbe2e6603b01b2601f6528caa3ce88514ec4636a
- dark: 2b25b53b8032792b275b824ee5c34f7647ecc429b347ec7e78231f79f7654ffc

The older #253 cross-engine run ended cancelled and is not a pass.
Although the #254 stacked head passed seven checks, current-main
integration requires fresh exact-head hosted qualification. No physical
device, TalkBack, independent premium acceptance, consumer deployment,
or Stable/Anchor designation is asserted. Keep the private 1.1.1
maintenance/archive review separate.

## Native visual laboratory evidence integrity

Use the source-bound debug APK and its independently obtained SOURCE_COMMIT and
SHA256SUMS receipt from the interop build. On a dedicated disposable emulator,
capture the synthetic lab only, never personal or unrelated app content.
Record each PNG's name, width, height, byte length and SHA-256, along with its
actual configuration. Keep APK, receipt and captures outside the source tree.

The offline verifier accepts a JSON object with schemaVersion 1, kind
`android-visual-lab-evidence`, status `development-evidence-not-stable`,
packageName `com.goreecloud.ui.samples.interop`, versionName `0.0.0-dev`,
sourceSha, apkSha256 and captures. Each capture contains name
(`gc-ui-android-*.png`), width, height, bytes, sha256, formFactor (phone/tablet),
section (controls/text/menus), appearance (light/dark), accent
(neutral/iris/lagoon/ember/moss), deviceKind (emulator/physical), androidApi,
densityDpi, fontScale, direction (ltr/rtl), navigation (bottom/rail),
reducedMotion (boolean) and capturedAt (ISO timestamp).

Run with the expected SHA and digest from the trusted build receipt, not from
the untrusted capture manifest:

```sh
node scripts/verify-android-visual-evidence.mjs \
  --source-sha "$SOURCE_COMMIT" --apk-sha "$APK_SHA256" \
  --apk app-debug.apk --manifest receipt.json --screenshots captures
```

The checker compares APK and screenshot bytes to the receipts, checks PNG
headers/dimensions, rejects unexpected files and reports missing baseline
combinations (phone/tablet × three sections × light/dark). A partial set is
valid development evidence but not complete baseline coverage. Even complete
coverage does not prove the files came from the stated device, validate the
full PNG encoding, prove visual quality or satisfy release gates. Palette,
large text, RTL, reduced motion, input gestures, dynamic wallpaper and actual
TalkBack require separate observed review. No runtime screenshot has been
created by this verifier. It never calls ADB or changes release status.

### Dedicated laboratory screenshot capture

The owner explicitly installs the trusted development APK on an already-running,
disposable GC_UI_QA_PHONE_API35 or GC_UI_QA_TABLET_API36 emulator and opens the
visual lab manually. Use a private existing output directory outside the
checkout. Supply the expected source SHA and APK digest from the build artifact.

```sh
GC_ANDROID_LAB_ACK=dedicated-synthetic-lab node scripts/capture-android-lab.mjs \
  --serial emulator-5556 --source-sha "$SOURCE_COMMIT" --apk-sha "$APK_SHA256" \
  --output /private/qa/gc-ui-android-controls-light.png
```

The tool verifies the dedicated AVD, installed APK digest, development package
permissions and foreground visual-lab Activity before capture and checks the
foreground and installed APK again afterward. It neither installs, launches,
taps, changes settings nor overwrites existing files. The PNG and printed
receipt are development evidence only. Record the actual appearance, selected
section, density, font scale, navigation and motion configuration separately
and review the screenshot; the filename is not proof of those settings.
Never use on a personal or shared-use emulator. Foreground checks reduce but
cannot eliminate race conditions; visually inspect and redact before sharing.
