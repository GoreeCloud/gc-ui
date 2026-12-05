import QtQuick
import QtQuick.Controls.Basic as Basic
import QtTest
import "../../platform/generated/qt" as GC

Item {
    id: root
    width: 320
    height: 300
    GC.GCUIControlPalette { id: theme }
    GC.GCUIRoundedButton {
        id: opener
        text: "Review"
        gcTheme: theme
        onClicked: dialog.open()
    }
    GC.GCUIConfirmationDialog {
        id: dialog
        parent: root
        title: "Confirm changes"
        message: "Review the following information before making a choice. ".repeat(48)
        gcTheme: theme
    }
    SignalSpy { id: accepted; target: dialog; signalName: "accepted" }
    SignalSpy { id: rejected; target: dialog; signalName: "rejected" }
    TestCase {
        name: "ResponsiveConfirmation"
        when: windowShown

        function init() {
            accepted.clear()
            rejected.clear()
            opener.forceActiveFocus()
        }
        function cleanup() { dialog.close() }
        function test_boundsAndScroll() {
            dialog.open()
            tryCompare(dialog, "opened", true)
            verify(dialog.width <= root.width - 2 * dialog.margins)
            verify(dialog.height <= root.height - 2 * dialog.margins)
            verify(dialog.x >= 0 && dialog.y >= 0)
            verify(dialog.x + dialog.width <= root.width)
            verify(dialog.y + dialog.height <= root.height)
            verify(dialog.contentItem.contentHeight > dialog.contentItem.availableHeight)
            const ok = dialog.standardButton(Basic.Dialog.Ok)
            const cancel = dialog.standardButton(Basic.Dialog.Cancel)
            verify(ok.width > 0 && cancel.width > 0)
            verify(ok.height >= theme.controlMinimum && cancel.height >= theme.controlMinimum)
            mouseClick(cancel)
            tryCompare(dialog, "opened", false)
            compare(rejected.count, 1)
            compare(accepted.count, 0)
        }
        function test_focusRestore() {
            verify(opener.activeFocus)
            keyClick(Qt.Key_Space)
            tryCompare(dialog, "opened", true)
            keyClick(Qt.Key_Escape)
            tryCompare(dialog, "opened", false)
            tryCompare(opener, "activeFocus", true)
            compare(rejected.count, 1)
            compare(accepted.count, 0)
        }
    }
}
