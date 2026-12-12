# GoreeCloud Theme Atlas — development specification

Status: optional web development preview, Fluid Experience 1.2 target. Not part of the current published Stable API.

## Requirements

GoreeCloud UI shall maintain an extensible collection of intentional, accessible surface families, each with light and dark variants and system appearance resolution. A surface family controls the canvas, surface, tonal surface, text, secondary text, boundaries, focus, solid Lens and translucent Lens fill. It does not impose a global hue, change an app's chosen accent, replace meaningful content colors, alter semantic status or Window Command Node colors, or override accessibility preferences. App owners retain individual chromatic defaults. Existing neutral default stays supported. No forced global adoption.

| Family | Direction | Light canvas | Dark canvas |
|---|---|---|---|
| Porcelain | warm mineral, ivory and walnut | #F6F1E8 | #1C1815 |
| Tidal | cool coastal blue and deep slate | #EAF1F5 | #101C28 |
| Verdant | muted sage and botanical charcoal | #EFF3E9 | #151F19 |

Theme Atlas first increment: opt-in lab/theme-atlas.js and generated lab/theme-atlas.css, scoped to explicitly configured document/app roots. App default removes the optional palette attribute; appearance remains independently selectable. Invalid options rejected before mutation. Native disclosure in the Review reference, no added persistence, external delivery, new dependency or public package export. CSS responds to OS color scheme. Explicit contrast/reduced-transparency and supported OS preference fallbacks retain solid Lens and outline behavior. System forced colors remain controlled by existing browser/component behavior; full forced-colors visual acceptance is still required.

Qualification: 288 opaque semantic contrast pair checks (six palettes, four backgrounds, twelve roles including five existing accents). Minimum sampled text/secondary-text 5.43:1, existing brand 5.02:1, functional status 4.86:1, outline/focus 3.66:1. These are token-level checks, not complete accessibility conformance, custom accent checks, composited Lens or all UI state contrast. Node 24 441/441 source tests, 81/81 dedicated workflow/engine/viewport combinations across Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2, including nine Atlas scenarios, six variants each, system light/dark updates, independent scoped app colors, reset, explicit contrast/transparency fallback, preserved two selected rows, no page overflow. 54 actual screenshots inspected in contact sheets; enlarged RTL cropped at 1200px. Native select rendering varies by engine and expanded preferences add substantial vertical length at 200% root text, mitigated by default-collapsed disclosure. No formal acceptance, native parity, consumer adoption, persistent preferences, physical-device or human AT qualification. Future integration must verify each consumer's app-specific defaults, custom accent contrast, composited Lens, OS accessibility preferences, native adapters and real zoom.

## Integration

Load theme-atlas.css after tokens.css in an opted-in development reference; call applyAtlasTheme(root,{family,mode}). Family is default, porcelain, tidal or verdant. Mode is light, dark or auto. Existing accent and contrast/transparency attributes are not modified. Do not treat this source-only module as a published API. Rollback: revert this increment.
