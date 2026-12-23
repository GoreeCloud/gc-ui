# GoreeCloud UI — Qt Quick availability source adapter

| Document control | Value |
| --- | --- |
| Internal document revision | rev.1 |
| External document version | Not assigned (unpublished development source) |
| Last edited | 2026-12-11T23:38:32+00:00 |

**Status:** development source candidate, not an SDK release, Linux primary
framework migration, user-device acceptance or production installation.

Use Qt Quick on exactly Qt 6.12.0, within the consuming application's existing
GoreeCloud UI themed Qt Quick Controls palette and normal content-first layout.
Import the directory as a local QML module or use an equivalent reviewed
source integration pinned to a qualified commit. The parent supplies available
width and scrolling where necessary.

    GoreeUnavailableAction {
        availabilityState: "in-development"
        featureLabel: qsTr("Backup automation")
        statusLabel: qsTr("In Development")
        explanation: qsTr("Backup automation is in development.")
    }

The only blocked states are planned, in-development and unavailable.
Localize visible labels and explanations consistently. The control has no
operational callback, real endpoint, storage, or telemetry. Its native button
has a visible text status, keyboard focus, accessible name/description,
minimum 44 logical-pixel height and an inline explanation. It requests a
polite Qt accessibility announcement on first activation; repeated activation
does not duplicate it. Changing state or copy clears old feedback. Invalid
state or blank text disables the control. Text is rendered literally.
Operational setup and beta actions must use real separately verified
controls. This is presentation, not an authorization boundary.

Buttons, fields, selectors, menus, dialogs, toolbars and navigation are separate:
they live in `qt/controls/` and are documented in `docs/PLATFORM_BRIDGE.md`.

## Qualification

The test-only Linux x86_64 CPython 3.12 wheel lock is reused unchanged from
[GoreeCloud Index source](https://github.com/GoreeCloud/index/blob/944c04a2d544408547666da21e90714e83d8a380/tools/qtquick-linux-x86_64.requirements.txt).
It pins only official Essentials and shiboken binary wheels by SHA-256; do
not substitute a different Qt version or use this lock on another platform.
The test verifies runtime version and license metadata, not redistribution
compliance. Qt licensing/packaging acceptance remains separate.

In an isolated, reviewed development environment (no global installation):

    python -m venv /tmp/gc-ui-qt-test
    /tmp/gc-ui-qt-test/bin/python -m pip install --require-hashes --only-binary=:all: -r qtquick/requirements-linux-x86_64.txt
    QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software /tmp/gc-ui-qt-test/bin/python -m unittest discover -s qtquick/tests -p 'test_*.py' -v

The tests exercise native synthetic key/pointer events, accessible name,
visible feedback, invalid data, state reset and compact enlarged text.
They do not certify Orca, human visual acceptance, actual installed Linux
runtime, packaging, consumer adoption or all layout/scaling combinations.
Do not promote other approved frameworks or consumers to compliant based on
this test. For Qt announcement API see the [Qt Accessible documentation](https://doc.qt.io/qt-6/qml-qtquick-accessible.html).

The action uses an 18px logical corner radius, 16px horizontal and 12px vertical content clearance, 8px feedback spacing, a native palette and explicit focus outline. Feedback shares the button font and persists when an ancestor is temporarily hidden, resetting only on changed feature data. The Basic-style synthetic fixture tests explicit light/dark palettes, enlarged text, clearance and RTL shell geometry; this does not certify platform fonts, other control styles or human AT delivery.

## Task feedback — advanced desktop source preview (December 15, 2026)

`GoreeTaskFeedback.qml` consumes an atomic task object supplied by the
consumer. Replace the whole object when operation state changes; mutating
a JavaScript field in place does not guarantee QML binding notifications.

    GoreeTaskFeedback {
        task: ({ phase: "failed", done: 1, total: 3 })
        taskLabel: qsTr("Document review")
        statusLabel: qsTr("Unable to load the next guide")
        actionLabel: qsTr("Retry")
        recoveryEnabled: true
        onRecoveryRequested: retryFromConsumer()
    }

Valid phases: queued, working, paused, failed, cancelled and complete.
Counts are optional as a pair, and must be safe integers satisfying
0 <= done <= total, total > 0. Completion requires explicit confirmed:
true and finished measured work, if known. Invalid data hides progress
and recovery. A valid unknown-duration operation displays status text
without animation, including during working. This conservative desktop
preview does not yet implement indeterminate motion. The caller must
provide truthful, localized labels and connect real recovery before
enabling the action. No task execution, delivery, persistence or
authorization is implemented by this control.

Native ProgressBar semantics, visible count, mirrored determinate fill,
host palette, high-contrast outline, literal wrapping text and native
keyboard/pointer recovery are provided. The rounded recovery button
is content-sized rather than stretched into a generic full-width panel.
All four prior availability tests and three task-feedback tests pass
on the pinned Qt 6.12.0 runtime. Two initial and two corrected
software-rendered offscreen screenshots were inspected at 280 logical
pixels: light 16px and dark RTL 28px. The title hierarchy and recovery
geometry were refined after the initial review. This is synthetic
runtime evidence only, not an installed desktop, human AT, independent
premium visual approval, consumer deployment, or Stable release.
No new dependency or package export is introduced.

## Actions and workspace controls

Development source. No application uses these files yet. The host application always owns
permissions, storage and the work itself.

| File | Purpose |
| --- | --- |
| `GoreeActionCoordinator.qml` | One list of actions shared by toolbar, menu, shortcut and command palette. An action stays locked until the host reports how it ended |
| `GoreeActionButton.qml` | Button that shows an action's real state, such as Working or Planned |
| `GoreeCommandPalette.qml` | Searchable command list with keyboard control |
| `GoreeActionLens.qml`, `ActionLens.js` | Up to three suggested actions for the current selection. Nothing runs by itself |
| `GoreeActionTrail.qml`, `MembershipHistory.js` | Last undoable change, with bounded local undo and redo |
| `GoreePulse.qml` | Measured progress with cancel and an optional time limit |
| `GoreeFlow.qml` | One short movement, off unless the host allows motion |
| `GoreeWorkspaceSplit.qml` | Two resizable panes that stack when narrow |
| `GoreeContinuum.qml`, `continuum_store.py` | Saves or forgets the pane width in a file the host chooses |
| `GoreeDisclosure.qml` | Show and hide behavior that returns focus |

Rules for hosts:

- Call `refresh()` when availability changes, and `finish(id, token, outcome)` only when the result is known. An action that never finishes stays busy.
- A cancel or time limit is a request. Show the outcome the host confirms.
- Undo covers local membership changes only. It is not an audit log and cannot reverse outside work.
- Store files must be in a private folder. They hold a version and a width, nothing else.

`qtquick/tests/` covers keyboard, pointer, right-to-left, enlarged text, stale requests and
invalid storage on Qt 6.12.0 without a display. Screen readers, Wayland, X11 and real
devices are not covered. For task progress without cancellation use `GoreeTaskFeedback`.
