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
    contentItem: Text {
        text: control.text
        font: control.font
        color: control.hovered || control.down ? control.gcTheme.colors["on-brand-container"] : control.gcTheme.colors["on-brand"]
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    background: Rectangle {
        radius: shapes.radiusMd
        color: control.hovered || control.down ? control.gcTheme.colors["brand-container"] : control.gcTheme.colors["brand"]
        border.width: control.visualFocus ? 2 : control.down ? 1 : 0
        border.color: control.visualFocus ? control.gcTheme.colors["focus-ring"] : control.gcTheme.colors["outline"]
    }
}
