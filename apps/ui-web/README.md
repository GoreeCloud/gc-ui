# GoreeCloud UI — web workspace 0.1.0 development preview

A standalone React 19.3.1 application built with Vite 8.4.2 and canonical GC UI tokens. Includes the revision-pinned identity inventory, two-slot local optical comparison, and eight semantic color roles. The existing Lab remains an engineering reference. No live endpoint, backend, authentication, native binary, synchronization, or release is introduced here.

## Independent local preview

From the repository root with Node.js 24 (or supported Node.js 22.12+):

    cd apps/ui-web
    npm ci --ignore-scripts --no-audit --no-fund
    npm run build
    npm test
    npm start

Open http://127.0.0.1:4173/ on the same machine. PORT is optional (1024–65535). The server listens on loopback only, allows the explicit host (default 127.0.0.1), and serves only the compiled root and exact assets plus /healthz. It is not an authentication or TLS gateway. The preview is not ready for exposure to a public network. Do not change that boundary before operator-specific authentication, TLS, ingress, runtime, rollback and independent deployment qualification. No owner instance is configured, and there are no service requests or uploads from the app.

SVG and PNG comparison operates on local browser files up to 1 MiB, with SHA-256 and image-only decoding. This is not an SVG sanitizer, native mask validator, or visual approval. Use trusted files. Source screening and human acceptance remain separate. The inventory is pinned metadata, not a live product deployment census.

## Browser qualification

From the repository root, after building:

    GC_UI_WEB_ONLY=1 node tests/browser-smoke.mjs

Set GC_CHROME_BIN to a trusted installed Chromium executable if needed. The separate UI web qualification workflow installs the exact lockfile, builds, runs server tests and exercises the compiled app in Chromium. Screenshots are nonpublishing development evidence.

Local evidence, December 13, 2026: compiled app exercised at 1440, 390 and 320 CSS px, including search, filtering, local SVG decoding and rejection, fingerprint display, mask/render changes, reset, token browsing, theme switching and horizontal fit. Inventory and comparison screenshots inspected; compact navigation and mobile inspector access refined and retested. Lower-page surfaces, full assistive-technology testing, native mobile, cross-engine application testing, authenticated deployment and public access remain unqualified.

## Identity Foundry — geometric design increment

Foundry is an in-browser, session-local candidate editor with a transparent 100-unit artboard, seven editable primitives (rounded square, circle, diamond, ring, triangle, hexagon and parametric Bézier curve), layer ordering, duplication/deletion, bounded numeric geometry, centering, opaque hex fills, a six-color sample palette, 50-step undo history, 76% optical guides and selection bounds. A layer can extend outside the reference safe area, but is constrained to the artboard. The safe-area message is a geometric heuristic, not an optical acceptance result. No actual brand colors or approved identities are changed. The starting artwork is a geometry demonstration only.

Exports are deterministic, guide-free SVG and browser-rasterized transparent PNG in 64/128/256/512/1024px sizes. Monochrome mode exports black solid geometry. Ring openings are local to that shape; general path editing, Boolean cutouts, text/wordmark authoring, external editable SVG import and automatic persistent storage are not implemented. Use external tools where required. No upload, persistent save, native packaging, or automatic brand approval. Source-subset acceptance and human review remain independent.

Developer evidence: the four-primitives SVG passed the existing Python flat identity preflight; all five application unit/server tests passed. Compiled Chromium scenarios at 1440/390/320 CSS px exercise layer addition, history, duplication, ordering, deletion, SVG/PNG output and responsive fit. Initial and refined artboard and inspector screenshots were visually examined; mobile controls, palette, inspector navigation and selected-layer guides were refined. Physical devices, cross-engine application testing and full accessibility acceptance remain outstanding.

### Editable projects and rotation

The local .gcidentity.json format (versions 1 and 2, 100-unit artboard) preserves layer IDs, order, primitive type, geometry, solid paint and integer rotation. Save explicitly, then reopen the file on a later visit. Import validates size (64 KiB maximum), format, schema, unique bounded IDs, finite coordinates, allowed primitives and solid hex paints before changing state. Previous artwork remains available through Undo. Invalid or stale imports do not replace it. This is an editable candidate format, not a canonical brand record; preferences and history are not exported.

