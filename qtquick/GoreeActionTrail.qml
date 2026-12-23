import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// A quiet, local reversible-change summary. Never an audit log.
ColumnLayout {
    id: root
    required property var snapshot
    readonly property string text: summary.text
    spacing: 4
    Rectangle {
        Layout.fillWidth: true
        Layout.preferredHeight: 1
        color: heading.palette.mid
    }
    Label {
        id: heading
        Layout.fillWidth: true
        text: qsTr("Action Trail")
        font.bold: true
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
    }
    Label {
        id: summary
        Layout.fillWidth: true
        text: (root.snapshot.undoLabel ? qsTr("Last change: %1").arg(root.snapshot.undoLabel)
                : qsTr("No previous change"))
              + (root.snapshot.redoLabel ? "\n" + qsTr("Next redo: %1").arg(root.snapshot.redoLabel) : "")
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        Accessible.name: text
    }
}
