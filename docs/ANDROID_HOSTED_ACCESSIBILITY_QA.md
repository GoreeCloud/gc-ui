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
