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
                property string scope: "global"
                property var scopes: ["global","preview-files","preview-gallery","window-studio-preview"]
                property string source: "defaults"
                function selectScope(target) {
                    if (scopes.indexOf(target) < 0) return false
                    scope = target
                    profileText = '{"version":1}'
                    return true
                }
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
        function test_responsiveScopes() {
            const e = createTemporaryObject(fixture,parent,{width:448,height:388,scopeManagement:true})
            verify(e !== null)
            const scroll=findChild(e,"studioSettingsScroll")
            const save=findChild(e,"studioSave")
            const scope=findChild(e,"studioScopeChoice")
            const preview=findChild(e,"studioPreviewPane")
            const settings=findChild(e,"studioSettingsPane")
            verify(scroll && save && scope && preview && settings)
            verify(!e.splitWorkspace)
            tryVerify(function(){return scroll.height > 30 && !preview.visible})
            const pos=save.mapToItem(e,0,0)
            verify(pos.x >= 0 && pos.x+save.width <= e.width && pos.y+save.height <= e.height)
            compare(scope.currentText,"global")
            compare(scope.displayText,"Global defaults")
            verify(!e.previewExpanded)
            const toggle=findChild(e,"studioPreviewToggle")
            verify(toggle && toggle.visible)
            toggle.clicked()
            verify(e.previewExpanded)
            tryVerify(function(){return preview.visible && settings.y >= preview.y + preview.height})
            toggle.clicked()
            verify(!e.previewExpanded)
            verify(e.editField("radius","sm"))
            scope.activated(1)
            const dialog=findChild(e,"studioScopeDialog")
            tryVerify(function(){return dialog.visible})
            compare(scope.currentText,"global")
            dialog.reject()
            compare(e.preferenceSession.scope,"global")
            verify(e.dirty)
            scope.activated(1)
            dialog.accept()
            compare(e.preferenceSession.scope,"preview-files")
            compare(scope.currentText,"preview-files")
            compare(scope.displayText,"Files — preview")
            verify(!e.dirty)
            e.width=1080
            e.height=700
            verify(e.splitWorkspace)
            verify(e.previewExpanded)
            tryVerify(function(){return settings.x >= preview.x+preview.width && settings.y === preview.y})
            e.width=448
            tryVerify(function(){return settings.y >= preview.y+preview.height})
            compare(e.preferenceSession.scope,"preview-files")
        }
        function test_keyboardAndContrast() {
            const e=createTemporaryObject(fixture,parent,{width:448,height:388,scopeManagement:true})
            verify(e !== null)
            const scroll=findChild(e,"studioSettingsScroll")
            const contrast=findChild(e,"studioContrast")
            const appearance=findChild(e,"studioAppearance")
            const transfer=findChild(e,"studioTransfer")
            const toolbar=findChild(e,"studioToolbarCheck")
            const save=findChild(e,"studioSave")
            verify(scroll && contrast && appearance && transfer && toolbar && save)
            const before=e.draftText
            contrast.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            verify(e.increasedContrast)
            compare(e.draftText,before)
            verify(!e.dirty)
            compare(appearance.background.border.color,Qt.color(Tokens.tokens.semantic.light.text))
            compare(appearance.background.border.width,2)
            e.hostHighContrast=true
            verify(!contrast.enabled)
            verify(e.increasedContrast)
            e.systemDark=true
            compare(appearance.background.border.color,Qt.color(Tokens.tokens.semantic.dark.text))
            e.hostHighContrast=false
            contrast.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            verify(!e.increasedContrast)
            // Traverse a real Tab transition in the settings and reveal its target.
            contrast.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Tab)
            tryVerify(function(){return appearance.activeFocus})
            compare(appearance.background.border.width,3)
            transfer.forceActiveFocus(Qt.TabFocusReason)
            tryVerify(function(){
                const pos=transfer.mapToItem(scroll.contentItem,0,0)
                return pos.y >= -1 && pos.y <= scroll.contentItem.height
            })
            appearance.forceActiveFocus(Qt.BacktabFocusReason)
            tryVerify(function(){
                const pos=appearance.mapToItem(scroll.contentItem,0,0)
                return pos.y >= -1 && pos.y+appearance.height <= scroll.contentItem.height+1
            })
            toolbar.forceActiveFocus(Qt.TabFocusReason)
            keyClick(Qt.Key_Space)
            verify(e.dirty)
            compare(e.preferenceSession.writes,0)
            save.forceActiveFocus(Qt.TabFocusReason)
            compare(save.background.border.width,3)
            compare(save.background.border.color,Qt.color(Tokens.tokens.accents.neutral.dark["on-brand"]))
            keyClick(Qt.Key_Space)
            compare(e.preferenceSession.writes,1)
            verify(!e.dirty)
        }
        function test_unifiedSample() {
            const e=createTemporaryObject(fixture,parent,{width:1080,height:700})
            verify(e !== null)
            const header=findChild(e,"studioSampleHeader")
            verify(header)
            verify(e.editField("style","unified"))
            verify(!e.styleFallback)
            compare(header.color,Qt.color(Tokens.tokens.semantic.light["surface-tonal"]))
            verify(e.editField("appearance","dark"))
            compare(header.color,Qt.color(Tokens.tokens.semantic.dark["surface-tonal"]))
            verify(e.editField("style","floating"))
            verify(e.styleFallback)
            compare(header.color,Qt.color("transparent"))
        }
        function test_sampleCommandGeometry() {
            const e=createTemporaryObject(fixture,parent,{width:1080,height:700})
            verify(e !== null)
            const group=findChild(e,"studioSampleCommandGroup")
            const sample=findChild(e,"studioSample")
            verify(group && sample)
            tryVerify(function(){return sample.width > 0 && group.width === 132 && group.mapToItem(sample,0,0).x + group.width === sample.width-12})
            for(let i=0;i<3;i++){
                const target=findChild(e,"studioSampleCommandTarget"+i)
                const face=findChild(e,"studioSampleCommandFace"+i)
                verify(target && face)
                compare(target.width,44)
                compare(target.height,44)
                compare(target.x,44*i)
                compare(face.width,18)
                compare(face.height,18)
                compare(face.radius,9)
                compare(face.x,13)
                compare(face.y,13)
            }
            compare(group.mapToItem(sample,0,0).x + group.width,sample.width-12)
            e.width=448
            tryVerify(function(){return group.mapToItem(sample,0,0).x + group.width === sample.width-12})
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
