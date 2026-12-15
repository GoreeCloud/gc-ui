# Native Android Expressive controls

Source-level components for use inside GoreeCloudExpressiveTheme. These use the
existing pinned Material library, semantic theme and system fonts, not a new
dependency or a certified native SDK. Follow the mandatory
[Android design contract](ANDROID_MATERIAL3_EXPRESSIVE.md).

- GoreeExpressiveButton: primary, tonal, outline, quiet and destructive variants;
  host-owned action and busy state. Supply a localized busy label only while an
  operation is pending. The disabled action never implies completion.
- GoreeExpressiveIconButton: named tonal action; provide an appropriate decorative
  icon with null content description so the button has one accessible name.
- GoreeExpressiveSegments: controlled single choice with 2–4 concise labels and
  unique nonempty IDs. For long labels or insufficient width use a vertical list.
- GoreeExpressiveSwitch: one labeled toggle target; host owns checked state.
- GoreeExpressiveSlider: labeled controlled range with finite values and valid
  steps; host owns formatting, persistence and commit callbacks.

The controls reserve at least 48 dp interaction height, using native semantics.
Avoid constraining parents below the required touch size. Keep feedback,
confirmation and authorization in the consuming application; the components
perform no networking or storage. Device rendering, focus, TalkBack,
large-text and reduced-motion acceptance remain unverified.

The slider uses the current Material SliderState overload. The state is retained
for the same range and step count; the externally controlled value is reapplied
on composition. Range/step changes create a new state. Callers still own the
value and completion callback; actual gesture and keyboard behavior need
runtime acceptance.
