# GoreeCloud UI — Browser rendering and interaction evidence

**Status:** automated smoke coverage, not full browser or human acceptance.

## Command

Run `npm run browser:smoke` in a system with Google Chrome or Chromium available on PATH. The test starts a loopback-only, read-only HTTP server serving this repository's static source, then launches Chrome in isolated temporary profiles. It installs no packages and accesses no production services.

**Additional engine-specific QA:** [Firefox and WebKit source-lab acceptance](CROSS_ENGINE_BROWSER_QA.md) is available as an explicit opt-in test using already inspected Playwright Core and browser executable paths (`npm run browser:cross-engine`). It is independent of the required hosted Chromium check and cannot be used as a general Firefox/Safari certification. The two engines exposed a compact toast action-wrap defect that now has an automated regression assertion.

## Tested by the smoke workflow

- Explicit light/Iris and dark/Moss token resolution in Chromium.
- Actual computed CSS for the canvas, button minimum height, card radius and Lens surface.
- Custom icon element's rendered shadow DOM.
- Browser keyboard tab navigation and panel toggling.
- Native details exclusivity, pressed-button arrow selection, slider/output behavior and native dialog open/close.
- Automated PNG capture of the actual design lab at 1440×900 light appearance and 390×844 forced-dark appearance.

CI uses the pinned Ubuntu 24.04 runner because it includes Chrome/Chromium; runner-image drift and browser changes are possible. It records screenshots as a seven-day GitHub Actions artifact without publishing a website or accessing real accounts.

## Evidence and limitations

All interaction checks must pass before the browser job is green. The PNG files prove that a headless browser produced images of the current lab; their existence alone does not prove the layout is visually excellent, that there are no occlusions, or that components are accessible. Screenshot-led human review should check hierarchy, spacing, contrast over glass, controls, mobile reach, text scaling, keyboard, RTL, reduced motion, forced colors, real assistive technologies and platform-specific behavior. No native Android, iOS, Windows or Linux SDK is implied by this browser smoke.

Browser failures should be reproduced with the same source SHA and a Chrome version identified in Actions logs before remediation. Clean up only the isolated temporary QA directories, not production data.

## Responsive overflow regression gate

The browser suite also loads the **complete** design lab inside a same-origin viewport test frame at 320, 390, 600, 900, and 1440px requested window sizes. It fails if the document's scroll width exceeds its measured layout viewport, or if the narrow theme selector grid and control bounds are incorrect. A 320px screenshot is captured alongside the existing desktop and dark-mobile screenshots. Decorative scenes are clipped **within their own art container**, rather than hiding overflow on the application document and potentially masking unusable UI.

### Exact mobile emulation requirement

Headless Chromium may silently clamp a requested `--window-size=320,760` or `390,844` to a **500px CSS viewport** while writing a cropped 320px/390px PNG. This can create misleading horizontal scrollbars and falsely green responsive checks. The browser runner now uses the Chrome DevTools Protocol `Emulation.setDeviceMetricsOverride`, asserts `window.innerWidth` equals the requested width, and checks the PNG IHDR pixel dimensions. It tests **real 320px and 390px CSS layouts**. A CI pass without verifying those dimensions must not be represented as mobile acceptance.

## Complete curated appearance matrix

Chromium CI now switches the actual design lab through **all four accents × light/dark appearance** (eight combinations), comparing computed brand and surface variables against the canonical JSON values at a true 390px CSS viewport. Each combination must remain free of horizontal overflow and produces a separate mobile PNG in the seven-day workflow artifact. A separate Chrome pass exercises reduced-motion CSS tokens and the increased-contrast solid Lens fallback. These checks support screenshot-led review but do not replace human visual acceptance, physical devices, OS-native component testing, color vision screening, translated RTL, or manual assistive technology.


## Additional Chromium accessibility and localization gates

The browser acceptance runner also checks the actual full lab in RTL at 390px and 900px CSS layout widths, including right-to-left hierarchical tree arrow navigation and no horizontal page scrolling. It checks **simulated CSS root font-size** at 200% on mobile and 300% on desktop, plus a longer sample tree label and document reflow. This is **not a substitute for real browser zoom** or platform text scaling.

Forced-colors emulation verifies the Chromium media query activates, tree boundaries remain visible at the computed-style level, and mobile content does not exceed the viewport. It saves separate RTL, enlarged-text and forced-colors screenshots as short-lived GitHub Actions artifacts. These are automated smoke checks only: manual high-contrast, screen-reader, 400% zoom, localization, color-vision, physical-device and native SDK acceptance remain open.

### Enlarged text layout remediation

The 200% CSS-root-text smoke gate initially exposed a 103px horizontal overflow on a 390px mobile viewport. Browser diagnostics traced the root overflow to three white-space-nowrap hero action buttons expanding to widths of 385px, 397px and 477px. The showcase now stacks and wraps those buttons within its grid on narrow screens while keeping interactive controls visible; it does not hide horizontal page overflow to mask the defect. Source-level button behavior remains unchanged for consumer apps.


