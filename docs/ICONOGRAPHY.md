# GoreeCloud UI — Original glyph and iconography contract

**Status:** Consolidated 327-name development preview; published Stable unchanged. No vendor assets, proprietary icon fonts or remote icon services.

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

## Domain expansion (unreleased follow-on)

The 48 additional original glyphs are grouped by purpose in the searchable Design Lab. Existing names and geometry remain unchanged. Use action labels for ambiguous symbols; a glyph does not imply an implemented payment, AI, or media capability.

- **Banking:** `bank`, `wallet`, `creditCard`, `banknote`, `transfer`, `receipt`, `savings`, `spendingChart`
- **Photos:** `photo`, `camera`, `crop`, `rotatePhoto`, `adjustExposure`, `favorite`, `portrait`, `photoCompare`
- **Videos:** `video`, `play`, `pause`, `stop`, `skipNext`, `film`, `trimVideo`, `captions`
- **Settings:** `sliders`, `toggle`, `palette`, `display`, `volume`, `wifi`, `language`, `accessibility`
- **Albums:** `album`, `albums`, `albumAdd`, `albumShared`, `albumLock`, `albumCover`, `collection`, `albumSort`
- **AI:** `aiAssistant`, `aiModel`, `aiChat`, `aiPrompt`, `aiGenerate`, `aiSummarize`, `aiImage`, `aiWorkflow`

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

The SVG reference uses a same-origin relative path provided by the integrating application; it is not an external telemetry call. Test browser SVG use support and CSP restrictions where relevant. Offline native vector conversion is available as source-level preview tooling; native runtime acceptance is separate.

## Verification

`npm run icons:check` compares generated glyph assets byte-for-byte with the programmatic source. `tests/icon-assets.test.js` checks symbol count, names, path safety and package exports. This does not establish optical alignment in every display density or real assistive-technology acceptance.

## Consolidated catalogue

327 names: 285 base glyphs, 30 filled variants and 12 explicit compact variants. All 302 previous names and glyph bodies are retained. The 15 overlapping additions use the broader raster-reviewed preview geometry; 33 unique domain names are retained. The prior cloud silhouette correction is carried forward. Four additional purpose-specific symbols (brandIdentity, iconLibrary, dialog and recordVideo) address gaps found during the rendered Studio audit. No Stable promotion is implied. The canonical names remain distinct for compatibility across the previews; where symbols have similar meaning (photo/image, favorite/heart, display/monitor, language/globe), select consistently for the actual product context rather than treating different names as evidence of different behavior. Use toggleOn/toggleOff for actual state, transfer for financial transfer only with clear labeling, and trimVideo with a visible trim label. Dense album, AI and financial icons require contextual labels at small sizes.

### Raster quality gate

Run `python3 scripts/audit-glyph-raster.py --output /path/to/private/qa` on Linux with installed librsvg, Cairo and Pillow. This renders every glyph at 16, 20, 24 and 32 px with two neutral foregrounds, checks theme-invariant alpha, visible ink, edge clearance and distinct 96px raster masks, and writes local contact sheets and a JSON report. It does not measure semantic recognition or native-device acceptance; review the sheets at actual size. Do not publish QA output containing other data.

### Filled and selected states

Use explicit paired names such as `homeFilled`, `bookmarkFilled`, `starFilled`, `heartFilled`, `folderFilled`, `bellFilled` and `userFilled`. The 30 original filled designs use transparent negative space rather than painted background-colored details, so they work across theme surfaces. The default outline names and APIs are unchanged. Use a filled variant selectively for a real selected, favorite, or active state, never as the only state signal; controls still expose native checked/selected/pressed semantics and accessible labels. Status glyphs must be paired with text where ambiguity matters.

### Native build-time exports (preview)

From a reviewed checkout:

    python3 scripts/export-native-glyphs.py --output ../native-glyphs

The destination must not exist. The dependency-free Python exporter writes one standalone SVG and one Android VectorDrawable per name plus a SHA-256 manifest. It rejects unsupported elements/attributes/colors/transforms and filename collisions. It does not download resources or modify a consumer. Assets are neutral black masks; apply the application's semantic foreground tint, not a fixed brand accent.

