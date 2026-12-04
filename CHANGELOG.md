# GoreeCloud UI — Changelog

Changes are grouped by released versions only when their corresponding artifact is actually published or otherwise explicitly designated Stable. This is not an npm publication record.

## Unreleased — exact-version 1.1.0 stabilization candidate

- Opt-in content-first toolbar, continuous workspace, flat list/table and immersive media compositions; permanent non-waivable VQ-11. Existing window geometry, tokens, JS, icons and public exports preserved.
- Independent 1.1 release evidence and fail-closed publication gate. Candidate version is not a release; review #193 and exact-source acceptance before promotion.
- No native certification, new dependencies, preview-controller promotion or experimental branch integration.
- Proposed follow-up (not part of the qualified source): reusable flat content-row actions, consistent selection/focus states, interruptible detail motion, opt-in native overlay entrances, context-menu keyboard, scrolling and RTL refinements, opt-in dock destination motion with direction-aware keyboard handling, container-adaptive split workspaces with native width control, and integrated contextual actions and metadata disclosure. Dock motion is CSS-gated by reduced-motion and forced-color preferences, with explicit suppression of residual icon transitions. Navigation rails support directional keyboard traversal and collapse focus continuity. Semantic feedback adds bounded loading pulses, visible labels and measured progress, with static stopped states and a content-first feedback lab. Content typography roles and optional list density preserve readable measure, visible metadata and minimum touch targets. Added a content-first media gallery and bounded native viewer with keyboard navigation and reduced-motion alternatives, compact phone galleries, responsive media stages and supplementary touch swipes. Requires fresh exact-source review before inclusion in a release.

## 1.0.0 — Stable web foundation (December 1, 2026 Eastern)

[Published GitHub artifact](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.0.0), SHA `31513cd3fd72c760b4540cd864fd0e0d87446d95`. Archive SHA-256 `6b13562f5c6d96da838b0dbf39ff13615935266b991474c213cc7d93243c8df1`. No npm registry publication is inferred.

- Candidate Stable JS entry `@goreecloud/ui/foundation` containing theme, original icon and native-pattern utilities; legacy root `@goreecloud/ui` continues as explicitly preview-compatibility.
- Semantic design tokens, Canvas/Surface/optional frosted Lens styles, independent application accent/appearance, responsive navigation and UI composition primitives.
- Verified alpha-source browser QA across a narrow Chromium CI environment, Node 20/22/24 offline installed package tests, package hash evidence and cross-export integrity checks.
- Release-gate, source/privacy, MIT/license/brand-asset review and rollback plans. The published artifact is the verified rollback baseline; this historical scope does not qualify any later candidate.
- Native Android/iOS/Linux/Windows/macOS component SDKs, consumer-wide migrations and broad browser claims remain outside 1.0.

## 0.1.0-alpha.0 — source development baseline (not a verified published release)

Historical experimental source baseline, superseded by the published web foundation. See [release roadmap](docs/RELEASE_ROADMAP.md) for planned additive 1.1+ scope.
