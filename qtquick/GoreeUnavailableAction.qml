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
    property bool announced: false
    readonly property bool feedbackVisible: announced
    spacing: 8
    onAvailabilityStateChanged: announced = false
    onFeatureLabelChanged: announced = false
    onStatusLabelChanged: announced = false
    onExplanationChanged: announced = false

    Button {
        id: action
        objectName: "availabilityAction"
        Layout.fillWidth: true
        Layout.minimumHeight: 44
        Layout.minimumWidth: 44
        leftPadding: 16
        rightPadding: 16
        topPadding: 12
        bottomPadding: 12
        background: Rectangle {
            implicitWidth: 44
            implicitHeight: 44
            radius: 18
            color: action.palette.button
            border.color: action.activeFocus || action.hovered || action.down
                ? action.palette.highlight : action.palette.mid
            border.width: action.activeFocus || action.down ? 2 : 1
        }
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
            if (root.valid && !root.announced) {
                root.announced = true
                Accessible.announce(root.explanation, Accessible.Polite)
            }
        }
    }
    Label {
        id: feedback
        objectName: "availabilityFeedback"
        Layout.fillWidth: true
        visible: root.announced
        font: action.font
        color: action.palette.windowText
        text: root.valid ? root.explanation : ""
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        Accessible.name: text
    }
}
