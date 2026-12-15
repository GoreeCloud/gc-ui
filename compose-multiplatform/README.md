# GoreeCloud UI — Compose Multiplatform source library

**Status: source-level alpha; no published Maven coordinates, supported binary, installed application or physical-device acceptance.**

This is GoreeCloud's standard **shared Kotlin presentation toolkit**, located inside the design-authority repository. It is a separate Gradle build so the existing web npm package and the currently reviewed Android Material 3 Expressive adapter are not disrupted.

- Canonical source: ../tokens/gc.tokens.json; the library does not define a competing brand palette.
- Android: **Material 3 Expressive remains mandatory**. Android applications use the adjacent [Android Material 3 Expressive adapter](../android/material3-expressive/README.md) for their outer Material theme and can render the theme-agnostic shared controls under it. Do not nest a second MaterialTheme over the Android expressive theme.
- iOS: use GoreeCloudMultiplatformTheme for shared Kotlin UI. Native iOS navigation, safe areas, VoiceOver, permissions and packaging remain consumer responsibilities.
- Linux: Compose Multiplatform is **not** an approved primary graphical UI (Qt Quick 6.12.0, Flutter Linux Desktop or Slint only). Kotlin shared state/business logic can coexist with an approved primary Linux UI but this library is not a Linux UI exemption.
- Browser apps: principal UI still uses Next.js, React, Vue or SvelteKit; this Gradle module does not establish a compliant primary web app.
- Windows/macOS: target adoption requires separate project justification and actual compilation/acceptance; no desktop targets are currently configured in this module.
- GoreeShield owns privacy; Wardveil owns security; Mesh integration and Identity access control are not implemented by presentation controls.

## Pinned evaluation toolchain

Gradle 9.4.1, JDK 17+, Kotlin and Compose compiler plugins 2.4.21, Compose Multiplatform plugin 1.12.2, AGP 9.2.0 and Android SDK 37.1. These are source dependency declarations, not verified published-binary guarantees. Before consuming, verify dependency licenses, advisories, repository provenance and application-specific minimums. Android/iOS CI jobs and real devices must independently validate behavior.

## Generate and build

From the repository root:

    node scripts/generate-compose-tokens.mjs --check
    node --test tests/compose-multiplatform-contract.test.js

From this directory, with Gradle 9.4.1 installed and Android SDK configured:

    gradle :gc-ui-compose:assemble --no-daemon

Intel iOS simulator (iosX64) is not configured because the evaluated Compose 1.12.2 dependencies did not expose a compatible ios_x64 variant. Apple Silicon devices/simulators remain targets.

A compiled Android source-interoperability fixture also exists at
[samples/android-compose-integration](../samples/android-compose-integration/README.md).
[GitHub Actions 44705429234](https://github.com/GoreeCloud/gc-ui/actions/runs/44705429234)
successfully linked this module under the Android Material 3 Expressive outer
theme into one debug APK. This is source-build evidence, **not** a verified
consumer integration or physical-device acceptance.

An independent macOS Apple Silicon CI workflow at
[`.github/workflows/compose-ios.yml`](../.github/workflows/compose-ios.yml)
is configured to **compile** the shared Kotlin UI for the
`iosSimulatorArm64` target. Source compilation is a narrower check than
running an iOS app in the simulator or testing on an iPhone. The workflow's
pass/fail status must be verified from the exact source commit before citing
it as implementation evidence; it does not sign, publish or package an iOS
application.

An Apple build needs macOS, Xcode and signing/CI infrastructure:

    gradle :gc-ui-compose:compileKotlinIosSimulatorArm64 --no-daemon

The module is **not** published to Maven and cannot be consumed by adding an invented artifact coordinate. Include it as source or use a configured composite build, validate dependency resolution, then compile your consumer.

## Example shared UI

Any opaque sRGB accent seed is supported; legacy named accent identifiers
exist only for compatibility. The custom overload derives readable action
roles for each appearance. App-owned surface and gradient choices remain
unrestricted subject to actual rendered contrast. Android uses its own
Expressive theme host.

    GoreeCloudMultiplatformTheme(customAccent = androidx.compose.ui.graphics.Color(0xFFB13571)) {
        GoreeCloudPanel {
            GoreeCloudAction(label = "Save", onClick = ::save)
        }
    }

On Android use GoreeCloudExpressiveTheme as the *outer theme* instead of GoreeCloudMultiplatformTheme. Navigation callbacks are never placeholders: the consumer owns verified routing, authorization and availability feedback.

## Validation and rollout boundary

Automated source-contract tests check deterministic parity between the generated Android and common Kotlin palettes, dependency declarations, portable API surfaces, and framework boundaries. A successful common metadata compile is not iOS/Xcode, Android device, accessibility, runtime, release, deployment or downstream adoption evidence. See [architecture and phased rollout](../docs/COMPOSE_MULTIPLATFORM.md).

## Functional glyph resources (preview)

The [Keyline native vector exporter](../docs/ICONOGRAPHY.md#native-vector-resource-export) creates selected 24dp Android VectorDrawable XML resources usable as inputs to a configured Compose Multiplatform resource pipeline. Keep the MIT notice and source manifest with the consumer's asset inventory. This repository tool does not add a resource dependency to this module; Android resource linkage is tested separately from Compose compilation and iOS runtime acceptance.

## Task feedback — advanced shared Kotlin source preview

GoreeTaskFeedback and GoreeCloudTaskFeedback render the same caller-owned task
contract as the Flutter feedback preview, under the host Material theme (the
Android Expressive theme on Android). The model accepts measured Long counts
or unknown duration, validates the range, requires explicit completion
confirmation, and keeps incomplete values below a full progress fraction
even near Long.MAX_VALUE.

    GoreeCloudTaskFeedback(
        state = GoreeTaskFeedback(GoreeFeedbackPhase.Failed, done = 1, total = 3),
        label = "Document review",
        status = "Unable to load the next document",
        actionLabel = "Retry",
        onAction = ::retryFromConsumer
    )

Status and action text must be localized by the consumer and describe actual
operation state. The component uses the host's existing semantic colors,
visible counts, determinate range semantics, rounded tracks and an optional
48dp recovery control. Determinate drawing is static. Unknown-duration
animation is conservatively off by default; consumers must supply actual OS
motion/contrast preferences before enabling it. No transport, task execution,
authentication, retry implementation, or OS notification delivery is included.

Local evidence, December 11, 2026: the four common model tests were compiled
and executed on JVM using the installed Kotlin 2.2.21 and JUnit 4.13.2; five
existing Compose source-contract tests passed. The pinned Gradle 9.4.1 Android
build failed during offline plugin resolution because Kotlin 2.4.21 was not
cached; no Compose source compilation or platform render is asserted. Keep
the pinned project dependencies intact. Dedicated hosted Android and iOS
compile gates, native visual/accessibility testing and actual consumer
integration remain outstanding.
