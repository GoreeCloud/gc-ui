import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.ToolBar {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    // Keep Basic's native safe-area padding. Consumer owns layout and actions.
    background: Rectangle {
        radius: shapes.radiusLg
        color: control.gcTheme.colors["surface"]
        border.width: 1
        border.color: control.gcTheme.colors["outline-soft"]
    }
}
