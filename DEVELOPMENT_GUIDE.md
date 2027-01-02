# GoreeCloud UI development and component guide

Internal document revision: rev.1. External document version: not assigned. Last edited: 2027-01-01T04:00:00+00:00.

These source-repository details supplement the [consumer README](README.md). The web tarball contains the consumer README, not this expanded engineering guide. Release scope and all review requirements remain unchanged.

## Browser token integrity

The canonical JSON token file generates the browser stylesheet. Run `npm run tokens:generate` after changing `tokens/gc.tokens.json` and commit the generated `src/tokens.css`. CI and npm packaging require `npm run tokens:check`; inconsistent styles fail closed. Platform exports remain derived independently from the same JSON source.

## Semantic color contrast screening

Run `npm run contrast:check` to test 82 intended solid foreground/background pairs across light, dark, and all four curated accent families. Machine-readable results: `node scripts/audit-contrast.mjs --json`. This is not a WCAG certification: translucent glass against mixed backdrops, nontext icons, screen reader interactions, browser behavior and native devices still require independent inspection.

## Functional glyph libraries

GoreeCloud UI includes an original 42-glyph family. The canonical path shapes remain in `src/icons.js`; `npm run icons:generate` builds an offline SVG symbol sprite at `assets/gc-icons.svg` and a registry at `assets/gc-icons.json`. CI and npm packaging run `npm run icons:check` to reject stale glyph exports. Give each icon-only control an accessible label; the icon itself is decorative unless explicitly named. Native applications must implement and verify their own appropriate vector adapters.

Keyline Icons adds 2,429 named glyphs in eight variants (19,432 drawings), pinned to the MIT-licensed Iconify collection version 1.2.27. They come in the optional [`@goreecloud/ui-keyline`](packages/keyline/README.md) package, so the main package stays small. Use `@goreecloud/ui-keyline/rounded-stroke` for the default style and `@goreecloud/ui-keyline/registry` for the list of names. Symbols are named `keyline-<name>`; serve only the needed sprite from your own origin. No runtime dependency, CDN, or change to original glyph names. The upstream copyright and MIT notice ship as `@goreecloud/ui-keyline/license`. See [iconography](docs/ICONOGRAPHY.md) for governance, usage and verification. This is a source integration, not a claim that downstream applications or native adapters have migrated. From the repository checkout, the [selective export tool](docs/ICONOGRAPHY.md#semantic-packs-and-selective-distribution) generates small, attributed SVG bundles by semantic domain or explicit glyph name. The [native vector exporter](docs/ICONOGRAPHY.md#native-vector-resource-export) also generates selected Android VectorDrawable XML assets; native runtime and consumer adoption remain unverified.

## Browser interaction and screenshot QA

`npm run browser:smoke` exercises a local-only headless Chrome fixture and captures desktop/light and mobile/dark reference lab screenshots. A separate pinned GitHub Actions job runs it on Ubuntu 24.04 (where Chrome is included). Screenshots are retained as short-lived CI artifacts for human review; the browser job has no write token, credentials, dependency installer or remote backend. Passing these smoke checks does **not** certify human visual quality, zoom, RTL, physical-device ergonomics or screen-reader accessibility. See [browser QA](docs/BROWSER_QA.md).

## Command palette

The new `initCommandPalette()` adds a searchable, keyboard-operated action launcher to a native `<dialog>`. It requires an explicit `onSelect` callback so every command has an actual consumer action. Open with a labeled button or the optional Ctrl/⌘K shortcut. Filtering compares normalized text, without injected HTML, regex evaluation or network access. An asynchronous action keeps the palette open until its callback resolves; a rejected action remains open and presents an error message. See the component documentation and live lab.

## Clipboard and selection context menus (advanced preview)

The shared [clipboard and content context menu contract](docs/CLIPBOARD_CONTEXT_MENUS.md) provides an isolated, expiring in-memory clipboard, explicit system text bridge, permission-checked text editing, keyboard routing and adaptive native popover actions. The dedicated @goreecloud/ui/clipboard import is preview-only; no native-device, consumer-app or release qualification is implied.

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

A mobile app can use a bottom bar, a sidebar, or both: see [Bottom bar, sidebar or both](docs/NAVIGATION_VARIANTS.md#phones-bottom-bar-sidebar-or-both).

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

One choice turns frosted glass on or off for a whole app: `applyTheme(root, { glass: "on" })`. Only floating parts such as bars, menus and dialogs change. See [how it works](docs/GLASS_SURFACES.md#one-switch-for-the-whole-app-since-140-in-development). This is in development for 1.4.0 and not in 1.3.0.

The independently importable `@goreecloud/ui/glass.css` adds opt-in atmospheric materials. It does **not** require a particular color, system theme or glass treatment on every surface. Import `tokens.css` and `components.css` first; use a native element with `class="gc-glass-base"` and `data-gc-translucent="true"` to opt in. Essential reading content remains on opaque Cloud Surface.

Apps embedded in one document can choose light/dark/auto appearance, accents and `transparency: "reduce"` independently using `applyTheme(appRoot, options)` on an explicitly configured `.gc-app` root. Real Chromium regression checks exercise sibling isolation, the Signal Constellation Lens, and forced-colors fallback. See [glass material guidance](docs/GLASS_SURFACES.md). Consumer and native device acceptance remain separate.

> **Consumer package boundary:** npm installs include only the web runtime JS/types/CSS, semantic token JSON, generated functional glyphs, LICENSE and README. Project governance, native token generators, engineering scripts, visual QA and extended documents remain available in the [public source repository](https://github.com/GoreeCloud/gc-ui), not as runtime package files. Official GoreeCloud logo and trademark artwork is excluded from npm distribution.


## Flutter Android Material 3 expressive-equivalent adapter

The source-level [Flutter adapter](flutter/gc_ui_expressive/README.md) now shares canonical GC UI light/dark palettes and the four accent families with Android Compose, using rounded Material 3 widgets and inset floating navigation. This is an **expressive-equivalent Flutter baseline**, not the full native Jetpack Compose Expressive component/motion library, a published package or verified device adoption.

## Flat icon and logo direction

See [GC UI Flat Identity Standard 1.0](docs/FLAT_IDENTITY_STANDARD.md) and its [machine-readable rules](registry/flat-identity.v1.json). The standard governs new and revised first-party identities without replacing existing approved artwork or certifying consumer adoption.

Interactive review reference: [Identity Studio](docs/IDENTITY_STUDIO.md).
