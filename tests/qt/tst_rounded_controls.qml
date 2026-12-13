import QtQuick
import QtTest
import "../../platform/generated/qt" as GC

Item {
    width: 360
    height: 240
    GC.GCUIControlPalette { id: theme }
    GC.GCUIRoundedButton {
        id: action
        x: 16; y: 16
        text: "Continue"
        icon.name: "document-open"
        gcTheme: theme
    }
    GC.GCUIRoundedField {
        id: field
        x: 16; y: 80
        width: 240
        placeholderText: "Search"
        gcTheme: theme
        Accessible.name: "Search"
    }
    SignalSpy { id: clicks; target: action; signalName: "clicked" }
    TestCase {
        name: "RoundedNativeControls"
        when: windowShown

        function init() {
            action.enabled = true
            field.enabled = true
            field.text = ""
            theme.accent = "lagoon"
            theme.dark = false
            clicks.clear()
        }

        function test_geometryAndAppearance() {
            for (const dark of [false, true]) {
                theme.dark = dark
                for (const accent of ["iris", "lagoon", "ember", "moss", "neutral"]) {
                    theme.accent = accent
                    compare(action.background.radius, 18)
                    compare(field.background.radius, 12)
                    verify(action.height >= theme.controlMinimum)
                    verify(field.height >= theme.controlMinimum)
                    verify(field.implicitWidth >= theme.controlMinimum)
                    compare(action.contentItem.text, action.text)
                    compare(action.contentItem.icon.name, action.icon.name)
                    compare(action.contentItem.color, action.gcForeground)
                    compare(action.background.color, Qt.color(theme.colors[action.hovered || action.down || action.checked || action.highlighted ? "brand-container" : "brand"]))
                    compare(field.color, Qt.color(theme.colors["text"]))
                    compare(field.background.color, Qt.color(theme.colors["surface"]))
                }
            }
            action.enabled = false
            field.enabled = false
            compare(action.background.radius, 18)
            compare(field.background.radius, 12)
            compare(action.opacity, theme.disabledOpacity)
            compare(field.opacity, theme.disabledOpacity)
        }

        function test_nativeButtonInput() {
            mouseClick(action)
            compare(clicks.count, 1)
            field.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Backtab)
            verify(action.activeFocus)
            compare(action.background.border.width, 2)
            keyClick(Qt.Key_Space)
            compare(clicks.count, 2)
            action.enabled = false
            mouseClick(action)
            compare(clicks.count, 2)
        }

        function test_nativeTextInput() {
            mouseClick(field)
            verify(field.activeFocus)
            compare(field.background.border.width, 2)
            keyClick(Qt.Key_A)
            compare(field.text.toLowerCase(), "a")
            field.selectAll()
            compare(field.selectedText.toLowerCase(), "a")
            field.enabled = false
            keyClick(Qt.Key_B)
            compare(field.text.toLowerCase(), "a")
        }
    }
}
