# GoreeCloud UI — Platform token bridge

**Status:** Generated source resources are an alpha integration aid. Native controls, packaging, platform conformance and visual acceptance are not implemented by this bridge.

## Commands

- npm run export:platform — deterministically write platform/generated under the repository.
- npm run export:check — fail if any required output differs from the current tokens/gc.tokens.json.
- npm run check — validate JS and regenerate/check the assets, then execute source and contrast tests.
- npm pack --dry-run --json — inspect distributable package contents (prepack generates the resources).

The generator uses built-in Node APIs only; it requires no network, telemetry, credential or third-party package. It validates every color, supports #RRGGBB and numeric rgba, and converts CSS opacity into eight-digit #AARRGGBB for native color resources.

## Generated files

| File | Use | Limitations |
| --- | --- | --- |
| platform/generated/GCUI.palettes.json | Eight accent×appearance palette records, spacing, radius and motion | Portable data, not a native toolkit |
| platform/generated/android/gc-colors.xml | Android <color> resources, 4 accents × 2 appearance modes × 21 semantic roles | Explicit keys; consumer chooses appropriate color at runtime |
| platform/generated/android/gc-dimensions.xml | Android dp resources for shared spacing and corner sizes | OS text scaling, typography and animation are consumer responsibilities |
| platform/generated/swift/GCUIColors.swift | SwiftUI Color dictionaries for each palette | Requires Xcode/device compilation before adoption |
| platform/generated/windows/GCUIColors.xaml | XAML Color resources keyed by accent, mode and semantic role | Consuming Windows app resolves brushes and high-contrast behavior |
| platform/generated/gtk/gc-colors.css | GTK @define-color roles for each accent/mode | Linux UI integrates and switches its preferred palette explicitly |
| platform/generated/qt/GCUIShapeTokens.qml | Read-only Qt Quick logical-pixel radius roles (sm/md/lg/xl) | Source-level geometry resource, not a native window or component SDK |

## Qt Quick shape integration (development preview)

Generate resources with `npm run export:platform`. Include the generated QML file in the consumer's approved Qt Quick 6.12.0 application resources, import its directory, and instantiate `GCUIShapeTokens`. Bind discrete app-owned shapes to its read-only `radiusSm`, `radiusMd`, `radiusLg`, and `radiusXl` properties; keep continuous content surfaces unboxed. Values are logical pixels, not physical device pixels. Preserve native window decorations and system-managed window behavior. No new dependency or native release is implied.

To exercise the source resource with an already installed, verified Qt 6.12.0 SDK, generate resources and run that SDK's `qmltestrunner -input tests/qt -platform offscreen` from the repository root. With the pinned Python wheels described in `qtquick/README.md`, use `python tests/qt/run.py`; the Qt Quick workflow runs the same command. This checks QML loading and a real rectangle radius binding; it does not prove screen-reader, compositor or physical-device acceptance.

### Rounded native control preview

The generated Qt directory also includes `GCUIControlPalette.qml`, `GCUIRoundedButton.qml` and `GCUIRoundedField.qml`. Include that directory as a unit, instantiate one palette in the consuming QML view and pass it via each control's required `gcTheme` property. The palette defaults to lagoon/light; set its accent and dark properties from the application's explicit appearance preference. An unknown accent falls back to lagoon in the selected appearance. The source controls live under `qt/controls/`; edit those, then regenerate. Do not edit generated copies.

Both controls extend Qt Quick Controls Basic, preserving native activation, text editing and button icon/label handling. The button uses the medium radius, the field the small radius; both use canonical minimum control height and disabled opacity. The button's focus ring sits outside its fill, because the focus color has too little contrast on brand colors. Hover and press darken the same fill. Set `gcSecondary` for lower-emphasis alternatives. Consumers must supply meaningful accessible names for icon-only buttons and fields, and handle high contrast, context-menu styling, text scaling, application actions, authentication and window ownership. The current preview is not a general-purpose native SDK or application migration.

Run the same QtTest command above for the geometry and synthetic keyboard/mouse interaction fixtures. Record any QML warnings as qualification failures. Offscreen tests are not evidence of a physical keyboard, screen reader, compositor or production acceptance.

### Selector and application popup menu preview

The same generated Qt directory now provides `GCUIRoundedSelector.qml`, `GCUIRoundedMenu.qml` and `GCUIRoundedMenuItem.qml`. Supply the shared `gcTheme` palette, an accessible name and a consumer-owned model to the selector. Its preview scope is **non-editable selection only**; use the native rounded field for text entry. The selector preserves the native ComboBox activation and keyboard behavior with a rounded app-owned popup and scrollable option list. It does not claim editable combo-box or complex model qualification.

The menu uses Qt Quick's native Menu and Action lifecycle with an app-owned item popup, not a system-native menu. Declare actions with the application's ordinary authorization checks; for manually constructed menu items use the rounded item type and pass the same palette. Disabled actions must remain inert. Menu shell and selector popup use the large radius; the selector and menu-item shapes use the small radius. Native system menus and context menus are not restyled by this preview. Consumer layout, OS high contrast, physical accessibility, submenu behavior and long-list stress testing remain separate gates.

The QtTest fixture covers all ten palette variants, canonical radii, control height, synthetic keyboard selection and Escape dismissal, mouse action activation and disabled-action rejection. This is isolated offscreen runtime evidence, not installed desktop or compositor acceptance.

