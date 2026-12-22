# GoreeCloud UI

**Official identity:** The founder-approved Aperture Weave [logo, favicon and interface artwork](docs/OFFICIAL_IDENTITY.md) are centrally maintained in GoreeCloud/brand-assets and integrated into the experimental lab. Consumer visual acceptance remains separate from Stable release status.

**Rejected identity experiment:** The founder reviewed **Frame Relay v1** on November 15, 2026 and rejected its visual design. See the [archived design decision](docs/OFFICIAL_IDENTITY.md#november-15-founder-rejection-of-the-frame-relay-experiment). It is **not an active candidate** and must not be adopted. The founder-approved interim Aperture Weave asset pins remain unchanged. A genuinely new identity is still needed.


**Clear by default. Consistent by nature. Fluid by design.**

GoreeCloud UI (GC UI) is the mandatory design language for GoreeCloud-controlled applications, websites, dashboards and future operating-system interfaces. It synthesizes ergonomic layout, adaptive semantic color and purposeful translucent depth into an original visual system.

> **Published Stable 1.1.0:** [GitHub release](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.1.0), published December 4, 2026, exact source `62ba36999a7adde2636e69a6492d129012029a38`. Stable applies only to the released web-foundation archive, not current development source, the Studio, preview controllers, native adapters or consuming applications. [Stable 1.0.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.0.0), source `31513cd3fd72c760b4540cd864fd0e0d87446d95`, remains the rollback archive. No npm registry publication is implied.

## Targeted release strategy — web-first Stable 1.1

The 1.1 scope is backward-compatible content-first web compositions and the permanent VQ-11 generic-card prohibition. The [release roadmap](docs/RELEASE_ROADMAP.md), [release gates](registry/release-plan.v1.json) and [acceptance tracker](https://github.com/GoreeCloud/gc-ui/issues/193) define independent qualification. `npm run release:status` reports the current target; `npm run release:verify` fails closed until exact-version, exact-source independent review of all eight gates. The ten Stable public paths and existing root preview-compatibility remain unchanged; no preview-controller promotion, new glyph catalogue, native certification or consumer-wide migration is implied. Neutral light defaults, explicit user preferences, accessibility and the independent safety gates are preserved. Use the exact published v1.1.0 archive for Stable installations, and v1.0.0 for rollback. Track deferred maintenance and qualification in [issue #202](https://github.com/GoreeCloud/gc-ui/issues/202). The released archive has a known Chromium forced-colors progress-bar visibility limitation; consult the release notes for the verified alternatives. Later source changes require separate qualification.

## Official links in settings (experimental source contract)

The [official-links registry and adoption contract](docs/OFFICIAL_LINKS.md) centralize ecosystem and product-specific destinations, preserve unverified social destinations as pending, and provide a pure offline projection with focused tests. This is source-only and does not expand Stable 1.1 scope or imply any consumer implementation.

## Android: Material 3 Expressive foundation

The founder requires Material 3 Expressive as the design foundation for all GoreeCloud Android interfaces. This mandate was reaffirmed on December 15, 2026; GC UI owns the app identity, premium non-card-first layout and per-consumer acceptance. The **source-level alpha Compose adapter** lives in [android/material3-expressive](android/material3-expressive/README.md); it supports arbitrary accent colors and legacy compatibility examples from semantic tokens, provides a Compose Material 3 1.5.0 theme and floating navigation. The library and its integration with shared Kotlin UI have **compiled successfully in CI**. See the [Android adoption contract](docs/ANDROID_MATERIAL3_EXPRESSIVE.md) and [source-linked Android integration fixture](samples/android-compose-integration/README.md). This is **not** a published Android SDK, an Android device-runtime acceptance, or proof of downstream adoption. Other approved Android stacks still require independently verified equivalents.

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
- [Mandatory component diversity](docs/COMPONENT_DIVERSITY.md) — [interactive family laboratory](lab/component-families.html).
- [Atlas integrated workspace reference](docs/INTEGRATED_WORKSPACE.md) — [local workspace preview](lab/workspace-preview.html).
- [Adaptive collapsible navigation rail](docs/NAVIGATION_RAIL.md)
- [Multiple navigation bar types](docs/NAVIGATION_VARIANTS.md) — mandatory design direction and [source preview](lab/navigation.html).
- [Accessibility and validation](docs/ACCESSIBILITY.md)
- [Native and OS integration roadmap](docs/PLATFORM_ADAPTERS.md)
- [Native color-resource bridge](docs/PLATFORM_BRIDGE.md)
- [Machine-readable authority](registry/design-authority.v1.json)
- [Founder-approved 100 principles](https://drive.google.com/file/d/1JQiGg1ZC7Xgg2VH8ctN2qaPdIBVkrCp5/view) (authorized Drive account)

## Scope, provenance and compliance

GC UI is GoreeCloud's sole visual and experience authority. Using this package does not, by itself, establish consumer migration, native OS support, screen-reader acceptance or a released product. Interfaces must still be reviewed for correct behavior and actual platform integrations. GoreeCloud Mesh, Identity, GoreeShield (privacy) and Wardveil (cybersecurity) remain separate system responsibilities.

Design influences are broad usability principles and material aesthetics, not copied Samsung, Google or Apple code, brand assets, proprietary fonts or glyphs. This repository includes original implementation source and no third-party runtime dependencies.

**License:** [MIT](LICENSE); copyright 2026 GoreeCloud.

## Browser token integrity

The canonical JSON token file generates the browser stylesheet. Run `npm run tokens:generate` after changing `tokens/gc.tokens.json` and commit the generated `src/tokens.css`. CI and npm packaging require `npm run tokens:check`; inconsistent styles fail closed. Platform exports remain derived independently from the same JSON source.

## Semantic color contrast screening

Run `npm run contrast:check` to test 82 intended solid foreground/background pairs across light, dark, and all four curated accent families. Machine-readable results: `node scripts/audit-contrast.mjs --json`. This is not a WCAG certification: translucent glass against mixed backdrops, nontext icons, screen reader interactions, browser behavior and native devices still require independent inspection.

## Functional glyph libraries

GoreeCloud UI includes an original 42-glyph family. The canonical path shapes remain in `src/icons.js`; `npm run icons:generate` builds an offline SVG symbol sprite at `assets/gc-icons.svg` and a registry at `assets/gc-icons.json`. CI and npm packaging run `npm run icons:check` to reject stale glyph exports. Give each icon-only control an accessible label; the icon itself is decorative unless explicitly named. Native applications must implement and verify their own appropriate vector adapters.

Keyline Icons adds 2,429 named glyphs in eight variants (19,432 drawings), pinned to the MIT-licensed Iconify collection version 1.2.27. Use `@goreecloud/ui/keyline-rounded-stroke` for the default, other explicit style/corner sprite exports as needed, and `@goreecloud/ui/keyline-registry` for the name inventory. Symbols are named `keyline-<name>`; serve only the needed sprite from your own origin. No runtime dependency, CDN, or change to original glyph names. The upstream copyright and MIT notice ship as `@goreecloud/ui/keyline-license`. See [iconography](docs/ICONOGRAPHY.md) for governance, usage and verification. This is a source integration, not a claim that downstream applications or native adapters have migrated. From the repository checkout, the [selective export tool](docs/ICONOGRAPHY.md#semantic-packs-and-selective-distribution) generates small, attributed SVG bundles by semantic domain or explicit glyph name. The [native vector exporter](docs/ICONOGRAPHY.md#native-vector-resource-export) also generates selected Android VectorDrawable XML assets; native runtime and consumer adoption remain unverified.

## Browser interaction and screenshot QA

`npm run browser:smoke` exercises a local-only headless Chrome fixture and captures desktop/light and mobile/dark reference lab screenshots. A separate pinned GitHub Actions job runs it on Ubuntu 24.04 (where Chrome is included). Screenshots are retained as short-lived CI artifacts for human review; the browser job has no write token, credentials, dependency installer or remote backend. Passing these smoke checks does **not** certify human visual quality, zoom, RTL, physical-device ergonomics or screen-reader accessibility. See [browser QA](docs/BROWSER_QA.md).

## Command palette

The new `initCommandPalette()` adds a searchable, keyboard-operated action launcher to a native `<dialog>`. It requires an explicit `onSelect` callback so every command has an actual consumer action. Open with a labeled button or the optional Ctrl/⌘K shortcut. Filtering compares normalized text, without injected HTML, regex evaluation or network access. An asynchronous action keeps the palette open until its callback resolves; a rejected action remains open and presents an error message. See the component documentation and live lab.

## Native popover action menu

`initActionMenu()` adds a keyboard-operated, edge-aware menu to a native HTML popover. It provides outside-dismissal, focus return, disabled-item handling, an opt-in asynchronous action callback and a privacy-preserving error state, without external dependencies or network activity. See `docs/COMPONENTS.md` and the interactive lab. No native OS menu SDK is implied.

## Sortable native tables

The @goreecloud/ui/table controller implements stable local sorting for native table rows, including aria-sort, localized text, strict numeric/date comparisons, and explicit reset. It never fetches remote records or implies that unseen server pages are sorted. See the design lab and component documentation.

## Offline npm consumer verification

Run `npm run verify:package` to assemble a real local tarball and install only that tarball with npm's offline, ignore-scripts options into an isolated temporary consumer. The check verifies public JS imports, bundled CSS, icon assets and machine-readable design tokens. Temporary files are deleted afterwards. This is not npm publication, third-party supply-chain certification, a product migration or native SDK acceptance.

## Hierarchical navigation tree

`initTreeView` adds a keyboard-accessible, single-selection tree for file browsers, settings, and dashboards. It supports RTL-aware direction keys, typeahead, explicit consumer activation callbacks, and safe focus management. No filesystem operation, backend access, persistence, or telemetry is included. Browser and assistive-technology review remain required for alpha adoption.

## Searchable combobox

The `@goreecloud/ui/combobox` module adds an editable, accessible local suggestion picker with native input focus, arrow-key active-descendant navigation, safe text filtering, disabled choices and optional asynchronous selection callbacks. It does not fetch remote suggestions or persist values. See `docs/COMPONENTS.md` and the design lab.

## Mandatory premium design standard

For vibe-coded and hand-authored consumer applications, use the [20-point refinement playbook](docs/VIBE_CODED_APP_REFINEMENT.md) and the [versioned visual review rubric](registry/visual-quality-rubric.v1.json). `npm run visual:rubric` validates the shared checklist; `npm run visual:review -- --init /tmp/gc-review.json` makes a deliberately unapproved report; `npm run visual:review -- --gate /path/to/review.json` verifies reviewed dispositions, real screenshot hashes and declared context coverage. This gate is **not** aesthetic certification or a substitute for actual human inspection, and no consumer has been approved through this addition alone.

GoreeCloud UI must be visually distinctive, premium and modern in every supported application context. The shared implementation includes semantic signature composition (`gc-premium-shell`, `gc-showcase`, `gc-feature-grid`), polished controls and purposeful Canvas/Surface/Lens depth. See [Visual quality contract](docs/VISUAL_QUALITY.md). CI rendering does not replace human design acceptance.

## Rounded application windows

All GoreeCloud application windows must have rounded corners. The web library provides gc-window with rounded titlebar/body/controls/statusbar, including compact/floating variants, and four-corner dialogs/drawers. See docs/WINDOWS_AND_NAVIGATION.md. Native OS chrome remains a separate verified-adapter requirement.

### Signature Window Command Nodes (WCN)

The founder-approved **GoreeCloud UI Window Command Nodes** are the flat, glyph-free, right-aligned titlebar actions **Crimson — Dismiss** (close), **Amber — Dock** (minimize into the workspace dock) and **Teal — Expand** (maximize or restore). This WCN palette is distinct from each app's optional accent; the founder requires circular, flat, glyph-free node faces; web-alpha face size and light/dark palette candidates are recorded in the shared tokens. The [windowing specification](docs/WINDOWS_AND_NAVIGATION.md#window-command-nodes-wcn--official-goreecloud-ui-window-controls) and [machine-readable design authority](registry/design-authority.v1.json) govern the pattern. **The web-alpha WCN callback controller and CSS are implemented; native OS adapters and consumer acceptance are not validated.** Use `initWindowCommandNodes()` with real host callbacks; fake/inert OS actions are rejected. The design lab demonstrates **local preview-only** Dismiss, Dock and Expand behavior. Existing web shell examples do not constitute native window management.

## Floating bottom navigation

The responsive gc-bottom-nav capsule floats above device gesture insets, with native links, original icons, visible labels, selected-state contrast, mobile reflow and an optional keyboard/route controller. See docs/COMPONENTS.md. Actual routing authorization and native OS navigation remain consumer responsibilities.

When a browser `hashchange` or `popstate` leaves the dock's known same-origin destinations, the controller now clears stale `aria-current` and active styling. A recognized route restores exactly one current destination. On initialization it also clears any stale server-rendered current marker for an unrecognized fragment or pathname; an explicit same-document initial marker is retained only when the URL has no fragment. This updates only presentation; consumers remain responsible for real navigation, history state, and authorization.

### Color choice is application- and user-directed

**There is no required GoreeCloud brand/system hue.** Founder clarification (December 15, 2026): no dedicated color palettes or hue allowlists. Each app or authorized user may choose any hue through semantic roles and custom-accent support. Historical named values are compatibility fixtures; neutral is only the unconfigured web fallback. Contrast and accessibility rules still apply. See [Design language](docs/DESIGN_LANGUAGE.md).

### Floating navigation in rounded application windows

For a desktop-like app frame, pair `gc-window--app-shell` with `gc-bottom-nav--window` and a scrollable `gc-window__body`; choose this **instead of** the viewport-fixed dock for a consuming app. The component library does not impose a window height or claim native OS chrome support. See [Windows and navigation](docs/WINDOWS_AND_NAVIGATION.md).

## Independent application color and appearance (web alpha)

GoreeCloud UI has no signature hue. The unconfigured web foundation defaults to neutral light; applications may honor explicit user-selected accents, arbitrary accessible six-digit hex colors and light, dark or auto appearance.

Use `applyTheme(document.documentElement, { mode: "auto", customAccent: "#B13571" })` for full-page apps, or `applyTheme(appRoot, { mode: "dark", accent: "lagoon" })` on separate `.gc-app` elements to isolate palette roles. A scoped root must be explicitly configured; unconfigured apps inherit the host's palette. Verify contrast, OS appearance updates, overlays, forced colors and reduced-transparency on actual consumers. See the [scoped theme contract](docs/DESIGN_LANGUAGE.md#per-application-color-and-appearance-scope-web-alpha).

## Optional frosted Cloud Lens materials

The independently importable `@goreecloud/ui/glass.css` adds opt-in atmospheric materials. It does **not** require a particular color, system theme or glass treatment on every surface. Import `tokens.css` and `components.css` first; use a native element with `class="gc-glass-base"` and `data-gc-translucent="true"` to opt in. Essential reading content remains on opaque Cloud Surface.

Apps embedded in one document can choose light/dark/auto appearance, accents and `transparency: "reduce"` independently using `applyTheme(appRoot, options)` on an explicitly configured `.gc-app` root. Real Chromium regression checks exercise sibling isolation, the Signal Constellation Lens, and forced-colors fallback. See [glass material guidance](docs/GLASS_SURFACES.md). Consumer and native device acceptance remain separate.

> **Consumer package boundary:** npm installs include only the web runtime JS/types/CSS, semantic token JSON, generated functional glyphs, LICENSE and README. Project governance, native token generators, engineering scripts, visual QA and extended documents remain available in the [public source repository](https://github.com/GoreeCloud/gc-ui), not as runtime package files. Official GoreeCloud logo and trademark artwork is excluded from npm distribution.


## Flutter Android Material 3 expressive-equivalent adapter

The source-level [Flutter adapter](flutter/gc_ui_expressive/README.md) now shares canonical GC UI light/dark palettes and the four accent families with Android Compose, using rounded Material 3 widgets and inset floating navigation. This is an **expressive-equivalent Flutter baseline**, not the full native Jetpack Compose Expressive component/motion library, a published package or verified device adoption.

### Component diversity previews

For a compatible development checkout or locally packed candidate (not a published Stable promise), import the opt-in styles after the foundation CSS:

```js
import "@goreecloud/ui/tokens.css";
import "@goreecloud/ui/components.css";
import "@goreecloud/ui/navigation-variants.css";
import "@goreecloud/ui/component-families.css";
import { createAttachmentSelection } from "@goreecloud/ui/attachment-selection";
```

These three additional paths are deferred preview APIs. See [the component diversity standard](docs/COMPONENT_DIVERSITY.md), [navigation variants](docs/NAVIGATION_VARIANTS.md), and [Atlas workspace reference](docs/INTEGRATED_WORKSPACE.md) for usage and scope.

## Flat icon and logo direction

See [GC UI Flat Identity Standard 1.0](docs/FLAT_IDENTITY_STANDARD.md) and its [machine-readable rules](registry/flat-identity.v1.json). The standard governs new and revised first-party identities without replacing existing approved artwork or certifying consumer adoption.

Interactive review reference: [Identity Studio](docs/IDENTITY_STUDIO.md).
