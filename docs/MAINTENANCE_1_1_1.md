# 1.1.1 maintenance development lane

Exact base: published v1.1.0 source 62ba36999a7adde2636e69a6492d129012029a38.
The lane transplants only the progress correction from #201 and Studio rail
semantic boundary correction from #249 with their regressions. The newer main
Keyline preview assets and 1.2 development features are deliberately excluded.
No public export, symbol, dependency or generated asset changes. Package
identity 1.1.1-dev.1 is private; the operational release command unconditionally
blocks publication, independently of historical 1.0/1.1 metadata. Historical
pure gate evaluation remains for regression tests. All eight maintenance
gates remain open; no independent acceptance inferred from automated checks.
Use npm run release:status -- --target 1.1.1. A new exact-version verifier,
independent VFS/AT/device review, protected-branch workflow and rollback
qualification are still required before Stable designation. Do not merge this
lane into newer main and treat the merge as the qualified maintenance source.
The published v1.1.0 archive and tag remain immutable.

## December 11, 2026 — visual maintenance checkpoint

Prior development head 6a3fa7b250a46414ca599e22e9cf716248bd57bc passed
all six hosted jobs (run 48736730200). Retried the previously failed Chromium
artifact download via the authenticated artifact endpoint: ZIP SHA256 matched
GitHub's published digest; all 109 PNG hashes, byte counts, decoded dimensions
and exact source matched. Inspected eleven targeted feedback/progress and rail
frames: forced-colors progress tracks, empty/partial/complete/indeterminate
distinction and rail boundaries were visible. The earlier twelve Firefox/WebKit
captures were integrity-verified and visually inspected separately.

Backported only Studio-local visual corrections: explicit LTR version labels,
semantic text on dark headings and accessibility controls, opaque compact
floating dock with natural-width labels and unsnapped focus scrolling, and
clean screenshot capture after bounded actual notification dismissal. No
1.2 preview imports, runtime CSS, generated assets, export map or dependencies
changed in this increment. All 345 source tests and eight local pinned
Firefox/WebKit cases passed. Twelve new captures visually inspected; the
affected labels and headings are readable, with uncluttered dock captures.
Enlarged text still uses a scrollable dock as needed; complete human visual
acceptance and actual translated UI are not claimed.

The maintenance target branch is now protected with six app-pinned required
checks, strict mode, administrator enforcement, PR requirements, conversation
resolution, and no force pushes/deletion. Prior exact development tarballs
were byte-identical across three Node versions and passed offline upgrade and
rollback to the verified published 1.1.0 archive. A new exact Stable version
verifier, independent VFS/visual disposition including deferred comparisons,
applicable controls and security review, and exact-version qualification
remain outstanding. Publication stays locked. No Stable release or tag changed.

## December 12, 2026 — exact-version evidence inventory tooling

Predecessor ef33ec158d51f435cd8dcd965c70f6186d8645a6 completed all six hosted checks in run 48861883135 (API-confirmed head SHA and conclusion). The OpenCloud craftsmanship standard was read and digest-verified. New tooling is deliberately offline and non-authorizing: scripts/maintenance-evidence.mjs accepts an external JSON inventory and local archive, obtains Git HEAD and clean-tree status before/after hashing the archive, and checks the package identity, exact 1.1.1 target (development or exact Stable version), published 1.1.0 rollback identity, eight required gate IDs, and per-item source/archive identity, HTTPS URL and timestamp. Records cannot declare gates verified. All reports have ready:false and publicationAllowed:false even if the inventory is complete. It checks metadata and digest equality only, not archive contents, linked evidence truth, provenance, reviewer identity or human acceptance. The release-readiness command and unconditional development publication lock remain unchanged.

Usage from the committed checkout (keep evidence and archive outside the checkout):

```sh
node scripts/maintenance-evidence.mjs --record /path/to/inventory.json --archive /path/to/package.tgz
```

Record fields: schemaVersion=1, targetVersion="1.1.1", packageName="@goreecloud/ui", packageVersion matching the actual checkout, sourceSha, archiveSha256, baselineTag, baselineSourceSha, baselineArchiveSha256 and gates (exactly the eight IDs in maintenanceCandidate). Each gate is either status="open" with empty evidence or status="evidence-collected" with a nonempty evidence array. Each item supplies sourceSha, archiveSha256, testedAt (explicit timezone), url, summary. Exit 0 means complete metadata inventory only, 1 means incomplete/invalid inventory, 2 means invocation/input error. No auto-fetch, publish or write. A genuine independent Stable verifier/approval process remains necessary.

