import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".."
import "SampleInspector.js" as Projection

// Test fixture for GoreeDisclosure: shows facts about one sample file.
ColumnLayout {
    id: root
    required property var sample
    property alias expanded: disclosure.expanded
    readonly property var properties: {
        try { return Projection.inspectSample(sample) }
        catch (_) { return null }
    }
    spacing: 8

    GoreeDisclosure {
        id: disclosure
        objectName: "inspectorDisclosure"
        trigger: toggle
        panel: panel
    }
    function dismiss() { disclosure.dismiss() }
    Button {
        id: toggle
        objectName: "inspectorToggle"
        text: root.expanded ? qsTr("Hide inspector") : qsTr("Inspector")
        Accessible.name: text
        Accessible.description: root.expanded ? qsTr("Item properties expanded") : qsTr("Item properties collapsed")
        Layout.alignment: Qt.AlignLeading
        Layout.minimumWidth: 44
        Layout.preferredWidth: implicitWidth
        implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
        leftPadding: 16
        rightPadding: 16
        contentItem: Text {
            text: toggle.text
            font: toggle.font
            color: toggle.palette.buttonText
            wrapMode: Text.Wrap
            verticalAlignment: Text.AlignVCenter
            horizontalAlignment: Text.AlignHCenter
        }
        background: Rectangle {
            radius: 12
            color: toggle.down || toggle.hovered ? toggle.palette.midlight : "transparent"
            border.width: toggle.visualFocus ? 2 : 1
            border.color: toggle.visualFocus ? toggle.palette.highlight : toggle.palette.mid
        }
        onClicked: disclosure.toggle()
    }
    ColumnLayout {
        id: panel
        objectName: "inspectorPanel"
        visible: root.expanded
        Layout.fillWidth: true
        spacing: 8
        Keys.onPressed: event => disclosure.handleKey(event)
        Rectangle { Layout.fillWidth: true; Layout.preferredHeight: 1; color: toggle.palette.mid }
        Label {
            text: qsTr("Item properties")
            font.bold: true
            wrapMode: Text.Wrap
            Layout.fillWidth: true
        }
        Label {
            objectName: "inspectorEmpty"
            visible: root.properties === null
            text: qsTr("Select a sample file to inspect its properties.")
            wrapMode: Text.Wrap
            Layout.fillWidth: true
        }
        GridLayout {
            objectName: "inspectorProperties"
            visible: root.properties !== null
            Layout.fillWidth: true
            columns: root.width >= 360 ? 2 : 1
            columnSpacing: 12
            rowSpacing: 6
            Label { text: qsTr("Sample name"); wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { objectName: "inspectorName"; text: root.properties?.name ?? ""; textFormat: Text.PlainText; wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { text: qsTr("Kind"); wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { objectName: "inspectorKind"; text: root.properties?.kind ?? ""; textFormat: Text.PlainText; wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { text: qsTr("Preview lines"); wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { objectName: "inspectorLines"; text: root.properties ? String(root.properties.lines) : ""; textFormat: Text.PlainText; wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { text: qsTr("Favorite"); wrapMode: Text.Wrap; Layout.fillWidth: true }
            Label { objectName: "inspectorFavorite"; text: root.properties ? (root.properties.favorite ? qsTr("Yes") : qsTr("No")) : ""; wrapMode: Text.Wrap; Layout.fillWidth: true }
        }
        Label {
            text: qsTr("Local sample metadata only.")
            wrapMode: Text.Wrap
            Layout.fillWidth: true
        }
        Button {
            id: closeButton
            objectName: "inspectorClose"
            text: qsTr("Close inspector")
            Layout.minimumWidth: 44
            Layout.preferredWidth: implicitWidth
            implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
            leftPadding: 16
            rightPadding: 16
            contentItem: Text {
                text: closeButton.text
                font: closeButton.font
                color: closeButton.palette.buttonText
                wrapMode: Text.Wrap
                verticalAlignment: Text.AlignVCenter
                horizontalAlignment: Text.AlignHCenter
            }
            background: Rectangle {
                radius: 12
                color: closeButton.down || closeButton.hovered ? closeButton.palette.midlight : "transparent"
                border.width: closeButton.visualFocus ? 2 : 1
                border.color: closeButton.visualFocus ? closeButton.palette.highlight : closeButton.palette.mid
            }
            onClicked: disclosure.dismiss()
        }
        Rectangle { Layout.fillWidth: true; Layout.preferredHeight: 1; color: toggle.palette.mid }
    }
}
