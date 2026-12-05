# GoreeCloud UI — Premium visual quality contract

**Status:** Mandatory design quality requirement. Implementation remains alpha pending evidence.  
**Authority:** Founder-approved GoreeCloud UI design language and 100 UI/UX principles in authoritative OpenCloud.

## Non-negotiable identity

**Clear by default. Consistent by nature. Fluid by design.**  
**Calm information. Expressive personality. Purposeful depth.**

No GoreeCloud product should ship with a generic, unfinished, flat-by-default or unconsidered interface. Premium does not mean gratuitous glass, ornamental gradients, saturated colors everywhere, animation without meaning, illegible text, or imitation of another brand. Premium requires distinct and coherent polish that survives screen size, workflow density, device capabilities and accessibility preferences.

## Exceptional craftsmanship and rejection of generic design

**Mandatory founder directive (November 14, 2026):** Every GoreeCloud-controlled screen must exhibit exceptional craftsmanship, intentional hierarchy, coherent product character, and distinctive polish. The authoritative OpenCloud craftsmanship and anti–AI-slop standard strengthens the existing visual-audit procedure. These requirements apply equally to first-party and imported/rebranded interfaces; implementation, adoption and visual acceptance remain independently verified.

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

A concrete [before/after reference critique](CRAFTED_WORKSPACE_REVIEW_20261117.md)
compares the former empty chromatic screenshot with a composed Wardveil
held-file example across four browser conditions. The example illustrates
reviewable professional art direction and genuine native interactions; it is
**not** an accepted Wardveil UI or evidence that other GoreeCloud applications
have received an equivalent redesign.

## Repeatable quality requirements

1. **Signature hierarchy.** Establish display, title, section, body, supporting and label hierarchy with canonical typography and readable line lengths. Give the primary action clear priority.
2. **Material architecture.** Cloud Canvas is quiet opaque context; Cloud Surface protects reading and interaction; Cloud Lens is reserved for floating navigation or ephemeral controls. Keep essential text on predictable, opaque surfaces.
3. **Expressive without copying.** Derive accents, outlines and material colors from existing semantic tokens. Use semantically appropriate original glyphs or appropriately licensed third-party glyphs under the [mandatory iconography contract](ICONOGRAPHY.md); do not copy vendor graphics, proprietary fonts or platform clones. Reject unrelated placeholder symbols and verify glyph-to-action correspondence in the rendered interface.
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

## Compact navigation, component completeness and purpose-matched iconography — December 4, 2026

Mandatory founder requirements for all GoreeCloud applications, services, websites and graphical interfaces:

- Bottom navigation must be compact, proportionate, optically aligned and premium, without oversized padding or stretched buttons. Preserve safe areas, accessible hit targets and responsive behavior. Apply the [navigation contract](WINDOWS_AND_NAVIGATION.md).
- When a necessary UI component is absent or insufficient, create or improve a first-party component or integrate a suitable third-party component, selecting whichever best improves the actual product's polish and functionality. Evaluate compatibility, licensing, provenance, accessibility, performance, maintenance and security; adapt to canonical tokens, native behavior and content-first visual direction. Existing approval controls remain in force. Never settle for inferior generic substitutes merely because they exist.
- Glyph accuracy is mandatory; application iconography must also reflect the product's actual purpose or description. Create or source appropriate missing glyphs under the [iconography contract](ICONOGRAPHY.md).
- Inspect rendered navigation, components and iconography in representative workflows, themes, viewport sizes, scaling and interaction states. Record and correct defects before visual acceptance. This requirement is not proof of adoption, visual acceptance or Stable qualification.

## Reusable composition API

Core component CSS provides the premium shell, showcase composition, content/visual/floating/metrics elements, editorial overline, metric, and three-up responsive feature tiles. These are shared application primitives, not showcase-only mockups. Dense settings, operating-system utilities and dashboards can remain premium through consistent typography, spacing, focus, refinement and selective depth without adding decorative marketing heroes to every view.

Ambient decoration stays behind opaque content; the floating showcase uses the solid Cloud Lens fallback. All color derives from the canonical semantic variables rather than independent hardcoded accent hex. High contrast, reduced transparency, forced colors, mobile reflow and reduced motion have explicit fallbacks.

### Avoiding the white-card default

Use the opt-in `gc-scene` / `gc-scene__rail` / `gc-scene__header` /
`gc-scene__content` pattern in product shells only when it improves the actual
workflow. Its accented context region and tonal navigation establish identity
without tinting every reading surface. A `gc-context-band` can identify one
important workflow scope and `gc-card--accent` can emphasize one meaningful
item; neither is a license to create a bigger grid of colored cards.

The default white `--gc-surface` in light mode is intentional for readable
content and remains unchanged. **The failure is monotonous composition and
unverified consumer adoption**, not the existence of a white token. Product
teams must provide real source/rendered evidence before claiming this solves
their experience. Avoid a shared forced hue, automatic mass restyling or an
unreviewed global palette replacement.

### Seamless motion and meaningful color

Every GoreeCloud-controlled digital experience must be intentionally
art-directed for smooth feedback, clear state changes, purposeful color-coding
and refined material effects. Reuse the alpha
[motion and effects contract](MOTION_AND_EFFECTS.md) when suitable: real
actions get responsive interaction feedback, state changes retain context,
and positive/warning/negative meanings use semantic roles plus words or icons.
Never add indiscriminate gradients, looping sparkle, hover jitter, invasive
page transitions or inaccessible effects merely to appear premium. Respect
reduced-motion and high-contrast preferences, and make real-browser
interaction and screenshot acceptance separate release evidence.

## Review and acceptance

