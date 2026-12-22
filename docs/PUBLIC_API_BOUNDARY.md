# GoreeCloud UI — Public API boundary for the proposed Stable 1.0 web foundation

**Status (isolated refreshed draft candidate, 2026-11-17):** source-classified `1.0.0` **candidate-unverified**, **not Stable**, not published. Protected `main` remains `0.1.0-alpha.0`; the [eight 1.0 release gates](../registry/release-plan.v1.json) remain open. The candidate is independently packaged and tested before any promotion decision.

## Canonical import boundary

- **Candidate Stable 1.0 JavaScript entry:** `@goreecloud/ui/foundation`, exporting exactly the theme utilities, icon utilities and four native-pattern helpers listed in `registry/release-plan.v1.json` under `rootSymbolClassification.candidateStable`. It does not include unqualified preview controllers. This is an initial contract candidate, **not a promise already frozen or released**.
- **Candidate Stable direct paths:** `@goreecloud/ui/theme`, `/patterns`, `/icons`, `/tokens`, `/tokens.css`, `/components.css`, `/glass.css`, `/icon-sprite`, `/icon-registry`. The direct CSS/tokens/icons paths remain separately listed because browser CSS is imported explicitly; `/foundation` is JS/type declarations only. **All are still alpha pending 1.0 acceptance.**
- **Compatibility-only preview (preview-compatibility):** `@goreecloud/ui` (root entry) remains importable for existing alpha users. It intentionally re-exports **both** candidate foundation utilities and advanced preview controllers. Root imports are **not the supported 1.0 frozen API**; consuming apps should migrate foundation-only calls to `/foundation` before 1.0. Never silently break legacy imports or label preview utilities Stable.
- **Advanced preview direct paths:** `/commands`, `/menu`, `/table`, `/tree`, `/combobox`, `/bottom-nav`, `/navigation-rail`, `/signal-board`, `/feedback`, `/window-command-nodes`. Distinct functional quality checks exist, but broad compatibility guarantees and product adoption remain later 1.1+ qualification work. The root's `defineCustomElements`, `initTabs`, `openDialog`, `closeDialog`, `toast`, `bindThemeControls`, `matchesCommand`, `initAvailabilityFeedback`, navigation, signal and WCN functions are preview until explicitly qualified.
- All direct names and exported root symbols have an exact machine-readable classification. Automated tests compare that list to the actual package's export map, root JS names, `/foundation` JS names and type re-exports; a new name cannot join the candidate Stable surface silently.

## Compatibility, style and release risk

The version policy is semantic versioning: compatible fixes in `1.0.x`, backward-compatible additive stable improvements in `1.1.0`, `1.2.0`, etc.; incompatible changes to the actual frozen Stable API require `2.0.0` and upgrade notes. Preview APIs may evolve and are explicitly excluded from the 1.0 frozen guarantee; consumers must not infer unsupported runtime/OS compatibility.

No signature brand hue exists. The default web foundation is neutral light; each `.gc-app[data-gc-theme]` can honor explicit user-selected accents and appearance; themed CSS and frosted Cloud Lens require legible solid/forced-colors fallbacks. This API split neither authenticates users nor implements GoreeShield privacy, Wardveil security, Mesh integrations, or Identity authorization.

**Release gate remains open:** proposed stability does not establish browser engine support, manual full-screen visual signoff, source/license and package provenance, public registry publication, native OS support or consumer migration. Do not promote the version or close the API gate without a final qualified source contract and exact release-candidate evidence.

**Alpha semantic feedback:** `@goreecloud/ui/feedback` and the corresponding root re-exports are explicitly **advanced preview**, not part of the Stable 1.0 foundation. This contains passive badge, status, count, progress and skeleton primitives; later direct-entry preview controllers are described below; see [Semantic feedback](SEMANTIC_BADGES_INDICATORS.md).

The ten explicit Keyline sprite, registry and license subpaths are preview additions pending independent exact-source qualification; they do not change the frozen Stable API.

### Component family preview imports — December 11, 2026

The following additive package paths are explicitly deferred preview, not part of the frozen foundation or approved Stable 1.1 scope:

- `@goreecloud/ui/navigation-variants.css`
- `@goreecloud/ui/component-families.css`
- `@goreecloud/ui/attachment-selection` (typed local File selection helper).

Import the styles after tokens and base components. The attachment helper is in-memory selection only; it does not read file contents, upload, persist, or validate file safety. Consumers own service authorization and validation. Existing entry points and version remain unchanged. No npm publication is authorized by this addition.

The development package identity is now `1.2.0-dev.1`. Preview imports remain deferred; the existing Stable 1.1.0 GitHub artifact is unchanged. The development publication gate is unconditional until a separately reviewed exact Stable version contract is implemented.

### Adaptive pane preview

`@goreecloud/ui/adaptive-pane` exposes `initAdaptivePane(options)` and its declaration interfaces. It owns only visibility and focus for connected same-document primary/detail panes. Consumers supply the detail heading, Back button, current return target, reachable primary fallback, and optional media query and pre-hide callback. Call setAvailable when selection changes, showDetail or showPrimary when navigating, and destroy before removing or remounting the workspace. Callbacks must be nonthrowing in normal operation. Use the preview for local web integration only; selection, routing, data, authorization and persistence remain consumer responsibilities. This is not part of the frozen foundation or root entry.

**December 11 interaction feedback increment (draft):** seven additional typed helpers are available only through the existing advanced-preview `/feedback` direct entry. See [interaction repertoire](INTERACTION_FEEDBACK_REPERTOIRE.md). The root and `/foundation` exports are unchanged. No Stable API or release identity change is asserted.

**December 15 task feedback parity (preview):** the existing createTaskProgress helper accepts cancelled, motion and statusLabel; unknown-duration inactive tasks now show status only. Reduced-motion CSS suppresses active indeterminate tracks. No new public specifier or Stable designation.
