# GoreeCloud Window Framework — experimental profile and Qt Quick foundation

Mandatory subsystem of GC UI, founder direction 2026-12-05. Governance lives in OpenCloud Directive.md §11. This is an experimental internal profile contract and first Qt Quick adapter prototype, not a published SDK or public Stable API.

The pure JS reference parser accepts bounded JSON text (4096 UTF-16 code units), schema version 1, six style roles, system/light/dark appearance, canonical nonzero radius roles, compact/comfortable density, toolbar/status visibility, system/solid effects and system/reduced motion. Unknown fields and invalid types fail closed. It does not accept arbitrary colors, executable content, window coordinates, control placement or permissions; bounded opt-in logical window dimensions and startup-state preferences are described below. Consumers retain approved product palette and mandatory command nodes. Import does not perform storage, sync, native actions or network calls. Duplicate JSON property names, including escaped aliases, now fail closed in the shared Node/Qt parser. The parser is imported directly by the Qt wrapper; other language implementations remain unqualified.

The resolver defaults to native chrome unless the trusted host adapter explicitly reports all action, movement/resizing and accessibility capabilities. Real host actions and actual state remain the adapter's responsibility. System reduction preferences override optional effects. No security authorization is derived from profile data.

Run `node --test tests/window-framework-profile.test.js` from a reviewed checkout. This source-only increment leaves Stable exports unchanged. Next: qualify physical Wayland/X11 operation and production token delivery, then Flutter/Slint adapters, Window Studio and migration evidence. Reuse issues #8 and #13, existing WCN and web shell, and release controls. No desktop compositor changes or release promotion.

## Qt Quick 6.12.0 adapter prototype

`qt/GcWindow.qml` supplies an actual Qt Window with a rounded app-owned surface, replaceable body component, optional status text, light/dark semantic colors, compact spacing, and six earlier profile styles still pending distinct native layouts. `qt/CommandNode.qml` implements the existing circular, glyph-free, physically right-aligned close/minimize/maximize-or-restore controls, with accessible names, external tooltips, keyboard focus and token-provided dimensions/colors. The shell invokes Qt's close signal (the consuming app must veto unsaved work when necessary), native window visibility methods and system move/resize requests. It never sets absolute positions to simulate compositor behavior.

Custom chrome is **off by default**. Only trusted host code may qualify it before showing a window; it is not an importable preference. High-contrast mode falls back to native decorations. The host must supply verified GC UI design tokens and actual platform capabilities, not merely a theme copied from the test fixture. Startup-only qualification and high-contrast settings must not be changed on live windows until safe lifecycle reconfiguration is independently verified. Host detection of system appearance and available client bounds, production token delivery, product accent integration, advanced geometry/workspace restoration, compositor effects and Studio remain incomplete. Basic geometry startup and capture are described below. Profile binding and a toolbar slot are implemented by the wrapper below.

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

`qt/ProfiledWindow.qml` imports the same `profile.mjs` as Node and retains the last accepted immutable profile if a new import is rejected. Invalid startup data falls back to defaults and exposes a generic error. Appearance, radius, density, compact style, toolbar and status visibility bind to actual shell properties. System appearance and accessibility/capability inputs are supplied by trusted host code. Profile data cannot grant chrome capabilities. The four additional style roles fall back to standard with an explicit flag; effects are solid only, and motion preference is reported but there are no animations to configure. The caller must set host qualification and high contrast before showing the window. The toolbar slot is optional and remains loaded when hidden. The local native persistence layer and explicit window-session integration are described below. No sync is implemented.

### Repeatable canonical-token qualification

From a reviewed repository root, using the installed Qt 6.12.0 SDK:

```sh
node --test tests/window-framework-profile.test.js
node native/window-framework/qt/verify-profiles.mjs "$HOME/Qt/6.12.0/gcc_64/bin/qmltestrunner"
```