Rotation uses conservative enclosing bounds to avoid clipping; rotating a large layer may reduce its size or adjust its center. The inspector and artboard guides show the same conservative bounds. SVG/PNG rendering and project reconstruction use the same geometry model.

Development verification: eight application tests; compiled Chromium scenarios at 1440/390/320 CSS px exercise rotation, new hexagon geometry, project export, invalid import rejection, clear/reopen, undo/redo of import, and transparent PNG export. The six rotated primitives passed the flat SVG source subset. Artboard and inspector screenshots were reviewed and the mobile toolbar refined. These are draft-authoring tools; no automatic logo approval or production exposure.

### Direct canvas editing

Select and drag a painted layer with a pointer. Movement is constrained by its existing enclosing bounds; it does not resize the shape or alter its paint. Preview changes update the artboard and size strip together, with a single undoable change committed on release. Escape, pointer cancellation and loss of capture discard the uncommitted move. The optional 5-unit snap applies during dragging (Alt temporarily bypasses it); exact artboard bounds take priority. Focus the artboard and use arrow keys for 1-unit movement or Shift+arrows for 5-unit movement. The inspector provides left, center X, right, top, center Y and bottom alignment using conservative bounds.

Local verification: nine application tests and three compiled Chromium viewport scenarios (1440/390/320px), including real browser pointer drags, one-step undo/redo, keyboard movement, alignment, snapping and canceled gestures. Artboard and inspector screenshots were inspected. Touch pointer support is implemented but physical touch devices and other engines are not yet qualified; there is no multi-select, freeform path editor or cross-layer Boolean editing.

### Parametric curves and shape details

A seventh primitive uses four connected cubic Bézier segments with fixed cardinal anchors and shared tangent tension. Set tension from 0 (diamond contour) through approximately 55 (circle-like contour) to 100 (fuller, square-like contour). This is a constrained parametric path, not arbitrary independent-node editing. Rounded-square radius is adjustable from 0–100% of half-size; ring opening is adjustable from 10–90% of outer radius. Existing unset values retain the exact legacy geometry. Changes are undoable and use the same geometry across canvas, size previews, SVG and PNG. The conservative rotated square bounds constrain the curve; no cross-layer Boolean operations are introduced.

Version 1 projects remain readable and export as version 1 if no expanded shape/detail is used. A new curve or explicit shape detail requires version 2; importing new geometry disguised as version 1 is rejected. Version 2 maintains the same validated bounded model and solid fills; future versions are rejected rather than silently downgraded.

Verification: eleven application tests, all seven rotated primitives through the flat SVG source preflight, and Chromium scenarios at 1440/390/320 CSS px covering curvature changes, reset, SVG export and version-2 project save/reopen alongside all existing workspace scenarios. Desktop/mobile artboard and inspector screenshots inspected; mobile shape toolbar condensed. Physical touch, cross-engine app qualification and independent freeform path editing remain outstanding.

### Negative-space construction — project format v3

Supported solid host layers (rounded square, circle, diamond, triangle, hexagon and parametric Bézier curve) can contain one genuinely transparent circular aperture. Add a centered opening or select a host directly beneath a solid circular layer and subtract that circle. The circular cutter must be fully contained inside a conservative inscribed disk, with a minimum remaining margin; crossing boundaries, existing openings and unsupported hosts are rejected. The adjacent cutter is consumed into the host and Undo restores both layers. The hole can be resized, centered or removed. Its relative location and radius persist through translation, size and rotation changes. Lower layers remain visible through it.

SVG output uses ordinary closed compound paths and even-odd fill, not white overlays, masks, external resources or filters. The same geometry drives previews and PNG export. Version 3 projects preserve aperture parameters; versions 1 and 2 remain supported and unchanged when no opening is used. Unknown versions and invalid apertures are rejected. This is restricted two-layer circular subtraction, not a general path Boolean engine or multi-selection editor.

Local verification: thirteen application tests, SVG preflight for apertures in all six supported host contours, and compiled Chromium scenarios at 1440/390/320 CSS px covering centered openings, adjacent-circle subtraction, Undo/Redo, v3 save/reopen, radius and center changes, compound SVG and actual transparent/opaque PNG pixels. Desktop and mobile artboard/inspector screenshots inspected. Physical-device and cross-engine application qualification remain outstanding.

### Multi-layer construction

