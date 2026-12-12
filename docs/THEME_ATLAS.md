# GoreeCloud Theme Atlas — development specification

Status: optional web development preview, Fluid Experience 1.2 target. Not part of the current published Stable API.

## Requirements

GoreeCloud UI shall maintain an extensible collection of intentional, accessible surface families, each with light and dark variants and system appearance resolution. A surface family controls the canvas, surface, tonal surface, text, secondary text, boundaries, focus, solid Lens and translucent Lens fill. It does not impose a global hue, change an app's chosen accent, replace meaningful content colors, alter semantic status or Window Command Node colors, or override accessibility preferences. App owners retain individual chromatic defaults. Existing neutral default stays supported. No forced global adoption.

| Family | Direction | Light canvas | Dark canvas |
|---|---|---|---|
| Porcelain | warm mineral, ivory and walnut | #F6F1E8 | #1C1815 |
| Tidal | cool coastal blue and deep slate | #EAF1F5 | #101C28 |
| Verdant | muted sage and botanical charcoal | #EFF3E9 | #151F19 |
| Obsidian | refined graphite and near-black | #F0F1F3 | #101114 |
| Aurora | atmospheric lavender and violet | #F2EFF9 | #171526 |
| Dune | sandstone and champagne | #F3E8D6 | #211B13 |
| Glacier | icy whites and steel blue | #F0F7FC | #14212B |
| Rosewood | muted rose and burgundy | #F7ECEE | #23171C |
| Eclipse | midnight indigo and metallic slate | #EEF0F7 | #11121B |

Theme Atlas first increment: opt-in lab/theme-atlas.js and generated lab/theme-atlas.css, scoped to explicitly configured document/app roots. App default removes the optional palette attribute; appearance remains independently selectable. Invalid options rejected before mutation. Native disclosure in the Review reference, no added persistence, external delivery, new dependency or public package export. CSS responds to OS color scheme. Explicit contrast/reduced-transparency and supported OS preference fallbacks retain solid Lens and outline behavior. System forced colors remain controlled by existing browser/component behavior; full forced-colors visual acceptance is still required.

Initial three-family qualification: 288 opaque semantic contrast pair checks (six palettes, four backgrounds, twelve roles including five existing accents). Minimum sampled text/secondary-text 5.43:1, existing brand 5.02:1, functional status 4.86:1, outline/focus 3.66:1. These are token-level checks, not complete accessibility conformance, custom accent checks, composited Lens or all UI state contrast. Node 24 441/441 source tests, 81/81 dedicated workflow/engine/viewport combinations across Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2, including nine Atlas scenarios, six variants each, system light/dark updates, independent scoped app colors, reset, explicit contrast/transparency fallback, preserved two selected rows, no page overflow. 54 actual screenshots inspected in contact sheets; enlarged RTL cropped at 1200px. Native select rendering varies by engine and expanded preferences add substantial vertical length at 200% root text, mitigated by default-collapsed disclosure. No formal acceptance, native parity, consumer adoption, persistent preferences, physical-device or human AT qualification. Future integration must verify each consumer's app-specific defaults, custom accent contrast, composited Lens, OS accessibility preferences, native adapters and real zoom.

## Integration

Load theme-atlas.css after tokens.css in an opted-in development reference; call applyAtlasTheme(root,{family,mode}). Family is default, porcelain, tidal, verdant, obsidian, aurora, dune, glacier, rosewood or eclipse. Mode is light, dark or auto. Existing accent and contrast/transparency attributes are not modified. Do not treat this source-only module as a published API. Rollback: revert this increment.

## Collection expansion — December 12, 2026

Nine families, eighteen authored light/dark surface variants, plus the app default. The original three families are unchanged. Native selection options are built from the immutable registry, not a duplicate hardcoded list. Theme Atlas Spectrum shows the current canvas, surface, tonal surface and app accent using live semantic CSS variables. Its compact labeled swatches are supplementary, hidden in forced colors, and do not convey essential state exclusively through color. The existing native disclosure remains collapsed by default. No theme persistence, new public API, dependency, runtime package or native adapter changes.

The expanded opaque-token audit covers 864 pairs (18 variants × four backgrounds × 12 roles), minimum text/secondary text 5.43:1, existing brand 4.84:1, functional status 4.69:1, outline/focus 3.66:1. Initial Dune tonal surface #E8DAC1 yielded 4.446:1 against the existing warning role; corrected to #EFE3CD instead of changing semantic status colors. This is a scoped token audit, not general accessibility certification. Browser test coverage now exercises 18 variants per configuration, live swatch color agreement after bounded computed-style settling, selection retention, system appearance, scoped app defaults, explicit contrast/transparency fallbacks and reset. The nine configurations produced 162 screenshots, inspected at contact-sheet scale (enlarged RTL cropped to 1300px). Similar cool families remain deliberately subtle; expanded preferences still occupy substantial space at enlarged text sizes. Native selects vary by engine. Full forced-colors visual qualification, composited Lens, custom accents, persistent preferences, native parity, real zoom, physical-device and human AT review remain open.

Final verification: Node 24 source/contract 441/441; all 81 dedicated workflow/engine/viewport combinations passed on the final suite across Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2 (nine Atlas scenarios, 162 variant selections). Initial immediate descendant-color assertions failed across engines while root tokens had changed; a bounded predicate now waits for actual rendered swatches, without dropping equality checks. Two complete Chromium runs subsequently failed the enlarged RTL review-menu click after successful theme switching; an isolated same-viewport probe succeeded. Native menu closes on scroll. Added bounded 250ms stable trigger/viewport geometry sampling after explicit scroll into view before the unchanged pointer interaction. All three final suites passed. This is test synchronization, not a demonstrated product root-cause fix. Prior failure remains a regression observation; successor hosted run required.