Review actual application screenshots at mobile, tablet and desktop sizes across supported color appearances and accents. Record source SHA, device/browser version, visual hierarchy, text and nontext contrast, keyboard and touch flows, localization, real 200% and 400% zoom, reduced motion/transparency, forced colors, and screen-reader results. Review the application as a whole, including empty/error/offline states.

Automated checks verify the CSS contracts and some actual Chromium geometry and computed styles. They do not certify aesthetic excellence or accessibility. A generated screenshot proves that the browser rendered something, not that it looks premium.

**Release boundary:** The composition library is alpha. Native OS component parity, actual consumer adoption, signed stable release and complete human accessibility acceptance remain unverified.

## Permanent content-first design direction — founder decision, December 3, 2026

**Generic card-based UI is permanently prohibited.** Native-first, content-first, compact, expressive, intentional, accessible and distinctive is the official direction. Reject card-first dashboards, repetitive card grids, nested cards, boxed navigation shortcuts, oversized banners, redundant text and decorative containers. Use continuous canvases, flat lists and tables, compact toolbars, contextual actions, integrated navigation, adaptive split workspaces, immersive content, time-based canvases, monitoring and search/action-first compositions. A discrete surface (for example a dialog, content preview or isolated security boundary) is permitted only for a documented functional purpose, never as a loophole for a generic card-first layout.

Preserve approved neutral defaults, optional user accents, original icons, tokens, native conventions, readable density, safe areas, privacy, security, accessibility and selective Cloud Lens depth. No new brand palette or competing design system. This direction supersedes older card-first guidance without silently breaking compatibility primitives. Retrofit existing consumers incrementally. Generic card-first UI fails visual acceptance; no affected screen or product may claim visual acceptance or Stable based on nonconforming or unreviewed UI. Whole-workflow rendered, source-linked human review is required; automated checks screen for evidence, not aesthetic quality. Existing accessibility-only advisory treatment and independent mandatory release gates remain unchanged.

Canonical authority: OpenCloud `GoreeCloud/Directive.md` §11 and the existing Exceptional UI Craftsmanship and Purpose-Driven Application Interface Design standards.

### Shared web composition preview

Use `gc-content-first` with `gc-content-toolbar`, `gc-content-workspace` / `gc-content-pane`, `gc-content-list`, `gc-content-table` and `gc-content-media`. Supply native semantic elements and real actions. These opt-in CSS primitives are a source preview; actual layout, device and consumer acceptance remain separate.

Open the [functional content-first composition lab](../lab/content-first.html) from the local design-lab server. It demonstrates a flat searchable file list, real selection and detail pane, and independent light/dark switching with clearly identified synthetic data. It does not access storage.

**Stabilization refinement:** the reference file workspace demonstrates full-row native button targets, canonical original folder/file glyphs, a compact searchable directory and a readable synthetic document preview. Selected content is real sample text, not a blank placeholder. Filtering clears a hidden selection, zero results are explicit, and no application data is connected. Lab-specific CSS is intentionally outside the packaged UI runtime. Rendered mobile/tablet/desktop evidence and human review remain required.

**Owner visual rejection — December 3, 2026:** VQ-11 failed for `ab60af2e5b30ca611b918868cfd9dcf57c7c2b23`: flat wrappers still looked like cards. Do not promote that revision. Replace the underlying tile composition with a continuous full-width reading order, remove the faux landing workspace, and provide links to actual functional examples. Requalify rendered workflows and obtain new human acceptance. Existing packaged runtime APIs remain compatible.

## GoreeCloud Visual Fidelity Standard (VFS) — December 4, 2026

Founder-approved, mandatory for all graphical consumers and future Stable qualification. Canonical authority: OpenCloud `GoreeCloud/Directive.md` §11 and `Standards/Standard - Exceptional GoreeCloud UI Craftsmanship and Anti-AI-Slop.md`. Approved concepts are acceptance references, not loose inspiration. Use functional content-first components, verified tokens and platform conventions; no generic card layouts. Match content, viewport, theme and scale, capture the actual build, compare, correct and recapture. Keep reference approval and source SHA, independently reviewed predeclared checklist revisions, actual screenshots and approved reference images, and target-device/accessibility receipts private with synthetic data.

The existing visual review report remains compatible for historic audit use. For new VFS qualification add `fidelity` with schema `gc.visual-fidelity.v1`, `implementer`, `independentReviewer`, `approval: {status:"approved", reference, approvedBy}`, and `review`, `accessibility`, `device` each with `status:"pass", evidence`. For every surface supply one comparison with surfaceId, referenceRevision, checklistRevision, matchedConditions, reference and actual (relative path and SHA-256), referenceCapture and actualCapture (distinct capture IDs, distinct HTTPS evidence links, revision matching referenceRevision and exact source SHA respectively), layout, typography and tokens arrays of {id, expectation, observation, severity, status}, genericCardViolations:0, cardReview, and deviations (minor only, with description and disposition). Each layout and typography list needs at least 20 applicable predeclared checks and 95% pass; tokens 100%; all major and critical checks pass. Record excluded checks and substantive deviations in independent review; do not remove failed checks or mistake pixel similarity for design fidelity.

Run `node scripts/visual-review.mjs --fidelity REPORT.json EXACT_SOURCE_SHA`. The existing report and image hash validation runs first. For current unpublished 1.1 Stable qualification, set `GC_UI_VFS_REPORT_FILE` to an absolute private report path outside the Git checkout; the release-readiness command validates it against HEAD in addition to existing gates. Missing, stale or failing evidence blocks qualification. Separate capture receipts and separate real files are required; byte-identical independent renders are valid and must never be altered to force different hashes. Review the underlying capture provenance independently. This validates evidence structure, not actual reviewer identity, approval, aesthetics, WCAG conformance or device provenance. Independently inspect all evidence before signoff. Existing published anchors remain unchanged; every consumer must independently adopt and qualify.
