# Distinct product color identities

Founder mandate effective December 5, 2026. Canonical governance: OpenCloud `GoreeCloud/Directive.md` section 11, Exceptional UI Craftsmanship and Purpose-Driven Application Interface Design standards.

Every independent GoreeCloud product must ship with a distinct chromatic default palette and purpose-specific composition. There is no universal brand hue. Shared semantic warning/error/success colors, neutral reading surfaces and forced-colors or explicit accessibility/user choices are exempt from brand-uniqueness comparisons. Approved artwork is preserved independently; an icon approval is not approval of a full UI palette.

## Registry and gate

`registry/product-color-identities.v1.json` starts a source-backed audit, not a complete product inventory. Candidate entries are observed source-derived colors, not assigned production palettes. Review-required entries deliberately have no usable palette. Assigned entries require a real approval reference. Run `node --test tests/product-color-audit.test.js` (also part of npm test). The build-time helper `requireAssignedProduct(registry, id)` rejects unknown or pending identities; wire it into each consumer's preflight as a separate migration, not into the generic compatibility fallback. The test screens exact and nearby primary colors using OKLab distance 0.07, chroma floor 0.035, and 4.5:1 opaque primary/on-primary and primary/surface contrast in light/dark. Thresholds are engineering review heuristics, not WCAG similarity rules. The current gate does not audit screenshots, all semantic roles, color vision differences, platform UI or user settings.

## Consumer migration

Inventory each product and platform; reconcile current defaults and verified brand assets; review a complete distinct palette; record approved assignment; connect existing GC UI theme APIs/native roles; retain explicit user choices and test navigation, primary actions, selection, meaningful tonal surfaces, overlays, contrast, forced colors, light/dark and accessibility. Review side-by-side rendered workflows, not just swatches. Do not declare visual acceptance or deploy before independent consumer evidence. No production or Stable changes are made by this registry scaffold.
