# Task feedback preview — cross-platform contract review

December 15, 2026. Source review and existing test evidence, not a shared
runtime conformance certification. Stable/publication status is unchanged.

Common guarantees: measured work has a positive total and bounded count;
completion requires explicit caller confirmation and finished measured
work; recovery must be a real caller action; consumers own localization
and the truth of state. No adapter executes the task or delivers OS notices.

| Target | Count domain | Unknown duration | Cancellation |
| --- | --- | --- | --- |
| Web direct feedback preview | finite JS numbers (including fractional work) | native indeterminate progress | separate async feedback state |
| Flutter | Dart int | animated only while working and motion permitted | task phase |
| Kotlin Compose | Long | opt-in active motion; static by default | task phase |
| Qt Quick | JS safe integer | static status | task phase |
| Slint | signed 32-bit int | static status | task phase |

Do not silently coerce counts between runtimes; interoperable count-based
fixtures should use signed 32-bit nonnegative values with positive totals.
Web is not an exact six-phase native contract: its task helper has five
phases and does not condition indeterminate display on active work.
The separate cancellation and loading primitives are available. Treat
unification as a future compatibility-reviewed increment, not a claim
that existing APIs behave identically. Explicitly test invalid ranges and
unconfirmed/unfinished completion on each target before consumer adoption.

Evidence: web #251; Flutter #252; shared Compose and Android #309;
Qt Quick #310; Slint #311. Each has its own source/runtime qualification
scope. Slint style qualification uses native Material widgets for rounded
geometry; default theme remains a functional fallback only. Human device,
assistive-technology and consumer acceptance are not implied.
