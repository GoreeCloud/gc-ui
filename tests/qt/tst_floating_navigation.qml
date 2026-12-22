import QtQuick
import QtTest
import "../../platform/generated/qt" as GC

Item {
    id: root
    width: 500
    height: 320
    GC.GCUIControlPalette { id: theme }
    Item {
        id: viewport
        width: 420
        height: 300
        GC.GCUIFloatingNavigation {
            id: nav
            gcTheme: theme
            safeLeft: 5
            safeRight: 11
            safeBottom: 16
            GC.GCUIFloatingDestination { text: "Home"; gcTheme: theme }
            GC.GCUIFloatingDestination { text: "Files"; gcTheme: theme }
            GC.GCUIFloatingDestination { text: "Search"; gcTheme: theme }
            GC.GCUIFloatingDestination { text: "Settings"; gcTheme: theme; enabled: false }
        }
    }
    TestCase {
        name: "FloatingNativeNavigation"
        when: windowShown
        function init() {
            viewport.width = 420
            nav.currentIndex = 0
        }
        // Distance from the outer corner's center to the farthest point of an inner corner.
        function cornerReach(outer, inner, x, y) {
            const dx = Math.max(0, outer - x - inner), dy = Math.max(0, outer - y - inner)
            return Math.hypot(dx, dy) + inner
        }
        function test_geometryAndInsets() {
            for (const dark of [false,true]) {
                theme.dark = dark
                for (const accent of ["iris","lagoon","ember","moss","neutral"]) {
                    theme.accent = accent
                    compare(nav.background.radius,26)
                    compare(nav.background.color,Qt.color(theme.colors["lens-solid"]))
                    verify(nav.x >= nav.leftClearance)
                    verify(nav.x+nav.width <= viewport.width-nav.rightClearance+0.5)
                    compare(nav.y+nav.height,viewport.height-nav.bottomClearance)
                    verify(cornerReach(nav.background.radius,18,nav.leftPadding,nav.topPadding)<=nav.background.radius-1)
                    compare(nav.reservedBottom,nav.height+nav.bottomClearance+nav.edgeGap)
                    for (let i=0;i<nav.count;i++) {
                        const destination=nav.itemAt(i)
                        compare(destination.background.radius,18)
                        verify(destination.height>=theme.controlMinimum)
                        verify(destination.width>=theme.controlMinimum)
                    }
                }
            }
        }
        function test_compactOverflow() {
            viewport.width = 220
            tryVerify(function(){return nav.contentItem.contentWidth>nav.contentItem.width})
            verify(nav.x+nav.width<=viewport.width-nav.rightClearance+0.5)
            nav.currentIndex=2
            tryVerify(function(){return nav.contentItem.contentX>0})
            verify(nav.itemAt(2).checked)
            verify(nav.itemAt(2).width>=theme.controlMinimum)
        }
        function test_nativeSelection() {
            mouseClick(nav.itemAt(1))
            compare(nav.currentIndex,1)
            mouseClick(nav.itemAt(3))
            compare(nav.currentIndex,1)
            nav.itemAt(0).forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            compare(nav.currentIndex,0)
        }
    }
}
