import QtQuick
import QtTest
import ".." as Gwf

Item {
    width: 800
    height: 540
    // Synthetic geometry/theme fixture, not a product palette.
    property var fixtureTokens: ({
        foundations: { radius: { sm: "12px", md: "18px", lg: "26px", xl: "36px" } },
        semantic: {
            light: { canvas: "#ffffff", surface: "#ffffff", text: "#111111", "text-soft": "#444444", "outline-soft": "#777777", "focus-ring": "#333333" },
            dark: { canvas: "#111111", surface: "#222222", text: "#ffffff", "text-soft": "#dddddd", "outline-soft": "#888888", "focus-ring": "#dddddd" }
        },
        windowCommandNodes: { faceDiameter: "18px", hitTarget: "44px", colors: {
            light: { crimson: "#aa3344", amber: "#886622", teal: "#117766" },
            dark: { crimson: "#ee8899", amber: "#eebb66", teal: "#66ddbb" }
        }}
    })
    Component {
        id: windowComponent
        Gwf.GcWindow {
            title: "Synthetic window fixture"
            designTokens: fixtureTokens
            statusText: "Fixture ready"
            bodyComponent: Rectangle { color: "transparent" }
        }
    }
    TestCase {
        name: "WindowFramework"
        when: windowShown
        function test_nativeFallback() {
            const w = createTemporaryObject(windowComponent, null)
            verify(w !== null)
            verify(!w.customChrome)
            compare(w.flags & Qt.FramelessWindowHint, 0)
            compare(w.frameRadius, 36)
            w.radiusRole = "invalid"
            compare(w.frameRadius, 36)
            w.radiusRole = "lg"
            compare(w.frameRadius, 26)
            verify(!findChild(w, "gwfTitleBar").visible)
        }
        function test_nodesAndPreferences() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true})
            verify(w !== null)
            w.show()
            tryCompare(w, "visibility", Window.Windowed)
            verify(w.customChrome)
            const close = findChild(w, "gwfDismiss")
            const dock = findChild(w, "gwfDock")
            const expand = findChild(w, "gwfExpand")
            verify(close.visible && dock.visible && expand.visible)
            compare(close.actionName, "Close window")
            compare(dock.actionName, "Minimize window")
            compare(expand.actionName, "Maximize window")
            verify(close.x < dock.x && dock.x < expand.x)
            compare(close.width, 44)
            compare(close.faceSize, 18)
            compare(close.text, "")
            w.darkMode = true
            compare(close.faceColor, Qt.color("#ee8899"))
            w.statusBarVisible = false
            verify(!findChild(w, "gwfStatus").visible)
            w.close()
        }
        function test_closeVetoAndActions() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true})
            verify(w !== null)
            w.show()
            tryCompare(w, "visibility", Window.Windowed)
            const close = findChild(w, "gwfDismiss")
            const expand = findChild(w, "gwfExpand")
            const dock = findChild(w, "gwfDock")
            let veto = true
            w.closing.connect(function(event) { event.accepted = !veto })
            close.clicked()
            verify(w.visible)
            expand.clicked()
            tryCompare(w, "visibility", Window.Maximized)
            compare(expand.actionName, "Restore window")
            expand.clicked()
            tryCompare(w, "visibility", Window.Windowed)
            dock.clicked()
            tryCompare(w, "visibility", Window.Minimized)
            w.showNormal()
            veto = false
            close.clicked()
            tryCompare(w, "visible", false)
        }
        function test_contrastFallback() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true, highContrast:true})
            verify(w !== null)
            verify(!w.customChrome)
            compare(w.flags & Qt.FramelessWindowHint, 0)
        }
    }
}