Five new regression tests and full maintenance source suite 350/350 passed; exact-source offline package verification and actual archive/lock CLI exercise follow commit. No visual source, package exports, runtime dependencies or package identity changes. No new visual captures needed for this nonvisual tooling. All eight independent maintenance gates remain open; #201 remains a separate open PR, with its correction already transplanted in the maintenance lane. #202 remains open. No Stable designation, merge, deployment or release.

## December 12, 2026 — Studio floating navigation containment

Exact-source checkpoint at 15cfce6173ed9a83a029c0421d16855e1c16cebe (six hosted checks passed, run 48970616621) found clipped dock labels at actual 400% zoom and enlarged RTL. OpenCloud craftsmanship standard digest-verified. Isolated worktree created with umask 022, preserving predecessor evidence. Corrected Studio's four-destination reference only: adaptive equal-width grid, two rows where enlarged text requires space, short-viewport four-column horizontal pairs, 16px actual SVG size via existing gc-icon size attribute, rounded continuous surface, unchanged native anchors and selection/controller/clearance behavior. No packaged stylesheet, public API, dependency or general-purpose dock change. Generic overflowing dock remains horizontally scrollable as specified.

Local measurements in Chromium headless-shell 159.0.8154.6: 320x250 CSS viewport dock client/scroll width 286/300 before (last link clipped), 286/286 after; all four labels on one line, targets 67x44, height 54 unchanged (21.6% of viewport). 390x250 RTL all four fit, 54px high. Normal 390x844 dark dock height 80.875 -> 70.875; 390x844 RTL at 200% root font height 98.781 -> 109 with two rows (initial 178.56 prototype reduced), all 4 full labels and 173x44 targets. Added all-destination simultaneous containment and short real-zoom single-line assertions to existing CI scripts. Final source suite 350/350; Firefox 159.0 and WebKit 27.2 each four scenario workflows passed; Chromium focused geometry/keyboard four scenarios passed, eight before/after captures plus two final cross-engine enlarged captures inspected for dock appearance. Initial visual iteration exposed internal SVG overlap and word wrapping; final capture correction uses actual icon size. The local Chromium full browser:smoke command twice stopped before feature assertions with Page.navigate timeout (full browser binaries 1255 and 1248). CSS viewport tests are not genuine browser zoom; actual 400% forced-colors and RTL successor hosted verification required. Compact short viewport remains dense, enlarged glyphs small relative to text, taller two-row dock reserves more space. No independent visual/AT or device acceptance. Prior five-gate supporting inventory remains tied to predecessor SHA, not automatically carried forward. All eight formal Stable gates remain open. Plane preflight invalid_id/write disabled; OpenCloud write synchronization outstanding. Exact offline package check and digest comparison after commit. No publication, protected main changes or production deployment.

## December 12, 2026 — intrinsic compact dock widths and recovery checkpoint

Hosted run 48972579284 on 678df93cd57db9a8832e3742966a929569104e74 passed actual 200%, 300%, and 400% dark RTL zoom checks, but failed the 400% forced-colors compact single-line assertion: Design and Library each occupied two lines despite all targets fitting. Four of six jobs passed, browser-smoke failed and cross-node comparison skipped. Replaced equal short-viewport grid track minima with max-content, preserving 44px targets and native scrolling fallback, and set short labels nowrap. No label hiding or font reduction, no weakening of hosted assertion. Local Chromium 159.0.8154.6 five scenario comparisons, including 320x250 forced colors + 0.85px additional letter spacing, reproduced two wrapped words before and all four single-line after, unchanged 54px height, 286/286 client/scroll width; approximate corrected target widths 66/67/69/66. This is a deliberate local font-metric stress case, not actual 400% zoom or the exact hosted font environment. Ten before/after captures inspected. Firefox 159 and WebKit 27.2 each four existing cases passed. Added source contract regression; final 351 source tests expected and checked before commit. Actual 400% successor hosted gate remains required.

Security/privacy supporting checks: existing conservative client boundary scanner reports zero matches across 17 shipped JS and 3 CSS files, excluding reviewed static SVG exception; package install-safety audit passed, zero declared runtime/development dependencies, MIT package declaration. Not proof of security, complete source review or trademark rights; historical legal/brand permission gap remains. Published 1.1.0 release archive fetched from authenticated GitHub and SHA256 matched frozen rollback baseline. Exact successor archive offline verification and isolated install/upgrade/rollback exercise after commit, with evidence recorded separately to avoid invalidating source identity. No source runtime package change. OpenCloud craftsmanship standard verified; Plane invalid_id/write disabled, synchronization outstanding. All eight independent gates remain open; no merge, promotion or production change.

