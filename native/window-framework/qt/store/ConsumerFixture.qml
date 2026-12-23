import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".." as Gwf

// Isolated Files-style fixture. No real file access or consumer enrollment.
Gwf.StoredWindow {
    id: fixture
    title: qsTr("GoreeCloud — isolated consumer fixture")
    property bool draftDirty: false
    property int vetoCount: 0
    onClosing: function(event) {
        if (draftDirty) {
            event.accepted = false
            vetoCount++
        }
    }
    toolbarComponent: Label {
        text: qsTr("Synthetic workspace • no files are accessed")
        color: fixture.colors.text
    }
    bodyComponent: Gwf.WorkspacePanes {
        designTokens: fixture.designTokens
        darkMode: fixture.darkMode
        highContrast: fixture.highContrast
        navigationComponent: ColumnLayout {
            Label { text: qsTr("Workspace"); color: fixture.colors.text; font.bold: true }
            Label { text: qsTr("Example folder"); color: fixture.colors["text-soft"] }
            Item { Layout.fillHeight: true }
        }
        inspectorComponent: ColumnLayout {
            Label { text: qsTr("Details"); color: fixture.colors.text; font.bold: true }
            Label { text: qsTr("Synthetic document"); color: fixture.colors["text-soft"] }
            Item { Layout.fillHeight: true }
        }
        contentComponent: ColumnLayout {
        spacing: 12
        Label {
            text: qsTr("Profile-backed consumer")
            font.pixelSize: 20
            font.bold: true
            color: fixture.colors.text
        }
        Label {
            text: qsTr("Synthetic folder / Example document")
            color: fixture.colors["text-soft"]
        }
        Label {
            text: fixture.draftDirty ? qsTr("Unsaved example draft") : qsTr("Example draft saved")
            color: fixture.colors.text
        }
        Item { Layout.fillHeight: true }
        Button {
            objectName: "fixtureDraftAction"
            text: fixture.draftDirty ? qsTr("Discard example draft") : qsTr("Edit example draft")
            onClicked: fixture.draftDirty = !fixture.draftDirty
        }
        Button {
            objectName: "fixtureRememberSize"
            text: qsTr("Remember preview window size")
            enabled: fixture.preferencesWritable && fixture.visibility === Window.Windowed
            onClicked: fixture.rememberCurrentSize()
        }
    }
        }
    statusText: qsTr("Isolated qualification")
}
