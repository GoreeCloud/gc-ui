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
                    compare(action.background.color, action.gcFill)
                    compare(action.gcBase, Qt.color(theme.colors["brand"]))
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

        function channel(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
        function luminance(c) { return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b) }
        function contrast(a, b) {
            const x = luminance(a), y = luminance(b)
            return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
        }
        function test_emphasisStatesAndFocusContrast() {
            for (const dark of [false, true]) {
                theme.dark = dark
                for (const accent of ["iris", "lagoon", "ember", "moss", "neutral"]) {
                    theme.accent = accent
                    for (const secondary of [false, true]) {
                        action.gcSecondary = secondary
                        const name = accent + (dark ? "/dark" : "/light") + (secondary ? " secondary" : " primary")
                        compare(action.gcBase, Qt.color(theme.colors[secondary ? "brand-container" : "brand"]), name)
                        for (const fill of [action.gcBase, Qt.darker(action.gcBase, 1.04), Qt.darker(action.gcBase, 1.1)])
                            verify(contrast(fill, action.gcForeground) >= 4.5, name + " label contrast")
                    }
                    for (const surface of ["canvas", "surface"])
                        verify(contrast(Qt.color(theme.colors["focus-ring"]), Qt.color(theme.colors[surface])) >= 3, accent + " focus contrast")
                }
            }
            action.gcSecondary = false
            theme.dark = false
            theme.accent = "lagoon"
            action.forceActiveFocus(Qt.TabFocusReason)
            const ring = findChild(action, "gcFocusRing")
            verify(ring.visible)
            verify(ring.x + ring.border.width < 0 && ring.y + ring.border.width < 0, "ring stays outside the fill")
            // Hover keeps the action's emphasis.
            mouseMove(action, action.width / 2, action.height / 2)
            tryCompare(action, "hovered", true)
            compare(action.gcForeground, Qt.color(theme.colors["on-brand"]))
            compare(action.background.color, Qt.darker(action.gcBase, 1.04))
            mouseMove(field, 1, 1)
        }

        function test_nativeButtonInput() {
            mouseClick(action)
            compare(clicks.count, 1)
            field.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Backtab)
            verify(action.activeFocus)
            verify(findChild(action, "gcFocusRing").visible)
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