### Modal dialog preview

`GCUIRoundedDialog.qml` is an app-owned Qt Quick Controls Basic modal using the canonical extra-large radius, semantic surface, outline and scrim. Supply the shared `gcTheme`, a meaningful title, content, and native standard button roles. The standard button box uses the shared rounded button delegate; accept and yes roles are primary and every other role is secondary. Explicit acceptance and rejection signals retain Qt's native lifecycle; Escape rejects and outside clicks do not activate the background or implicitly accept. Consumers remain responsible for action authorization, explicit confirmation of sensitive actions, and responsive sizing of content. This is not system-window chrome or an OS-native dialog replacement.

Isolated QtTest covers all ten palettes, 36-unit dialog and 18-unit standard button radii, minimum button height, fixture viewport containment, Accept/Cancel, Escape and modal input isolation. Small/large viewport stress, long translated content, focus restoration, physical accessibility and compositor acceptance remain separate requirements.

### Responsive confirmation preview

`GCUIConfirmationDialog.qml` specializes the rounded dialog for plain-text confirmation messages. Set the shared `gcTheme`, `title`, `message`, and an explicit parent representing the available application area. The preferred width is 420 logical pixels; width and height are bounded by the parent's available dimensions and dialog margins. The message scrolls independently of the standard action footer. The generic rounded dialog remains available for consumer-owned layouts. Handle accepted/rejected signals explicitly; neither the control nor its message authorizes any sensitive operation.

The isolated 320 × 300 fixture verifies long-message overflow, bounded geometry, minimum standard button height, Cancel rejection and native keyboard focus restoration after Escape. It does not establish arbitrary viewport, oversized title, multiple-action, text scaling, translation, physical accessibility or production acceptance.

### Native toolbar and flat tab navigation preview

The generated Qt directory includes `GCUIRoundedToolBar.qml`, `GCUIRoundedToolButton.qml`, `GCUIFlatTabBar.qml` and `GCUIRoundedTabButton.qml`. Supply the shared palette to the toolbar and its controls. The toolbar uses the existing large radius, retains native safe-area margins and insets its content so buttons stay clear of the rounded ends. Tool buttons and tab buttons use the small radius, a 44-unit minimum intrinsic size, semantic state colors and visible focus borders. The tab strip itself remains a continuous unboxed surface. Use native Action and TabBar selection mechanisms, and supply accessible names for icon-only actions; consumers own navigation and authorization.

The isolated Qt 6.12.0 tests exercise all ten palette variants, canonical radii, native icon preservation, synthetic mouse and keyboard action activation, disabled-action rejection, and native tab selection. Toolbar overflow, compact/RTL layouts, physical accessibility, high contrast, compositor integration, floating bottom navigation and installed consumer acceptance remain separate gates. These are app-owned controls, not native window management or a full desktop SDK.

### Floating destination navigation preview

Use `GCUIFloatingNavigation.qml` and `GCUIFloatingDestination.qml` with the same consumer-selected `gcTheme` palette. Supply the host's safeLeft, safeRight and safeBottom insets only for the chosen navigation context; a window-owned dock must not duplicate device-level gesture insets. Reserve the component's `reservedBottom` in the application's scrollable content layout. The bar uses a canonical large radius, opaque lens-solid fallback and native TabBar selection. Destinations use the medium radius so the first and last stay inside the bar's outline. Intrinsic destination widths avoid forced compression of labels and targets; at compact widths the native horizontal list can scroll. The bar is hidden when fewer than two destinations exist.

Do not mount competing primary navigation surfaces, infer a universal product accent, or treat tab selection as authorization. Consumers own actual route permissions and navigation, explicit product palette assignment, accessible names, real destination icons, layout and applicable desktop rail integration. The local Qt 6.12.0 fixture verifies 420-unit and 220-unit host widths, asymmetric supplied clearances, content reservation, compact scroll position, minimum target sizes, ten palette variants and synthetic mouse/keyboard selection including disabled destinations. Physical safe-area delivery, RTL, very narrow windows, long translated labels, actual visual fidelity, accessibility, and installed-consumer acceptance remain separate. No native blur or OS window management is claimed.

## Token mapping

For example: Iris light + brand is gc_iris_light_brand (Android/GTK), GcIrisLightBrand (XAML), and irisLight["brand"] (SwiftUI). All exports use source semantic roles such as canvas, surface, surface-tonal, text, brand/on-brand, outline, focus-ring, lens-fill and error/success roles. Transparent lens values use alpha but must still provide the opaque lens-solid fallback.

## Platform responsibility boundaries

The exports intentionally do not implement native windows, icon integration, font licensing, platform widgets, interaction semantics, screen reader behaviors, keyboard/remote navigation, dynamic wallpaper extraction, live theme subscription or packaged app releases. Consumers must own these. GoreeCloud Identity, GoreeShield privacy, Wardveil cybersecurity and GoreeCloud Mesh integration remain separately governed systems.

## Acceptance

Before consumers adopt a resource export, compile on their actual OS toolchain, test all supported palette combinations, verify keyboard/touch/assistive behavior, dynamic contrast and color management, handle dark/high contrast and reduced translucency, and record actual device results. A passing JSON/XML file generator does not establish native platform support.
