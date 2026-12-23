# GoreeCloud UI — Changelog

Changes are grouped by released versions only when their corresponding artifact is actually published or otherwise explicitly designated Stable. This is not an npm publication record.

## Unreleased — 1.2.0-dev.1

Development source for 1.2.0. Everything Stable in 1.1.0 still works: no export, function, class, design token or icon was removed, and no token value changed.

**Fixed**

- Progress bars were invisible in forced-colors mode. They now show an outline, the filled part and a pattern when the amount is unknown.
- Keyboard focus on a sortable column scrolls it into view on narrow screens.
- Transparent buttons no longer show stray lines. The selected tab's underline stays straight, and icons sit in the center.
- Menus stay open while you scroll inside them, open the right way in right-to-left pages, and open from the Menu key or Shift+F10.
- Notifications wait while you point at them or focus them, and long ones scroll instead of covering a phone screen.
- Bottom-bar arrow keys follow the bar's own direction and leave input methods and Shift alone.

**Changed: check these when upgrading**

- Custom accent colors are now checked against every shared surface, so more than half come out slightly darker or lighter. Text on them is now pure black or white, whichever is easier to read, so it can switch from one to the other. The five named accents are unchanged.
- The bottom bar is as wide as its links, up to 480 px, instead of filling the screen.
- Loading areas show their label. Placeholders pulse three times, then stay still.
- Unfinished tasks of unknown length show their status without a moving bar when motion is reduced.
- The navigation rail supports the up, down, Home and End keys.

**Added (optional)**

- Classes for adjustable two-part layouts, reading text, compact rows, image galleries and viewers, anchored tooltips, bottom-sheet drawers, overlay motion and bottom-bar motion.
- Preview only, and may still change: notification inbox, text streaming, scroll position and tooltip helpers, and menus at the pointer.

**Separate and optional**

- Keyline icons are in their own package, `@goreecloud/ui-keyline`. The main package does not include or need them.

## 1.1.0 — Stable content-first web foundation (December 4, 2026)

[Published GitHub release](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.1.0), source `62ba36999a7adde2636e69a6492d129012029a38`. Added opt-in content-first layouts. Known issue: progress bars can be invisible in Chromium's forced-colors mode; fixed in 1.2.0 development.

## 1.1.1 — not released

Its fixes are part of 1.2.0 instead.

## 1.0.0 — Stable web foundation (December 1, 2026 Eastern)

[Published GitHub artifact](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.0.0), SHA `31513cd3fd72c760b4540cd864fd0e0d87446d95`. Archive SHA-256 `6b13562f5c6d96da838b0dbf39ff13615935266b991474c213cc7d93243c8df1`. No npm registry publication is inferred.

- Candidate Stable JS entry `@goreecloud/ui/foundation` containing theme, original icon and native-pattern utilities; legacy root `@goreecloud/ui` continues as explicitly preview-compatibility.
- Semantic design tokens, Canvas/Surface/optional frosted Lens styles, independent application accent/appearance, responsive navigation and UI composition primitives.
- Verified alpha-source browser QA across a narrow Chromium CI environment, Node 20/22/24 offline installed package tests, package hash evidence and cross-export integrity checks.
- Release-gate, source/privacy, MIT/license/brand-asset review and rollback plans. The published artifact is the verified rollback baseline; this historical scope does not qualify any later candidate.
- Native Android/iOS/Linux/Windows/macOS component SDKs, consumer-wide migrations and broad browser claims remain outside 1.0.

## 0.1.0-alpha.0 — source development baseline (not a verified published release)

Historical experimental source baseline, superseded by the published web foundation. See [release roadmap](docs/RELEASE_ROADMAP.md) for planned additive 1.1+ scope.
