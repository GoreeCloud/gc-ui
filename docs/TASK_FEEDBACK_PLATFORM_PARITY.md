# Task feedback preview — cross-platform contract review

December 15, 2026. Source review and existing test evidence, not a shared
runtime conformance certification. Stable/publication status is unchanged.

Common guarantees: measured work has a positive total and bounded count;
completion requires explicit caller confirmation and finished measured
work; recovery must be a real caller action; consumers own localization
and the truth of state. No adapter executes the task or delivers OS notices.

| Target | Count domain | Unknown duration | Cancellation |
| --- | --- | --- | --- |
| Web direct feedback preview | finite JS numbers (including fractional work) | active-only indeterminate; static option and reduced-motion CSS | task phase and separate async feedback state |
| Flutter | Dart int | animated only while working and motion permitted | task phase |
| Kotlin Compose | Long | opt-in active motion; static by default | task phase |
| Qt Quick | JS safe integer | static status | task phase |
| Slint | signed 32-bit int | static status | task phase |

Do not silently coerce counts between runtimes; interoperable count-based
fixtures should use signed 32-bit nonnegative values with positive totals.
The web preview now accepts the same six phase names, with active-only
unknown-duration progress, optional literal localized status and a static
motion option. Reduced-motion CSS hides the native indeterminate track
without hiding the status, including when the preference changes. This
intentionally corrects the old inactive-unmeasured rendering behavior;
measured progress and default active progress are preserved. Numeric
domains, recovery ownership and motion policies still differ. Explicitly test invalid ranges and
unconfirmed/unfinished completion on each target before consumer adoption.

Evidence: web #251; Flutter #252; shared Compose and Android #309;
Qt Quick #310; Slint #311. Each has its own source/runtime qualification
scope. Slint style qualification uses native Material widgets for rounded
geometry; default theme remains a functional fallback only. Human device,
assistive-technology and consumer acceptance are not implied.
