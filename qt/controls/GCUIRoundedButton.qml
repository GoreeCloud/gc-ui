import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.Button {
    id: control
    required property GCUIControlPalette gcTheme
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
    readonly property color gcForeground: gcTheme.colors[hovered || down || checked || highlighted ? "on-brand-container" : "on-brand"]
    palette.buttonText: gcForeground
    palette.brightText: gcForeground
    palette.windowText: gcForeground
    palette.highlight: gcForeground
    background: Rectangle {
        radius: shapes.radiusMd
        color: control.hovered || control.down || control.checked || control.highlighted ? control.gcTheme.colors["brand-container"] : control.gcTheme.colors["brand"]
        border.width: control.activeFocus ? 2 : control.down ? 1 : 0
        border.color: control.activeFocus ? control.gcTheme.colors["focus-ring"] : control.gcTheme.colors["outline"]
    }
}
