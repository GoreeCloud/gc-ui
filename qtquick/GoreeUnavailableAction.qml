import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// Presentation only: intentionally accepts no operational callback.
ColumnLayout {
    id: root
    required property string availabilityState
    required property string featureLabel
    required property string statusLabel
    required property string explanation
    readonly property bool valid: ["planned", "in-development", "unavailable"].includes(availabilityState)
        && featureLabel.trim().length > 0 && statusLabel.trim().length > 0
        && explanation.trim().length > 0
    readonly property bool feedbackVisible: feedback.visible
    spacing: 4
    onAvailabilityStateChanged: feedback.visible = false
    onFeatureLabelChanged: feedback.visible = false
    onStatusLabelChanged: feedback.visible = false
    onExplanationChanged: feedback.visible = false

    Button {
        id: action
        objectName: "availabilityAction"
        Layout.fillWidth: true
        Layout.minimumHeight: 44
        enabled: root.valid
        focusPolicy: Qt.StrongFocus
        text: root.valid ? root.featureLabel + " · " + root.statusLabel : qsTr("Unavailable")
        Accessible.name: text
        Accessible.description: root.valid ? root.explanation : ""
        contentItem: Text {
            text: action.text
            font: action.font
            color: action.palette.buttonText
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
        }
        onClicked: {
            if (root.valid && !feedback.visible) {
                feedback.visible = true
                Accessible.announce(root.explanation, Accessible.Polite)
            }
        }
    }
    Label {
        id: feedback
        objectName: "availabilityFeedback"
        Layout.fillWidth: true
        visible: false
        text: root.valid ? root.explanation : ""
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        Accessible.name: text
    }
}