## Signature composition verification

The browser job verifies the reusable signature surface and feature tile, including a semantic layered backdrop, solid legible content, radius, elevation and viewport reflow. It saves dedicated light desktop and dark mobile screenshots focused on the signature components. Visual quality still requires human review of the actual screenshots, real interactions, assistive technology and performance. These tests enforce implementation invariants, **not** subjective beauty or certification.

## Rounded-window geometry

The full lab is checked in actual Chromium at 320, 390, 900 and 1440 CSS widths for four positive corner radii and horizontal reflow. The native browser dialog/drawer fixture is also checked for all four corner radii. These checks only verify the rendered web window contract; OS-level window manager acceptance remains unverified.

## Floating bottom navigation acceptance

Chromium verifies actual floating dock layout at 320, 390, 900 and 1440 CSS widths, safe responsive geometry, content clearance, capsule radius and semantic active label contrast in both appearances. The DOM fixture verifies arrow-key movement past disabled destinations and selection states. System gesture insets are emulated through CSS only, not physical Android/iOS navigation-bar hardware. Native platform and screen-reader acceptance remain open.


### Visible large-text acceptance (not only document width)

Screenshot inspection revealed that a 200% CSS root font-size caused a rounded hero heading to be visually clipped and bottom navigation labels to be shortened with ellipses. The lab now allows actual long-word reflow; the floating dock keeps entire visible labels, scrolling internally only when enlarged destinations exceed its capsule width. The browser gate asserts actual hero scroll geometry and complete label text layout at enlarged font sizes in addition to root document overflow. True browser zoom, OS text scaling and screen-reader/device acceptance remain separate.


## Focused 400% floating dock font-scale QA

Chromium uses the isolated tests/dock-zoom.html browser fixture, applies 400% CSS root font-size at 390px, verifies readable complete destination labels, dock viewport bounds and actual ResizeObserver-driven content clearance, and captures a screenshot. This does not certify browser zoom, platform text scaling or whole-app 400% reflow. A separate full-lab 400% test remains open: earlier CI measured scrollWidth 500px at a 390px viewport in the typography, components, patterns and forms sections. Existing full-lab 200% mobile and 300% desktop gates remain enforced.


## 400% full-laboratory CSS-root text reflow regression gate

Issue #28 observed a 390px design lab expanding to approximately 500px at 400% simulated CSS-root font size. The browser matrix now includes full lab 400% / 390px in addition to 200% / 390px and 300% / 900px. It checks the entire document for horizontal overflow, verifies the underlying tab list, sortable table, breadcrumb, definition list and typography sample remain within the viewport, preserves table-only internal horizontal scrolling, and captures 400% screenshots for the four affected sections. Local design-lab typography reflows; shared components enforce min-inline-size 0, line wrapping and their own scrollable surfaces. Root-level overflow clipping and reducing accessible font sizes are prohibited.

This is still **CSS root-font emulation**, not browser zoom or physical Android/iOS accessibility text scaling. Actual zoom, native and assistive-technology acceptance remain separate.

### Forced-colors full-lab dock focus reachability (refreshed 1.0 candidate)

