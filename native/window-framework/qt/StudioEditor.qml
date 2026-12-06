import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import "../profile.mjs" as Profile

Item {
    id: editor
    required property var designTokens
    required property QtObject preferenceSession
    property bool systemDark: false
    property bool scopeManagement: false
    readonly property var draft: state.draft
    readonly property bool dirty: JSON.stringify(state.draft) !== state.baseline
    readonly property string feedback: state.feedback
    readonly property string draftText: JSON.stringify(state.draft)
    readonly property string scheme: state.draft.appearance === "system" ? (systemDark ? "dark" : "light") : state.draft.appearance
    readonly property var colors: designTokens.semantic[scheme]
    readonly property var nodes: designTokens.windowCommandNodes.colors[scheme]
    readonly property bool compactPreview: draft.style === "compact" || draft.density === "compact"
    readonly property bool styleFallback: draft.style !== "standard" && draft.style !== "compact"
    implicitWidth: 860
    implicitHeight: 720
    QtObject {
        id: state
        property var draft: Profile.DEFAULT_PROFILE
        property string baseline: JSON.stringify(Profile.DEFAULT_PROFILE)
        property string feedback: ""
    }
    function acceptDraft(text) {
        try {
            state.draft = Profile.parseWindowProfile(text)
            state.feedback = ""
            return true
        } catch (error) {
            state.feedback = qsTr("Invalid profile. Your draft is unchanged.")
            return false
        }
    }
    function editField(key, value) {
        if (key === "version" || !Object.prototype.hasOwnProperty.call(Profile.DEFAULT_PROFILE,key))
            return false
        const next = Object.assign({}, draft)
        next[key] = value
        return acceptDraft(JSON.stringify(next))
    }
    function loadSession() {
        if (!preferenceSession.ready || !acceptDraft(preferenceSession.profileText)) {
            state.feedback = qsTr("Saved preferences unavailable. Reload before saving.")
            return false
        }
        state.baseline = draftText
        return true
    }
    function saveDraft() {
        if (!preferenceSession.ready || !dirty)
            return false
        if (!preferenceSession.save(draftText)) {
            state.feedback = qsTr("Save failed. Draft retained; check session status.")
            return false
        }
        return loadSession()
    }
    function reloadSaved(discardConfirmed) {
        if (dirty && discardConfirmed !== true)
            return false
        if (!preferenceSession.reload()) {
            state.feedback = qsTr("Reload failed. Draft retained.")
            return false
        }
        return loadSession()
    }
    function switchScope(target, discardConfirmed) {
        if (!scopeManagement || (dirty && discardConfirmed !== true))
            return false
        if (!preferenceSession.selectScope(target)) {
            state.feedback = qsTr("Scope unavailable. Current draft retained.")
            return false
        }
        transfer.clear()
        return loadSession()
    }
    readonly property bool canUseGlobal: scopeManagement && preferenceSession.ready && preferenceSession.scope !== "global" && preferenceSession.source === "application"
    function useGlobal(confirmed) {
        if (confirmed !== true || !canUseGlobal || dirty)
            return false
        if (!preferenceSession.useGlobal(true)) {
            state.feedback = qsTr("Unable to restore inheritance. Reload before retrying.")
            return false
        }
        transfer.clear()
        if (!loadSession()) return false
        state.feedback = qsTr("Global inheritance restored. Private recovery file: ") + preferenceSession.recoveryName
        return true
    }
    readonly property bool canRestoreRecovery: scopeManagement && preferenceSession.ready && preferenceSession.scope !== "global" && preferenceSession.source !== "application" && !dirty
    function reviewRecovery() {
        if (!scopeManagement || preferenceSession.scope === "global") return false
        recoveryDialog.scope = preferenceSession.scope
        recoveryDialog.catalog = preferenceSession.recoveryEntries()
        recoveryChoice.currentIndex = -1
        recoveryDialog.open()
        return true
    }
    function restoreRetired(name, expectedRevision, confirmed) {
        if (confirmed !== true || !canRestoreRecovery || recoveryDialog.scope !== preferenceSession.scope)
            return false
        if (!preferenceSession.restoreRecovery(name,expectedRevision,true)) {
            state.feedback = qsTr("Recovery failed. Reload before retrying.")
            return false
        }
        transfer.clear()
        if (!loadSession()) return false
        state.feedback = qsTr("Profile restored. Recovery copy retained.")
        return true
    }
    function reviewApplications() {
        if (!scopeManagement) return false
        registryDialog.open()
        return true
    }
    function resetDraft() { return acceptDraft(JSON.stringify(Profile.DEFAULT_PROFILE)) }
    function revertDraft() { return acceptDraft(state.baseline) }
    function importText(text) { return acceptDraft(text) }
    function exportText() { return draftText }
    signal discardCloseConfirmed()
    function confirmDiscardClose() { closeDialog.open() }
    Component.onCompleted: loadSession()
    Rectangle {
        anchors.fill: parent
        color: editor.colors.canvas
        radius: parseInt(designTokens.foundations.radius.xl)
    }
    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 16
        spacing: 12
        Label {
            text: qsTr("Window Studio")
            font.pixelSize: 24
            font.bold: true
            color: editor.colors.text
        }
        Label {
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            text: qsTr("Local profile editor · preview only until you save")
            color: editor.colors["text-soft"]
        }
        Flow {
            visible: editor.scopeManagement
            Layout.fillWidth: true
            spacing: 8
            Repeater {
                model: editor.scopeManagement ? preferenceSession.scopes : []
                Button {
                    required property string modelData
                    text: modelData === "global" ? qsTr("Global preview") : modelData
                    enabled: modelData !== preferenceSession.scope
                    onClicked: {
                        if (editor.dirty) {
                            scopeDialog.targetScope = modelData
                            scopeDialog.open()
                        } else editor.switchScope(modelData,false)
                    }
                }
            }
        }
        Label {
            visible: editor.scopeManagement
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            color: editor.colors["text-soft"]
            text: editor.scopeManagement ? qsTr("Editing: ") + preferenceSession.scope + qsTr(" · Source: ") + preferenceSession.source + qsTr(" · Preview only") : ""
        }
        ScrollView {
            Layout.fillWidth: true
            Layout.fillHeight: true
            contentWidth: availableWidth
            clip: true
            ColumnLayout {
                width: parent.width
                spacing: 12
                Rectangle {
                    Layout.fillWidth: true
                    Layout.preferredHeight: editor.compactPreview ? 144 : 184
                    radius: parseInt(editor.designTokens.foundations.radius[editor.draft.radius])
                    color: editor.colors.surface
                    border.color: editor.colors["outline-soft"]
                    ColumnLayout {
                        anchors.fill: parent
                        anchors.margins: 12
                        spacing: editor.compactPreview ? 4 : 10
                        RowLayout {
                            Layout.fillWidth: true
                            layoutDirection: Qt.LeftToRight
                            Label { text: qsTr("Sample window"); color: editor.colors.text; Layout.fillWidth: true }
                            Repeater {
                                model: [editor.nodes.crimson, editor.nodes.amber, editor.nodes.teal]
                                Rectangle {
                                    required property var modelData
                                    Layout.preferredWidth: parseInt(editor.designTokens.windowCommandNodes.faceDiameter)
                                    Layout.preferredHeight: width
                                    radius: width / 2
                                    color: modelData
                                    // Noninteractive preview, not a fake system button.
                                }
                            }
                        }
                        Rectangle {
                            visible: editor.draft.toolbar
                            Layout.fillWidth: true
                            Layout.preferredHeight: 26
                            radius: parseInt(editor.designTokens.foundations.radius.sm)
                            color: editor.colors["surface-tonal"]
                            Label { anchors.centerIn: parent; text: qsTr("Toolbar"); color: editor.colors.text }
                        }
                        Label {
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            text: qsTr("Application content · simulated preview")
                            color: editor.colors["text-soft"]
                            wrapMode: Text.WordWrap
                        }
                        Label { visible: editor.draft.statusBar; text: qsTr("Status bar"); color: editor.colors["text-soft"] }
                    }
                }
                Label {
                    visible: editor.styleFallback
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    color: editor.colors.warning
                    text: qsTr("This style currently previews the standard layout.")
                }
                Label { text: qsTr("Appearance"); color: editor.colors.text }
                ComboBox {
                    objectName: "studioAppearance"
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Appearance")
                    model: ["system","light","dark"]
                    currentIndex: model.indexOf(editor.draft.appearance)
                    onActivated: editor.editField("appearance",currentText)
                }
                Label { text: qsTr("Layout"); color: editor.colors.text }
                ComboBox {
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Layout")
                    model: ["standard","compact","unified","floating","immersive","studio"]
                    currentIndex: model.indexOf(editor.draft.style)
                    onActivated: editor.editField("style",currentText)
                }
                Label { text: qsTr("Corner radius"); color: editor.colors.text }
                ComboBox {
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Corner radius")
                    model: ["sm","md","lg","xl"]
                    currentIndex: model.indexOf(editor.draft.radius)
                    onActivated: editor.editField("radius",currentText)
                }
                CheckBox { text: qsTr("Compact density"); checked: editor.draft.density === "compact"; onClicked: editor.editField("density",checked?"compact":"comfortable") }
                CheckBox { text: qsTr("Show toolbar"); checked: editor.draft.toolbar; onClicked: editor.editField("toolbar",checked) }
                CheckBox { text: qsTr("Show status bar"); checked: editor.draft.statusBar; onClicked: editor.editField("statusBar",checked) }
                CheckBox { text: qsTr("Remember size"); checked: editor.draft.rememberSize; onClicked: editor.editField("rememberSize",checked) }
                Label { text: qsTr("Width (logical pixels)"); color: editor.colors.text }
                SpinBox { Layout.fillWidth: true; Accessible.name: qsTr("Window width"); from: 360; to: 8192; value: editor.draft.windowWidth; editable: true; onValueModified: editor.editField("windowWidth",value) }
                Label { text: qsTr("Height (logical pixels)"); color: editor.colors.text }
                SpinBox { Layout.fillWidth: true; Accessible.name: qsTr("Window height"); from: 240; to: 8192; value: editor.draft.windowHeight; editable: true; onValueModified: editor.editField("windowHeight",value) }
                CheckBox { text: qsTr("Request maximized startup (host permission required)"); checked: editor.draft.startupState === "maximized"; onClicked: editor.editField("startupState",checked?"maximized":"normal") }
                CheckBox { text: qsTr("Reduce motion"); checked: editor.draft.motion === "reduced"; onClicked: editor.editField("motion",checked?"reduced":"system") }
                Label { text: qsTr("Import or export profile JSON"); color: editor.colors.text }
                TextArea {
                    id: transfer
                    objectName: "studioTransfer"
                    Layout.fillWidth: true
                    Layout.preferredHeight: 100
                    Accessible.name: qsTr("Profile JSON")
                    wrapMode: TextEdit.Wrap
                    placeholderText: qsTr("Paste profile JSON here")
                }
                RowLayout {
                    Layout.fillWidth: true
                    Button { text: qsTr("Import draft"); onClicked: editor.importText(transfer.text) }
                    Button { text: qsTr("Export draft"); onClicked: transfer.text = editor.exportText() }
                }
            }
        }
        Label {
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            color: editor.colors["text-soft"]
            text: (editor.dirty ? qsTr("Unsaved changes") : qsTr("No unsaved changes")) + " · " + preferenceSession.status + (editor.feedback ? " · " + editor.feedback : "")
        }
        Flow {
            Layout.fillWidth: true
            spacing: 8
            Button {
                visible: editor.scopeManagement
                text: qsTr("Use global settings")
                enabled: editor.canUseGlobal && !editor.dirty
                onClicked: inheritDialog.open()
            }
            Button {
                visible: editor.scopeManagement
                text: qsTr("Recovery manager")
                enabled: editor.scopeManagement && preferenceSession.scope !== "global"
                onClicked: editor.reviewRecovery()
            }
            Button {
                visible: editor.scopeManagement
                text: qsTr("Application catalog")
                onClicked: editor.reviewApplications()
            }
            Button { text: qsTr("Factory defaults"); onClicked: editor.resetDraft() }
            Button { text: qsTr("Revert draft"); enabled: editor.dirty; onClicked: editor.revertDraft() }
            Button { text: qsTr("Reload"); onClicked: { if (editor.dirty) discardDialog.open(); else editor.reloadSaved(false) } }
            Button { objectName: "studioSave"; text: qsTr("Save profile"); enabled: editor.dirty && preferenceSession.ready; onClicked: editor.saveDraft() }
        }
    }
    Dialog {
        id: registryDialog
        objectName: "studioRegistryDialog"
        title: qsTr("Application catalog · preview")
        width: Math.min(editor.width - 24, 600)
        height: Math.min(editor.height - 24, 480)
        standardButtons: Dialog.Close
        modal: true
        ColumnLayout {
            anchors.fill: parent
            Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                text: qsTr("Local launcher observations only. No launcher proves installation integrity, framework adoption or permission to edit live profiles.")
            }
            ScrollView {
                Layout.fillWidth: true
                Layout.fillHeight: true
                contentWidth: availableWidth
                clip: true
                ColumnLayout {
                    width: parent.width
                    Repeater {
                        model: editor.scopeManagement ? preferenceSession.applicationCatalog : []
                        Rectangle {
                            required property var modelData
                            Layout.fillWidth: true
                            implicitHeight: detail.implicitHeight + 20
                            radius: parseInt(editor.designTokens.foundations.radius.sm)
                            color: editor.colors.surface
                            border.color: editor.colors["outline-soft"]
                            ColumnLayout {
                                id: detail
                                anchors.fill: parent
                                anchors.margins: 10
                                Label { text: modelData.name; color: editor.colors.text; font.bold: true }
                                Label {
                                    Layout.fillWidth: true
                                    wrapMode: Text.WordWrap
                                    color: editor.colors["text-soft"]
                                    text: modelData.observation + qsTr(" · Production not qualified") + (modelData.previewScope ? qsTr(" · Preview editable") : "")
                                }
                                Label {
                                    visible: modelData.launcherId !== ""
                                    Layout.fillWidth: true
                                    wrapMode: Text.WrapAnywhere
                                    color: editor.colors["text-soft"]
                                    text: modelData.launcherId
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Dialog {
        id: recoveryDialog
        objectName: "studioRecoveryDialog"
        property string scope: ""
        property var catalog: ({status:"not-loaded",entries:[],rejected:0})
        title: qsTr("Profile recovery · ") + scope
        width: Math.min(editor.width - 24, 560)
        modal: true
        standardButtons: Dialog.Close
        ColumnLayout {
            width: recoveryDialog.availableWidth
            Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                text: qsTr("Validated recovery copies for this scope. Restore creates a new override only when none exists. The recovery copy is retained.")
            }
            Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                text: recoveryDialog.catalog.status + " · " + recoveryDialog.catalog.entries.length + qsTr(" available · ") + recoveryDialog.catalog.rejected + qsTr(" rejected")
            }
            ComboBox {
                id: recoveryChoice
                objectName: "studioRecoveryChoice"
                Layout.fillWidth: true
                Accessible.name: qsTr("Recovery copy")
                model: recoveryDialog.catalog.entries
                textRole: "name"
                currentIndex: -1
            }
            TextArea {
                Layout.fillWidth: true
                Layout.preferredHeight: 150
                readOnly: true
                wrapMode: TextEdit.Wrap
                Accessible.name: qsTr("Validated recovery profile")
                text: recoveryChoice.currentIndex >= 0 && recoveryChoice.currentIndex < recoveryDialog.catalog.entries.length ? recoveryDialog.catalog.entries[recoveryChoice.currentIndex].text : ""
            }
            Button {
                text: qsTr("Restore selected profile…")
                enabled: editor.canRestoreRecovery && recoveryChoice.currentIndex >= 0 && recoveryChoice.currentIndex < recoveryDialog.catalog.entries.length
                onClicked: {
                    const r = recoveryDialog.catalog.entries[recoveryChoice.currentIndex]
                    restoreDialog.name = r.name
                    restoreDialog.revision = r.revision
                    restoreDialog.open()
                }
            }
        }
    }
    Dialog {
        id: restoreDialog
        property string name: ""
        property string revision: ""
        title: qsTr("Restore selected profile?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: {
            if (editor.restoreRetired(name,revision,true))
                recoveryDialog.close()
        }
        Label {
            width: 280
            wrapMode: Text.WordWrap
            text: qsTr("Create an independent application override from the reviewed recovery copy? Global settings and the recovery copy will remain unchanged.")
        }
    }
    Dialog {
        id: inheritDialog
        title: qsTr("Use global settings?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.useGlobal(true)
        Label {
            width: 280
            wrapMode: Text.WordWrap
            text: qsTr("Retire this saved application override into a private recovery file. The application will inherit global settings or framework defaults. This does not change the global profile.")
        }
    }
    Dialog {
        id: scopeDialog
        property string targetScope: ""
        title: qsTr("Discard draft and switch profile?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.switchScope(targetScope,true)
        Label { text: qsTr("The current unsaved draft will be replaced.") }
    }
    Dialog {
        id: closeDialog
        objectName: "studioCloseDialog"
        title: qsTr("Discard unsaved changes and close?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.discardCloseConfirmed()
        Label { text: qsTr("Unsaved changes will be lost.") }
    }
    Dialog {
        id: discardDialog
        title: qsTr("Discard unsaved changes?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.reloadSaved(true)
        Label { text: qsTr("Reload the saved profile and replace your draft?") }
    }
}
