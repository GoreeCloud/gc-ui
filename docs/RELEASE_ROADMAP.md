# GoreeCloud UI — Stable release roadmap

**Decision (founder direction, 2026-11-13):** Deliver a **narrow, verified GoreeCloud UI 1.0.0 Stable web foundation first**, then release independently validated improvements and optional platforms incrementally as **1.1.0, 1.2.0, 1.3.0, …**. A minor release is additive and backward-compatible; defects may be corrected in patch releases, and breaking Stable contracts require a new major version with migration guidance.

**Historical baseline (December 3, 2026):** [Stable 1.0.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.0.0) was published December 1 Eastern (December 2 UTC), exact tag `31513cd3fd72c760b4540cd864fd0e0d87446d95`. This is the narrow web-foundation release, not a native SDK or blanket consumer acceptance. Preserve its installed package and rollback source. Machine-readable scope and fail-closed checks live in [release-plan.v1.json](../registry/release-plan.v1.json).

**Published update (December 4, 2026):** [Stable 1.1.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.1.0), exact source `62ba36999a7adde2636e69a6492d129012029a38`, delivers the same ten scoped Stable web-foundation paths and 15 foundation symbols with backward-compatible content-first additions. The GitHub release notes record the founder's scoped approval, independent verification, the known Chromium forced-colors progress visibility limitation, and deferred work tracked in [issue #202](https://github.com/GoreeCloud/gc-ui/issues/202). The experimental Studio, native adapters, advanced controllers and current source are not newly Stable. Earlier candidate records below are historical planning evidence; they do not supersede the published release.

