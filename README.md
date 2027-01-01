# GoreeCloud UI

Internal document revision: rev.1. External document version: not assigned. Last edited: 2027-01-01T04:00:00+00:00.

**Official identity:** The founder-approved Aperture Weave [logo, favicon and interface artwork](docs/OFFICIAL_IDENTITY.md) are centrally maintained in GoreeCloud/brand-assets and integrated into the experimental lab. Consumer visual acceptance remains separate from Stable release status.

**Rejected identity experiment:** The founder reviewed **Frame Relay v1** on November 15, 2026 and rejected its visual design. See the [archived design decision](docs/OFFICIAL_IDENTITY.md#november-15-founder-rejection-of-the-frame-relay-experiment). It is **not an active candidate** and must not be adopted. The founder-approved interim Aperture Weave asset pins remain unchanged. A genuinely new identity is still needed.


**Clear by default. Consistent by nature. Fluid by design.**

GoreeCloud UI (GC UI) is the mandatory design language for GoreeCloud-controlled applications, websites, dashboards and future operating-system interfaces. It synthesizes ergonomic layout, adaptive semantic color and purposeful translucent depth into an original visual system.

> **Stable releases** are on the [GitHub releases page](https://github.com/GoreeCloud/gc-ui/releases). Stable covers only what a release lists: the web foundation and, from 1.3.0, the shared Android library. It does not cover later source, the Studio, preview controllers, other native kits or apps that use it. Nothing is published to the npm registry.

## Releases

Each [release](https://github.com/GoreeCloud/gc-ui/releases) lists its files and what changed. Source in this repository can be newer. Download the web archive and `SHA256SUMS`, then check the archive before installing it:

```sh
sha256sum -c --ignore-missing SHA256SUMS
npm install ./goreecloud-ui-<version>.tgz
```

The latest release is [1.3.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.3.0). A new minor version keeps everything Stable in the one before, which is also the version to go back to. Before upgrading, read what changes in the [changelog](https://github.com/GoreeCloud/gc-ui/blob/main/CHANGELOG.md).

Android apps add the shared library with Gradle instead. See [how to add it](https://github.com/GoreeCloud/gc-ui/blob/main/android/material3-expressive/README.md#release-files).

## Official links in settings (experimental source contract)

The [official-links registry and adoption contract](docs/OFFICIAL_LINKS.md) centralize ecosystem and product-specific destinations, preserve unverified social destinations as pending, and provide a pure offline projection with focused tests. This is source-only and does not expand Stable scope or imply any consumer implementation.

## Android: Material 3 Expressive foundation

The founder requires Material 3 Expressive as the design foundation for all GoreeCloud Android interfaces. This mandate was reaffirmed on December 15, 2026; GC UI owns the app identity, premium non-card-first layout and per-consumer acceptance. The shared Compose library lives in [android/material3-expressive](android/material3-expressive/README.md); it supports arbitrary accent colors and legacy compatibility examples from semantic tokens, provides a Compose Material 3 1.5.0 theme and floating navigation. The library and its integration with shared Kotlin UI have **compiled successfully in CI**. See the [Android adoption contract](docs/ANDROID_MATERIAL3_EXPRESSIVE.md) and [source-linked Android integration fixture](samples/android-compose-integration/README.md). It is released as finished files from 1.3.0 on. A release is not proof that any app has adopted it, and it is not an acceptance of any app's device runtime. Other approved Android stacks still require independently verified equivalents.

## Compose Multiplatform: shared Kotlin UI foundation (alpha source)

**Founder direction, November 20, 2026:** Compose Multiplatform is the standard shared Kotlin UI toolkit for applicable GoreeCloud clients, implemented in the [in-repository Kotlin library](compose-multiplatform/README.md). The [Android Material 3 Expressive adapter](android/material3-expressive/README.md) remains the mandatory Android theme host; portable controls inherit its MaterialTheme. Both adapters derive identical palettes from canonical JSON using one deterministic generator. **Native build evidence is now verified:** Android Compose/Expressive sources compiled together into a debug APK ([CI run](https://github.com/GoreeCloud/gc-ui/actions/runs/44707580568)), and the shared iOS Simulator ARM64 Kotlin source compiled on macOS Apple Silicon ([CI run](https://github.com/GoreeCloud/gc-ui/actions/runs/44708860031)). These checks do **not** establish a published SDK, iOS app build, device runtime, manual accessibility acceptance, or migration of any consumer.

Linux graphical clients must still use Qt Quick 6.12.0, Flutter Linux Desktop or Slint as their primary UI; browser apps retain their approved web frameworks. Other non-Kotlin Android stacks remain governed by the canonical Android framework standard. See [architecture, evidence and rollout](docs/COMPOSE_MULTIPLATFORM.md). The npm web package scope and Stable 1.0 web-first roadmap are unchanged.

## Implemented here

- **Cloud Canvas / Cloud Surface / Cloud Lens** material hierarchy with solid-glass alternatives.
- Unrestricted application and user color choices, independent light/dark appearances, semantic roles and accessibility fallbacks. Legacy named colors are compatibility fixtures only.
- Shared tokens for color, typography, four-pixel spacing, shape, elevation, motion, icon size, control dimensions, breakpoints and z-index.
- Native-first styled buttons, cards, form fields, switches, tabs, chips, badges, alerts, dialogs, accordions, drawers, range sliders, breadcrumbs, steppers, structured detail lists, toolbars, **adaptive collapsible tablet/desktop/web navigation rails**, navigation tables, toasts, progress and loading patterns.
- An original 24px line-glyph icon set with optional GC icon custom element, plus separately loadable MIT-licensed Keyline SVG sprites.
- Framework-independent JS utilities for themes, reactive custom accents on OS appearance changes, tabs, native disclosure groups, roving button selection, range outputs, modal drawers, dialog focus return and toasts.
- Static reference lab, tests, GitHub CI and machine-readable design authority registry.

There is no tracking, persistence, network access, third-party font, or bundled outside artwork.

The availability-feedback controller now also captures planned form submissions (including Enter and requestSubmit) and planned submitters, without altering implemented forms. Real backend permissions remain independent.

## Planned-feature feedback (alpha)

The shared `initAvailabilityFeedback()` controller keeps intentionally planned native button/link actions visible and announces truthful, accessible "Not available yet" feedback without side effects. It intercepts only marked native controls and is **not** a security or authorization gate. The reference lab includes a planned Mesh integrations control; other applications are not yet migrated. See [availability-feedback contract and safety boundaries](docs/AVAILABILITY_FEEDBACK.md).

## Native-ready color resource generation

Run `npm run export:platform` to generate deterministic color resources for Android XML, SwiftUI, Windows XAML and GTK CSS, plus a portable ten-palette JSON manifest. Run `npm run export:check` to verify generated resources match the canonical token file. These assets are **token bridges, not compiled native component SDKs**. See [platform resource bridge](docs/PLATFORM_BRIDGE.md).

## Run locally

Open the lab from a static local web server:

    python3 -m http.server 8080
    # http://localhost:8080/lab/

Use web CSS from the package exports in a bundler: @goreecloud/ui/tokens.css and @goreecloud/ui/components.css. Import applyTheme from @goreecloud/ui/foundation; defineCustomElements is a preview-compatibility root export. Add class gc-app to the document body and use native buttons/labels/inputs. Test changes with npm test or npm run check. Check the release record for actual distribution availability; do not assume npm publication.

## Experimental setup and support labs

These stay in `lab/` and are not package exports: [first-run setup and tips](docs/FIRST_RUN_EXPERIENCE.md), [independent-server configuration](docs/INDEPENDENT_SERVER_CONFIGURATION.md), and [local support drafts with a settings reference](docs/UNIVERSAL_SUPPORT.md). They use sample data and never send anything.

## Contracts and documentation

- [Semantic badges, indicators, counts, progress, skeletons, and privacy contract](docs/SEMANTIC_BADGES_INDICATORS.md) — alpha web feedback API and [laboratory examples](lab/badges.html).

- [Design language and semantic roles](docs/DESIGN_LANGUAGE.md)
- [Component patterns](docs/COMPONENTS.md)
- [Adaptive collapsible navigation rail](docs/NAVIGATION_RAIL.md)
- [Accessibility and validation](docs/ACCESSIBILITY.md)
- [Native and OS integration roadmap](docs/PLATFORM_ADAPTERS.md)
- [Native color-resource bridge](docs/PLATFORM_BRIDGE.md)
- [Machine-readable authority](registry/design-authority.v1.json)
- [Founder-approved 100 principles](https://drive.google.com/file/d/1JQiGg1ZC7Xgg2VH8ctN2qaPdIBVkrCp5/view) (authorized Drive account)

## Scope, provenance and compliance

GC UI is GoreeCloud's sole visual and experience authority. Using this package does not, by itself, establish consumer migration, native OS support, screen-reader acceptance or a released product. Interfaces must still be reviewed for correct behavior and actual platform integrations. GoreeCloud Mesh, Identity, GoreeShield (privacy) and Wardveil (cybersecurity) remain separate system responsibilities.

Design influences are broad usability principles and material aesthetics, not copied Samsung, Google or Apple code, brand assets, proprietary fonts or glyphs. This repository includes original implementation source and no third-party runtime dependencies.

**License:** [MIT](LICENSE); copyright 2026 GoreeCloud.

## Component and engineering guide

The [development and component guide](DEVELOPMENT_GUIDE.md) preserves the full source and QA instructions; the package includes this shorter consumer README.

## Browser token integrity

Generate and verify browser tokens from the canonical JSON. [Guide](DEVELOPMENT_GUIDE.md#browser-token-integrity).

## Semantic color contrast screening

Screen intended color pairs; actual consumer accessibility still needs review. [Guide](DEVELOPMENT_GUIDE.md#semantic-color-contrast-screening).

## Functional glyph libraries

Original glyphs plus separately distributed attributed MIT Keyline icons. [Guide](DEVELOPMENT_GUIDE.md#functional-glyph-libraries).

## Browser interaction and screenshot QA

Local-only browser smoke and screenshot checks are not visual acceptance. [Guide](DEVELOPMENT_GUIDE.md#browser-interaction-and-screenshot-qa).

## Command palette

Native accessible dialog with explicit consumer actions. [Guide](DEVELOPMENT_GUIDE.md#command-palette).

## Native popover action menu

Keyboard-operated native popover, with explicit asynchronous actions. [Guide](DEVELOPMENT_GUIDE.md#native-popover-action-menu).

## Sortable native tables

Stable local sorting of native table rows; no server-page claims. [Guide](DEVELOPMENT_GUIDE.md#sortable-native-tables).

## Offline npm consumer verification

Verify installed offline tarball imports, integrity, types and assets. [Guide](DEVELOPMENT_GUIDE.md#offline-npm-consumer-verification).

## Hierarchical navigation tree

Keyboard navigation, consumer callbacks and no filesystem operations. [Guide](DEVELOPMENT_GUIDE.md#hierarchical-navigation-tree).

## Searchable combobox

Accessible local suggestion picker; no remote fetch or persistence. [Guide](DEVELOPMENT_GUIDE.md#searchable-combobox).

## Mandatory premium design standard

Use the [20-point playbook](docs/VIBE_CODED_APP_REFINEMENT.md); human visual acceptance remains required. [Guide](DEVELOPMENT_GUIDE.md#mandatory-premium-design-standard).

## Rounded application windows

Rounded windows are mandatory; native OS chrome requires a verified adapter. [Guide](DEVELOPMENT_GUIDE.md#rounded-application-windows).

### Signature Window Command Nodes (WCN)

Crimson Dismiss, Amber Dock and Teal Expand; real host callbacks required. [Guide](DEVELOPMENT_GUIDE.md#signature-window-command-nodes-wcn).

## Floating bottom navigation

Choose bottom bar, sidebar or both; navigation authorization remains consumer-owned. [Guide](DEVELOPMENT_GUIDE.md#floating-bottom-navigation).

### Color choice is application- and user-directed

No required brand hue or allowlist; consumer colors must meet accessibility rules. [Guide](DEVELOPMENT_GUIDE.md#color-choice-is-application--and-user-directed).

### Floating navigation in rounded application windows

Use window-scoped navigation within a scrollable app shell. [Guide](DEVELOPMENT_GUIDE.md#floating-navigation-in-rounded-application-windows).

## Independent application color and appearance (web alpha)

Explicit app-scoped light, dark or auto appearance and custom accents. [Guide](DEVELOPMENT_GUIDE.md#independent-application-color-and-appearance-web-alpha).

## Optional frosted Cloud Lens materials

Opt-in frosted floating parts; essential content stays opaque. [Guide](DEVELOPMENT_GUIDE.md#optional-frosted-cloud-lens-materials).

## Flutter Android Material 3 expressive-equivalent adapter

Source-only expressive-equivalent adapter, not native SDK or device adoption. [Guide](DEVELOPMENT_GUIDE.md#flutter-android-material-3-expressive-equivalent-adapter).

## Clipboard and selection context menus (advanced preview)

The shared [clipboard and content context menu contract](docs/CLIPBOARD_CONTEXT_MENUS.md) provides an isolated, expiring in-memory clipboard, an explicit system text bridge, permission-checked text editing, keyboard routing and adaptive native popover actions. The dedicated @goreecloud/ui/clipboard import is preview-only; no native-device, consumer-app or release qualification is implied.

> **Consumer package boundary:** npm installs include only the web runtime JS/types/CSS, semantic token JSON, generated functional glyphs, LICENSE and README. Project governance, native token generators, engineering scripts, visual QA and extended documents remain available in the [public source repository](https://github.com/GoreeCloud/gc-ui), not as runtime package files. Official GoreeCloud logo and trademark artwork is excluded from npm distribution.

## Flat icon and logo direction

See [GC UI Flat Identity Standard 1.0](docs/FLAT_IDENTITY_STANDARD.md) and [machine-readable rules](registry/flat-identity.v1.json). The standard governs first-party identities without replacing existing approved artwork or certifying consumer adoption. [Identity Studio](docs/IDENTITY_STUDIO.md) remains a review reference.
