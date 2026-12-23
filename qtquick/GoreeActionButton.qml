import QtQuick
import QtQuick.Controls

// Native Qt control; host provides translated label and reason.
Button {
    id: root
    required property GoreeActionCoordinator coordinator
    required property string actionId
    required property string actionLabel
    property string surface: "toolbar"
    property string unavailableReason: ""
    readonly property string actionState: coordinator.state(actionId, surface)
    readonly property string stateLabel: ({
        "busy": qsTr("Working"), "disabled": qsTr("Disabled"),
        "planned": qsTr("Planned"), "in-development": qsTr("In development"),
        "unavailable": qsTr("Unavailable")
    })[actionState] || ""
    visible: actionState !== "hidden"
    enabled: actionState === "enabled"
    text: stateLabel ? actionLabel + " · " + stateLabel : actionLabel
    Accessible.name: text
    Accessible.description: unavailableReason
    implicitHeight: Math.max(44, contentItem.implicitHeight + topPadding + bottomPadding)
    leftPadding: 16
    rightPadding: 16
    focusPolicy: Qt.StrongFocus
    // Existing GC UI radius-sm (12 logical pixels); consume host palette.
    background: Rectangle {
        radius: 12
        color: root.down || root.hovered ? root.palette.midlight : root.palette.button
        border.width: root.visualFocus ? 2 : 1
        border.color: root.visualFocus ? root.palette.highlight : root.palette.mid
    }
    contentItem: Text {
        text: root.text
        textFormat: Text.PlainText
        font: root.font
        color: root.palette.buttonText
        opacity: root.enabled || root.actionState === "busy" ? 1 : 0.6
        wrapMode: Text.Wrap
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
    }
    onClicked: coordinator.invoke(actionId, surface)
}