## December 12, 2026 — separate adaptive and overflow dock acceptance

Hosted run 48973099366 at e26754e3b0d31bb9e77e5c958fa19993daf6a68b progressed past the actual-browser zoom single-line containment assertions but failed later in the 400% CSS root-font forced-colors scenario because an old Studio-specific assertion required horizontal overflow. Four hosted jobs passed, one failed, one skipped. Updated the Studio contract to require simultaneous full-label containment, minimum 44px targets, no horizontal overflow and focus on each of four destinations plus return to first. Separate generic dock fixture's required overflow, Home/End, RTL and native wheel assertions remain unchanged. Initial local screenshot audit showed words wrapping within the two-column dock at 400% root font; changed adaptive grid track minimum from a forced two-column cap to min(4rem,100%) so the tall viewport can use one column. Strengthened new full-root test to require single-line labels; actual zoom assertion unchanged. No runtime/public package changes.

Final local Chromium 159.0.8154.6 executed the exact new Studio evaluation at 390x900 with forced colors and 400% root font: all four contained, five focus checks true, no dock/page overflow. Dedicated generic fixture separately passed forced-colors 400% root-font native keyboard and wheel traversal in LTR and RTL using Playwright. Three actual captures inspected (initial Studio, generic mid-scroll and corrected Studio). The corrected enlarged dock occupies approximately a third of the tall viewport; glyphs small relative to text and content density still require human review. Firefox 159 and WebKit 27.2 each four scenarios passed; Node 24 source suite 351/351. The full hosted successor smoke suite is required; do not infer CI green from focused checks. OpenCloud craftsmanship standard digest-verified; Plane invalid_id/write disabled. Prior security and rollback evidence remains tied to exact predecessor; archive equality will be rechecked after commit. All eight independent Stable gates remain open, no merge or publication.

## December 12, 2026 — normal compact dock and forced-colors identity

Predecessor 08cf0317adb024f6c7409b72abb70273ce5587e4 passed all six hosted checks (run 48973716866); exact-source eight-category evidence inventory preserved at PR #250 comment 7651585186. Its 121 capture review found normal 320px Design/Library intra-word wrapping and low-contrast fixed-palette brand artwork when app appearance is light but the system forced-colors palette is dark. OpenCloud craftsmanship standard read and digest-verified; isolated umask-022 worktree. Normal compact dock now retains vertical icon/label pairs (container threshold 12rem rather than 18rem); enlarged text still uses horizontal pairs and the short-viewport rule still uses intrinsic four-column tracks. No font reduction, hidden destinations or change to generic overflow contract. Native text alternative "GoreeCloud UI" replaces the two fixed-palette wordmarks only in forced-colors mode, following CanvasText/Canvas; both images hidden from layout in that mode, text fallback hidden normally. Original byte-pinned brand assets and packaged runtime unchanged. This is an accessibility presentation, not a new mark or licensing clearance.

Final Node 24 source checks 353/353 (two new contract tests); Firefox 159.0 and WebKit 27.2 each four browser workflows pass with strengthened simultaneous whole-label assertions, including normal 320px. Focused Chromium 159.0.8154.6 nine scenarios passed, including normal 320px, +0.85px letter-spacing stress, 390px dark, enlarged RTL, short forced colors, light/dark system palettes, light app/dark system mismatch and extreme 400% CSS root font. Stable-geometry measurement reproduced two wrapped words before in the compact stress case (not normal local font metrics), all four single-line after, 286/286 client/scroll width, targets 67x44 -> 67x53, dock height 62 -> 71px. Short forced 54px, enlarged RTL 109px and extreme root 298px unchanged. Forced-colors text matches actual computed system black/white or white/black colors (21:1 nominal ratio in tested palettes); not certification for all palettes or contrast throughout app. Eighteen final before/after captures inspected, including both reproduced defects. New Chromium smoke assertions cover normal 320px single-line containment and system-color wordmark substitution; full actual zoom successor hosted run required, not rerun locally. Extreme text density, normal fixed-palette artwork's small descriptor, sparse Files, legacy card-like examples and independent human/AT/physical-device/legal acceptance remain open. Plane invalid_id/write disabled, OpenCloud sync unresolved. Offline exact-source package verification and archive equality after commit. All eight formal gates remain open; predecessor evidence not automatically transferable. No Stable promotion or protected main changes.

## December 12, 2026 — continuous Signal Constellation workspace

