# Workspace craft preview — experimental, 2026-12-01

Reference ideas from the founder's eight-resource shortlist. The independent lab uses existing GC UI semantic tokens and native controls; it does not copy, vendor, install, purchase or invoke any third-party registry/CLI. No production data, network calls, telemetry, storage, new package exports or stable release changes.

| Resource | Preliminary source/rights screening | GC UI decision |
| --- | --- | --- |
| [BoardUI](https://www.boardui.com/license) | Free MIT source; separate restrictions on redistribution of licensed source | Original dashboard/KPI composition |
| [Kobra](https://kobra.systems/terms) | Source redistribution restricted | General polish reference only |
| [Arc UI](https://uiarc.dev/license) | Free MIT; Pro separate | Original responsive composition |
| [EvilCharts](https://evilcharts.com/docs) | Recharts/ECharts-based open-source offering; exact file license not qualified | Independent bar visualization and native table |
| [Transitions.dev](https://transitions.dev/detail.html?doc=introduction) | Recipe library redistribution restricted; exact file terms need verification | Existing GC UI timing/easing tokens only |
| [beUI](https://beui.dev/terms) | Free MIT, separate Pro offerings | Reduced-motion-aware feedback |
| [affectUI](https://github.com/flohoeller/affectui) | Public MIT repository, separate paid items | Original simulation-only review and activity patterns |
| [Bencho](https://bencho.dev/about) | Free MIT blocks, Pro separate | Native keyboard-operable range control |

Open lab/workspace-craft.html through the existing local source lab. The current/previous period updates totals, chart and data table together. The review state machine supports approval, decline and reset locally only. Explicit focus handoff follows disabled actions. The range control exposes the numeric value and appearance defaults to neutral light. CSS respects reduced motion, forced colors, and flexible layouts. All data is synthetic.

Release gate: exact-source browser geometry and keyboard tests, rendered visual/contrast review, native platform equivalents if appropriate, consumer integration, and independent stable acceptance. No library redistribution or commercial license acquisition authorized or performed.

Browser qualification is wired to the existing isolated Chromium and Firefox/WebKit runners, including 320px geometry, keyboard activation, chart/table agreement, review focus restoration and preference changes. Browser results must be verified separately from the Node contract suite; headless captures do not constitute human visual acceptance.

## Concurrent expansion — 2026-12-01

- Five original SVG chart renderers (line, area, stacked capacity, radial capacity, heatmap) share a validated seven-day series, fixed scale and exact accessible table. No external renderer or data source.
- Operations preview composes the existing ten semantic async states, static loading placeholders and explicit local retry; denied permission never enables retry.
- The execution trace is a local simulation with approval, start, explicit completion, failure, cancellation, decline and reset; it cannot start before approval. Running progress remains indeterminate until simulated confirmation. This is not backend authorization or a real agent executor.
- Corrected a Chromium regression where the foundation's important near-zero transition-duration overrode the preview's zero-duration reduced-motion declaration. The targeted override retains the zero-duration assertion and verifies the media preference is active. Exact hosted rerun remains required.
- Added an independently imported Flutter preview adapter using the caller's existing semantic Material theme for exact-value series and status feedback, plus the same gated trace transition rules. Local Flutter 3.27.4: offline dependency resolution, 23/23 full package tests, focused analysis clean. This is not a deployed Android APK or Linux application, nor full native chart parity.
- Web npm run check passed 338/338 tests. Added Chromium and Firefox/WebKit acceptance for all chart types, data agreement, compact geometry, explicit retry and trace gating. Hosted execution and visual inspection pending.
- Consumer migrations and Stable 1.0 remain unchanged. No new dependencies, service calls, production data, publishing, or deployment. Generated Flutter build/cache/lock artifacts excluded from commit.

## Comparative data and receipt model — 2026-12-01 CST

The preceding commit 17a984820f22716ac3c2d3087d91a8958311fb65 passed all seven hosted checks, including Chromium, Firefox/WebKit, Flutter and cross-Node package reproducibility.

The comparison lab adds a shared-scale line/area comparison with solid/dashed legends, signed total and daily differences, a native day selector, a hide-comparison option, and matching exact-value tables. A local motion example is disabled by default and uses canonical transition tokens only when enabled; system reduced motion overrides it. The Flutter adapter adds an accessible comparative exact-value readout, not native line/area drawing parity.

The host receipt reducer validates operation IDs, ordered revisions, permitted state changes, measured progress and completion evidence references. It rejects stale or mismatched receipts, inconsistent measurements and premature completion. Arbitrary extra report fields are not retained. The operations lab uses only explicitly simulated receipts. The reducer is a presentation contract, not authentication, permission enforcement, a verified evidence store or real backend integration; a real host must independently enforce all of those boundaries.

Local web check: 342 tests passed. Flutter 3.27.4: 24 tests passed; focused analysis clean after formatting corrections. Browser acceptance assertions added for exact values, legend/filter behavior, keyboard interaction, reduced motion and simulated receipt display. Exact new hosted CI, human visual review, native runtime verification, stable exports and consumer integration remain outstanding.

## Private experimental package boundary

The reconciled preview head d0ad8b2467f6b3435bec0043a7f4d381f5f16be0 passed seven hosted checks on the merged 1.0.0 foundation. GitHub release v1.0.0 exists; experimental work is not part of that publication. The chart, comparison and receipt modules now live in one private, dependency-free, typed package at experimental/workspace. The source lab and tests consume those same modules instead of copies. Its separate manifest exposes explicit root and subpath imports; stable root exports and packaged files are unchanged. Local-only archive validation is not public publication. Backend authentication and real evidence verification remain host responsibilities.

Validation on the reconciled source: 348/348 web checks, including nine focused chart, comparison, receipt and package tests. The private package was packed locally with scripts disabled; the archive contained exactly 11 expected files (4,980 bytes), and a separate temporary consumer successfully imported the root and all three subpaths. Declaration-file existence and JavaScript syntax were checked; full TypeScript compiler acceptance is separate. No archive was published or deployed. Current experimental commit requires its own hosted browser checks.

Browser CI initially rejected the newly extracted source modules because both loopback test servers intentionally restrict served paths. The first cross-engine failure reported missing SVG shapes. The corrective change allowlists only the three experimental chart/comparison/receipt JavaScript modules required by the lab; no new external request origin, package directory listing or broad experimental-directory access is enabled. The existing checks remain intact; hosted rerun is required.
