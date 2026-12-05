import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.TextField {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    implicitHeight: Math.max(gcTheme.controlMinimum, contentHeight + topPadding + bottomPadding)
    leftPadding: 12
    rightPadding: 12
    topPadding: 8
    bottomPadding: 8
    color: gcTheme.colors["text"]
    placeholderTextColor: gcTheme.colors["text-soft"]
    selectionColor: gcTheme.colors["brand-container"]
    selectedTextColor: gcTheme.colors["on-brand-container"]
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    background: Rectangle {
        implicitWidth: 200
        radius: shapes.radiusSm
        color: control.gcTheme.colors["surface"]
        border.width: control.activeFocus ? 2 : 1
        border.color: control.activeFocus ? control.gcTheme.colors["focus-ring"] : control.gcTheme.colors["outline"]
    }
}