Enable Multi-select in the layer inspector and toggle individual layers, or Select all. Dragging any selected painted shape moves the entire selection, with optional snap anchored to the dragged layer; dragging an unselected shape selects it alone. Arrow keys nudge the selection as a unit. The six artboard alignment commands position the selection's conservative enclosing bounds, preserving relative spacing. Horizontal or vertical equal-gap distribution requires at least three selected layers and sufficient space inside their current collective span; order and size are preserved. A mixed-fill indicator distinguishes differing colors; choose a new shared fill or explicitly apply the active layer's fill. Deletion and geometry edits are undoable. Selection itself is temporary UI state, not a saved group or document-format change.

Local evidence: sixteen application tests and compiled Chromium scenarios at 1440/390/320 CSS px, including multi-selection, unequal-size distribution, actual pointer dragging, undo/redo, keyboard movement, artboard alignment, shared fill and batch deletion/restoration. Artboard and inspector screenshots inspected. General path Booleans, persistent groups, multi-layer scaling/rotation and physical touch qualification remain outstanding.

### Collective scale and rotation

Multi-select at least two layers to access Transform selection. Apply a relative uniform scale of 10–200% and an integer rotation from −359° through +359° about the selection's conservative enclosing center. The quick buttons rotate by ±90° without applying the scale field. Each operation is one undoable edit. Positions are rounded to six decimal places and layer sizes to whole artboard units to preserve compatibility with project versions 1–3; small rounding differences can occur. Unsupported sizes or out-of-artboard results reject the entire transform without individually clamping or distorting layers. Unselected layers and each layer's paint, detail and opening are preserved. Transformations are committed geometry, not persistent group objects.

Local verification: 18 application tests, three compiled Chromium viewport scenarios (1440/390/320), including collective rotation, scaling, invalid-transform rejection and undo/redo. Rendered desktop and mobile artboard/inspector screenshots reviewed. Persistent groups, arbitrary Boolean paths and physical touch qualification remain outstanding.

### Identity Compiler — draft icon kit

Export icon kit compiles the current committed artwork and monochrome setting into one local ZIP. It includes the guide-free SVG master; transparent PNGs at 16, 24, 32, 48, 64, 128, 180, 192, 256, 512 and 1024px; a PNG-backed ICO with 16, 32, 48, 64, 128 and 256px entries; and a JSON manifest containing byte counts and SHA-256 hashes for all 13 payload files. The manifest explicitly marks the kit draft-not-approved. No network, upload or publication occurs. ZIP entry order and timestamps are fixed, but PNG encoding may vary across browser engines. The archive is limited to 32 MiB. Native launcher packaging, Apple touch-icon background requirements, platform masks, independent visual approval and native ICO consumer compatibility are not certified by this export.

Local verification: 21 application tests (including ZIP structure, CRC, ICO offsets and manifest integrity); compiled Chromium at 1440/390/320 CSS px decoded all eleven PNGs, verified dimensions and transparency, compared ICO entries to their corresponding PNGs and verified every SHA-256. Desktop and mobile export screenshots inspected. Browser tests intercept the generated download blob; no OS-level download or native installation is claimed.

### Android resource compiler — draft profile

The Android export generates a 20-file ZIP containing 15 PNG resources across mdpi, hdpi, xhdpi, xxhdpi and xxxhdpi, solid background color XML, API-26 adaptive and API-33 themed adaptive XML, integration notes and a SHA-256 manifest. Artwork is centered and uniformly fitted to a conservative 60dp bounding square inside a 108dp adaptive layer; the legacy square fallback is 48dp with a 36dp artwork fit. The monochrome image uses black alpha geometry. Android's current official guidance is at https://developer.android.com/develop/ui/compose/system/icon_design_adaptive. The fit does not certify optical scale, contrast, clipping under every mask, or launcher rendering; narrow marks may be visually small. Bitmap resources are used instead of Android VectorDrawable for faithful rendering of compound paths. Background choice and professional review remain the operator's responsibility. No production icon is replaced.

Local evidence: 23 application tests; Chromium 1440/390/320 scenarios verified all 15 real PNG dimensions, transparent adaptive corners, opaque legacy corners, monochrome pixels, XML qualifiers and all manifest hashes. The 1440px browser-generated ZIP was extracted and its actual resources compiled and linked using installed Android SDK build-tools 36.0.0 and android-36/android.jar in a temporary resource-only test APK. This verifies resource compilation and references, not device installation or launcher appearance. Export interface screenshots and a sample exported raster comparison were inspected.

