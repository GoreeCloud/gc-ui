import QtQuick
import QtTest
import ".." as Gwf
import "CanonicalFixture.js" as Tokens

Item {
    Component {
        id: shell
        Gwf.ProfiledWindow {
            hostGeometryAdapter: QtObject {
                property bool ready: true
                function beginMove() { return false }
                function beginResize(edges) { return false }
            }
            designTokens: Tokens.tokens
            title: "Profile fixture"
            toolbarComponent: Rectangle { property int requestedWidth: 180; property int requestedHeight: 44; implicitWidth: requestedWidth; implicitHeight: requestedHeight }
            bodyComponent: Item {}
            statusText: "Ready"
        }
    }
    TestCase {
        name: "ProfiledWindow"
        function test_bindings() {
            const w = createTemporaryObject(shell, null)
            verify(w !== null)
            verify(!w.customChrome)
            w.show()
            tryCompare(w,"visibility",Window.Windowed)
            verify(w.applyProfile('{"version":1,"style":"compact","radius":"lg","appearance":"dark","toolbar":false,"statusBar":false}'))
            compare(w.frameRadius, 26)
            verify(w.darkMode && w.compact)
            verify(!findChild(w,"gwfToolbar").visible)
            verify(!findChild(w,"gwfStatus").visible)
            compare(w.nodeColors.crimson, "#F16C82")
            verify(w.applyProfile('{"version":1,"style":"studio"}'))
            verify(w.styleFallback)
            compare(w.effectiveStyle,"standard")
            verify(findChild(w,"gwfToolbar").visible)
            verify(findChild(w,"gwfStatus").visible)
            w.systemDark = true
            verify(w.darkMode)
            w.systemDark = false
            verify(!w.darkMode)
            w.close()
        }
        function test_rejectionAndSafeDefaults() {
            const w = createTemporaryObject(shell,null,{initialProfileText:'{"version":1,"version":1}'})
            verify(w !== null)
            compare(w.profile.radius,"xl")
            verify(w.profileError.length > 0)
            verify(w.applyProfile('{"version":1,"radius":"sm"}'))
            for (const invalid of ['{"version":1,"radius":"xl","radius":"sm"}','{"version":1,"\\u0072adius":"lg","radius":"sm"}','{"version":1,"hostCustomChromeQualified":true}','{"version":1,"statusBar":1}']) {
                verify(!w.applyProfile(invalid))
                compare(w.profile.radius,"sm")
                verify(!w.customChrome)
            }
            verify(w.applyProfile('{"version":1}'))
            compare(w.profileError,"")
        }
        function test_unifiedChrome() {
            const caps={customChrome:true,close:true,minimize:true,maximizeRestore:true,moveResize:true,accessibleControls:true}
            const w=createTemporaryObject(shell,null,{hostCapabilities:caps,width:1000,initialProfileText:'{"version":1,"style":"unified"}'})
            verify(w !== null)
            w.show()
            tryCompare(w,"visibility",Window.Windowed)
            compare(w.effectiveStyle,"unified")
            verify(!w.styleFallback)
            const bar=findChild(w,"gwfTitleBar")
            const header=findChild(w,"gwfHeaderSurface")
            const toolbar=findChild(w,"gwfToolbar")
            const group=findChild(w,"gwfCommandGroup")
            verify(bar && header && toolbar && group)
            tryVerify(function(){return w.inlineToolbar && toolbar.item && toolbar.width >= 180 && toolbar.mapToItem(bar,0,0).x >= 0})
            const original=toolbar.item
            compare(header.color,Qt.color(Tokens.tokens.semantic.light["surface-tonal"]))
            verify(toolbar.mapToItem(bar,0,0).x+toolbar.width <= group.mapToItem(bar,0,0).x)
            original.requestedWidth=900
            tryVerify(function(){return !w.inlineToolbar && toolbar.mapToItem(header,0,0).y >= bar.mapToItem(header,0,0).y+bar.height})
            compare(toolbar.item,original)
            original.requestedWidth=180
            tryVerify(function(){return w.inlineToolbar})
            original.requestedHeight=60
            tryVerify(function(){return !w.inlineToolbar && toolbar.height >= 60})
            original.requestedHeight=44
            tryVerify(function(){return w.inlineToolbar})
            w.width=480
            tryVerify(function(){return !w.inlineToolbar && toolbar.mapToItem(header,0,0).y >= bar.mapToItem(header,0,0).y+bar.height})
            compare(toolbar.item,original)
            verify(w.applyProfile('{"version":1,"style":"unified","toolbar":false}'))
            tryVerify(function(){return !toolbar.visible && !w.inlineToolbar})
            verify(w.applyProfile('{"version":1,"style":"standard"}'))
            verify(!w.unifiedSurface)
            compare(header.color,Qt.color("transparent"))
            w.close()
            const native=createTemporaryObject(shell,null,{hostCapabilities:caps,highContrast:true,initialProfileText:'{"version":1,"style":"unified"}'})
            verify(!native.customChrome && !native.unifiedSurface && !native.inlineToolbar)
        }
        function test_hostBoundary() {
            const caps = {customChrome:true,close:true,minimize:true,maximizeRestore:true,moveResize:true,accessibleControls:true,reducedMotion:true}
            const w = createTemporaryObject(shell,null,{hostCapabilities:caps})
            verify(w !== null)
            verify(w.customChrome)
            verify(w.applyProfile('{"version":1,"motion":"system","effects":"system"}'))
            compare(w.effectiveMotion,"reduced")
            compare(w.effectiveEffects,"solid")
            const native = createTemporaryObject(shell,null,{hostCapabilities:caps,highContrast:true})
            verify(!native.customChrome)
        }
    }
}