**Published update (December 23, 2026):** [Stable 1.2.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.2.0), exact source `a7a4028de66309b98f14b59fac939d22fc0554df`, corrects the web foundation without removing anything Stable in 1.1.0. The founder reviewed the screenshots and approved publication, [recorded on issue #202](https://github.com/GoreeCloud/gc-ui/issues/202#issuecomment-8002025734). Not tested: screen readers, physical devices, Safari itself, and a real app upgraded to 1.2.0. The version to go back to is 1.1.0.

**Current release (December 24, 2026):** [Stable 1.3.0](https://github.com/GoreeCloud/gc-ui/releases/tag/v1.3.0), exact source `d5453dba7bf9dd2be63e0c528c3aae874fef9f37`, is the first release of the shared Android library, next to a compatible web update. The founder reviewed the pictures and approved publication, [recorded on issue #202](https://github.com/GoreeCloud/gc-ui/issues/202#issuecomment-8032307739). Not tested: the words TalkBack speaks, screen recording, the recent-apps picture, Android tablets, other phones and Safari itself. The web version to go back to is 1.2.0. The Android library has no earlier release.

## 1.4.0 — release candidate (December 26, 2026)

The founder asked for this release to be prepared. The scope is now frozen: only fixes for problems found while testing the candidate should change shipped files. **It is not published.** `npm run release:verify` refuses it until evidence for the exact revision is recorded and the founder approves.

- **Web package:** optional frosted glass for a whole app and `gc-scroll-frame`, a bottom bar that stays still. The sidebar is included as a preview. Nothing Stable in 1.3.0 was removed.
- **Android library:** frosted glass, the phone sidebar and the AI settings. Its [public API list](../android/material3-expressive/gc-ui-compose/api/gc-ui-compose.api) is frozen, and every line of the 1.3.0 list still works.
- **Not included:** Linux, Windows and Apple kits, Compose Multiplatform, Flutter and Keyline icons.
- **Left:** test the exact files, rehearse the upgrade and the return to 1.3.0 (`npm run verify:upgrade`), run the library on a real phone and with TalkBack, record how each core platform applies, then ask the founder to review the pictures and decide.

Visual review stays a self-review, labelled as one, that lists what was not tested and needs the founder's approval. This follows the founder directive of December 14, 2026. `registry/stable-contract-1.3.0.json` and `registry/stable-android-api-1.3.0.api` record what 1.3.0 promised, and a test fails if any of it disappears.

Keyline has its own release gate: `npm run release:verify-keyline -- --upstream /path/original.tgz`. It ships only as an extra file of a GoreeCloud UI release with the same version, and needs the founder's approval of the icons. It is not scheduled.

## Planned scope by release

| Target | Stable deliverable if its own gates pass | Explicitly not inferred |
| --- | --- | --- |
| **1.0.0** | Web foundations: semantic tokens, CSS Canvas/Surface/Lens materials, independent theme/appearance configuration, core patterns and icons, package integrity, frozen API subset and verified browser support | No native SDKs, consumer-wide adoption, backend security services, or blanket accessibility certification |
| **1.1.0** | Stabilize backward-compatible content-first web layouts and the mandatory VQ-11 policy; qualify all included changes on the exact new source | No unqualified preview-controller promotion, native certification or automatic consumer migration |
| **1.2.0** | Compatible web corrections and optional layout classes from protected `main` | No native adapter, no newly Stable preview controllers |
| **1.3.0** | First shared Android library (Jetpack Compose), next to the web package, plus a notification fix. The Stable web contract is unchanged | No Linux, Windows or Apple kit, no Compose Multiplatform or Flutter release, and no app adoption |
| **1.4.0** | Optional frosted glass on the web and Android, a still bottom bar, and on Android a phone sidebar and AI settings. Everything Stable in 1.3.0 still works | The web sidebar stays a preview. No Linux, Windows or Apple kit, and no app adoption |
| **1.5.0** | *Candidate:* verified Windows WinUI and/or Linux Qt Quick (Qt 6.12.0), Flutter Linux Desktop or Slint native adapter capabilities | A Windows or Linux UI token file is not an installable OS component |
| **1.6.0+** | *Candidate:* verified SwiftUI iOS/macOS adapter capabilities and additional prioritized consumer integrations and platform parity, gated separately | Apple support requires its own toolchain, device and release evidence |

Targets after 1.0 are **sequencing candidates**, not commitments to unverified features or a compulsory OS order. If a native track fails its gate, defer *that* track rather than hold back independently tested improvements or overstate the release. Any new supported native OS must satisfy the governing OS deliverable and acceptance rules. Consumer apps independently remain alpha/preview until their own releases.

## The 1.0.0 web foundation contract

The proposed frozen direct exports are `./foundation`, `./tokens`, `./tokens.css`, `./components.css`, `./glass.css`, `./icons`, `./icon-sprite`, `./icon-registry`, `./theme` and `./patterns`. These paths were **candidates at planning time**; the exact released v1.0.0 and v1.1.0 web-foundation archives subsequently qualified this scoped subset. The advanced `./commands`, `./menu`, `./table`, `./tree`, `./combobox`, `./bottom-nav`, `./navigation-rail`, `./signal-board` and `./window-command-nodes` remain **preview until individually qualified**. The root `.` export currently re-exports both groups, so the pre-1.0 public-API audit must explicitly document each root symbol or introduce a compatible, clearly marked preview boundary. Do not silently remove or falsely call them Stable. All currently exported paths must remain represented in the registry classification.

**Founder color-neutral directive (December 1, 2026):** Default to neutral grayscale and light appearance; honor explicit user-selected dark/system appearance and accents. Functional semantic colors remain supported. Native defaults and downstream adoption require separate qualification. Cloud Lens retains solid, reduced-transparency and forced-color fallbacks.


### Evidence timestamp integrity (November 15, 2026 hardening)

The source-only `release:status` and `release:verify` gate now validates evidence and founder/maintainer decision timestamps as explicitly timezoned RFC3339 values. It rejects impossible calendar days, malformed/ambiguous zones and future-dated claims (five minutes of clock-skew tolerance), and it will not accept an external approval dated **before** any of its claimed test results. Tests use fixed date fixtures plus negative cases.

This protects against obvious chronology mistakes and accidental premature release. It **does not** authenticate GitHub links, independently verify screenshots, prove a named reviewer actually approved anything, or imply that 1.0.0 is released. Manual review of the exact source SHA, linked CI artifacts and actual premium visual acceptance remains mandatory; the current `0.1.0-alpha.0` package and all eight release gates remain unchanged and open.

## Release acceptance workflow

1. Resolve [machine-readable blocking gates](../registry/release-plan.v1.json) for a specific *candidate commit* and identify reproducible evidence for each. Use `npm run release:status` for a non-mutating readiness report. `npm run release:verify` must **fail closed** while any gate or the exact package version is outstanding.
2. Freeze and review the supported export/API and browser matrix. Run `npm run check`, `npm run browser:smoke`, `npm run verify:package`, visual/interaction acceptance, security/privacy/license review and downstream offline integration checks on the candidate. Automated Chromium and CSS-root-font checks are not actual browser zoom or real-device results.
3. Record an exact release SHA, verified assets and a rollback/upgrade plan. Verify GitHub branch protections or an authorized, documented alternative, and do not imply that passing CI alone makes a Stable release.
4. Only after the gates pass should the authorized maintainer set the Stable version, tag/publish the verified artifact and read back the release record. **No npm publication or GitHub release is authorized by this planning document alone.**
5. Continue the 1.1+ train with compatible additions and separately tested native platform or consumer integrations; distinguish web, native and product release maturity.

**Accessibility governance:** Under founder instructions §13.2.1, unfinished human assistive-technology checks and discretionary accessibility enhancements are advisory for this personal hobby project's internal Stable designation, **not independently blocking**. Actual platform requirements, functional reliability, user safety, privacy, and legal obligations still apply. Do not falsely claim WCAG certification, human screen-reader testing, real 400% browser-zoom verification or platform parity.

The shared UI defines presentation only: GoreeShield governs privacy, Wardveil cybersecurity, GoreeCloud Mesh service integration, and GoreeCloud Identity authentication/authorization. Neither 1.0 nor later component releases implements those other systems by itself.

### Fail-closed evidence integrity

The read-only `release:status` and `release:verify` checks independently require the exact eight mandatory gating IDs, keep each `blocking: true`, verify the alpha-versus-candidate version contract and root preview compatibility boundary, and require a clean Git working tree and an exact source SHA. Verified gates require nonempty, structured HTTPS evidence records whose recorded source SHA matches that exact revision. Rewriting a gate to nonblocking or deleting it cannot manufacture readiness. Evidence URLs and summaries are **metadata**, not proof that a reviewer opened them or that a test actually passed: the release engineer still must inspect underlying CI, screenshots, packaging and real-world findings. The command never tags, publishes, deploys or accepts a release by itself.


## 1.1.0 stabilization admission — December 3, 2026

Feature expansion is frozen for this stabilization track. Reuse [PR #191](https://github.com/GoreeCloud/gc-ui/pull/191), last qualified pre-stabilization revision `b3345fb53ab6801b38a01abf1d314cd8f6ef851c` ([six hosted jobs](https://github.com/GoreeCloud/gc-ui/actions/runs/47244792980)). The independently developed icon, Workspace Craft and Cloud Lens previews are not implicitly included. Older overlapping drafts require reconciliation. The next release scope is content-first web foundations, with the 1.0 public paths and symbols preserved and no automatic promotion of preview controllers. No candidate version bump, tag or publication occurred here.

The existing registry now contains an independent 1.1 track with eight open blocking gates. At that time, `--status --target 1.1.0` was used to inspect the next target while the actual package still says 1.0.0. Once the exact package version is deliberately changed to 1.1.0 and all version-specific contracts are requalified, the existing `release:verify` publication guard selects the 1.1 gate automatically. The next track requires a clean exact source SHA, the verified previous Stable tag, a reviewed candidate scope, independent same-version post-commit evidence and affirmative maintainer review. It rejects the old 1.0 decision record. Source gate records stay open; do not manufacture approval in the source tree. The existing 1.0 gate is unchanged in purpose. A metadata pass is never visual acceptance or authority to publish. Human screenshot-backed VQ-11 review remains mandatory; no release promotion until all eight gates and actual external evidence pass.

**Exact-version candidate preparation:** the stabilization branch now uses package `1.1.0` with the independent track still `stabilizing`. All eight source gates remain open; the historic 1.0 records and published tag are retained for comparison and rollback. Version-specific hosted and actual installed-consumer evidence must be refreshed on this revision. No publication or approval is implied.


**Owner acceptance and candidate freeze (December 3, 2026):** The revised content-first design was approved in the project conversation and recorded in [issue #193](https://github.com/GoreeCloud/gc-ui/issues/193) and [PR #191](https://github.com/GoreeCloud/gc-ui/pull/191). The approved UI revision `0f2db7a7862cb99883550171690ed57c5bc6673a` passed [run 47261915797](https://github.com/GoreeCloud/gc-ui/actions/runs/47261915797). Marking the 1.1 scope `candidate-verified` does not close any external gate, authorize publication, or certify native consumers. Re-run all qualification on the metadata-only successor; verify the final protected-main source and obtain explicit maintainer release acceptance before publishing. Preserve the published v1.0.0 rollback baseline. No product UI change is part of this checkpoint.
