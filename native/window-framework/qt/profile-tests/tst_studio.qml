import QtQuick
import QtTest
import ".." as Gwf
import "CanonicalFixture.js" as Tokens
Item {
    width: 900
    height: 760
    Component {
        id: fixture
        Gwf.StudioEditor {
            width: 880
            height: 740
            designTokens: Tokens.tokens
            preferenceSession: QtObject {
                property string profileText: '{"version":1,"radius":"lg"}'
                property string status: "ok"
                property bool ready: true
                property int writes: 0
                property bool reject: false
                function save(text) {
                    writes++
                    if (reject) { status = "conflict"; ready = false; return false }
                    profileText = text
                    return true
                }
                function reload() { status = "ok"; ready = true; return true }
            }
        }
    }
    TestCase {
        name: "WindowStudio"
        when: windowShown
        function test_draftIsolation() {
            const e = createTemporaryObject(fixture, parent)
            verify(e !== null)
            compare(e.draft.radius,"lg")
            verify(!e.dirty)
            verify(e.editField("appearance","dark"))
            verify(e.dirty)
            compare(e.scheme,"dark")
            compare(e.preferenceSession.writes,0)
            verify(!e.importText('{"version":1,"radius":"sm","radius":"lg"}'))
            compare(e.draft.appearance,"dark")
            verify(!e.importText('{"version":1}' + " ".repeat(4096)))
            compare(e.draft.appearance,"dark")
            verify(!e.editField("hostCustomChromeQualified",true))
            verify(e.saveDraft())
            compare(e.preferenceSession.writes,1)
            verify(!e.dirty)
        }
        function test_importExportReset() {
            const e = createTemporaryObject(fixture,parent)
            verify(e.importText('{"version":1,"style":"floating","rememberSize":true,"windowWidth":1200}'))
            verify(e.styleFallback)
            compare(JSON.parse(e.exportText()).windowWidth,1200)
            verify(e.resetDraft())
            compare(e.draft.radius,"xl")
            compare(e.preferenceSession.writes,0)
            verify(e.revertDraft())
            compare(e.draft.radius,"lg")
            verify(!e.dirty)
        }
        function test_conflictRetainsDraft() {
            const e = createTemporaryObject(fixture,parent)
            verify(e.editField("radius","sm"))
            e.preferenceSession.reject = true
            verify(!e.saveDraft())
            verify(e.dirty)
            compare(e.draft.radius,"sm")
            verify(!e.reloadSaved(false))
            compare(e.preferenceSession.writes,1)
            verify(e.reloadSaved(true))
            compare(e.draft.radius,"lg")
            verify(!e.dirty)
        }
    }
}
