import QtQuick
import QtQuick.Controls.Basic as Basic
import QtQuick.Layouts
import QtTest
import "../../platform/generated/qt" as GC

Item {
    width: 420
    height: 300
    GC.GCUIControlPalette { id: theme }
    Basic.Action { id: refresh; text: "Refresh" }
    GC.GCUIRoundedToolBar {
        id: toolbar
        x: 12; y: 12; width: 396
        gcTheme: theme
        RowLayout {
            anchors.fill: parent
            GC.GCUIRoundedToolButton {
                id: refreshButton
                gcTheme: theme
                action: refresh
                icon.name: "view-refresh"
            }
            Item { Layout.fillWidth: true }
        }
    }
    GC.GCUIFlatTabBar {
        id: tabs
        x: 12; y: 100; width: 396
        GC.GCUIRoundedTabButton { text: "Overview"; gcTheme: theme }
        GC.GCUIRoundedTabButton { text: "Storage"; gcTheme: theme }
        GC.GCUIRoundedTabButton { text: "Reports"; gcTheme: theme; enabled: false }
    }
    SignalSpy { id: triggered; target: refresh; signalName: "triggered" }
    TestCase {
        name: "ToolbarAndTabNavigation"
        when: windowShown
        function init() {
            tabs.currentIndex = 0
            refresh.enabled = true
            triggered.clear()
        }
        // Distance from the outer corner's center to the farthest point of an inner corner.
        function cornerReach(outer, inner, x, y) {
            const dx = Math.max(0, outer - x - inner), dy = Math.max(0, outer - y - inner)
            return Math.hypot(dx, dy) + inner
        }
        function test_geometry() {
            for (const dark of [false,true]) {
                theme.dark = dark
                for (const accent of ["iris","lagoon","ember","moss","neutral"]) {
                    theme.accent = accent
                    compare(toolbar.background.radius,26)
                    compare(refreshButton.background.radius,12)
                    verify(refreshButton.height >= theme.controlMinimum)
                    const at=refreshButton.mapToItem(toolbar,0,0)
                    verify(at.y>=4&&at.y+refreshButton.height<=toolbar.height-4)
                    verify(cornerReach(26,12,at.x,at.y)<=25,"button stays inside the rounded end")
                    for (let i=0;i<tabs.count;i++) {
                        const tab = tabs.itemAt(i)
                        compare(tab.background.radius,12)
                        verify(tab.height >= theme.controlMinimum)
                    }
                    compare(toolbar.background.color,Qt.color(theme.colors["surface"]))
                    compare(tabs.itemAt(0).background.color,Qt.color(theme.colors["brand-container"]))
                }
            }
        }
        function test_action() {
            compare(refreshButton.contentItem.icon.name,refreshButton.icon.name)
            mouseClick(refreshButton)
            compare(triggered.count,1)
            refreshButton.forceActiveFocus(Qt.TabFocusReason)
            compare(refreshButton.background.border.width,2)
            keyClick(Qt.Key_Space)
            compare(triggered.count,2)
            refresh.enabled = false
            mouseClick(refreshButton)
            compare(triggered.count,2)
        }
        function test_navigation() {
            mouseClick(tabs.itemAt(1))
            compare(tabs.currentIndex,1)
            verify(tabs.itemAt(1).checked)
            verify(!tabs.itemAt(0).checked)
            mouseClick(tabs.itemAt(2))
            compare(tabs.currentIndex,1)
            tabs.itemAt(0).forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            compare(tabs.currentIndex,0)
        }
    }
}
