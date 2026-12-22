import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.ToolButton {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    hoverEnabled: true
    implicitWidth: Math.max(gcTheme.controlMinimum, implicitContentWidth + leftPadding + rightPadding)
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding)
    readonly property bool gcEmphasized: hovered || down || checked || highlighted
    readonly property color gcForeground: gcTheme.colors[gcEmphasized ? "on-brand-container" : "text"]
    palette.buttonText: gcForeground
    palette.highlight: gcForeground
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    background: Rectangle {
        radius: shapes.radiusSm
        color: control.gcEmphasized ? control.gcTheme.colors["brand-container"] : "transparent"
        border.width: control.activeFocus ? 2 : 0
        border.color: control.gcTheme.colors["focus-ring"]
    }
}
