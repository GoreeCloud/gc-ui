# GoreeCloud UI — Premium visual quality contract

**Status:** Mandatory design quality requirement. Implementation remains alpha pending evidence.  
**Authority:** Founder-approved GoreeCloud UI design language and 100 UI/UX principles in the authorized GoreeCloud Drive.

## Non-negotiable identity

**Clear by default. Consistent by nature. Fluid by design.**  
**Calm information. Expressive personality. Purposeful depth.**

No GoreeCloud product should ship with a generic, unfinished, flat-by-default or unconsidered interface. Premium does not mean gratuitous glass, ornamental gradients, saturated colors everywhere, animation without meaning, illegible text, or imitation of another brand. Premium requires distinct and coherent polish that survives screen size, workflow density, device capabilities and accessibility preferences.

## Exceptional craftsmanship and rejection of generic design

**Mandatory founder directive (November 14, 2026):** Every GoreeCloud-controlled screen must exhibit exceptional craftsmanship, intentional hierarchy, coherent product character, and distinctive polish. The [authoritative craftsmanship and anti–AI-slop standard](https://drive.google.com/file/d/1IAcE_0j-FGu_qi3nhzfHvDINfuI_lVVR/view) strengthens the existing visual-audit procedure. These requirements apply equally to first-party and imported/rebranded interfaces; implementation, adoption and visual acceptance remain independently verified.

Review the **whole rendered workflow**, not just a marketing hero or a single attractive component:

- **Shell, sidebar and navigation:** Confirm that grouping, active states, collapsed/expanded behavior, labels, icon optical weight, boundaries and negative space are intentional at each supported viewport. No generic administration-rail clone or deserted empty frame should pass through visual review.
- **Typography and composition:** Inspect text rhythm, contrast, line lengths, optical alignment, whitespace, density and primary/secondary emphasis. A default font stack or token library does not by itself prove typographic craft.
- **Controls and states:** Verify focus, hover, pressed, selected, busy, disabled, validation, offline, empty, loading and recovery treatments. A polished default state cannot excuse a degraded or misleading failure state.
- **Purposeful material and motion:** Use Cloud Canvas, Surface and Lens according to their documented roles. Frosted glass and subtle elevation should communicate layering, not cover weak geometry or obscure reading; reduced-effects modes must remain thoughtfully composed.
- **Originality without template churn:** Reject repetitive card farms, interchangeable hero patterns, stock dashboard conventions, decorative glow/gradients, arbitrary glass layering and borrowed styling without a product-specific reason. Reuse canonical components where they fit; do not copy the same visual composition into every product.
- **Legibility and functional honesty:** Reflow across supported phone/tablet/desktop views, window sizes, zoom, input methods, themes and contrast preferences. Every advertised control must have accurate behavior or honest availability feedback under the separate Complete UI requirement.

The term **“AI slop”** describes an unacceptable *design outcome*, not the mere use of generative tools. AI assistance never reduces the required originality, provenance, security, usability or visual acceptance standard. Do not invent a mandatory palette, unapproved logo, arbitrary typeface or unsupported release status while trying to make a design look more premium.

### Visual review evidence and disposition

Before declaring a relevant visual change accepted, record: the **source commit**, exact screens and states inspected, supported viewports/themes/zoom and input conditions, authoritative references, actual rendered evidence, defects with severity and corrective actions, and any untested conditions. Perform a second visual inspection after each material correction. Use the existing professional visual-quality audit standard and its dispositions: **passed**, **passed with documented nonblocking findings**, **failed / correction required**, or **not adequately audited**.

Record visual/design decisions separately from technical evidence. Passing Node tests, Chromium geometry checks, generated screenshots or a CI badge does not by itself prove exceptional craftsmanship, real-device acceptance, screen-reader acceptance, publication or deployment. If the full rendered experience was not inspected, report the gap instead of asserting premium compliance.

## Repeatable quality requirements

1. **Signature hierarchy.** Establish display, title, section, body, supporting and label hierarchy with canonical typography and readable line lengths. Give the primary action clear priority.
2. **Material architecture.** Cloud Canvas is quiet opaque context; Cloud Surface protects reading and interaction; Cloud Lens is reserved for floating navigation or ephemeral controls. Keep essential text on predictable, opaque surfaces.
3. **Expressive without copying.** Derive accents, outlines and material colors from existing semantic tokens. Use original glyphs and compositions, not vendor graphics, fonts or platform clones.
4. **Spatial rhythm and responsive reach.** Honor touch minimums and safe areas. Reflow hero, dense workspace and controls at actual narrow CSS widths; avoid page-level horizontal overflow.
5. **Layering and states.** Polish hover, pressed, focus, selected, busy, disabled, empty and error feedback. Optical alignment, restrained highlight and shadows must communicate hierarchy.
6. **Motion with intent.** Use short, nonblocking transitions that never gate task completion. Remove nonessential movement under reduced-motion preferences; never require ornamental perpetual animation.
7. **Accessible elegance.** Supply reduced-transparency, forced-colors, large-text, keyboard, RTL, and screen-reader alternatives; never hide essential content to preserve an effect.
8. **Functional honesty.** Premium visuals cannot disguise inert controls. Every action must be meaningful, authorized and accurately reported after actual completion.

## Purposeful screen space and concise UI copy

**Mandatory founder directive (December 1, 2026):** Every GoreeCloud-controlled interface must minimize unnecessary text rows and use available screen space purposefully. Prioritize primary content and meaningful controls.

- Remove redundant headings, subtitles, status descriptions and filler microcopy; prefer concise, meaningful labels.
- Group related controls, labels, metadata and actions into compact responsive rows where appropriate. Avoid oversized headers, cards, padding and gaps that push useful content off screen. Reuse canonical spacing tokens.
- Use reclaimed space for relevant content and controls, and progressive disclosure for secondary details. Do not add filler to occupy intentional whitespace.
- Preserve readability, touch targets, safe areas, text scaling, wrapping, keyboard and screen-reader access, and essential instructions, warnings, errors, privacy and security information.

During visual acceptance, inspect representative rendered screens (including settings, lists, dashboards, empty states and dialogs) at supported sizes and text scales. Record and correct redundant text rows and wasted space, then verify accessibility and real workflows. This is an ecosystem-wide requirement, not a claim of consumer conformance. The authoritative requirement is recorded in OpenCloud's Purpose-Driven Application Interface Design Standard.

## Reusable composition API

Core component CSS provides the premium shell, showcase composition, content/visual/floating/metrics elements, editorial overline, metric, and three-up responsive feature tiles. These are shared application primitives, not showcase-only mockups. Dense settings, operating-system utilities and dashboards can remain premium through consistent typography, spacing, focus, refinement and selective depth without adding decorative marketing heroes to every view.

Ambient decoration stays behind opaque content; the floating showcase uses the solid Cloud Lens fallback. All color derives from the canonical semantic variables rather than independent hardcoded accent hex. High contrast, reduced transparency, forced colors, mobile reflow and reduced motion have explicit fallbacks.

## Review and acceptance

Review actual application screenshots at mobile, tablet and desktop sizes across supported color appearances and accents. Record source SHA, device/browser version, visual hierarchy, text and nontext contrast, keyboard and touch flows, localization, real 200% and 400% zoom, reduced motion/transparency, forced colors, and screen-reader results. Review the application as a whole, including empty/error/offline states.

Automated checks verify the CSS contracts and some actual Chromium geometry and computed styles. They do not certify aesthetic excellence or accessibility. A generated screenshot proves that the browser rendered something, not that it looks premium.

**Release boundary:** The composition library is alpha. Native OS component parity, actual consumer adoption, signed stable release and complete human accessibility acceptance remain unverified.

## Permanent content-first design direction — founder decision, December 3, 2026

**Generic card-based UI is permanently prohibited.** Native-first, content-first, compact, expressive, intentional, accessible and distinctive is the official direction. Reject card-first dashboards, repetitive card grids, nested cards, boxed navigation shortcuts, oversized banners, redundant text and decorative containers. Use continuous canvases, flat lists and tables, compact toolbars, contextual actions, integrated navigation, adaptive split workspaces, immersive content, time-based canvases, monitoring and search/action-first compositions. A discrete surface (for example a dialog, content preview or isolated security boundary) is permitted only for a documented functional purpose, never as a loophole for a generic card-first layout.

Preserve approved neutral defaults, optional user accents, original icons, tokens, native conventions, readable density, safe areas, privacy, security, accessibility and selective Cloud Lens depth. No new brand palette or competing design system. This direction supersedes older card-first guidance without silently breaking compatibility primitives. Retrofit existing consumers incrementally. Generic card-first UI fails visual acceptance; no affected screen or product may claim visual acceptance or Stable based on nonconforming or unreviewed UI. Whole-workflow rendered, source-linked human review is required; automated checks screen for evidence, not aesthetic quality. Existing accessibility-only advisory treatment and independent mandatory release gates remain unchanged.

Canonical authority: OpenCloud `GoreeCloud/GoreeCloud-Instructions.md` §11 and the existing Exceptional UI Craftsmanship and Purpose-Driven Application Interface Design standards.

### Shared web composition preview

Use `gc-content-first` with `gc-content-toolbar`, `gc-content-workspace` / `gc-content-pane`, `gc-content-list`, `gc-content-table` and `gc-content-media`. Supply native semantic elements and real actions. These opt-in CSS primitives are a source preview; actual layout, device and consumer acceptance remain separate.

Open the [functional content-first composition lab](../lab/content-first.html) from the local design-lab server. It demonstrates a flat searchable file list, real selection and detail pane, and independent light/dark switching with clearly identified synthetic data. It does not access storage.

**Stabilization refinement:** the reference file workspace demonstrates full-row native button targets, canonical original folder/file glyphs, a compact searchable directory and a readable synthetic document preview. Selected content is real sample text, not a blank placeholder. Filtering clears a hidden selection, zero results are explicit, and no application data is connected. Lab-specific CSS is intentionally outside the packaged UI runtime. Rendered mobile/tablet/desktop evidence and human review remain required.

**Owner visual rejection — December 3, 2026:** VQ-11 failed for `ab60af2e5b30ca611b918868cfd9dcf57c7c2b23`: flat wrappers still looked like cards. Do not promote that revision. Replace the underlying tile composition with a continuous full-width reading order, remove the faux landing workspace, and provide links to actual functional examples. Requalify rendered workflows and obtain new human acceptance. Existing packaged runtime APIs remain compatible.

## Owner visual rejection and workflow craft redesign — December 4, 2026

The founder rejected the appearance of the rendered 1.1.0 candidate at `605ccdae825ae0dfdb3336f14012e6c7a66b3a92` as AI slop. Treat the reviewed lab's visual acceptance as **failed / correction required**; passing browser and release checks cannot supersede this decision. The published Stable 1.0.0 compatibility boundary is not changed by this visual finding.

The first corrective reference workflow is the sample file library: locate a file by its name or type, select it, and read its actual sample contents. Use a full-height directory/reader split, compact location toolbar, integrated filter, name sorting, full-row selection, and a quiet opaque reading measure. At compact widths the directory and reader flow vertically; real selection moves focus to the document and the Library link returns to the directory. Use canonical neutral light/dark colors, system type, original glyphs and motion tokens, not a new global brand aesthetic. Motion is limited to selection feedback and short content entry, removed for reduced-motion preferences. No generic cards, gradients, decorative glass, invented service metrics, remote storage operations or pretend folder navigation are added.

The first corrective pass is lab-only. It preserves the four local samples and the existing selection/filter/theme behavior, adds sort and list keyboard traversal, and does not modify the published package or a consumer application. The current studio, signature surfaces, remaining workflows and identity require further visual correction; this reference pass does not establish ecosystem-wide design acceptance.

Review evidence: compare the original and revised desktop light, desktop dark, and compact light browser captures; the revised compact toolbar was reduced to one row and a return-to-library action was added after the first inspection. Automated content-first browser checks cover exact 320/390/900/1440 CSS widths, both appearances, row targets, selection, sorting, focus retention, filtering, empty state and reflow. The remaining human review, actual browser zoom, physical devices, screen readers, RTL and reduced-motion interaction acceptance are open. Do not promote this branch as visually accepted or release-ready.

### Corrective phase 2 — Studio shell and reference index

Replace the overview's promotional composition with a functional reference index: six real destinations, a compact title/action row, a theme-aware neutral navigation rail with semantic accent selection, and an opaque content surface. Retain the native accessibility controls, scroll-aware section navigation, search, command palette and mobile floating dock. Move conceptual identity artwork into an explicitly labeled native disclosure; preserve approved interim assets without presenting artwork as a functioning product.

Screenshot review: desktop light/neutral and dark/Iris at 1440 × 900, mobile light/neutral and dark/Lagoon at 390 × 844. The reference rows are flat and readable; the revised rail matches appearance and selection, and the artwork no longer competes with work. After inspection, matching destination glyphs were aligned. Chromium checks exposed closed-disclosure layout geometry and 400% compact index-heading overflow; explicit closed-body display and flexible text wrapping correct these without hiding the root overflow or reducing accessible text size. The Studio remains a reference utility, not a complete consumer product. Additional visual direction, component and motion refinement, identity replacement and independent human acceptance remain outstanding. No package API, token, approved identity asset, or release boundary is changed.

### Corrective phase 3 — typography and optical icon reference

Use the existing system font and seven canonical type roles rather than a competing type system. Replace the decorative Aa specimen with a continuous reference showing the actual token name, measured font size and rendered example for each role. Live local preview text updates all seven roles as literal text, with a native reset action; no preview content is saved or transmitted. Reserve display type for an explicit specimen, use concise section titles, and align typography with functional hierarchy. The searchable original icon library now permits inspection at 16, 20, 24 and 32 px, retaining the 42 canonical glyphs, source names and categories. The size switch modifies the actual SVG dimensions and host geometry, not a fake illustration. Search and category filters remain independent from optical size. Keep the approved interim mark and exact source pins unchanged; any replacement requires a separate founder-approved design decision under the central brand authority.

Rendered review: Chromium at 1440 × 900 light/neutral and dark/Iris for typography, 390 × 844 light for typography, and desktop light/neutral and mobile dark/Lagoon for icons. First inspection exposed excessive vertical metadata spacing and an unnecessarily stacked mobile icon filter. A second capture confirmed the compact role rows, visible desktop scale, more reachable mobile controls, aligned glyph columns and clearer placeholder contrast. The browser tests now check all seven live specimens, literal input safety, actual measured size labels, reset/focus behavior and all four optical sizes on all 42 glyphs. This is lab-reference craft work, not a newly approved font or graphic identity, not a consumer migration and not founder visual acceptance. Further product-specific visual distinction, material and motion refinement, real-device review and the independent release gates remain open.

### Corrective phase 4 — motion and contextual interaction

Use the existing 120 ms fast and 220 ms standard motion tokens for the real native action-menu, dialog, command palette, drawer and notification entrances. Do not introduce a perpetual ornamental motion layer or delay native dismissal, focus restoration, selection or accessibility state. Tab, menu and command highlight transitions use the same fast token. The file reader now enters as a single coherent surface, with no opacity reduction of essential text, no animation on initial load, and no animation restart when reselecting the same file. Replacing or clearing the selection cancels the preceding Web Animation immediately. The browser's reduced-motion preference cancels the file-reader animation and prevents new entrances. The Studio motion preference now actually disables animation, transitions and continuous specimens for the current visit; it cannot override system reduced motion. This is a nonpersistent Studio-only preference, not a global product setting. The native action menu is available from its visible trigger, right-click on that trigger and the keyboard Context Menu or Shift+F10 invocation. The existing controller continues to own positioning, focus, Escape, outside dismissal and action execution.

Rendered review: Chromium desktop light modal (1440 × 900), mobile dark menu (390 × 844), and mobile light motion-off settings (390 × 844). The modal is centered, readable and reachable; the menu is adjacent to the trigger, bounded within the viewport, with meaningful enabled/disabled actions. The local motion setting has an accurate status label. Initial screenshot attempts opened overlays before scroll had settled, so repeat captures were taken after positioning and verified open state. Existing modal styling, heavy backdrop blur and generic showcase copy still need component-craft refinement; this is not visual acceptance of those components. Browser assertions verify real file animation duration, cancellation during rapid reselection, same-item no-restart, clearing, immediate native dialog state, context menu invocation, focus restoration, and normal/manual/system-reduced motion. Native gestures, long-press behavior, cross-engine animation quality, performance traces and subjective motion acceptance remain unverified. Shared published components, tokens and approved brand assets are unchanged.

### Corrective phase 5 — functional component craftsmanship

The lab appearance modal now has a real, nonpersistent Light/Dark/System selection, explicit apply/cancel actions and a close button. Selection does not alter the theme until confirmed; reopening reads the current state. The modal uses an opaque readable surface, canonical rounded geometry, compact typography and a dimmed backdrop without blur. The command palette also uses the nonblurred backdrop. The action menu preserves native popover behavior while refining icon alignment, row spacing, corners, elevation and the legibility of the explicitly unavailable destructive action. Drawer destinations use continuous navigation rows. Button specimens retain their local notification actions; scoped control typography, press/hover and field spacing are refined without changing the published component APIs.

The workspace form now has actual local validation and a visible result, rather than a generic success toast. Required fields and whitespace-only names are rejected, inline messages accompany invalid fields, and valid input renders a literal-text workspace name and sample list. Compact/comfortable density changes actual row height; editing invalidates the stale result and reset clears both the result and errors. No account or storage operations occur and nothing is saved or transmitted.

Rendered review: desktop light and mobile dark appearance dialog; mobile dark action menu; desktop light and mobile dark workspace form and result. The modal is readable and bounded, the selection is clear, and the workspace result uses a continuous list rather than cards. The first mobile menu review found the disabled destructive action too faint; the second capture confirms explicit unavailable wording and a readable neutral disabled foreground. Existing generic component specimens and overall product character still need further work. Browser checks verify actual appearance commit/cancel, native required-field and whitespace validation, literal input rendering, measured density changes, stale-result clearing, reset and lack of backdrop blur. Independent human/device acceptance, broader component coverage and consumer adoption remain open. Lab-only changes do not constitute release approval.

### Corrective phase 6a — purpose-driven notes and tasks

Add two runnable, browser-local reference workflows to the Studio index. Notes uses a searchable notebook and spacious plain-text writing surface on desktop; narrow screens switch between the notebook and editor with explicit return navigation and focus. Search titles/content/categories, create and edit notes, pin or unpin, and see a live word count. Tasks instead uses a single focused agenda with Next up, Later, and Completed groups, a real add-task form, reversible completion, group movement, and counts/progress derived from the actual session list. Both use existing semantic tokens and original glyphs, independent appearance selection and native controls. No generic card dashboards, external dependencies, persistence, account operations or remote services are added. Reference content is synthetic and edits disappear on reload; these are not changes to owning product repositories.

Chromium review at 1440 × 900 light/dark Notes, 390 × 844 light notebook and editor, 1440 × 900 light Tasks and 390 × 844 dark Tasks. First inspection found a generic form rule overriding the writing title, awkward excerpt truncation and a browser-default green progress bar. Corrected with canonical title size, word-aware ellipses, compact list metadata, and semantic progress colors; second screenshots reviewed. Browser workflow checks at 320/390/900/1440 CSS pixels exercise search, creation, editing, pinning, empty results, compact editor navigation, literal text rendering, task completion/restoration, group movement, whitespace rejection and actual progress. Physical devices, screen readers, dedicated new-workflow enlarged-text/RTL and cross-engine review remain outstanding. Photography, calendar and media references still need separate purpose-driven compositions. The branch remains a candidate; human visual acceptance and production adoption are not established.
