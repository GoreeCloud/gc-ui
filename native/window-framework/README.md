# GoreeCloud Window Framework — experimental profile and Qt Quick foundation

Mandatory subsystem of GC UI, founder direction 2026-12-05. Governance lives in OpenCloud Directive.md §11. This is an experimental internal profile contract and first Qt Quick adapter prototype, not a published SDK or public Stable API.

The pure JS reference parser accepts bounded JSON text (4096 UTF-16 code units), schema version 1, six style roles, system/light/dark appearance, canonical nonzero radius roles, compact/comfortable density, toolbar/status visibility, system/solid effects and system/reduced motion. Unknown fields and invalid types fail closed. It does not accept arbitrary colors, executable content, window coordinates, control placement or permissions. Consumers retain approved product palette and mandatory command nodes. Import does not perform storage, sync, native actions or network calls. Duplicate JSON property names, including escaped aliases, now fail closed in the shared Node/Qt parser. The parser is imported directly by the Qt wrapper; other language implementations remain unqualified.

The resolver defaults to native chrome unless the trusted host adapter explicitly reports all action, movement/resizing and accessibility capabilities. Real host actions and actual state remain the adapter's responsibility. System reduction preferences override optional effects. No security authorization is derived from profile data.

Run `node --test tests/window-framework-profile.test.js` from a reviewed checkout. This source-only increment leaves Stable exports unchanged. Next: qualify physical Wayland/X11 operation and production token delivery, then Flutter/Slint adapters, Window Studio and migration evidence. Reuse issues #8 and #13, existing WCN and web shell, and release controls. No desktop compositor changes or release promotion.

## Qt Quick 6.12.0 adapter prototype

`qt/GcWindow.qml` supplies an actual Qt Window with a rounded app-owned surface, replaceable body component, optional status text, light/dark semantic colors, compact spacing, and six earlier profile styles still pending distinct native layouts. `qt/CommandNode.qml` implements the existing circular, glyph-free, physically right-aligned close/minimize/maximize-or-restore controls, with accessible names, external tooltips, keyboard focus and token-provided dimensions/colors. The shell invokes Qt's close signal (the consuming app must veto unsaved work when necessary), native window visibility methods and system move/resize requests. It never sets absolute positions to simulate compositor behavior.

Custom chrome is **off by default**. Only trusted host code may qualify it before showing a window; it is not an importable preference. High-contrast mode falls back to native decorations. The host must supply verified GC UI design tokens and actual platform capabilities, not merely a theme copied from the test fixture. Startup-only qualification and high-contrast settings must not be changed on live windows until safe lifecycle reconfiguration is independently verified. Host detection of system appearance, production token delivery, product accent integration, geometry restoration, compositor effects and Studio remain incomplete. Profile binding and a toolbar slot are implemented by the wrapper below.

### Local prototype qualification

With the installed, verified Qt 6.12.0 SDK and reviewed source checkout, run from the repository root:

```sh
QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software \
  "$HOME/Qt/6.12.0/gcc_64/bin/qmltestrunner" \
  -input native/window-framework/qt/tests -o -,txt
```

This runs the QtTest fixture with synthetic tokens and no installation, network access, credentials, privileged changes or desktop compositor changes. On the authorized laptop, four functional test cases and QtTest setup/cleanup passed (6 total, 0 failed). The three tested QML files match the GitHub blobs at commit `ef0daf311f4e712f1f24aa4b92179a0c6d90ef96`. Tests exercise normal/native fallback, contrast fallback, profile-related geometry and status preferences, control order, a dark color switch, Qt close veto and visibility transitions by invoking button signals. They do **not** certify real mouse/keyboard interaction, actual compositor move/resize/docking, visual fidelity, transparency, accessibility technology, or actual Wayland/X11 behavior. Native runtime acceptance is still pending.

No product installation or Stable designation. Keep the existing package export surface unchanged.

## Shared native profile binding

`qt/ProfiledWindow.qml` imports the same `profile.mjs` as Node and retains the last accepted immutable profile if a new import is rejected. Invalid startup data falls back to defaults and exposes a generic error. Appearance, radius, density, compact style, toolbar and status visibility bind to actual shell properties. System appearance and accessibility/capability inputs are supplied by trusted host code. Profile data cannot grant chrome capabilities. The four additional style roles fall back to standard with an explicit flag; effects are solid only, and motion preference is reported but there are no animations to configure. The caller must set host qualification and high contrast before showing the window. The toolbar slot is optional and remains loaded when hidden. No persistence or sync is implemented.

### Repeatable canonical-token qualification

From a reviewed repository root, using the installed Qt 6.12.0 SDK:

```sh
node --test tests/window-framework-profile.test.js
node native/window-framework/qt/verify-profiles.mjs "$HOME/Qt/6.12.0/gcc_64/bin/qmltestrunner"
```

The runner checks the exact SDK version, stages only the listed source files in a new temporary directory, generates its fixture directly from the canonical `tokens/gc.tokens.json`, runs QtTest offscreen with software rendering, rejects warning/failure output and removes only that generated directory. No network or installed app changes. Initial Qt import failed on object spread; replaced it with Object.assign and retested. Exact source readback at `390b983b315f86e09896e23d4c8a5b76afd303da` passed 7 Node tests and 7 Qt functional tests plus 4 setup/cleanup cases (11 Qt total, no warnings or failures). This verifies profile binding against actual repository tokens, not a deployed native SDK, live compositor/assistive technology, product palette acceptance or native package. No new public exports.