* Android API 24+: copy the generated drawable resources into the app's resource pipeline. Compose can use `Icon(painterResource(R.drawable.gc_home_filled), contentDescription = null, tint = LocalContentColor.current)` within an already labeled control. The prior 265-resource preview had AAPT2 compilation evidence; the consolidated candidate requires fresh compilation and runtime acceptance.
* Qt / Flutter: use the standalone SVGs with the app's existing reviewed SVG renderer and tint implementation. No Qt/Flutter rendering acceptance is implied by the format export. No new third-party runtime dependency is imposed.

Run `python3 -m unittest discover -s tests -p test_native_glyph_export.py` for deterministic export and fail-closed input tests. The web package's public export map is unchanged; native exports are build-time outputs from the source checkout.


### Compact optical variants and semantic expansion

Twelve explicitly named `Compact` alternatives simplify detail in dense interface glyphs, including QR, fingerprint, archive, calendar, album, AI, banking and video recording symbols. They preserve the base name, 24-unit coordinate grid and semantic intent. Choose these variants explicitly for 16px indicators; 12/14px are stress-test sizes for noninteractive indicators, not a new touch-target or text-size recommendation. Do not automatically swap names at a breakpoint. The Studio previews compact variants at 16px. Thirteen new base designs cover file video/scan/PDF, folder movement, sessions, shield key, payments, transaction history, picture-in-picture, video timeline, burst photos, AI history and stopping generation. Label dense or ambiguous domain actions.

Run `python3 scripts/audit-compact-glyphs.py --output ../compact-qa --native ../native-glyphs` after the native export. The script checks the 12 compact pairs at 12/14/16px in two themes, verifies standalone SVG alpha masks at 16/24/32px against the canonical source, and generates paired contact sheets. This is not native Qt/Flutter renderer acceptance or a recognition study.

### Meaningful motion

For an actual active loading state, use `<gc-icon name="loading" data-gc-glyph-motion="busy"></gc-icon>` inside an already labelled status/control in a `.gc-app` using the component CSS. The application owns the busy state, exposes appropriate text and `aria-busy` on its affected region, and removes the attribute when work finishes or fails. Animation is never automatic on other names or selected controls. Motion defaults to static and runs only inside an explicit prefers-reduced-motion: no-preference media query; hidden, idle and unrelated glyphs do not animate. Reduced-motion preference disables it completely; the static icon and status text remain. Do not use the spinner to simulate completed work or as the only feedback.

### Native Qt SVG qualification (development preview)

The offline Qt 6 fixture loads only reviewed generated standalone SVGs with manifest SHA-256 checks, rejects invalid/animated SVGs and incorrect view boxes, and renders at 16, 24, 32 and 96px. It does not install a consumer or open a production window. Use an already qualified Qt installation:

    cmake -S scripts/qt-glyph-audit -B ../qt-glyph-build -DCMAKE_PREFIX_PATH=/path/to/Qt/6.x/gcc_64
    cmake --build ../qt-glyph-build
    QT_QPA_PLATFORM=offscreen ../qt-glyph-build/gc-qt-glyph-audit ../native-glyphs ../qt-glyph-renders
    python3 scripts/compare-qt-glyph-raster.py --qt ../qt-glyph-renders --output ../qt-compare

The fixture output directories must be new. On Qt 6.12.0, 327 glyphs rendered successfully at all four sizes (1,308 cases). All 1,308 soft alpha-overlap comparisons passed their per-size thresholds; minimum overlap was 0.8878. Pairwise contact sheets were inspected at 24px. This is renderer-level evidence, not Qt Quick application integration, accessibility or physical-device acceptance. Continue to verify tint, DPI, semantic labels and actual application contexts.

Compact and filled variants inherit the base glyph's intent search terms. New domain terms include payment requests, transaction ledgers, document scans, picture-in-picture, burst photos, AI generation history and cancellation. Search does not silently substitute unrelated meanings.