### Apple app icon asset catalogs — draft flat bitmap profile

The Apple kit contains one iOS/iPadOS 1024px single-size icon and ten macOS 1x/2x slots at 16, 32, 128, 256 and 512 points, organized into distinct named appiconsets under Assets.xcassets. Eleven PNG files, three catalog metadata files, integration notes and a SHA-256 manifest make up the 16-file ZIP. Artwork is fitted to a centered 72% bounding square on a selected solid background. The encoder requires 8-bit RGB PNG without an alpha channel; no system corner mask is baked in. This is the conventional bitmap asset-catalog path, not a layered Liquid Glass Icon Composer file, dark/tinted appearance profile, or App Store submission certification. Official references: https://developer.apple.com/documentation/xcode/configuring-your-app-icon and https://developer.apple.com/documentation/Xcode/creating-your-app-icon-using-icon-composer.

Local evidence: 25 app tests and Chromium scenarios at 1440/390/320 CSS px passed; all eleven real PNGs decoded with expected dimensions and opacity, catalog references and hashes verified. Independent Python ZIP/Pillow extraction verified CRC, hashes and RGB encoding. Desktop and mobile export screenshots and a three-size sample raster comparison were inspected. The sample is visibly less distinct at 16px and is not approved artwork; small-size optical adjustments and contrast review are required for real identities. No Xcode compilation, Apple device testing or store submission was performed. The archive filename safety check was preserved by using hyphens instead of @ in macOS asset filenames.

### Windows application asset compiler — draft profile

The Windows kit provides a seven-resolution PNG-backed desktop ICO (16, 24, 32, 48, 64, 128 and 256px), packaged-app Square44x44Logo, Square150x150Logo and StoreLogo assets at 100%, 200% and 400% scales, and five Square44x44Logo target-size variants (16, 24, 32, 48 and 256px). Fourteen standalone PNGs, the ICO, integration notes and SHA-256 manifest form the 17-file archive. Artwork uses a centered 80% bounding-square fit on transparency; monochrome mode uses black alpha geometry. This is an asset kit, not a signed MSIX, executable resource integration or complete application package manifest. No contrast-qualified or unplated alternates are generated. Microsoft reference: https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/app-icon-construction and https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/mrtcore/images-tailored-for-scale-theme-contrast.

Local evidence: 27 application tests and compiled Chromium at 1440/390/320 CSS px verified all fourteen PNG dimensions and transparent corners, all seven embedded ICO PNGs, archive entries and every manifest hash. Independent Python ZIP/Pillow validation decoded all seven ICO frames and checked archive CRC and hashes. Actual export and interface screenshots were inspected. The sample's small-size definition is inadequate for visual acceptance, and the mobile export section is increasingly long; optical sizing and a compact export selector remain improvement priorities. No Windows shell, MSIX packaging, signing, store submission or physical-device testing was performed.

### Identity Optics and Export Center

Identity Optics inspects the current committed vector artwork at 16, 24, 32 and 64 CSS-pixel raster sizes against light, dark or neutral solid backgrounds. Coverage and center offset are alpha-weighted; the latter is expressed as a percentage of the raster side. Low contrast counts pixels with at least 50% alpha whose composited color has less than 3:1 relative luminance contrast against the chosen background. Edge contact counts pixels at that alpha threshold on the outermost rows or columns. Results are keyed to the serialized draft and backdrop, so changed artwork or backgrounds cannot display unrelated measurements. All measurements are diagnostic heuristics, not optical balance, legibility, accessibility, platform mask or identity-approval certification. They do not analyze the fitted platform-specific exports.

The Export Center displays one selected platform profile at a time (general/web, Android, Apple or Windows), preserving each background setting and the existing local export packages. All assets remain drafts. The individual SVG and PNG commands remain available.

Local evidence: 30 application tests and compiled Chromium at 1440/390/320 CSS px verified raster metrics, backdrop-dependent contrast, stale-result hiding, a single visible export profile, all four package exports, and horizontal fit. Desktop and mobile screenshots were inspected. The synthetic test artwork exhibits sparse coverage and reduced small-size definition; no product identity was approved or replaced.

