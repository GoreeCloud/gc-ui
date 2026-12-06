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
        function test_roundedControlsAndThemeIsolation() {
            const e = createTemporaryObject(fixture,parent)
            verify(e !== null)
            const save = findChild(e,"studioSave")
            const appearance = findChild(e,"studioAppearance")
            const transfer = findChild(e,"studioTransfer")
            const sample = findChild(e,"studioSample")
            verify(save && appearance && transfer && sample)
            compare(save.background.radius,12)
            compare(appearance.background.radius,12)
            compare(transfer.background.radius,12)
            verify(save.height >= 44)
            verify(appearance.height >= 44)
            compare(sample.radius,26)
            const original=save.background.color
            verify(e.editField("appearance","dark"))
            compare(e.scheme,"dark")
            compare(save.background.color,original)
            compare(sample.color,Qt.color(Tokens.tokens.semantic.dark.surface))
            verify(e.editField("radius","sm"))
            compare(sample.radius,12)
            e.systemDark=true
            compare(save.background.color,Qt.color(Tokens.tokens.accents.neutral.dark.brand))
            // Keyboard activation still uses the actual Button semantics.
            save.forceActiveFocus()
            verify(save.activeFocus)
            keyClick(Qt.Key_Space)
            compare(e.preferenceSession.writes,1)
            verify(!e.dirty)
        }
        function test_compactEditorGeometry() {
            const e = createTemporaryObject(fixture,parent,{width:448,height:388})
            verify(e !== null)
            const scroll=findChild(e,"studioSettingsScroll")
            const bar=findChild(e,"studioActionBar")
            const save=findChild(e,"studioSave")
            verify(scroll && bar && save)
            tryVerify(function(){ return scroll.height > 0 && bar.height >= 44 })
            const pos=save.mapToItem(e,0,0)
            verify(pos.x >= 0 && pos.x + save.width <= e.width)
            verify(pos.y >= 0 && pos.y + save.height <= e.height)
            verify(scroll.contentHeight > scroll.height)
        }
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
