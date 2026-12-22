import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.TabBar {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }

    // Host supplies insets for its selected navigation context only.
    property real safeLeft: 0
    property real safeRight: 0
    property real safeBottom: 0
    readonly property real edgeGap: 12
    readonly property real leftClearance: Math.max(0, safeLeft) + edgeGap
    readonly property real rightClearance: Math.max(0, safeRight) + edgeGap
    readonly property real bottomClearance: Math.max(0, safeBottom) + edgeGap
    readonly property real reservedBottom: visible ? height + bottomClearance + edgeGap : 0

    padding: 4
    spacing: 4
    visible: count > 1
    implicitWidth: {
        let total = leftPadding + rightPadding
        for (let i = 0; i < count; ++i)
            total += itemAt(i).implicitWidth
        return total + Math.max(0, count - 1) * spacing
    }
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight) + topPadding + bottomPadding
    width: parent ? Math.min(implicitWidth, Math.max(0, parent.width - leftClearance - rightClearance)) : implicitWidth
    x: parent ? leftClearance + Math.max(0, parent.width - leftClearance - rightClearance - width) / 2 : 0
    y: parent ? Math.max(0, parent.height - bottomClearance - height) : 0
    clip: true

    // Use an opaque semantic lens fallback; no device sampling or blur dependency.
    background: Rectangle {
        radius: shapes.radiusLg
        color: control.gcTheme.colors["lens-solid"]
        border.width: 1
        border.color: control.gcTheme.colors["outline"]
    }
}
