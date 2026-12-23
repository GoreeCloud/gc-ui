import QtQuick
import QtQuick.Controls

// Host injects a dedicated storage adapter; no default account or storage path.
Column {
    id: root
    required property GoreeWorkspaceSplit workspace
    required property var store
    property bool rightToLeft: false
    readonly property string statusText: status.text
    property int savedRatio: -1
    property bool ready: false
    spacing: 8

    function controlAt(index) { return buttons.itemAt(index) }
    function restore() {
        let record = {status:"unavailable",ratio:40}
        try { if (store) record = store.read() } catch (_) {}
        const valid = record && record.status === "restored" &&
            Number.isInteger(record.ratio) && record.ratio >= 30 && record.ratio <= 55
        savedRatio = valid ? record.ratio : -1
        workspace.setRatio(valid ? record.ratio : 40)
        status.text = valid ? qsTr("Saved layout restored.") :
            record?.status === "empty" ? qsTr("Layout is not saved.") :
            record?.status === "invalid" || record?.status === "restored" ? qsTr("Saved layout invalid. Using default width.") :
            qsTr("Local layout storage unavailable.")
        ready = true
    }
    function save() {
        const ratio = workspace.committedRatio
        let result = "unavailable"
        try { if (store) result = store.save(ratio) } catch (_) {}
        if (result === "saved") {
            savedRatio = ratio
            status.text = qsTr("Layout saved on this device.")
        } else status.text = qsTr("Could not save layout. Current layout is unchanged.")
    }
    function forget() {
        let result = "unavailable"
        try { if (store) result = store.forget() } catch (_) {}
        if (result === "forgotten") {
            savedRatio = -1
            status.text = qsTr("Saved layout forgotten. Current width unchanged.")
        } else status.text = qsTr("Could not forget saved layout.")
    }
    Component.onCompleted: restore()
    Connections {
        target: root.workspace
        function onCommittedRatioChanged() {
            if (root.ready) status.text = root.savedRatio === root.workspace.committedRatio ?
                qsTr("Saved layout matches current width.") : qsTr("Current layout is not saved.")
        }
    }
    Flow {
        width: root.width
        spacing: 8
        layoutDirection: root.rightToLeft ? Qt.RightToLeft : Qt.LeftToRight
        Repeater {
            id: buttons
            model: [qsTr("Save layout"),qsTr("Forget saved layout")]
            delegate: Button {
                id: control
                required property string modelData
                required property int index
                objectName: index === 0 ? "layoutSave" : "layoutForget"
                text: modelData
                width: Math.min(root.width,implicitWidth)
                implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
                leftPadding: 16
                rightPadding: 16
                contentItem: Text {
                    text: control.text
                    font: control.font
                    color: control.palette.buttonText
                    textFormat: Text.PlainText
                    wrapMode: Text.Wrap
                    verticalAlignment: Text.AlignVCenter
                    horizontalAlignment: Text.AlignHCenter
                }
                background: Rectangle {
                    radius: 12
                    color: control.down || control.hovered ? control.palette.midlight : "transparent"
                    border.width: control.visualFocus ? 2 : 1
                    border.color: control.visualFocus ? control.palette.highlight : control.palette.mid
                }
                onClicked: index === 0 ? root.save() : root.forget()
            }
        }
    }
    Label {
        id: status
        objectName: "layoutStatus"
        width: root.width
        wrapMode: Text.Wrap
        textFormat: Text.PlainText
        text: qsTr("Layout is not saved.")
    }
}
