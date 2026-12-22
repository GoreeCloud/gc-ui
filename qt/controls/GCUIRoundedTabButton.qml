import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.TabButton {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    property real gcRadius: shapes.radiusSm
    hoverEnabled: true
    implicitWidth: Math.max(gcTheme.controlMinimum, implicitContentWidth + leftPadding + rightPadding)
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding)
    readonly property bool gcEmphasized: checked || hovered || down
    readonly property color gcForeground: gcTheme.colors[gcEmphasized ? "on-brand-container" : "text"]
    palette.windowText: gcForeground
    palette.brightText: gcForeground
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    background: Rectangle {
        radius: control.gcRadius
        color: control.gcEmphasized ? control.gcTheme.colors["brand-container"] : "transparent"
        border.width: control.activeFocus ? 2 : 0
        border.color: control.gcTheme.colors["focus-ring"]
    }
}