Predecessor c62951b3ccdd3d0677f02ec43ddc2fa1c8b3872c passed all six hosted checks; all four development PRs were green at preflight. OpenCloud craftsmanship standard read and digest-verified; isolated umask-022 worktree. Removed the Studio example's outer rounded/shadowed container, four individual card fills, shadows and corner radii, decorative header geometry, and boxed Timeflow panel. Status records now share a continuous surface with restrained horizontal separators; adjacent chronological activity uses a logical divider on wide layouts and stacks on compact layouts. Retained the purposeful rounded Cloud Lens header, native filters, semantic status glyphs/text, counts, empty states, existing data/controller and forced-colors fallback. No runtime CSS, public API, new dependencies or data-source changes. The local records remain explicitly illustrative, never live service telemetry.

Node 24 source/contract suite 354/354 (one new contract test); additional hosted smoke assertions require continuous row layout and no card shadow/radius. Focused Chromium 159.0.8154.6 four configurations, Firefox 159.0 three and WebKit 27.2 three passed before/after (20 configuration executions), with all four records initially visible, no page/row horizontal overflow, linked attention filtering and summary, native Home keyboard recovery and no page errors. Chromium desktop board height 824 -> 781px; mobile 1828 -> 1526px; 400% root-font RTL 17229 -> 14123px. 30 actual captures inspected in contact sheets, with extreme-text captures cropped to header for inspection; element captures include fixed navigation and occasional skip-link overlay from page scrolling, not full independent acceptance. Extreme text still wraps long words and requires extensive scrolling, normal desktop could use further density refinement; remaining material examples, device/AT/human visual review and legal acceptance outstanding. Full actual-zoom successor hosted CI required, not rerun locally. Prior exact-source evidence remains tied to predecessor; archive equality checked after commit. Plane invalid_id/write disabled, OpenCloud sync outstanding. All eight formal Stable gates remain open. No promotion, deployment or protected main change.

## December 12, 2026 — connected Cloud Lens material specimen

Predecessor 022d92642aff2f5614bd7141fd53f9695fcfe4eb passed six hosted checks, and all four development PRs were green at preflight. OpenCloud craftsmanship standard read and digest-verified; isolated umask-022 worktree. Replaced the Studio frosted showcase's three disconnected promotional tiles with one connected specimen: contextual elevated Lens, opaque reading region, then overlay action strip with real Patterns and Forms section links. Semantic material tokens, both explicit translucency opt-ins, rounded outer corners, and solid accessibility fallbacks remain. Removed decorative blob geometry in favor of a restrained semantic tonal field. Wide specimens align role headings with descriptions/actions using a rem-based container threshold, preserving stacked reading order at smaller sizes or enlarged text. The existing public glass stylesheet and runtime contracts are unchanged.

Node 24 source suite 355/355 (one new source regression). Existing smoke material tests retain all blur, alpha, solid fallback, boundaries and RTL assertions; added connected-region geometry and real link destination assertions. Final focused Chromium 159.0.8154.6 six configurations, Firefox 159.0 four, WebKit 27.2 four: 28/28 before/after executions passed, including actual keyboard activation of both new links in all 14 corrected configurations, no horizontal overflow, connected regions, reduced-transparency/contrast/forced-colors behavior. 400% CSS-root RTL is not actual browser zoom. The first 28 captures were inspected at contact-sheet scale (extreme text cropped to header); three final wide-layout captures inspected at larger scale after density refinement. Chromium specimen height desktop 389 -> 384px (initial redesign 529px), mobile 601 -> 509px, 400% root RTL 5677 -> 5563px; new normal links approximately 46px high. Extreme-text typography still wraps extensively; some neutral themes make optical distinctions subtle. No independent visual/AT/physical device acceptance; full successor hosted CI required. No new dependencies, runtime files, public exports or brand asset changes. Exact offline package verification and archive equality after commit. Plane invalid_id/write disabled, OpenCloud sync outstanding. Previous evidence remains predecessor-specific and all eight independent gates remain open. No release promotion or protected main change.

## December 12, 2026 — text-relative reading rhythm

Predecessor 64db2fdfbf1f0c05e1b2c9aa0a10762f609eb29e passed all six hosted checks, and all four development PRs were green at preflight. OpenCloud craftsmanship standard read and digest-verified. In isolated umask-022 worktree, introduced Studio-only narrow reading-measure container queries (10rem) for Signal Constellation and the connected material specimen. Counts reflow as continuous label/value rows in DOM order, with narrower Lens/filter padding and timeline gutter (32 -> 16px), matching marker offset. Material panel padding yields additional reading width. No type size, record text, public runtime, asset or dependency changes. Existing semantic status and forced-color handling retained. An initial automatic hyphenation experiment increased the measured split-word count despite reducing height; rejected in favor of manual hyphenation with emergency wrapping.

