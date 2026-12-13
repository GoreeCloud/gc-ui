import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.Menu {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    popupType: Basic.Popup.Item
    padding: 8
    margins: 8
    delegate: GCUIRoundedMenuItem { gcTheme: control.gcTheme }
    background: Rectangle {
        implicitWidth: 216
        radius: shapes.radiusLg
        color: control.gcTheme.colors["surface"]
        border.color: control.gcTheme.colors["outline"]
        border.width: 1
    }
}
