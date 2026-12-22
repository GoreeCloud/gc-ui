import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.Dialog {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }

    // App-owned modal, not a replacement for system window decorations.
    popupType: Basic.Popup.Item
    modal: true
    focus: true
    closePolicy: Basic.Popup.CloseOnEscape
    margins: 12
    padding: 20
    spacing: 12
    palette.window: gcTheme.colors["surface"]
    palette.windowText: gcTheme.colors["text"]
    palette.text: gcTheme.colors["text"]
    palette.highlight: gcTheme.colors["brand-container"]
    palette.highlightedText: gcTheme.colors["on-brand-container"]

    background: Rectangle {
        radius: shapes.radiusXl
        color: control.gcTheme.colors["surface"]
        border.width: 1
        border.color: control.gcTheme.colors["outline"]
    }
    header: Basic.Label {
        visible: control.title.length > 0
        text: control.title
        color: control.gcTheme.colors["text"]
        font.bold: true
        wrapMode: Text.Wrap
        padding: 20
        bottomPadding: 0
    }
    footer: Basic.DialogButtonBox {
        visible: count > 0
        padding: 20
        topPadding: 0
        spacing: 8
        delegate: GCUIRoundedButton {
            gcTheme: control.gcTheme
            // Only confirming roles are primary; Cancel and other alternatives step back.
            gcSecondary: ![Basic.DialogButtonBox.AcceptRole, Basic.DialogButtonBox.YesRole]
                .includes(Basic.DialogButtonBox.buttonRole)
        }
        background: Item {}
    }
    Basic.Overlay.modal: Rectangle {
        color: control.gcTheme.colors["scrim"]
    }
}