### Identity Preview — platform-fitted diagnostics

The preview reuses the compiler artwork transformations for Android, Apple and Windows, plus the unfitted master/web profile. Android uses an illustrative centered 72dp viewport of the 108dp layer with circle, rounded-square or squircle clipping. Apple supports rounded-square and square simulations, Windows and general use square previews. Android and Apple backgrounds follow the export choices; other profiles have selectable sample surfaces. The 16/24/32/64/128px preview strip and 16/24/32/64px raster inspection remain local. Inspection excludes solid background paint and compares masked versus unmasked alpha coverage in the same viewport, reporting relative mask loss. Minor raster antialiasing differences can produce nonzero loss without significant clipping. The preview mask itself never alters exported assets. These are simulations, not exact OS launcher masks, native shell rendering, animation, accessibility certification or approval.

Local verification: 32 application tests and compiled Chromium at 1440/390/320 CSS px verify profile changes, mask changes, image decoding, measurements, stale-result hiding and horizontal fit alongside existing compiler exports. Desktop and mobile screenshots inspected. The synthetic three-dot artwork remains a test fixture, not an approved identity.

### Identity Refinement — reversible master proposals

Generate a centered 64%, 76% or 88% conservative bounding-envelope proposal, or translate the complete master toward the alpha-weighted centroid estimated from a 64px raster. The latter uses opacity, not luminance or perceptual weight; the translation is limited by existing artboard bounds. Envelope fitting scales relative centers and rounds layer sizes down to whole units; unsupported minimum sizes reject the proposal rather than dropping detail. Both operations preserve shape types, paint, rotation, order and aperture parameters. Compare the original and proposed artboards against the 76% reference guides and at actual 16/32px sizes. Apply is a single undoable master edit; discard leaves the document unchanged. Pending analysis cannot replace a changed master. Platform compilers independently refit the master, so these controls are not size-specific export overrides and may not change fitted platform output substantially. No automatic optical approval is implied.

Local evidence: 34 application tests and compiled Chromium at 1440/390/320 CSS px verify preview without mutation, apply/undo, alpha-center proposal, discard, changed-target invalidation and fit alongside all existing exports. Desktop/mobile screenshots inspected. The synthetic test fixture is not approved artwork.

### Identity Typography — outlined draft wordmarks

Construct standalone lettering or a horizontal lockup with the current draft symbol. Regular and bold lettering uses a bounded Latin outline subset derived from the installed Lato source (Łukasz Dziedzic, SIL OFL 1.1). The full attribution/license is available in the application and at licenses/lato-OFL.txt; no font binary or runtime font download is required. Source hashes and pair kerning are recorded in generated outline data. The reproducible generation script uses FontTools 4.61.1 with the recorded source font versions; rerun only from verified licensed sources. Editable text is restricted to 1–40 ASCII letters, digits, spaces, ampersand, period and hyphen. Tracking ranges from −20 to +100 thousandths of an em, with source pair kerning. Solid color and light/dark proof backgrounds are independent. SVG output consists of ordinary outlined paths and groups; the horizontal composition uses a conservative 100-unit symbol envelope, 25-unit gap and clear space. No live text or external references are exported.

The version-1 .gcwordmark.json project stores editable lettering settings only; save the companion symbol independently using Foundry. It does not include typography in launcher-icon packages or mutate existing symbol artwork. This is a candidate authoring tool, not the canonical GoreeCloud wordmark, complex-script shaping, independent glyph-node editing or human kerning/lockup acceptance.

Local verification: 37 app tests; compiled Chromium at 1440/390/320 CSS px verifies outlined export, invalid input rejection, project save/reopen, symbol preservation and responsive fit. The horizontal SVG passed the flat-identity source subset. Desktop and mobile screenshots inspected; proof-button contrast and narrow composition layout refined. All generated sample lettering and symbols remain unapproved.

### Individual letter spacing and stacked logo lockups

