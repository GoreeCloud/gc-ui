# GoreeCloud UI — Original glyph and iconography contract

**Status:** Original line icon family, alpha. No vendor assets, proprietary icon fonts or remote icon services.

## Core rules

- Original path shapes in `src/icons.js` are the sole source of truth for this icon family.
- The 24×24 coordinate system, 1.8 stroke width, round caps and round joins are consistent across the catalogue.
- Size tokens: 16, 20, 24, 32 CSS pixels. Increase hit area independently to at least the platform's recommended touch target.
- Purely decorative icons are hidden from assistive technology. Icon-only buttons need an actual accessible name on the **button**, not just their graphic.
- Avoid color alone for meaning. Prefer labeled status or action text where an icon would be ambiguous.

## Mandatory semantic glyph matching — founder directive, December 4, 2026

Every glyph must accurately and recognizably represent the specific action, destination, object, setting or state it accompanies. This requirement applies to buttons, menus, toolbars, navigation, tabs, indicators and all other glyph-bearing interfaces across GoreeCloud. The founder reports recurring inappropriate glyph choices and requires correction.

- Select glyphs by actual behavior and user meaning, not availability, superficial resemblance, decoration or convenience. Unrelated and generic placeholder glyphs are prohibited.
- When a suitable glyph is missing, create an original glyph or implement an appropriately licensed third-party glyph. Verify upstream provenance, license, attribution and compatibility; integrate offline with consistent geometry, optical weight, sizing, contrast and accessibility. Do not claim third-party glyphs are original.
- Bank transfer is not refresh/sync; an album is not a generic file; playback is not recording; AI generation is not ordinary search. Use distinct meaningful representations for different actions.
- Inspect each glyph alongside its actual control label, accessible name, state and behavior in rendered interfaces at relevant sizes and themes. Label icon-only controls and use visible text for ambiguous actions where practical.
- A mismatched glyph is a design defect requiring correction before visual acceptance. Record unresolved cases rather than approving them. Preserve expressly mandated glyph-free controls, including Window Command Nodes.

The existing original catalogue remains original; this directive permits suitable third-party additions subject to provenance and review, but does not itself import assets, certify consumer compliance or change release gates.

### Application-purpose iconography — December 4, 2026

Iconography must match the application's real purpose or description in addition to each glyph's individual action. Select domain-specific navigation and feature symbols: financial accounts and payments for banking, photos and albums for photography, playback and recording for video, and appropriate model, assistant and generation symbols for AI. Do not make unrelated products interchangeable through generic icons. Maintain a coherent GC UI family while creating missing glyphs or integrating suitably licensed third-party glyphs when appropriate. Review both product-purpose fit and control-level meaning in actual rendered workflows.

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

The SVG reference uses a same-origin relative path provided by the integrating application; it is not an external telemetry call. Test browser SVG use support and CSP restrictions where relevant. Native platform asset conversion is **not** shipped here.

## Verification

`npm run icons:check` compares generated glyph assets byte-for-byte with the programmatic source. `tests/icon-assets.test.js` checks symbol count, names, path safety and package exports. This does not establish optical alignment in every display density or real assistive-technology acceptance.
