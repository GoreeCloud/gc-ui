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
            toolbarComponent: Rectangle { implicitHeight: 44 }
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