A focused regression from historical draft [#128](https://github.com/GoreeCloud/gc-ui/pull/128)
has been ported **only** into the current-main-based candidate without merging
that older tree. At 390 CSS px, the complete design lab is rendered with
forced colors and 400% CSS root typography. The automated browser must
demonstrate **real internal horizontal overflow**, focus the first and final
destination links, scroll the last focus target into the visible dock
bounds, return focus to the first destination and restore the internal
scroll position, while preserving **zero document-level horizontal overflow**.

This explicitly tests keyboard-reachable content behind a clipped internal
navigation region, not merely whether a screenshot is cropped or the DOM
has labeled links. It does not replace a physical screen-reader test,
native user zoom, Android/iOS focus services or acceptance on other engines.

### Screenshot-led mobile typography correction

The first 400% screenshots met geometry assertions but showed the sticky theme toolbar obscuring much of the readable viewport and display headings breaking into tiny character fragments. On narrow screens, the lab's theme toolbar now scrolls naturally rather than staying pinned; section/showcase/hero display typography uses a restrained, root-aware editorial scale while normal body and form text retain the user's enlargement. Chromium asserts the toolbar is non-sticky and the 400% section-title scale remains bounded. This is a design-lab presentation adjustment, not a general reduction of accessible application text.


### 400% cross-mode skip-link and editorial-control acceptance

Visual inspection of 400% dark/RTL, forced-colors and 320px screenshots revealed a hidden accessibility defect: the old fixed negative 100px absolute skip-link offset did not fully hide enlarged link text while unfocused. The shared skip-to-content primitive now moves entirely offscreen by its own rendered height until focused, then becomes visible and outlined. Actual Chromium checks verify hidden/restored skip link geometry under each 400% mode. Design-lab-only select and hero-badge typography scale moderately with root font size without altering body text enlargement; Chromium guards maximum selector/heading size and element viewport bounds. These tests are CSS root-font simulation, not physical zoom certification.

On a 320px compact layout, the two native appearance/accent selectors are now vertically stacked instead of truncating enlarged option text within half-width columns. The 400% compact Chromium gate asserts a full-width select target, while 390px retains the two-column toolbar arrangement.


## Chromium accessibility-tree semantics audit

In addition to DOM/focus and visual QA, the dependency-free browser runner uses Accessibility.getFullAXTree from Chromium DevTools to inspect **non-ignored accessible roles and computed names** on desktop light and mobile dark. It verifies the floating bottom dock's named navigation landmark, its four destination links, a real heading for the rounded-window showcase, and that every exposed button has an accessible name. Opening the native modal must expose exactly one appropriately named dialog with labeled close/confirmation actions. This is browser accessibility-tree evidence, **not** VoiceOver, TalkBack, NVDA, real zoom, OS-native window support, or device certification; those manual acceptance gates remain open. No data leaves the local Chromium runner.

## GoreeCloud UI Studio sidebar and local discovery

The reference lab's desktop UI Studio rail is 272 CSS pixels wide when expanded, with the shared component's 76px compact tablet state. It retains the same nine native section anchors and the same mobile floating dock, but separates its destinations into purposeful groups, provides a section finder with a live result count/empty state, and mirrors navigated section names in the toolbar. On desktop the **/** key focuses the finder; on compact tablet it expands the rail and focuses it. Enter follows the first matching real section link; Escape clears the filter. The finder does **not** generate routes, call services, persist search text, or change authorization.

The studio styling is **lab-only**, layered in `lab/studio.css`. The shared navigation rail contract, official identity, original WCN controls, and consumer applications are unchanged. Run `npm run browser:smoke` to verify rail geometry, keyboard/focus, filter/empty states, responsive dock clearance, 400% CSS-root text reflow, RTL, forced colors, and screen-reader tree names; automated results do **not** imply founder visual signoff, native platform acceptance, or WCAG certification.

## Scroll-aware navigation and original icon reference

The reference UI Studio uses a **lab-only viewport position tracker** so that the sidebar's current section and toolbar reading context match what is on-screen, even when a user scrolls rather than selecting a sidebar link. The tracker does not manipulate browser history, URLs, native window controls, or the shared GoreeCloud navigation-rail API. Distinguish its visible-section indicator from actual URL routing in consumer apps.

The formerly undifferentiated icon wall is organized into five functional sections—Navigation, Actions, Workspace, People & protection, Feedback & appearance—using only the **existing canonical icon manifest**. Real native search/category controls filter tiles, show live result counts and a no-results state, and reset without storing queries or sending requests. Source additions beyond the current manifest fall into an explicit additional-icons group rather than silently disappearing.

Required smoke evidence: exercise scrolling to Signature surfaces, Patterns, Forms, and Iconography and back to Overview; verify visible-section aria-current, breadcrumb and URL stability. At 1440px and 390px in light/dark, verify all 298 original icon tokens on the glyph-expansion candidate, category results, no-result/reset state, responsive width, and browser screenshots. These checks do not replace visual acceptance, manual screen-reader testing, actual zoom or consumer migration review.

## Workflow card hierarchy (components / interactions / forms)

In the GoreeCloud UI Studio alpha, component and interaction references must not strand their fifth card inside an unused half-width grid column. The sortable workspace table and accessible hierarchical tree instead use the available desktop width. The hierarchical tree's introduction and interactive tree have distinct desktop areas; at tablet/phone widths the task blocks reflow into one column without clipping, overlapping the viewport dock, or reducing native controls. The local validation form has a prominent semantic brand boundary; the planned Mesh form is a clearly separate tonal preview, not a connected service.

The implementation changes only lab styling, not native input semantics or product source. Visual acceptance requires real Chromium geometry and screenshots at desktop, tablet and mobile, reflow and high contrast. Do not promote tested lab composition to consumer-adopted design status before individual app evidence.

## Studio toolbar and foundation composition

Following founder-provided real desktop/mobile visual references, the **lab-only** display bar must offer a truthful "Display preferences" group, native Appearance and Accent selects, and a visibly separate, native **Accessibility** fieldset containing the always-accessible More contrast / Reduce transparency controls. Do not hide the controls behind an inaccessible popover, break their existing theme callbacks, persist user data, or misstate system settings. Preserve native checkbox/Space activation and the shared theme/Cloud Lens preferences.

At large desktop widths, the three existing Foundations examples form an editorial hierarchy: semantic color is the larger lead panel, with shape/spacing and typography paired beside it; at narrow widths all three follow a natural single-column reading order. No new branding swatches or token values are introduced.

For Chromium browser acceptance, check actual bounds at 1440px, 390px and 320px; ensure both accessibility switches have visible labels and reversible live theme updates, the compact theme select remains readable, all panels stay in the viewport, and screenshot evidence is collected. Continue existing dark/RTL/forced-colors, enlarged root-text and keyboard checks. This is a design-lab refinement, not founder signoff or proof of consumer-native adoption.
