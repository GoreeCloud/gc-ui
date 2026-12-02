# 1.0.0 web-foundation promotion record — qualification, not publication

Owner decision: [approved design 21a9656, conditional promotion](https://github.com/GoreeCloud/gc-ui/issues/85#issuecomment-7333834153). Candidate source qualification is based on the approved design, 333 regression tests, 92 solid-color checks, 21 offline package exports/41 files, the exact-source Chromium run and matching hosted Node 20/22/24 package manifests. The source plan is qualified but its eight gates stay open: the external decision must bind the actual resulting revision and evidence. No tag or registry publication is claimed.

## Scope and migration

- Supported 1.0 contract: ten web-foundation paths and fourteen foundation JS symbols in the release plan. Root compatibility and eleven preview paths are not Stable commitments.
- Neutral light defaults replace the alpha fallback. Explicit dark, system and user accent selections remain supported. Preserve stored preferences in consuming apps; embedded unconfigured scopes inherit the host.
- Import foundation utilities from @goreecloud/ui/foundation and explicitly import tokens.css/components.css; glass.css is opt-in. Review individual consuming apps before migration.
- Validated scope is hosted Chromium on Linux with representative desktop, tablet, compact, zoom and accessibility checks. Firefox/Linux WebKit are supplemental synthetic lab evidence; no physical Safari, native SDK, universal browser or consumer certification.
- MIT runtime and original functional glyphs only; official identity marks excluded. No runtime dependencies, install scripts or intentionally remote storage/network behavior. Source inspection is bounded, not a security guarantee.
- Retain the actual offline-verified hosted tarball and compare its SHA-256/SHA-512 against all three Node manifests. No independent signature or npm access implied. Never substitute a local archive with a different digest.
- Recovery: prior protected source 19369481 was rebuilt and tested (329 tests, 21 offline exports, 41 files). Pin an actually available known-good artifact or revert through reviewed PR, never force-push. No production consumer rollback claimed.
- Maintainer: GoreeCloud owner with delegated engineering review. Triage through issue #85. Follow the existing release runbook and external evidence schema; exact protected-main requalification and owner authorization are mandatory before public GitHub release. npm publication is a separate provider-specific operation.
