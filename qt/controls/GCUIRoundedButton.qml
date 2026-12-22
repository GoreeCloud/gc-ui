import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.Button {
    id: control
    required property GCUIControlPalette gcTheme
    // Lower emphasis for alternatives such as Cancel. The main action keeps the default.
    property bool gcSecondary: false
    GCUIShapeTokens { id: shapes }
    hoverEnabled: true
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding)
    implicitWidth: Math.max(gcTheme.controlMinimum, implicitContentWidth + leftPadding + rightPadding)
    leftPadding: 16
    rightPadding: 16
    topPadding: 8
    bottomPadding: 8
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    // Preserve Basic's native IconLabel, including icon-only and mirrored layouts.
    readonly property bool gcContainer: gcSecondary || checked || highlighted
    readonly property color gcForeground: gcTheme.colors[gcContainer ? "on-brand-container" : "on-brand"]
    readonly property color gcBase: gcTheme.colors[gcContainer ? "brand-container" : "brand"]
    // Hover and press darken the same fill, so an action keeps its emphasis.
    readonly property color gcFill: down ? Qt.darker(gcBase, 1.1) : hovered ? Qt.darker(gcBase, 1.04) : gcBase
    palette.buttonText: gcForeground
    palette.brightText: gcForeground
    palette.windowText: gcForeground
    palette.highlight: gcForeground
    background: Rectangle {
        radius: shapes.radiusMd
        color: control.gcFill
        // The ring sits outside the fill: focus-ring has too little contrast on brand colors.
        Rectangle {
            objectName: "gcFocusRing"
            anchors.fill: parent
            anchors.margins: -4
            radius: parent.radius + 4
            visible: control.activeFocus
            color: "transparent"
            border.width: 2
            border.color: control.gcTheme.colors["focus-ring"]
        }
    }
}
