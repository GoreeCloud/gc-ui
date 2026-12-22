import QtQuick
import QtQuick.Controls.Basic as Basic
import QtTest
import "../../platform/generated/qt" as GC

Item {
    id: root
    width: 420
    height: 320
    GC.GCUIControlPalette { id: theme }
    GC.GCUIRoundedButton {
        id: opener
        x: 20; y: 20
        text: "Open"
        gcTheme: theme
        onClicked: dialog.open()
    }
    GC.GCUIRoundedDialog {
        id: dialog
        anchors.centerIn: parent
        width: 340
        gcTheme: theme
        title: "Confirm selection"
        standardButtons: Basic.Dialog.Ok | Basic.Dialog.Cancel
        Basic.Label {
            text: "Apply the selected preference?"
            color: theme.colors["text"]
            wrapMode: Text.WordWrap
        }
    }
    SignalSpy { id: accepted; target: dialog; signalName: "accepted" }
    SignalSpy { id: rejected; target: dialog; signalName: "rejected" }
    SignalSpy { id: outside; target: opener; signalName: "clicked" }
    TestCase {
        name: "RoundedNativeDialog"
        when: windowShown

        function init() {
            accepted.clear()
            rejected.clear()
            outside.clear()
            theme.dark = false
            theme.accent = "lagoon"
        }
        function cleanup() {
            dialog.close()
        }
        function test_geometry() {
            dialog.open()
            tryCompare(dialog, "opened", true)
            for (const dark of [false, true]) {
                theme.dark = dark
                for (const accent of ["iris", "lagoon", "ember", "moss", "neutral"]) {
                    theme.accent = accent
                    compare(dialog.background.radius, 36)
                    compare(dialog.background.color, Qt.color(theme.colors["surface"]))
                    for (const role of [Basic.Dialog.Ok, Basic.Dialog.Cancel]) {
                        const button = dialog.standardButton(role)
                        verify(button !== null)
                        compare(button.background.radius, 18)
                        verify(button.height >= theme.controlMinimum)
                        compare(button.gcBase, Qt.color(theme.colors[role === Basic.Dialog.Ok ? "brand" : "brand-container"]))
                    }
                }
            }
            verify(dialog.x >= 0 && dialog.y >= 0)
            verify(dialog.x + dialog.width <= root.width)
            verify(dialog.y + dialog.height <= root.height)
        }
        function test_acceptAndCancel() {
            mouseClick(opener)
            tryCompare(dialog, "opened", true)
            mouseClick(dialog.standardButton(Basic.Dialog.Ok))
            tryCompare(dialog, "opened", false)
            compare(accepted.count, 1)
            compare(rejected.count, 0)
            dialog.open()
            tryCompare(dialog, "opened", true)
            mouseClick(dialog.standardButton(Basic.Dialog.Cancel))
            tryCompare(dialog, "opened", false)
            compare(accepted.count, 1)
            compare(rejected.count, 1)
        }
        function test_escapeAndModalIsolation() {
            dialog.open()
            tryCompare(dialog, "opened", true)
            verify(dialog.activeFocus)
            mouseClick(opener)
            compare(outside.count, 0)
            verify(dialog.opened)
            keyClick(Qt.Key_Escape)
            tryCompare(dialog, "opened", false)
            compare(accepted.count, 0)
            compare(rejected.count, 1)
        }
    }
}
