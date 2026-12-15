# Hosted Android runtime QA

GitHub-hosted Linux runners provide Android hardware acceleration. The
opt-in hosted runtime workflow is an alternative to inaccessible local KVM
sessions; no self-hosted runner, personal device, account, or production service
is involved. It uses a disposable AOSP API 36 AVD and the same source-linked
debug fixture, not a published SDK. Runner-local KVM access, if necessary, is
granted only to the current ephemeral runner user. No server permissions change.

The workflow runs when its own files change in a PR or by manual dispatch.
It builds and inspects the debug APK, verifies the installed digest, executes
the existing native integration counter smoke, opens the lab through the
visible accessibility node and captures a tablet-light screenshot. Artifacts
are bound to the build source SHA and APK/PNG digests. The AVD is stopped on
exit. The first hosted run is experimental until observed successful.

This is a single runtime smoke and screenshot, not the twelve-case baseline,
a visual-quality decision, physical-device evidence, or TalkBack acceptance.
Retain independent release gates; inspect actual artifacts before claiming
appearance quality. For the full matrix see ANDROID_EMULATOR_RUNTIME_QA.md.

References: https://docs.github.com/en/actions/reference/runners/github-hosted-runners
and https://developer.android.com/studio/run/emulator-commandline.

## First observed hosted runtime — 15 December 2026

Run 49554997221 succeeded on source checkout
48ceeb8f8739f2b27b0d53cf0cf9b12adf8d18eb (PR head b9cc92b).
Downloaded APK and tablet-light PNG both matched the retained SHA-256
receipts; the native task counter exercised 0→3→0. The actual screenshot
showed a readable rail and canonical Lagoon accent, but the configuration
rows stretched across the entire workspace and pushed controls below the
first viewport. The follow-up layout separates configuration into a bounded
260 dp inspector on wide displays (900 dp available width, font scale ≤1.3);
compact layouts expose it via a disclosure. This is a source-level response
to the screenshot, not acceptance of the revised rendering. Re-capture it
on the updated source. Physical-device and TalkBack review remain pending.

## Baseline expansion

The second hosted runtime run 49555974792 succeeded on checkout
4f4db06690fcab8bc943aa19942bfbeed9728335. Downloaded APK and screenshot
hashes matched. The revised 1280 × 800 rendering shows a bounded settings
inspector and all primary controls in the first viewport. The slider fixture
was initialized at 50% with four intermediate steps (20% intervals); use
three intermediate steps (25% intervals) to align its displayed value.

The follow-up matrix exercises 1280 × 800 at 160 dpi and 1080 × 1920 at
420 dpi on the same disposable API 36 AVD. It captures Controls, Text and
Menus in light and dark, checks the foreground and installed APK via the
dedicated capture utility, and verifies the 12 screenshot receipts.
These are viewport simulations, not distinct physical devices. Navigation
and accent metadata describe the configured fixture; actual visual review,
scrolling, contrast, assistive technology and physical-device acceptance
remain separate. The expanded run is unverified until it passes hosted CI.

## Twelve-case screenshot audit — 15 December 2026

Hosted run 49557073683 passed on checkout
791856c123bfd5899ee3b2d4d85ead85521caaaf. All 12 PNGs and the debug APK
passed independent downloaded-artifact digest verification. Inspection of
all twelve rendered views confirmed correct section and appearance labels,
compact bottom navigation on phone and the bounded inspector on tablet.
The corrected slider starts at its 50% step. Three visual defects remain:
dark status icons on the dark canvas, excessive vertical header space on
phone, and individual filled rounded command/disabled settings rows.
The next source revision coordinates system bars with the explicit lab
appearance, puts compact actions on a shared row when width and font scale
permit, and makes command and settings containers transparent including
disabled state. This does not establish the corrected runtime appearance;
repeat the full baseline and inspect all captures. The emulator taskbar and
system navigation area are OS-controlled; do not claim their appearance is
fully governed by the application. TalkBack, input, scroll and physical
device acceptance are not complete.

## Revised visual matrix observation

Hosted run 49559464737 passed and all twelve downloaded captures were
independently hash-verified on checkout
76be901bb61b62066bacb12878e7a29e96bc2a24. Inspection confirms flatter command
and disabled settings rows, more compact mobile actions, and readable
dark-mode status and navigation glyphs. Light-mode system navigation
glyphs still appear white on the light canvas. The follow-up lab-only
change explicitly requests light-system-bar icon appearance through
WindowInsetsControllerCompat, reapplies it on focus, and supplies a dark
fallback scrim to the light SystemBarStyle. This is an attempted correction,
not a verified solution: the OS controls its system navigation surface and
the next hosted screenshots must be inspected. No visual or stable-release
approval is issued.

The explicit appearance request in run 49561889078 (checkout
df37ab19ab3c3756166e9623d63e38f7f9072a50) passed all twelve captures, but
visual inspection still shows white system navigation glyphs over a light
canvas. It is not a successful contrast fix. The next lab-only attempt
requests white navigation glyphs with a dark backing drawn only within
the platform-reported navigation insets (bottom/start/end), leaving the
status bar and application surfaces appearance-aware. The OS may still
override its own taskbar surface. Verify the actual rendering, IME behavior,
gesture navigation and side insets; do not infer acceptance from compilation.
