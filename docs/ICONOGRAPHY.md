# GoreeCloud UI — Original glyph and iconography contract

**Status:** Expanded 235-glyph development preview; published Stable 1.0.0 remains unchanged. No vendor assets, proprietary icon fonts or remote icon services.

## Core rules

- Original path shapes in `src/icons.js` are the sole source of truth for this icon family.
- The 24×24 coordinate system, 1.8 stroke width, round caps and round joins are consistent across the catalogue.
- Size tokens: 16, 20, 24, 32 CSS pixels. Increase hit area independently to at least the platform's recommended touch target.
- Purely decorative icons are hidden from assistive technology. Icon-only buttons need an actual accessible name on the **button**, not just their graphic.
- Avoid color alone for meaning. Prefer labeled status or action text where an icon would be ambiguous.

## JavaScript API

Import `ICON_NAMES`, `hasIcon`, `iconSvg` from `@goreecloud/ui/icons` or the primary module. `iconSvg(name, { size: 24, decorative: true })` accepts only predefined glyph names and a bounded size. `gc-icon` is a progressive enhancement provided by `defineCustomElements()`.

## Static symbol sprite

Run `npm run icons:generate` to regenerate `assets/gc-icons.svg` and `assets/gc-icons.json`. The sprite is a resource bundle of `<symbol>` elements, **not a font**.

Example (include the sprite in your own asset pipeline or serve it from your application origin):

    <button type="button" aria-label="Search" class="gc-button gc-button--icon">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <use href="/assets/gc-icons.svg#gc-icon-search"></use>
      </svg>
    </button>

The SVG reference uses a same-origin relative path provided by the integrating application; it is not an external telemetry call. Test browser SVG use support and CSP restrictions where relevant. Native clients can consume the canonical source through reviewed build-time conversion; native platform adapters and optical acceptance are **not** shipped or qualified here.

## Verification

`npm run icons:check` compares generated glyph assets byte-for-byte with the programmatic source. `tests/icon-assets.test.js` checks symbol count, names, path safety and package exports. This does not establish optical alignment in every display density or real assistive-technology acceptance.

## Expanded catalogue (development preview)

235 distinct semantic glyph names, including all 42 original names and 193 additions. The development preview refines the legacy cloud silhouette to eliminate edge clipping; the published Stable geometry is unchanged. Search by name or filter by category in the existing UI Studio icon reference. The five groups cover navigation, actions, workspace (including communications, media and infrastructure), people and protection, and feedback and appearance.

Use currentColor and the existing 24-unit grid, 1.8 stroke and rounded caps/joins. No remote assets, font dependency, tracking or new brand palette. These interface glyphs are not approved product launcher artwork. Use an accessible control name for icon-only actions, and do not use a glyph alone to express security or status. For standalone meaningful graphics provide an accessible name in the consuming view. Native VectorDrawable/Compose, Qt and Flutter rendering and small-size visual review remain acceptance gates. No new stable package has been published.

Examples: `iconSvg("fingerprint")`, `iconSvg("calendarCheck", { size: 20 })`, `iconSvg("gitBranch")`. Existing names and sprite IDs remain compatible.

### Raster quality gate

Run `python3 scripts/audit-glyph-raster.py --output /path/to/private/qa` on Linux with installed librsvg, Cairo and Pillow. This renders every glyph at 16, 20, 24 and 32 px with two neutral foregrounds, checks theme-invariant alpha, visible ink, edge clearance and distinct 96px raster masks, and writes local contact sheets and a JSON report. It does not measure semantic recognition or native-device acceptance; review the sheets at actual size. Do not publish QA output containing other data.
