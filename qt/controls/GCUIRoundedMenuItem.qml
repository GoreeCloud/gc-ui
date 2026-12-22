import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.MenuItem {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding)
    readonly property color gcForeground: gcTheme.colors[highlighted || down ? "on-brand-container" : "text"]
    palette.windowText: gcForeground
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    background: Rectangle {
        implicitWidth: 200
        radius: shapes.radiusSm
        color: control.highlighted || control.down ? control.gcTheme.colors["brand-container"] : "transparent"
        border.width: control.activeFocus ? 2 : 0
        border.color: control.gcTheme.colors["focus-ring"]
    }
}