Node 24 source suite 356/356; added source contract and hosted smoke assertions for enlarged count order, label/value containment, unchanged values and disjoint geometry. Final local Chromium 159.0.8154.6 four configurations, Firefox 159.0 three, WebKit 27.2 three: 20/20 before/after executions passed. Filter selection and native Home recovery retained in all ten corrected configurations; no horizontal page overflow or page errors. Measured eight type roles and 110 whitespace-delimited words within selected Signal/material text nodes, exact before/after computed font sizes and word counts unchanged. Count split via range rects is a diagnostic, not a general typography/accessibility score. At 320px RTL 400% CSS-root scale, split-word count 25 -> 23 in all three engines. Chromium Signal height 14123 -> 13307px; material 5563 -> 5037px; timeline 3995 -> 3822px. Forced-colors 390px 400% root Chromium split count 10 -> 8, board 11614 -> 11300px, material 4433 -> 4177px. Normal 390px and 200% root RTL measurements unchanged. Final 60 actual element captures inspected in contact sheets, long elements cropped to first 1000px; fixed dock and occasional skip-link can appear over scrolled content in captures. Not all long words can fit at extreme sizes, and large vertical scroll and navigation density remain significant review concerns. CSS root-font stress is not actual browser zoom. Full successor hosted CI, independent human/device/AT and legal acceptance remain outstanding. Offline package check and predecessor digest comparison after commit. All eight formal gates open, prior evidence remains tied to prior source. Plane invalid_id/write disabled; OpenCloud write sync outstanding. No Stable promotion, protected main change or deployment.

## Maintenance inventory bound to an offline source pack

The inventory command above now runs the existing offline package verifier before
checking the gate record. The supplied archive must match a fresh pack of the
clean checkout byte for byte. The verifier installs only the locally produced
copy, with lifecycle scripts disabled, and checks its exports, types and file
digests. The command then binds the record and its evidence to the verified
version, Git revision and archive digest. Output includes
`packageAuditVerified: true` only when that audit ran successfully.

Exit 0 still means a complete metadata inventory, not an approved release.
Exit 1 means a verified package with incomplete or invalid inventory metadata;
exit 2 means the exact package or invocation/input could not be verified.
There is no remote evidence fetch. An evidence link is not evidence of review.
No signing, approval, publication or deployment is performed, and the release
lock remains unconditional. Keep review evidence and archives outside the checkout.

### December 15 — sortable table keyboard focus correction

Separate stacked maintenance fix based on a7dd342 preserves its existing
evidence. The prior keyboard receipt in issue #202 measured approximately
12.3 CSS px of the focused trailing sort control outside its horizontal
viewport in Firefox and WebKit. The native sortable controller now reveals
the focused header and entire fitting column within .gc-table-wrap, with
a button-only fallback for oversized columns. It rechecks after native focus
and sort layout settle, cancels pending frames on disposal, and does not
change the route, selection, sort ordering, public types or document scroll.
The first visual review exposed date values still clipping despite button
containment; whole-column containment corrected that. Added two unit cases,
six real Tab/Shift+Tab and ascending/descending Enter cases, and six additional
mandatory cross-engine screenshots bound to the runtime case inventory.
Both pinned local engines passed all eight existing scenarios and six new
cases at 320/390px, dark and synthetic RTL/200% text. All six revised table
frames inspected; normal-size dates and focused outlines are fully visible.
At enlarged RTL text, dates and header words still wrap and adjacent columns
need horizontal scrolling. No whole-product fidelity, native or human AT
approval; no Stable publication. Exact merged-source qualification remains
required before promotion.

### December 15 — private exact numerical qualification

This isolated review branch derives from consolidated cf15a72 (PR #305,
all six hosted jobs passed). It changes package and laboratory identity to
1.1.1 for exact numerical testing, not release designation. Runtime source,
public exports, dependencies and published baseline remain unchanged.
The private flag and unconditional prepublish guard remain enforced;
the release registry explicitly records private-numeric-qualification,
publicationAllowed:false and all eight open gate records. The prior
developmentVersion remains 1.1.1-dev.1. No prior development archive or
acceptance record is promoted as numerical release evidence.
The exact numerical source requires new package, browser and hosted
qualification, actual acceptance dispositions and a separate release
decision. No tag, npm publication or GitHub release is created here.
