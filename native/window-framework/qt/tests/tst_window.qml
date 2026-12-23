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
            property bool rtlFixture: false
            LayoutMirroring.enabled: rtlFixture
            LayoutMirroring.childrenInherit: true
            property alias testAdapter: fixtureAdapter
            QtObject {
                id: fixtureAdapter
                property bool ready: true
                property bool accepted: false
                property int moves: 0
                property int resizes: 0
                property int lastEdges: 0
                function beginMove() { moves++; return accepted }
                function beginResize(edges) { resizes++; lastEdges=edges; return accepted }
            }
            hostGeometryAdapter: fixtureAdapter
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
        function test_commandGeometry_data() {
            return [{tag:"ltr-normal",rtl:false,compact:false,width:800},
                    {tag:"rtl-normal",rtl:true,compact:false,width:800},
                    {tag:"rtl-compact-minimum",rtl:true,compact:true,width:360}]
        }
        function test_commandGeometry(data) {
            const w = createTemporaryObject(windowComponent,null,{
                hostCustomChromeQualified:true,rtlFixture:data.rtl,compact:data.compact,width:data.width
            })
            verify(w !== null)
            w.show()
            tryCompare(w,"visibility",Window.Windowed)
            const title = findChild(w,"gwfTitleBar")
            const group = findChild(w,"gwfCommandGroup")
            const dismiss = findChild(w,"gwfDismiss")
            const dock = findChild(w,"gwfDock")
            const expand = findChild(w,"gwfExpand")
            verify(title && group && dismiss && dock && expand)
            tryVerify(function(){return title.width > 0 && group.width === 132 && group.mapToItem(title,0,0).x + group.width === title.width})
            compare(dismiss.width,44)
            compare(dock.width,44)
            compare(expand.width,44)
            compare(dismiss.height,44)
            compare(dock.height,44)
            compare(expand.height,44)
            compare(dismiss.x,0)
            compare(dock.x,44)
            compare(expand.x,88)
            compare(group.mapToItem(title,0,0).x + group.width,title.width)
            compare(dismiss.mapToItem(w.contentItem,0,0).x,w.width-(data.compact?12:16)-132)
            compare(expand.mapToItem(w.contentItem,0,0).x + expand.width,w.width-(data.compact?12:16))
            compare(dismiss.faceSize,18)
            compare(dock.faceSize,18)
            compare(expand.faceSize,18)
            compare(dismiss.text,"")
            compare(dock.text,"")
            compare(expand.text,"")
            w.width=640
            tryVerify(function(){return expand.mapToItem(w.contentItem,0,0).x + expand.width === w.width-(data.compact?12:16)})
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
        function test_geometryRequestBoundary() {
            const noAdapter=createTemporaryObject(windowComponent,null,{hostCustomChromeQualified:true,hostGeometryAdapter:null})
            verify(noAdapter !== null)
            verify(!noAdapter.customChrome)
            verify(!noAdapter.requestSystemGeometry("move",0))
            const w=createTemporaryObject(windowComponent,null,{hostCustomChromeQualified:true,statusBarVisible:false})
            verify(w !== null)
            verify(!w.requestSystemGeometry("move",0))
            compare(w.testAdapter.moves,0)
            w.show()
            tryCompare(w,"visibility",Window.Windowed)
            const initial=[w.x,w.y,w.width,w.height]
            let refused=[]
            w.geometryRequestRefused.connect(function(operation){refused.push(operation)})
            verify(!w.requestSystemGeometry("invalid",0))
            verify(!w.requestSystemGeometry("resize",Qt.LeftEdge | Qt.RightEdge))
            compare(w.testAdapter.resizes,0)
            verify(!w.requestSystemGeometry("move",0))
            compare(w.testAdapter.moves,1)
            compare(refused,["move"])
            verify(w.geometryFeedback.length>0)
            verify(findChild(w,"gwfGeometryFeedback").visible)
            compare([w.x,w.y,w.width,w.height],initial)
            verify(!w.requestSystemGeometry("resize",Qt.RightEdge | Qt.BottomEdge))
            compare(w.testAdapter.lastEdges,Qt.RightEdge | Qt.BottomEdge)
            compare(refused,["move","resize"])
            w.testAdapter.accepted=true
            verify(w.requestSystemGeometry("move",0))
            compare(w.geometryFeedback,"")
            verify(!findChild(w,"gwfGeometryFeedback").visible)
            verify(w.requestSystemGeometry("resize",Qt.LeftEdge))
            compare([w.x,w.y,w.width,w.height],initial)
            w.showMaximized()
            tryCompare(w,"visibility",Window.Maximized)
            const calls=w.testAdapter.moves+w.testAdapter.resizes
            verify(!w.requestSystemGeometry("move",0))
            verify(!w.requestSystemGeometry("resize",Qt.LeftEdge))
            compare(w.testAdapter.moves+w.testAdapter.resizes,calls)
            w.close()
        }
        function test_frameShape() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true})
            verify(w !== null)
            w.show()
            tryCompare(w, "visibility", Window.Windowed)
            const frame = findChild(w, "gwfFrame")
            compare(frame.radius, w.frameRadius)
            compare(frame.border.width, 1)
            w.toggleMaximized()
            tryCompare(w, "visibility", Window.Maximized)
            compare(frame.radius, 0)
            compare(frame.border.width, 0)
            w.toggleMaximized()
            tryCompare(w, "visibility", Window.Windowed)
            compare(frame.radius, w.frameRadius)
            w.close()
            const native = createTemporaryObject(windowComponent, null)
            native.show()
            tryCompare(native, "visibility", Window.Windowed)
            compare(findChild(native, "gwfFrame").radius, 0)
            compare(findChild(native, "gwfFrame").border.width, 0)
            native.close()
        }
        function test_titleBarPointer() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true})
            verify(w !== null)
            w.testAdapter.accepted = true
            w.show()
            tryCompare(w, "visibility", Window.Windowed)
            const title = findChild(w, "gwfMoveArea")
            tryVerify(function() { return title.width > 200 })
            mouseClick(title, 40, 20)
            compare(w.testAdapter.moves, 0, "a click does not start a move")
            wait(600)
            mousePress(title, 40, 20)
            mouseMove(title, 60, 22)
            mouseMove(title, 90, 24)
            tryVerify(function() { return w.testAdapter.moves === 1 })
            mouseRelease(title, 90, 24)
            compare(w.testAdapter.moves, 1, "one drag makes one request")
            wait(600)
            mouseDoubleClickSequence(title, 40, 20)
            tryCompare(w, "visibility", Window.Maximized)
            wait(600)
            mouseDoubleClickSequence(title, 40, 20)
            tryCompare(w, "visibility", Window.Windowed)
            w.close()
        }
        function test_contrastFallback() {
            const w = createTemporaryObject(windowComponent, null, {hostCustomChromeQualified:true, highContrast:true})
            verify(w !== null)
            verify(!w.customChrome)
            compare(w.flags & Qt.FramelessWindowHint, 0)
        }
    }
}
