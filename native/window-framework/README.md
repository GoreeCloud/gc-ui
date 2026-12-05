# GoreeCloud Window Framework — experimental profile and Qt Quick foundation

Mandatory subsystem of GC UI, founder direction 2026-12-05. Governance lives in OpenCloud Directive.md §11. This is an experimental internal profile contract and first Qt Quick adapter prototype, not a published SDK or public Stable API.

The pure JS reference parser accepts bounded JSON text (4096 UTF-16 code units), schema version 1, six style roles, system/light/dark appearance, canonical nonzero radius roles, compact/comfortable density, toolbar/status visibility, system/solid effects and system/reduced motion. Unknown fields and invalid types fail closed. It does not accept arbitrary colors, executable content, window coordinates, control placement or permissions. Consumers retain approved product palette and mandatory command nodes. Import does not perform storage, sync, native actions or network calls. JSON duplicate names follow standard JSON.parse last-value semantics; a strict cross-language duplicate-key policy remains to be qualified before native import interoperability.

The resolver defaults to native chrome unless the trusted host adapter explicitly reports all action, movement/resizing and accessibility capabilities. Real host actions and actual state remain the adapter's responsibility. System reduction preferences override optional effects. No security authorization is derived from profile data.

Run `node --test tests/window-framework-profile.test.js` from a reviewed checkout. This source-only increment leaves Stable exports unchanged. Next: connect validated profiles and canonical token delivery to the Qt Quick adapter; qualify physical Wayland/X11 operation, then Flutter/Slint adapters, Window Studio and migration evidence. Reuse issues #8 and #13, existing WCN and web shell, and release controls. No desktop compositor changes or release promotion.

## Qt Quick 6.12.0 adapter prototype

`qt/GcWindow.qml` supplies an actual Qt Window with a rounded app-owned surface, replaceable body component, optional status text, light/dark semantic colors, compact spacing, and six earlier profile styles still pending distinct native layouts. `qt/CommandNode.qml` implements the existing circular, glyph-free, physically right-aligned close/minimize/maximize-or-restore controls, with accessible names, external tooltips, keyboard focus and token-provided dimensions/colors. The shell invokes Qt's close signal (the consuming app must veto unsaved work when necessary), native window visibility methods and system move/resize requests. It never sets absolute positions to simulate compositor behavior.

Custom chrome is **off by default**. Only trusted host code may qualify it before showing a window; it is not an importable preference. High-contrast mode falls back to native decorations. The host must supply verified GC UI design tokens and actual platform capabilities, not merely a theme copied from the test fixture. Startup-only qualification and high-contrast settings must not be changed on live windows until safe lifecycle reconfiguration is independently verified. System appearance detection, strict import interoperability, full profile binding, product accent integration, geometry restoration, toolbar slots, compositor effects and Studio remain incomplete.

### Local prototype qualification

With the installed, verified Qt 6.12.0 SDK and reviewed source checkout, run from the repository root:

```sh
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software \
  "$HOME/Qt/6.12.0/gcc_64/bin/qmltestrunner" \
  -input native/window-framework/qt/tests -o -,txt
```

This runs the QtTest fixture with synthetic tokens and no installation, network access, credentials, privileged changes or desktop compositor changes. On the authorized laptop, four functional test cases and QtTest setup/cleanup passed (6 total, 0 failed). The three tested QML files match the GitHub blobs at commit `ef0daf311f4e712f1f24aa4b92179a0c6d90ef96`. Tests exercise normal/native fallback, contrast fallback, profile-related geometry and status preferences, control order, a dark color switch, Qt close veto and visibility transitions by invoking button signals. They do **not** certify real mouse/keyboard interaction, actual compositor move/resize/docking, visual fidelity, transparency, accessibility technology, or actual Wayland/X11 behavior. Native runtime acceptance is still pending.

No product installation or Stable designation. Keep the existing package export surface unchanged.
