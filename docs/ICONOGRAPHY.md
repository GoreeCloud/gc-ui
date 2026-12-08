# GoreeCloud UI — Original glyph and iconography contract

**Status:** Original line icon family plus separately attributed, offline Keyline functional glyphs. No proprietary icon fonts or remote icon services.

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

## Keyline Icons — governed functional glyph provider

Founder requested the Keyline integration on December 8, 2026. The original API and 42 original glyphs remain unchanged. Keyline is a complementary functional glyph provider, not a replacement for approved application identity artwork or a new design authority.

- Source: [Keyline Icons](https://github.com/keyline-icons/keyline-icons), via `@iconify-json/keyline-icons@1.2.27`. The pinned archive SHA-512 is recorded in `assets/keyline-registry.json`. The upstream MIT copyright and license ship as `assets/keyline-license.txt`.
- The 2,429 published families include 19,432 drawings: stroke, two-tone, duotone and fill, each with rounded or sharp corners. Upstream-hidden entries and aliases are not exposed. The original 1.8px paths are not modified; Keyline stroke drawings retain their upstream 2px optical weight.
- Default to rounded stroke; use two-tone, duotone or fill deliberately for meaningful emphasis, not decoration. Sharp variants are opt-in where a product surface warrants them. Preserve each application's approved color identity through currentColor.
- Select exact semantic names for banking, photos, albums, media, AI, settings and other domain-specific controls; audit actual labels, state, behavior, size, light/dark appearance and optical fit. Never substitute a generic unrelated icon or introduce a card layout.
- Use the registry to locate a family, then resolve one explicit package sprite export: `@goreecloud/ui/keyline-rounded-stroke`, `keyline-rounded-two-tone`, `keyline-rounded-duotone`, `keyline-rounded-fill`, or the four corresponding `keyline-sharp-*` subpaths. Do not load all eight into an application at runtime. For small applications, extract only reviewed symbols through the local build pipeline.
- Example: serve the resolved rounded-stroke sprite at your same-origin path and reference its stable symbol ID.

    <button type="button" aria-label="Notifications">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <use href="/assets/keyline-rounded-stroke.svg#keyline-bell"></use>
      </svg>
    </button>

The registry is exported as `@goreecloud/ui/keyline-registry` and the notice as `@goreecloud/ui/keyline-license`. Keep the notice with redistributed substantial copies. No runtime React dependency, CDN, network lookup, executable upstream code or change to `gc-icon` is required.

Offline validation runs via `npm run icons:check`: name uniqueness, full eight-variant coverage, SHA-256, safe path/group-only SVG markup and notice integrity. To regenerate, obtain the exact upstream npm archive without running scripts, verify its SHA-512 against the manifest, extract it, and run `node scripts/keyline-assets.mjs --write /path/to/package/icons.json`. Review changes to the pinned source and license before adopting another release. Automated geometry checks do not certify visual quality, native rendering or consumer migration.

The local Studio [Glyph Atlas](../lab/keyline.html) supports name search, paged browsing, all eight variants, five preview sizes, light/dark comparison and copyable same-origin SVG references. Serve the checkout over local HTTP; no external service is contacted. The atlas is a development reference, not a packaged application or native SDK.

## Semantic packs and selective distribution

The build-time semantic inventory in `registry/keyline-semantic-packs.json` defines 60 action and object roles across finance, photos, video, AI, settings/security and workspace. These are reviewed reference mappings, not blanket approval of a consumer's actual controls. For example, transfer-between-accounts uses opposing arrows, not refresh; photo albums use a gallery symbol, not a document. Show a visible label for ambiguous operations, particularly money transfer and recording. Use a distinct active recording state with a label, not color alone. A Wi-Fi glyph is for wireless connectivity, not general connection health.

From a verified repository checkout with Node 20 or newer, generate a minimal local distribution:

    node scripts/export-keyline-pack.mjs --pack finance,photos --names search,settings --variant rounded-stroke --out ./new-glyph-assets

Use any comma-separated pack names or explicit registered glyph names, optionally both. Omit the variant to use rounded stroke. The output directory must not exist. The command writes only a deterministic SVG symbol subset (`keyline.svg`), the upstream MIT notice (`keyline-license.txt`), and a provenance and semantic-role manifest (`keyline-pack.json`). An error exits nonzero; inspect any newly created partial output before retrying with a fresh directory. No dependencies, network calls, or overwrite operations occur. Use the actual emitted sprite path with the same `keyline-<name>` symbol IDs.

A reference export of all six packs contains 58 unique glyphs and measures 30,397 bytes versus 1,345,953 bytes for the complete rounded-stroke sprite (97.7% smaller, raw bytes, excludes notice and manifest). This is not a network latency benchmark. Only selected assets should be served by a consuming application. Preserve the license, keep app-brand assets separate, and inspect actual controls in context before acceptance. This utility is repository build tooling, not a new public runtime API or native adapter.
