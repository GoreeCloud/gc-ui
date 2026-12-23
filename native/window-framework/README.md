# GoreeCloud Window Framework

Internal document revision: rev.1 · Last edited: 2026-12-23T16:45:00-06:00

The shared window for GoreeCloud desktop apps. This is the first step: checked window preferences and a Qt Quick 6.12.0 window for Linux. It is experimental, it is not part of the web package, and no app uses it yet.

## What is here

| Part | What it does |
| --- | --- |
| `profile.mjs` | Reads window preferences: style, light or dark, corner size, spacing, toolbar, status bar and size. It refuses unknown, repeated or wrong values |
| `qt/GcWindow.qml` | The window, with the three round buttons on the right: close, minimize, and maximize or restore |
| `qt/ProfiledWindow.qml` | A window that follows the preferences and keeps the last good ones |
| `qt/WorkspacePanes.qml` | Navigation, content and details side by side on wide windows, one at a time on narrow ones. Drafts survive resizing |
| `qt/StoredWindow.qml`, `qt/store/` | Saves preferences on this computer and passes move and resize requests to the desktop |

## Rules it keeps

- **Normal system frame by default.** The app must confirm that its own buttons, moving, resizing and accessibility work before the custom frame is used. High contrast always uses the system frame.
- **Preferences are only data.** They cannot turn on the custom frame, move the buttons, run code or set a position on screen.
- **The desktop moves and resizes the window.** If it refuses, the window says so and does nothing else.
- **Unsaved work can stop closing.** The close button uses the normal close event.
- **Nothing is saved silently.** The app saves only when asked. A damaged, linked or shared file is reported and left as it is. A change made elsewhere is never overwritten.
- **No network, sync or telemetry.**

## Use it

The app creates a `ProfileSession` with its own fixed name and an existing private folder (mode 0700), binds a `SystemGeometryAdapter` before showing the window, and passes the design tokens from `tokens/gc.tokens.json`. `qt/store/ConsumerFixture.qml` and `qt/store/tst_consumer_window.cpp` are a complete example.

## Test it

```sh
node --test tests/window-framework-profile.test.js
node native/window-framework/qt/verify-profiles.mjs "$HOME/Qt/6.12.0/gcc_64/bin/qmltestrunner"
cmake -S native/window-framework/qt/store -B "$BUILD" -G Ninja -DCMAKE_PREFIX_PATH="$HOME/Qt/6.12.0/gcc_64"
cmake --build "$BUILD" && ctest --test-dir "$BUILD" --output-on-failure
```

## Not finished

- The floating, immersive and studio styles use the standard layout and report it.
- Real dragging on Wayland and X11, screen scaling, several monitors, a screen reader and a real app are not tested. A warning about text input focus on Wayland, seen on December 6, is not explained yet.
- The button colors still need the founder's visual review.
- The Window Studio editor, its installer, preference recovery and app registration remain on the branch of [#222](https://github.com/GoreeCloud/gc-ui/pull/222). They come after this step.
- Flutter and Slint windows.