The typography workspace supports per-gap spacing adjustments between adjacent characters, including spaces, from −100 to +150 thousandths of an em. Adjustments are added to source pair kerning and global tracking; reset one gap or all gaps independently. Editing the wordmark text resets positional gap settings to prevent accidental reassignment. The stacked lockup positions the symbol above the wordmark, centered within the greater of the two widths, with a 25-unit gap and clear space around the 100-unit symbol envelope. It uses the same portable outlined SVG geometry. Wordmark projects use version 2 when nonzero individual spacing or a stacked composition is present; version 1 remains compatible and unchanged for existing settings. The symbol source remains separate and unaffected.

Local verification: 39 app tests, compiled Chromium at 1440/390/320 CSS px, stacked SVG source preflight and visual inspection of desktop/mobile layouts. Tests cover per-gap positioning, reset, save/reopen, text-change invalidation and preserving the symbol. Individual outline node editing, multilingual shaping, optical judgment and canonical approval remain separate.

### Identity Variants — independent micro marks

Copy the current master into an independent editable micro draft, or open a separate Foundry project. Select its layers to adjust size, position or fill, and remove nonessential layers without touching the current master. The micro editor has its own bounded 20-edit undo/redo history. Replacing or importing a micro draft is undoable; the last layer cannot be removed. Compare master and micro at actual 16/24/32/64px sizes against light and dark backgrounds. Save the micro as a separate .gcidentity.json file; unsaved micro geometry is session-local. The dedicated export command creates a 15-file general/web variant ZIP with both SVG masters and a version-2 SHA-256 manifest. It uses the micro SVG for 16/24/32px PNGs and the corresponding 16/32px ICO entries; all larger sizes use the current master. The default general kit, native Android/Apple/Windows compilers and project format remain unchanged. The preview inherits the current monochrome mode. No automatic optical or semantic acceptance is implied.

Local evidence: 40 app tests and compiled Chromium at 1440/390/320 CSS px verified source routing, independent edits, removal, undo/redo, save/reopen, master preservation, manifest hashes and raster coverage matching the designated source. Desktop/mobile screenshots inspected. The synthetic micro draft has increased visual prominence but loses the original three-dot character and is not acceptable as an approved identity. Full independent path editing, persistent combined projects, native optical variants and human review remain outstanding.

### Identity Vault — combined draft workspaces

Save a portable version-1 .gcvault.json file containing the current master, optional independent micro geometry, independently versioned lettering settings, monochrome mode and both native background choices. The bounded 160 KiB format reuses existing geometry and wordmark validators, requires an explicit draft-not-approved disposition and rejects unknown fields and malformed nested projects. Files remain local. Opening first stages a validated summary; explicit confirmation replaces the workspace and resets individual edit histories. One in-memory recovery slot retains the previous complete draft, including unsaved lettering input, and can be swapped with the current draft. Recovery does not preserve prior edit histories or survive a reload; save files before replacing the recovery slot or closing the page. Old asynchronous standalone project imports are invalidated on workspace replacement. Invalid lettering settings must be corrected before exporting a combined file. No automatic browser persistence, approval, cloud synchronization or publishing is implied.

Local verification: 42 application tests and compiled Chromium at 1440/390/320 CSS px cover independently versioned nested sources, malformed and elevated-disposition rejection, workspace export, staged import, cancellation, combined replacement, native background and monochrome restoration, recovery and continued standalone export compatibility. Actual desktop and mobile screenshots inspected.

### Identity Library — persistent named local checkpoints

The library explicitly saves complete validated Vault snapshots as named checkpoints (maximum 24 entries, 1 MiB serialized data) in localStorage for the current site origin. Saving never updates an existing checkpoint. Rename changes metadata only; remove requires an explicit confirmation. Select a checkpoint to stage it in Vault, or download its individual workspace. Opening uses Vault's existing confirmation and recovery workflow. Complete .gclibrary.json backups can be downloaded, validated and explicitly restored; restoration replaces the local library, not current artwork. Storage errors are reported without intentionally overwriting existing data, and storage events refresh the collection. A compare-before-write guard detects changed storage but is not a transactional cross-tab lock. Corrupted storage is left untouched and disables writes. Local browser storage is not an encrypted vault, cloud synchronization or guaranteed durable backup. No automatic approval or publication occurs.

Local evidence: 45 app tests and compiled Chromium at 1440/390/320 CSS px verify checkpoint creation, stored data reload, renaming, staged opening, confirmed removal, backup restoration, invalid backup rejection, unchanged artwork and responsive fit. Desktop/mobile screenshots inspected.
