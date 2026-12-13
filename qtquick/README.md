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
