# GC UI Flat Identity Standard 1.0

Date: 2026-12-13. Direction: founder preference for flat-style icons and logos.
Scope: first-party applications, services (including headless), web, OS, dashboards, documentation and packaging at every lifecycle stage.
Status: normative direction for new and revised identity designs; consumer adoption and release qualification are separate.

## Authority and continuity

GC UI defines visual design rules; [GoreeCloud/brand-assets](https://github.com/GoreeCloud/brand-assets) owns canonical product artwork and pinned distribution derivatives. Follow [Official identity](OFFICIAL_IDENTITY.md), [Iconography](ICONOGRAPHY.md), [Design language](DESIGN_LANGUAGE.md), and the central asset requirement. Preserve approved originals and rejected archives. This standard does not authorize a replacement of the founder-approved Aperture Weave mark, the corporate circular-G, or any other approved product identity; an identity replacement follows its applicable explicit approval process. Frame Relay remains rejected. Do not silently recolor or regenerate pinned assets. Assess legacy assets and record migration gaps without asserting compliance.

## Normative visual rules

- MUST use a flat, two-dimensional, original, product-relevant mark for newly designed first-party product icons and logos. Use opaque solid color regions, intentional negative space, optically balanced geometry and restrained rounded details. Transparent background outside artwork is permitted. Antialiased edges are not gradients.
- MUST NOT bake gradients, drop shadows, blur, bevels, specular highlights, extrusion, photographic textures, glass effects or fake depth into canonical icon/logo artwork. Platform-rendered lighting, mask or system effects may be applied by the platform to its distribution derivative only; keep the canonical master flat.
- MUST distinguish products through recognizable silhouettes and approved product-specific color palettes. Do not rely on hue alone, a generic rounded tile, repeated cloud/G motifs or a reused stock glyph as the product identity. A product family may share visual grammar, not interchangeable marks.
- Prefer one strong visual idea, a primary and optional supporting solid color, plus neutral colors. A third chromatic color requires documented visual rationale. Retain an identifiable single-color silhouette; do not use tiny lettering or decorative detail in launcher icons.
- Wordmarks use optically spaced, legally licensed typography or original letterforms. Maintain horizontal and compact arrangements where justified; never stretch, distort, rotate, outline, improvise a lockup or recolor an approved mark.
- Cloud Lens and other signature materials remain available for interface surfaces. Flat identity does not mandate flat application windows or remove motion.
- External partner marks retain their owner's approved artwork and license; do not restyle them as first-party identity.

## Construction and optical sizing

The following measurements are GC UI starting templates, not a demand to reshape existing approved logos or substitute for platform specifications.

| Role | Construction and review |
| --- | --- |
| Product symbol | 100-unit square viewBox reference; key silhouette inside central 76-unit area, with documented optical exceptions. |
| Standalone launcher preview | 100-unit square, optional 22-unit corner radius for preview/web tile only; use a full-bleed layer where OS masks it. |
| Logo lockup | Clear space at least 0.25 times symbol height on each side; start with a 0.25-height symbol-to-wordmark gap. Optical adjustments documented. |
| Product identity | Render at 16, 24, 32, 48, 64, 128, 256, 512 and 1024 pixels as appropriate; use a simplified approved micro mark if necessary. |
| Functional glyph | Preserve existing 24-unit grid, 1.8-unit original stroke, round caps/joins; admitted Keyline rounded-stroke remains upstream 2-unit. Optical sizes 16/20/24/32. |
| Touch control | Preserve 44 CSS-pixel baseline and platform-specific target guidance. Graphic size is separate from touch target. |

Test optical weight, center of mass, edge alignment, legibility, negative-space openings and raster pixel fit. Do not mechanically shrink a detailed wordmark into a favicon.

## Functional glyphs

Use original or admitted licensed glyphs for actions and states, not brand marks. Default rounded outline; fill/two-tone can indicate selection or meaningful emphasis; no color-only state encoding. Keep normal/selected silhouettes related, but distinguish states with label/shape or accessible state. Use currentColor or approved semantic tokens, accurate semantic names, accessible button names, hidden decorative graphics, RTL mirroring only for direction-dependent meaning, and an unambiguous visible label where necessary. Preserve glyph-free Window Command Nodes. Missing exact matches require an original or attributed licensed addition; no generic placeholders. Keep the existing offline original and Keyline APIs intact.

## Color, appearance and accessibility

Each product documents approved unique primary/supporting colors and light, dark, mono, reverse and high-contrast treatments as applicable. Theme tint applies to functional glyphs, not canonical brand artwork; platform-themed launcher variants are explicitly derived and labeled. Aim for at least 3:1 mark-to-background contrast in brand placement as a GC UI internal design target; apply WCAG 2.2 non-text contrast to applicable essential functional graphics (3:1) and text contrast to applicable text (4.5:1 normal, 3:1 large, subject to standard exceptions). The WCAG logo exception does not waive GC UI's visual legibility review. Test forced colors, real backgrounds, color-vision differences, grayscale, scaling and screen readers; color alone never conveys status or action.

## Deliverables and packaging

For each applicable product: canonical SVG symbol, app-icon master, horizontal/compact light and dark logos, monochrome and reversed variants, favicon and actual platform derivatives, artwork where needed, manifest and usage notes. Record product ID, revision, author/provenance, rights and license, palette, background, sizing, variants, hash, review evidence, consumer pin and adoption status. SVG must have a viewBox and safe self-contained vector geometry; reject scripts, external resources, embedded raster data, foreignObject and interactive content. Preserve sources; render deterministic PNG/ICO derivatives as required. Never commit secrets or copyrighted third-party marks as original.

- Android: adaptive foreground/background layers on a 108-unit canvas; keep essential symbol inside the centered 66-unit safe zone; provide monochrome layer and legacy fallback where applicable. Test circle/squircle/other launcher masks.
- Apple platforms: preserve flat artwork in the platform layer inputs, follow current Icon Composer and asset-catalog guidance, allow OS masking and system-rendered effects, review supported appearances.
- Web/PWA: verify actual favicon, SVG/ICO and relevant manifest any/maskable assets, and installed launcher appearance; maskable critical content inside the platform safe zone.
- Desktop/Linux/Windows: provide native bundle/resource sizes and supported SVG/PNG/ICO formats; inspect actual launcher, taskbar/dock, file manager and package metadata. Do not claim unimplemented targets.

## Acceptance and rollout

1. Inventory existing official assets, consumers and their pinned revision; mark each applicable variant official, candidate, missing, not applicable, untested or verified.
2. Review proposed original identity against silhouette, semantic purpose, product uniqueness, flatness, optical geometry, color, wordmark, licensing and canonical ownership. Compare across the full product family, at small sizes and on real light/dark backgrounds.
3. Run safe-SVG, manifest and derivative hash checks; check actual favicon/launcher packaging, accessibility and responsive rendering. Automated checks are evidence, not visual approval.
4. Capture actual screenshots of supported platforms, at 16/24/32 and launcher sizes, light/dark/mono, selected/unselected and relevant masks. Reject visual defects; track unmet gates. Preserve explicit founder approval where required by prior decisions.
5. Publish canonical assets in brand-assets and consume pinned verified copies. No release claim, stable tag, forced replacement or rollback of a previously approved identity without the applicable protected workflow and evidence.

External references: [Apple app icons](https://developer.apple.com/design/human-interface-guidelines/app-icons/), [Android adaptive icons](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive), [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast). Platform guidance changes; review before packaging.

Machine-readable design rules: [registry/flat-identity.v1.json](../registry/flat-identity.v1.json).
