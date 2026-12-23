import QtQuick
import QtQuick.Controls

AbstractButton {
    id: node
    required property string actionName
    required property color faceColor
    required property color focusColor
    required property int faceSize
    required property int targetSize
    implicitWidth: targetSize
    implicitHeight: targetSize
    focusPolicy: Qt.StrongFocus
    Accessible.role: Accessible.Button
    Accessible.name: actionName
    ToolTip.visible: hovered || activeFocus
    ToolTip.text: actionName
    ToolTip.delay: 500
    contentItem: Item {}
    background: Rectangle {
        color: "transparent"
        radius: width / 2
        border.width: node.activeFocus ? 2 : 0
        border.color: node.focusColor
        Rectangle {
            anchors.centerIn: parent
            width: node.faceSize
            height: width
            radius: width / 2
            color: node.faceColor
            opacity: node.enabled ? (node.pressed ? 0.75 : 1) : 0.48
        }
    }
}
