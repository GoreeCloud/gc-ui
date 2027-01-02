# GoreeCloud UI — Changelog

Changes are grouped by released versions only when their corresponding artifact is actually published or otherwise explicitly designated Stable. This is not an npm publication record.

## Unreleased — 1.4.0 development

**New: frosted glass for a whole app**

- One choice turns it on or off: `glass: "on"` on the web, `GoreeFrostedGlass` on Android. Apps can build it in or offer the ready-made switch. An app that does nothing keeps its look.
- Only floating parts become glass, such as the bottom bar, menus, dialogs and notifications. Pages, cards, forms and tables stay solid.
- Text on glass keeps at least 4.5:1 contrast over any background. Glass turns solid with more contrast, reduced transparency or battery saver, and where the device cannot blur.
- On Android, `GoreeEdgeToEdgeNavigation` lets a page run behind the floating bar, and `GoreeGlassSurface` is a floating surface for an app's own bars and panels. The library's menus and sheets become glass too, and so does `GoreeExpressiveDialog`, a new shared dialog. Material's own menus and dialogs stay solid.

**New: a bottom bar that stays still**

- `gc-scroll-frame` keeps a bar at the bottom of the screen in place while the app scrolls on a phone or tablet. Before, the browser could push it up and down. An app opts in with one class; without it nothing changes. See [how to use it](docs/COMPONENTS.md#keep-the-bar-still-while-scrolling).

**Changed: bottom bar, sidebar or both on phones**

- The design rules no longer require a bottom bar in every phone app with several places. Each app chooses a bottom bar, a sidebar or both. See [how to choose](docs/NAVIGATION_VARIANTS.md#phones-bottom-bar-sidebar-or-both).

**New: a sidebar for phones**

- Twelve layouts for the web and Android: a list, two columns, a folder tree, search on top, slim, low above a bottom bar, color tiles, groups that fold, one level at a time, accounts on top, filters, and large names. See [how to use it](docs/SIDEBAR.md).
- It is frosted glass unless the app picks plain, its own color, artwork, separate pieces or a soft color. A live card can sit at the top. It opens over the page from either side, the page moves aside, or it stays open beside the page on a tablet.
- Its close button, a tap beside it, a swipe, the back action and Escape close it. The page behind it cannot be used meanwhile.
- On Android, two columns can also hold places that open a page, such as Home, between the kinds. Long names stay whole in very large text.
- On the web it is a preview with its own `sidebar.css`, so its names can still change before they become Stable.

**New: an AI connection for each account**

- On Android, an app where one person switches between accounts can give each its own AI connection. Apps with one account change nothing.

**New: an Integrations page for the settings of every app**

- On Android, `GoreeIntegrations` lists everything an app works with, mandatory and optional. One line runs from the phone to
  each of them: whole where there is a connection, dotted where there is none. Each can be tested, set up and disconnected
  there. Opening the page contacts nobody, and tokens and keys stay hidden and out of screenshots.

**In the source, but not released**

- The working part of the shared AI settings for Android: it saves an OpenRouter key or a GoreeCloud AI server encrypted on the device, lets only the person choose which one is used, and can test an OpenRouter key or a server. `GoreeAiSettings` is the finished screen for it. It shows where questions go, and entering a key is protected from screenshots.
- The first step of the GoreeCloud Window Framework for Linux: checked window preferences, a Qt Quick window with the three round buttons, responsive panes and safe local storage.

## 1.3.0 — First shared Android library (December 24, 2026)

[Published GitHub release](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.3.0), source `d5453dba7bf9dd2be63e0c528c3aae874fef9f37`. Web archive SHA-256 `18e929d21dd79b0f3881f70724043b0b334c631b33867d5d9663f58ab873e296`. Android library SHA-256 `7ce12ac34e4839c54be93565116fa5e772bcae55da8446f0fff781764ec52a04`. Everything Stable in 1.2.0 still works.

**New: the shared Android library**

- Android apps can use GoreeCloud UI as a finished library, `com.goreecloud.ui:gc-ui-compose`, instead of copying its source. It has the same version as the web package and comes with checksums and [a list of everything an app may use](android/material3-expressive/gc-ui-compose/api/gc-ui-compose.api).
- It includes the theme with any app color, the floating bottom bar and side rail, buttons, switches, sliders, menus, sheets, a command palette, text fields, and a button for features that are not finished.
- It includes a shared screenshot setting: block, allow until leaving, or always allow, with a separate choice for password, PIN and key screens.
- Apps moving from copied source: headings are bolder and the bottom bar is slimmer than in older copies. `GoreeAccent` has a fifth value, `Neutral`, which shows up in any screen that lists them all. `GoreeSemanticColors` can be read but not created.

**Fixed on the web**

- On phones, tablets and smaller windows, notifications sit just above the bottom bar instead of covering it. This follows the bar's real height, so larger text works too. The notification area must come after the bar in the page. Browsers without CSS anchor positioning keep the old position.
- Notifications no longer show gray corners, or a gray box behind several at once.

## 1.2.0 — Stable web foundation (December 23, 2026)

[Published GitHub release](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.2.0), source `a7a4028de66309b98f14b59fac939d22fc0554df`. Archive SHA-256 `45384de813a7e4246b72c68d9980e779e7bd4eb88454c600097a86b212f01ef7`. Everything Stable in 1.1.0 still works: no export, function, class, design token or icon was removed, and no token value changed.

**Fixed**

- Progress bars were invisible in forced-colors mode. They now show an outline, the filled part and a pattern when the amount is unknown.
- In forced-colors mode, switches, pressed buttons and pressed chips looked the same on and off. They now keep a visible fill, and unselected tabs no longer show a heavy line.
- Progress bars use the app's color. Chromium showed its own green instead. When the amount is unknown, part of the bar slides, or shows a still pattern with reduced motion.
- Keyboard focus on a sortable column scrolls it into view on narrow screens.
- Transparent buttons no longer show stray lines. The selected tab's underline stays straight.
- Menus stay open while you scroll inside them, open the right way in right-to-left pages, and open from the Menu key or Shift+F10.
- Notifications wait while you point at them or focus them, and long ones scroll instead of covering a phone screen.
- Bottom-bar arrow keys follow the bar's own direction and leave input methods and Shift alone.

**Changed: check these when upgrading**

- Icons sit in the center of buttons and rows. The gap that used to sit under them is gone, so controls with icons are about 6 px shorter, but never below their minimum touch size. A width or height set on `gc-icon` now applies.
- Custom accent colors are now checked against every shared surface, so more than half come out slightly darker or lighter. Text on them is now pure black or white, whichever is easier to read, so it can switch from one to the other. The five named accents are unchanged.
- The bottom bar is as wide as its links, up to 480 px, instead of filling the screen.
- Loading areas show their label. Placeholders pulse three times, then stay still.
- Unfinished tasks of unknown length show their status without a moving bar when motion is reduced.
- The navigation rail supports the up, down, Home and End keys.

**Added (optional)**

- Five classes: anchored tooltips, bottom-sheet drawers on phones, overlay motion, bottom-bar motion and wrapping text for unfinished features.
- Preview only, and may still change: notification inbox, text streaming, scroll position and tooltip helpers, and menus at the pointer.

**Separate and optional**

- Keyline icons are in their own package, `@goreecloud/ui-keyline`, which is not published. The main package does not include or need them.

## 1.1.0 — Stable content-first web foundation (December 4, 2026)

[Published GitHub release](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.1.0), source `62ba36999a7adde2636e69a6492d129012029a38`. Added opt-in content-first layouts. Known issue: progress bars can be invisible in Chromium's forced-colors mode; fixed in 1.2.0.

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
