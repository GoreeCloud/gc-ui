import QtQuick
import QtQuick.Controls.Basic as Basic

GCUIRoundedDialog {
    id: control
    required property string message
    property real preferredWidth: 420
    anchors.centerIn: parent
    width: Math.min(preferredWidth, Math.max(0, parent ? parent.width - 2 * margins : preferredWidth))
    height: Math.min(implicitHeight, Math.max(0, parent ? parent.height - 2 * margins : implicitHeight))
    standardButtons: Basic.Dialog.Ok | Basic.Dialog.Cancel
    contentItem: Basic.ScrollView {
        id: body
        clip: true
        contentWidth: availableWidth
        implicitHeight: messageLabel.implicitHeight
        Basic.Label {
            id: messageLabel
            width: body.availableWidth
            text: control.message
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            color: control.gcTheme.colors["text"]
        }
    }
}
