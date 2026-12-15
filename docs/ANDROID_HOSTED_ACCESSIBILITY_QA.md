# Hosted native accessibility smoke

The hosted synthetic lab extends the unchanged twelve-case visual baseline
with a separate 1.5 font-scale tablet viewport probe. It checks the compact
configuration disclosure, visible accessibility node state, an explicitly
disabled action, exposed action bounds of at least 48 dp, the reduced-motion
toggle and local counter transitions 0→1→0. It captures the configuration and
control states using the existing guarded capture utility. It does not read
personal data or connect to consumer apps.

The two captures and accessibility-smoke.json belong to the exact source
and APK receipt from that hosted run. The UIAutomator bounds reflect exposed
node geometry, not a complete touch-delegate or focus audit. The system
font-scale setting and observed disclosure are runtime smoke, not a complete
large-text layout review. A checked reduced-motion toggle does not measure
animation timing. Inspect the actual images; RTL, IME, TalkBack, contrast,
all controls, and physical-device acceptance remain separate requirements.
Never execute this probe against personal or shared devices. No stable
release gate is bypassed. First hosted execution is required.

The first hosted attempt (49560098477) captured all twelve baseline cases,
then failed on the enabled state reported for the Unavailable action label.
The follow-up resolves a text node to its nearest same-package action
container and still requires that actual container to report disabled.
It rejects missing/ambiguous labels and unrelated or non-action ancestors.
A minimal synthetic node diagnostic is retained even on failure; this
allows the next run to distinguish a test assumption from a native defect.
The initial failure is not waived or accepted.

## Observed initial accessibility smoke

Run 49561489751 succeeded on checkout 16ee4890aabfb074dfa5bb42682695d2ab7fe09f.
Downloaded APK and 14 screenshot digests matched. The exposed count target
measured 166 × 48 dp at baseline and 226 × 48 dp at 150% font scale;
the reduced-motion switch row measured 1248 × 48 dp. Native counter
0→1→0 and disabled semantics passed. Both large-text captures were inspected.
The full-width compact fallback remains visually spacious; it is not a
complete large-text acceptance decision.

## RTL layout and text interaction probe

The synthetic lab adds a Compose-only layout-direction toggle, defaults to
LTR for the baseline, and tests that the rail and inspector mirror and
restore. This is not a system locale or translated-content test. It also
focuses the native search and composer fields, enters fixed ASCII fixture
text via the hosted input command, verifies that typing alone does not
submit, and exercises explicit search, clear, submit and draft reset.
A keyboard visibility observation is recorded separately; injected text
does not qualify actual IME composition, keyboard action keys, or TalkBack.
The probe retains two additional source-bound captures and narrow receipts.
First hosted execution and visual inspection are required.

## Explicit accent appearance qualification

A separate tablet Controls probe cycles Lagoon, Ember, Moss, Neutral and Iris
in both light and dark. It observes the selected accent and appearance labels
before each guarded capture, checks the reduced-motion state, and restores
the initial Lagoon/light selection before the text-interaction probe.
The ten PNGs, palette-receipt.json and palette-integrity.json are bound to
the same APK and source. Palette coverage is reported independently of the
twelve-case viewport baseline. The checker verifies metadata and bytes,
not rendered contrast, actual hue fidelity, or visual acceptance. Inspect
all ten screenshots after the first successful hosted execution. This
does not test dynamic wallpaper colors or establish per-application identity.
