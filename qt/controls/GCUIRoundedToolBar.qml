import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.ToolBar {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    // Keep small-radius buttons clear of the large rounded ends, plus any native safe area.
    topPadding: 4 + SafeArea.margins.top
    bottomPadding: 4 + SafeArea.margins.bottom
    leftPadding: 8 + SafeArea.margins.left
    rightPadding: 8 + SafeArea.margins.right
    // Consumer owns layout and actions.
    background: Rectangle {
        radius: shapes.radiusLg
        color: control.gcTheme.colors["surface"]
        border.width: 1
        border.color: control.gcTheme.colors["outline-soft"]
    }
}
