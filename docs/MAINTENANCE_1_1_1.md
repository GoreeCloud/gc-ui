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
