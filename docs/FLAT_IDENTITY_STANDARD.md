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

## 1.1 refinement — Identity craftsmanship and construction profiles

Flat is a rendering discipline, not a template. Follow the OpenCloud Exceptional UI Craftsmanship and Mandatory Professional Visual-Quality Audit standards. Never use a uniform rounded-square background plus a stock glyph as the default product family. The launcher container is an adaptation, not the identity itself.

| Profile | Intended use | Construction |
| --- | --- | --- |
| Signature silhouette | Primary product identity | Original filled or carefully outlined symbol; distinct when all colors and backgrounds are removed. |
| Flat color-block | Product launcher | Two-dimensional opaque regions; no simulated lighting, edge glints or stacked fake depth. |
| Micro mark | Favicon, small tray, compact navigation | Purposefully simplified geometry derived from the signature, not an unrelated replacement. |
| Wordmark | Header, publication and login | Optical kerning, stable baseline and approved lettering; ship outlined vector artwork for reproducible logo rendering. |
| Monochrome / reverse | System, accessibility and constrained media | Preserve distinguishing negative space and outline; avoid loss of meaning when color is absent. |
| Functional glyph | Interface actions and states | Existing rounded-stroke family, not a product identity substitute. |

### Signature construction and optical review

- Start with the product purpose in one sentence, then create a black-on-white silhouette without a launcher tile. Compare it with related and unrelated products in the central identity library. A recolored twin fails.
- Use a deliberate geometric vocabulary per product: arcs, cuts, joins, proportional relationships or a characteristic negative-space motif. Repeating the same motif across unrelated products requires a documented family rationale.
- On the 100-unit reference canvas, target a minimum essential feature and negative-space gap of 6.25 units for a 16px micro rendition (one nominal pixel); prefer larger where antialiasing weakens a shape. This is a review heuristic, not an automatic guarantee. Make purpose-built optical variants instead of adding arbitrary stroke weight.
- Inspect at 16/24/32/48px at actual size and at enlarged size for path quality. Compare optical area, apparent mass, baseline, shape centering, curves, joins, edge tangencies, counters and whitespace with neighboring marks.
- Use product-specific approved colors. Avoid relying on identical hue/saturation shifts between different products, generic sparkle/cloud/shield/letter motifs, or stock-icon-plus-background composition. Compare in grayscale and on mixed backgrounds. Require an explicit reason for additional chromatic colors.
- Maintain a separate canonical transparent symbol, launcher-layer derivatives, wordmark lockups and approved small optical variant when needed. Do not bake a platform mask, simulated shadow or surface treatment into the transparent master.
- Keep live text and external font dependencies out of new distributable logo masters; preserve editable lettering source and license separately. Use optical rather than purely geometric wordmark spacing and allow only approved lockups.
- App icons and logos remain static by default; optional animated branding uses a separate asset and reduced-motion fallback, never the canonical launcher master.

### Non-compensatory visual acceptance

Review eight dimensions from [the identity review registry](../registry/flat-identity-review.v1.json): product meaning, distinctiveness, flat craft, optical geometry, small-size clarity, palette/appearance, typography/lockup, and provenance/platform integrity. Each applicable dimension is graded 0 (fails), 1 (correction required), 2 (meets standard), or 3 (exceptional). Every applicable dimension must be at least 2; no average can hide a failed dimension. Any missing evidence remains unreviewed. A documented nonapplicable reason is required for excluded dimensions. An approved replacement decision remains independent.

Evidence must include the canonical revision/hash, actual rendered comparisons at relevant sizes and backgrounds, a grayscale comparison strip with related products, mask/launcher captures where supported, findings with severity and remediation, reviewer/date and disposition. Record evidence per product and variant; never infer device acceptance from source checks.

### Developer preflight (new flat vector masters)

Run from the repository checkout:

    python3 scripts/audit-flat-identity.py path/to/symbol.svg path/to/logo.svg
    python3 scripts/audit-flat-identity.py --json path/to/app-icon.svg
    python3 -B -m unittest discover -s tests -p 'test_flat_identity_preflight.py'

The dependency-free source screening accepts a deliberately narrow SVG subset: a positive viewBox, basic vector geometry, groups, opaque literal solid paint or none, and optional plain title/description. New masters should flatten styles, masks, references and effects into ordinary vector geometry and outline lettering. It rejects unsupported constructs and reports file-level source hashes, explicit colors, and findings. It never renders, rewrites, loads external references or promotes assets. This is **not** a general SVG sanitizer, path geometry validator, color-contrast measurement, copyright review, or visual acceptance. Existing pinned assets may be screened for migration inventory only and must not be changed automatically; a flagged legacy file is a review item, not authorization to replace it.

Initial source-only inventory: [December 13 migration baseline](FLAT_IDENTITY_BASELINE_20261213.md).

Search and verify the source inventory with [Identity Atlas](IDENTITY_ATLAS.md).

## 1.2 — Mandatory application icon semantic recognition

The [Application Icon Semantic Recognition Standard](APPLICATION_ICON_SEMANTICS.md) is normative. Every application icon must visibly represent the application's purpose: Notes resembles a note, Tasks a checklist, Messenger a message. Recognition must survive monochrome and small-size reductions without labels or color. Purpose is a non-waivable review dimension; abstract-only application marks and ambiguous motifs require correction. This does not silently replace approved canonical artwork.
