import QtQuick
import QtQuick.Controls.Basic as Basic
import QtTest
import "../../platform/generated/qt" as GC

Item {
    width: 400
    height: 300
    GC.GCUIControlPalette { id: theme }
    GC.GCUIRoundedSelector {
        id: selector
        x: 16; y: 16; width: 240
        gcTheme: theme
        model: ["First", "Second", "Third"]
        Accessible.name: "Choose item"
    }
    GC.GCUIRoundedMenu {
        id: menu
        x: 16; y: 80
        gcTheme: theme
        Basic.Action { text: "Open" }
        Basic.Action { text: "Unavailable"; enabled: false }
    }
    SignalSpy { id: selections; target: selector; signalName: "activated" }
    SignalSpy { id: actions; target: menu.actionAt(0); signalName: "triggered" }

    TestCase {
        name: "RoundedNativeSelection"
        when: windowShown

        function init() {
            selector.currentIndex = 0
            selector.enabled = true
            theme.accent = "lagoon"
            theme.dark = false
            selections.clear()
            actions.clear()
        }
        function cleanup() {
            selector.popup.close()
            menu.close()
        }

        function test_geometry() {
            for (const dark of [false, true]) {
                theme.dark = dark
                for (const accent of ["iris", "lagoon", "ember", "moss", "neutral"]) {
                    theme.accent = accent
                    compare(selector.background.radius, 12)
                    compare(selector.popup.background.radius, 26)
                    compare(menu.background.radius, 26)
                    compare(menu.itemAt(0).background.radius, 12)
                    verify(selector.height >= theme.controlMinimum)
                    verify(menu.itemAt(0).height >= theme.controlMinimum)
                    compare(menu.background.color, Qt.color(theme.colors["surface"]))
                }
            }
        }

        function test_selectorKeyboard() {
            mouseClick(selector)
            tryCompare(selector.popup, "opened", true)
            keyClick(Qt.Key_Down)
            keyClick(Qt.Key_Return)
            tryCompare(selector.popup, "opened", false)
            compare(selector.currentIndex, 1)
            compare(selections.count, 1)
            mouseClick(selector)
            tryCompare(selector.popup, "opened", true)
            keyClick(Qt.Key_Escape)
            tryCompare(selector.popup, "opened", false)
            compare(selections.count, 1)
        }

        function test_menuActivation() {
            menu.open()
            tryCompare(menu, "opened", true)
            mouseClick(menu.itemAt(0))
            tryCompare(menu, "opened", false)
            compare(actions.count, 1)
            menu.open()
            tryCompare(menu, "opened", true)
            verify(!menu.itemAt(1).enabled)
            mouseClick(menu.itemAt(1))
            compare(actions.count, 1)
            menu.close()
        }
    }
}
