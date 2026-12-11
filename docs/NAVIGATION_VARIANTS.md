# Navigation bar family — mandatory design direction

Founder directive, December 10, 2026: GoreeCloud UI must provide various types of navigation bars. Every GoreeCloud-controlled navigation bar remains floating in presentation, visibly inset, rounded, compact and appropriate to its product. Floating does not mean fixed positioning. This expands, not replaces, the Universal Floating Navigation Bars and purpose-driven design standards.

| Pattern | Use |
| --- | --- |
| Floating top bar | Websites and broad section navigation |
| Inline compact dock | Short destinations in constrained workspaces |
| Stacked icon/label dock | Touch-first primary destinations |
| Segmented route bar | Peer views that genuinely have different routes |
| Contextual path | File and location hierarchy; native links plus current text |
| Floating collapsible rail | Desktop/tablet primary navigation; retain existing rail controller |
| Viewport floating bottom dock | Mobile primary navigation; use existing bottom controller and safe-area clearance |
| Window-owned floating dock | Multi-panel application windows; existing window-mode implementation |

Select one primary navigation family per viewport; secondary route tabs and breadcrumbs may coexist only when their hierarchy is distinct. Never duplicate the same primary destination set in two visible surfaces. Prefer three to five mobile primary destinations; group larger sets deliberately. Existing responsive rail rules remain mandatory where applicable. Do not replace native tabs that switch in-page panels with fake navigation links; use the existing tab controller and ARIA tab semantics. Do not add inert overflow or fake destinations. Real route links and router-owned aria-current are required; visual state is not authorization. Use accurate decorative glyphs and readable labels, 44px minimum targets, logical direction, focus, safe areas, content clearance, responsive wrapping/scrolling, and reduced-effects modes. Preserve independent app color and user preferences. No generic boxed dashboard layout.

## Source preview

Load src/tokens.css, src/components.css, then src/navigation-variants.css. Use native named nav and anchors with real href values. Add gc-nav-family and one of --top, --segmented, --path, --dock, or --dock with --stacked (class prefix gc-nav-family). Optional --lens uses semantic Lens material with solid fallback. Keep path's current leaf as noninteractive text with aria-current="page". Router or server must maintain exact aria-current on route changes. For viewport/window bottom and rail, retain their existing controllers, markup and focus/clearance behavior. Add gc-nav-family--rail to an existing rail as an opt-in inset treatment; provide shell spacing. Do not use CSS to hide a focused navigation surface without handling focus in the consumer.

The [navigation lab](../lab/navigation.html) is a functional, local route-reference preview, not an accepted application or new Stable export. The existing public package API and version are unchanged. Before release or adoption, verify actual devices, full shell screenshots, RTL, text scaling, forced colors, screen readers, keyboard and real route authorization. Native adapters remain separately qualified.


## Development evidence — December 10, 2026

Local quality suite: 351/351 tests passed before the visual refinements. Targeted Chromium via existing Playwright installation: 21 pattern/viewport combinations passed (1440 light, 390 dark, 320 forced colors), including native link navigation, one visible navigation landmark, current-route truthfulness, target height, and page bounds. Fourteen light/dark screenshots were inspected as contact sheets. Initial review found dark-theme paint timing, split stacked labels and unbalanced horizontal wrapping; corrected by establishing theme before first paint, retaining intrinsic label width, and using compact text-only horizontal navigation at phone widths. Re-run passed and revised light/dark images showed readable text and intact labels. The lab is intentionally a plain reference workspace, not a polished consumer application; mobile top and segmented modes intentionally converge visually at small widths. The existing CDP harness timed out on local Chromium Page.navigate; alternate Playwright validation is not the full CI harness. No manual screen-reader, physical device, RTL, zoom, native or consumer acceptance is claimed. Status: source preview, further qualification required.

### Stabilization increment — December 10, 2026 (Central)

CI run 48715347023 passed source/contract checks on Node 20/22/24 and cross-engine lab checks; Chromium interaction and installed-package steps completed but evidence recording rejected the noncanonical screenshot filename. Fixed names to the existing gc-ui prefix and made all 24 navigation frames mandatory with exact dimensions in the recorder and independent verifier regression tests. No gate relaxed. The eighth pattern (window-owned dock) now has a standalone live example. Route selection is retained when changing the lab appearance/pattern. The responsive rail/dock transfers focus to the corresponding visible destination on resize; tablet collapse and manual expansion checked. All 351 local source tests and 24 local Chromium/Playwright scenarios passed after changes, including both target dimensions, current route uniqueness and window-relative positioning. Reviewed all 24 reference frames, including forced colors; corrected uneven 320px top/inline wrapping and inspected the corrected frames. Remaining: full hosted CI on the new source, broader RTL/text scaling, manual accessibility/device and independent consumer acceptance. Local screenshot evidence is development-only; do not label it Stable.
