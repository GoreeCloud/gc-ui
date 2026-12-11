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