The runner checks the exact SDK version, stages only the listed source files in a new temporary directory, generates its fixture directly from the canonical `tokens/gc.tokens.json`, runs QtTest offscreen with software rendering, rejects warning/failure output and removes only that generated directory. No network or installed app changes. Initial Qt import failed on object spread; replaced it with Object.assign and retested. Exact source readback at `390b983b315f86e09896e23d4c8a5b76afd303da` passed 7 Node tests and 7 Qt functional tests plus 4 setup/cleanup cases (11 Qt total, no warnings or failures). This verifies profile binding against actual repository tokens, not a deployed native SDK, live compositor/assistive technology, product palette acceptance or native package. No new public exports.

## Local preference store and native session

The Linux-only C++ prototype in `qt/store` uses the reviewed shared profile validator, a host-supplied existing owner-only (0700) local directory, bounded owner-only (0600) regular files, relative fixed-name access, rejection of symlinks/hardlinks, a cooperating directory lock, content-hash revision checks, file and directory fsync and atomic rename. Global/default/application selection is whole-profile inheritance, not per-field merging. Invalid or unsafe stored data is preserved and reported; there is no silent fallback for corrupted files. A successful save is independently read back. A directory-sync/readback failure after rename is uncertain and must be re-read rather than retried blindly. Reset writes an explicit factory-default profile, not removal of the override. Parent-path trust, noncooperating same-user processes, power-loss recovery and broader filesystem/platform behavior are not qualified.

`ProfileSession` is a host-created fixed-application-scope QObject with a reviewed module path and private root; it cannot select another app or global scope through the window API. The host calls reload before constructing `qt/StoredWindow.qml` and passes that session. Startup uses loaded profile text, explicit save/reset apply a verified profile to the actual shell, and reload refreshes the view. A stale app revision blocks saving and resetting until explicit reload. Invalid candidate data retains the last valid profile. A failed reload retains the last known profile but disables mutation. There is no implicit save on open, theme change or close. First app save from global/default settings creates a complete independent override; it does not condition on the inherited global revision or modify the global profile. Store status is surfaced to the caller. Host ownership/lifetime, same-thread use and trusted app ID remain required. The QML wrapper is an internal adapter, not a sandbox for hostile QML.

### Native qualification

From a reviewed checkout, create a new isolated build directory, with the existing Qt 6.12.0 SDK:

```sh
/usr/bin/cmake -S native/window-framework/qt/store -B "$BUILD_DIR" -G Ninja -DCMAKE_PREFIX_PATH="$HOME/Qt/6.12.0/gcc_64"
/usr/bin/cmake --build "$BUILD_DIR" --parallel 1
/usr/bin/ctest --test-dir "$BUILD_DIR" --output-on-failure
```

On the authorized laptop, source commit `127b5c18e17af9948397dae5b24a80f51262277f`: both CTest targets passed. Direct QtTest readback: seven functional cases plus four setup/cleanup (11 total, zero failed). Five new/updated source blobs match the tested workspace. Actual offscreen QML window receives saved radius and appearance, updates on verified save/reset, and confirms persistence through a new session. Scope, revision conflict, failed reload and invalid candidates exercised. Earlier store-only commit `d85c0112931d0daba4682936fde01a26d75e8542` passed four functional tests plus setup/cleanup, and hosted workflow 47581131810 succeeded. The user-local CTest launcher failed to import its Python package; system CTest works. Qt configure reports optional TaskTree missing; build succeeds without installing dependencies. Existing SDK/launcher untouched. No network, actual app preferences, physical compositor or deployment tested. Next: bounded geometry restoration, production token delivery, actual desktop qualification and Window Studio. No Stable release or public API change.

## Bounded opt-in geometry and startup state

The experimental v1 profile adds optional `rememberSize` (default false), integer `windowWidth` (360–8192, default 800), integer `windowHeight` (240–8192, default 540) and `startupState` (normal/maximized; normal default). Older v1 profiles still parse using defaults; older code rejects the additional fields, so mixed-version native consumers must not share this experimental format until migration/compatibility is qualified. Existing files are not migrated or rewritten merely by reading. No screen identity, DPI, absolute position or workspace identifier is stored. A maximized request requires explicit trusted host permission and valid available bounds. Fullscreen/minimized startup is not supported.

`resolveWindowStartup` receives the current usable **client area** width and height in Qt logical pixels, supplied by trusted host code after allowing for native decorations, and clamps requested dimensions to these bounds. Normal startup with no valid bounds uses default dimensions and normal state; no remembered-size or maximize restoration is attempted. Tiny client areas may require reducing minimum dimensions; the application must still qualify responsive content at those sizes. The resolver is not a physical screen detector. Actual Wayland/X11, monitor selection, scale transitions, hotplug and usable-area calculation remain host responsibilities and unqualified. Qt/compositor can adjust actual geometry; no forced coordinate assignment.

`StoredWindow.showWithPreferences()` is an explicit one-shot startup path for a hidden window; it sets bounds, size and requests normal or maximized state. The trusted host reloads the session and supplies current bounds before calling it. Subsequent calls cannot reapply startup geometry. `rememberCurrentSize()` captures current logical width/height only when the actual window is visible, windowed and session writable, merging with the last persisted profile and saving through its revision check. It rejects hidden/minimized/maximized capture, invalid or out-of-range dimensions, and failed persistence; no auto-save on close. Geometry reset/reload affects future startup, not live geometry; request state explicitly via validated profile preferences. No new public API or Stable exports.

### Geometry qualification

Exact source commit `6194644feb9c4d3dd7dd0eb24414bd2cbcbba9ab` on the authorized laptop: Node 8/8; both native CTest targets passed; direct session QtTest 6/6 including 4 functional and 2 lifecycle results; existing QML offscreen regression suite 11/11 including lifecycle results, without runtime warnings. All four changed source blobs match GitHub. Tests cover bounds, malformed inputs, explicit permission, absent bounds, tiny areas, one-shot startup, persisted normal size, denied hidden/maximized capture and fresh-session maximized request. The initial native test build failed on malformed escaped assertions, then passed after correcting them to C++ raw strings. Remote process sessions disappeared during earlier builds; final build, test output and independent repeat verified. Existing optional TaskTree CMake warning persists. No physical compositor/scale acceptance, native packaging, application deployment or live preference modification. Use the earlier registered Node, canonical QML runner and CMake/CTest commands. Next: production host bounds/token delivery, visual and physical desktop qualification, Window Studio.

## Window Studio editor prototype

`qt/StudioEditor.qml` is an internal Qt Quick editor component, not a standalone application or installed release. It requires canonical tokens and a dedicated, trusted, already-loaded fixed-application ProfileSession-compatible object. The editor stages validated immutable draft profiles separately from the stored baseline, renders an explicitly simulated noninteractive window preview, and saves only by explicit request. Defaults and revert edit only the draft. JSON import/export is text-based; import uses the same bounded shared parser and rejects oversized, duplicate-key, invalid and unknown fields without truncation or replacing the accepted draft. Save failure retains the draft; reload of dirty state requires confirmation. A separate external writer to the same application scope must use the store's revision guard. Do not share a mutable session with another editor or window writer; independent sessions are required.

The editor exposes appearance, radius, density, style, toolbar/status visibility, remembered logical dimensions, requested startup state and reduced-motion preference. Four styles still preview the standard layout; the preview is not an OS window, does not execute Command Nodes and does not demonstrate actual geometry, motion, compositor or product-specific appearance. Canonical neutral semantic tokens and candidate WCN colors are used. Distinct Studio product identity, rounded production control styling, real session end-to-end editor test, global scope management, file import/export, dirty-close confirmation in a host window, responsive/accessibility/physical desktop qualification, packaging and installation remain pending. No profile or cloud writes occur in the automated editor tests.

Exact source commit `944bb5dc392727a9a5b8e76ad1b5597bb33b0220` tested on the authorized laptop with Qt Quick 6.12.0 using the existing canonical-token runner. All three changed blobs match GitHub. Expanded QML suite: 16/16 (10 functional and 6 lifecycle checks), zero warnings or failures. Three new Studio tests exercise draft/save separation, duplicate and oversized imports, unknown fields, text roundtrip, reset/revert, simulated save conflicts and confirmed discard/reload. The mock session does not qualify real persistence through this editor. Previous geometry head `b664b9e03d76df669a553cadf7059fa45c048de9` hosted workflow 47582489109 passed. No public API changes, deployment, merge or Stable release.
