import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Basic as Basic
import QtQuick.Layouts
import "../profile.mjs" as Profile

Item {
    id: editor
    required property var designTokens
    required property QtObject preferenceSession
    property bool systemDark: false
    // Trusted host preference is a floor; the local preview toggle cannot lower it.
    property bool hostHighContrast: false
    readonly property bool increasedContrast: hostHighContrast || state.localContrast
    readonly property color controlOutline: increasedContrast ? uiColors.text : uiColors.outline
    readonly property color focusOutline: increasedContrast ? uiColors.text : uiColors["focus-ring"]
    property bool scopeManagement: false
    readonly property var draft: state.draft
    readonly property bool dirty: JSON.stringify(state.draft) !== state.baseline
    readonly property string feedback: state.feedback
    readonly property string draftText: JSON.stringify(state.draft)
    readonly property string scheme: state.draft.appearance === "system" ? (systemDark ? "dark" : "light") : state.draft.appearance
    readonly property var colors: designTokens.semantic[scheme]
    // Studio controls follow the host theme; draft appearance affects only the sample.
    readonly property var uiColors: designTokens.semantic[systemDark ? "dark" : "light"]
    readonly property var uiAccent: designTokens.accents.neutral[systemDark ? "dark" : "light"]
    readonly property int controlSize: parseInt(designTokens.foundations.size.control)
    readonly property int controlRadius: parseInt(designTokens.foundations.radius.sm)
    readonly property int sectionRadius: parseInt(designTokens.foundations.radius.md)
    readonly property bool shortWorkspace: height < 480
    readonly property bool previewExpanded: !shortWorkspace || state.compactPreviewOpen
    function scopeLabel(id) {
        switch (id) {
        case "global": return qsTr("Global defaults")
        case "preview-files": return qsTr("Files — preview")
        case "preview-gallery": return qsTr("Gallery — preview")
        case "window-studio-preview": return qsTr("Window Studio — preview")
        default: return id
        }
    }
    readonly property bool splitWorkspace: width >= parseInt(designTokens.foundations.breakpoint.medium)
    readonly property int space: parseInt(designTokens.foundations.space["2"])
    readonly property var nodes: designTokens.windowCommandNodes.colors[scheme]
    readonly property bool compactPreview: draft.style === "compact" || draft.density === "compact"
    readonly property bool styleFallback: ["standard", "compact", "unified"].indexOf(draft.style) < 0
    implicitWidth: 860
    implicitHeight: 720
    QtObject {
        id: state
        property var draft: Profile.DEFAULT_PROFILE
        property string baseline: JSON.stringify(Profile.DEFAULT_PROFILE)
        property string feedback: ""
        property bool compactPreviewOpen: false
        property bool localContrast: false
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
    function revealFocusedControl(control) {
        // Only scroll controls within the editor settings area, never dialog or footer controls.
        const viewport = settingsScroll.contentItem
        if (!viewport || !viewport.contentItem || viewport.height <= 0)
            return
        let parentItem = control
        while (parentItem && parentItem !== viewport.contentItem)
            parentItem = parentItem.parent
        if (!parentItem)
            return
        const point = control.mapToItem(viewport.contentItem, 0, 0)
        const top = point.y - space
        const bottom = point.y + control.height + space
        let target = viewport.contentY
        if (top < target || control.height + 2 * space > viewport.height)
            target = top
        else if (bottom > target + viewport.height)
            target = bottom - viewport.height
        const lower = viewport.originY
        const upper = lower + Math.max(0, viewport.contentHeight - viewport.height)
        viewport.contentY = Math.min(upper, Math.max(lower, target))
    }
    Component.onCompleted: loadSession()
    // Basic controls retain Qt's keyboard, pointer, focus and accessibility semantics.
    // Background customization is explicit and uses only canonical neutral tokens.
    component StudioButton: Basic.Button {
        font.pixelSize: 14
        id: button
        onActiveFocusChanged: if (activeFocus) editor.revealFocusedControl(button)
        property bool primary: false
        implicitHeight: Math.max(editor.controlSize, implicitContentHeight + topPadding + bottomPadding)
        leftPadding: 16
        rightPadding: 16
        palette.buttonText: !enabled ? editor.uiColors["text-soft"] : primary ? editor.uiAccent["on-brand"] : editor.uiColors.text
        palette.text: !enabled ? editor.uiColors["text-soft"] : primary ? editor.uiAccent["on-brand"] : editor.uiColors.text
        background: Rectangle {
            implicitWidth: 88
            implicitHeight: editor.controlSize
            radius: editor.controlRadius
            color: button.primary && button.enabled ? editor.uiAccent.brand : !button.enabled || button.down ? editor.uiColors["surface-tonal"] : editor.uiColors.surface
            border.width: button.visualFocus ? 3 : editor.increasedContrast ? 2 : 1
            border.color: button.visualFocus ? (button.primary && button.enabled ? editor.uiAccent["on-brand"] : editor.focusOutline) : editor.controlOutline
            opacity: button.enabled || editor.increasedContrast ? 1 : 0.48
        }
    }
    component StudioCombo: Basic.ComboBox {
        font.pixelSize: 14
        id: combo
        onActiveFocusChanged: if (activeFocus) editor.revealFocusedControl(combo)
        implicitHeight: editor.controlSize
        palette.buttonText: editor.uiColors.text
        palette.text: editor.uiColors.text
        palette.base: editor.uiColors.surface
        palette.highlight: editor.uiAccent.brand
        palette.highlightedText: editor.uiAccent["on-brand"]
        background: Rectangle {
            radius: editor.controlRadius
            color: combo.down ? editor.uiColors["surface-tonal"] : editor.uiColors.surface
            border.width: combo.visualFocus ? 3 : editor.increasedContrast ? 2 : 1
            border.color: combo.visualFocus ? editor.focusOutline : editor.controlOutline
        }
    }
    component StudioCheck: Basic.CheckBox {
        font.pixelSize: 14
        id: check
        onActiveFocusChanged: if (activeFocus) editor.revealFocusedControl(check)
        implicitHeight: Math.max(editor.controlSize, implicitContentHeight + topPadding + bottomPadding)
        Layout.fillWidth: true
        palette.text: editor.uiColors.text
        indicator: Rectangle {
            x: check.leftPadding
            y: (check.height - height) / 2
            width: 24
            height: 24
            radius: editor.controlRadius
            color: check.checked ? editor.uiAccent.brand : editor.uiColors.surface
            border.width: check.visualFocus ? 3 : editor.increasedContrast ? 2 : 1
            border.color: check.visualFocus ? (check.checked ? editor.uiAccent["on-brand"] : editor.focusOutline) : editor.controlOutline
            Text {
                anchors.centerIn: parent
                text: check.checked ? "✓" : ""
                color: editor.uiAccent["on-brand"]
                font.pixelSize: 16
                font.bold: true
            }
        }
        contentItem: Text {
            text: check.text
            color: editor.uiColors.text
            font: check.font
            leftPadding: check.indicator.width + editor.space
            verticalAlignment: Text.AlignVCenter
            wrapMode: Text.WordWrap
        }
    }
    component StudioSpin: Basic.SpinBox {
        font.pixelSize: 14
        id: spin
        onActiveFocusChanged: if (activeFocus) editor.revealFocusedControl(spin)
        implicitHeight: editor.controlSize
        palette.text: editor.uiColors.text
        palette.buttonText: editor.uiColors.text
        palette.base: editor.uiColors.surface
        background: Rectangle {
            radius: editor.controlRadius
            color: editor.uiColors.surface
            border.width: spin.activeFocus ? 3 : editor.increasedContrast ? 2 : 1
            border.color: spin.activeFocus ? editor.focusOutline : editor.controlOutline
        }
        up.indicator: Rectangle {
            x: spin.mirrored ? 0 : spin.width - width
            width: editor.controlSize
            height: spin.height
            radius: editor.controlRadius
            color: spin.up.pressed ? editor.uiColors["surface-tonal"] : editor.uiColors.surface
            border.color: editor.uiColors["outline-soft"]
            Text { anchors.centerIn: parent; text: "+"; color: editor.uiColors.text; font.pixelSize: 20 }
        }
        down.indicator: Rectangle {
            x: spin.mirrored ? spin.width - width : 0
            width: editor.controlSize
            height: spin.height
            radius: editor.controlRadius
            color: spin.down.pressed ? editor.uiColors["surface-tonal"] : editor.uiColors.surface
            border.color: editor.uiColors["outline-soft"]
            Text { anchors.centerIn: parent; text: "−"; color: editor.uiColors.text; font.pixelSize: 20 }
        }
    }
    component StudioTextArea: Basic.TextArea {
        font.pixelSize: 14
        id: field
        onActiveFocusChanged: if (activeFocus) editor.revealFocusedControl(field)
        padding: editor.space + 4
        color: editor.uiColors.text
        placeholderTextColor: editor.uiColors["text-soft"]
        selectionColor: editor.uiAccent.brand
        selectedTextColor: editor.uiAccent["on-brand"]
        background: Rectangle {
            radius: editor.controlRadius
            color: editor.uiColors.surface
            border.width: field.activeFocus ? 3 : editor.increasedContrast ? 2 : 1
            border.color: field.activeFocus ? editor.focusOutline : editor.controlOutline
        }
    }
    component SectionHeading: Label {
        Layout.fillWidth: true
        font.pixelSize: 18
        font.bold: true
        color: editor.uiColors.text
        topPadding: editor.space
    }
    component StudioDialog: Basic.Dialog {
        palette.window: editor.uiColors.surface
        palette.windowText: editor.uiColors.text
        palette.text: editor.uiColors.text
        palette.buttonText: editor.uiColors.text
        palette.button: editor.uiColors["surface-tonal"]
        palette.base: editor.uiColors.surface
        background: Rectangle {
            radius: editor.sectionRadius
            color: editor.uiColors.surface
            border.width: editor.increasedContrast ? 2 : 1
            border.color: editor.controlOutline
        }
    }
    Rectangle {
        anchors.fill: parent
        color: editor.uiColors.canvas
        radius: parseInt(designTokens.foundations.radius.xl)
    }
    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 16
        spacing: 12
        RowLayout {
            Layout.fillWidth: true
            spacing: editor.space
            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2
                Label {
                    text: qsTr("Window Studio")
                    font.pixelSize: 24
                    font.bold: true
                    color: editor.uiColors.text
                }
                Label {
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    visible: !editor.shortWorkspace
                    text: qsTr("Local developer preview")
                    color: editor.uiColors["text-soft"]
                }
            }
            StudioButton {
                objectName: "studioPreviewToggle"
                visible: editor.shortWorkspace
                text: editor.previewExpanded ? qsTr("Hide preview") : qsTr("Preview")
                Accessible.name: editor.previewExpanded ? qsTr("Hide window preview") : qsTr("Show window preview")
                onClicked: state.compactPreviewOpen = !state.compactPreviewOpen
            }
            Label {
                text: editor.dirty ? qsTr("Unsaved") : qsTr("Saved")
                color: editor.dirty ? editor.uiColors.warning : editor.uiColors.positive
                font.bold: true
            }
        }
        StudioCombo {
            id: scopeChoice
            objectName: "studioScopeChoice"
            visible: editor.scopeManagement
            Layout.fillWidth: true
            Accessible.name: qsTr("Profile scope")
            model: editor.scopeManagement ? preferenceSession.scopes : []
            displayText: editor.scopeManagement ? editor.scopeLabel(preferenceSession.scope) : ""
            currentIndex: editor.scopeManagement ? model.indexOf(preferenceSession.scope) : -1
            // Restore selection immediately while the active scope stays unchanged.
            onActivated: function(index) {
                const target = model[index]
                currentIndex = Qt.binding(function() { return editor.scopeManagement ? scopeChoice.model.indexOf(preferenceSession.scope) : -1 })
                if (target === preferenceSession.scope)
                    return
                if (editor.dirty) {
                    scopeDialog.targetScope = target
                    scopeDialog.open()
                } else editor.switchScope(target,false)
            }
        }
        Label {
            visible: editor.scopeManagement
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            color: editor.uiColors["text-soft"]
            text: editor.scopeManagement ? qsTr("Source: ") + preferenceSession.source + qsTr(" · Preview only") : ""
        }
        ScrollView {
            id: settingsScroll
            objectName: "studioSettingsScroll"
            Layout.fillWidth: true
            Layout.fillHeight: true
            contentWidth: availableWidth
            clip: true
            GridLayout {
                objectName: "studioWorkspace"
                width: parent.width
                columns: editor.splitWorkspace ? 2 : 1
                columnSpacing: 24
                rowSpacing: 16
                ColumnLayout {
                    objectName: "studioPreviewPane"
                    visible: editor.previewExpanded
                    Layout.fillWidth: true
                    Layout.preferredWidth: editor.splitWorkspace ? 340 : -1
                    Layout.alignment: Qt.AlignTop
                    SectionHeading { visible: editor.previewExpanded; text: qsTr("Window preview") }
                Rectangle {
                    visible: editor.previewExpanded
                    Layout.fillWidth: true
                    objectName: "studioSample"
                    Layout.preferredHeight: editor.compactPreview ? 160 : 208
                    radius: parseInt(editor.designTokens.foundations.radius[editor.draft.radius])
                    color: editor.colors.surface
                    border.color: editor.colors["outline-soft"]
                    ColumnLayout {
                        anchors.fill: parent
                        anchors.margins: 12
                        spacing: editor.compactPreview ? 4 : 10
                        Rectangle {
                            objectName: "studioSampleHeader"
                            Layout.fillWidth: true
                            Layout.preferredHeight: sampleHeaderLayout.implicitHeight
                            color: editor.draft.style === "unified" ? editor.colors["surface-tonal"] : "transparent"
                            radius: editor.draft.style === "unified" ? editor.controlRadius : 0
                            ColumnLayout {
                                id: sampleHeaderLayout
                                anchors.fill: parent
                                spacing: editor.draft.style === "unified" ? 4 : (editor.compactPreview ? 4 : 10)
                                RowLayout {
                                    Layout.fillWidth: true
                                    layoutDirection: Qt.LeftToRight
                                    LayoutMirroring.enabled: false
                                    LayoutMirroring.childrenInherit: true
                                    Label { text: qsTr("Sample window"); color: editor.colors.text; Layout.fillWidth: true }
                                    RowLayout {
                                        objectName: "studioSampleCommandGroup"
                                        spacing: 0
                                        layoutDirection: Qt.LeftToRight
                                        LayoutMirroring.enabled: false
                                        LayoutMirroring.childrenInherit: true
                                        Repeater {
                                            model: [editor.nodes.crimson, editor.nodes.amber, editor.nodes.teal]
                                            Item {
                                                required property var modelData
                                                objectName: "studioSampleCommandTarget" + index
                                                required property int index
                                                Layout.preferredWidth: parseInt(editor.designTokens.windowCommandNodes.hitTarget)
                                                Layout.preferredHeight: Layout.preferredWidth
                                                Rectangle {
                                                    objectName: "studioSampleCommandFace" + parent.index
                                                    anchors.centerIn: parent
                                                    width: parseInt(editor.designTokens.windowCommandNodes.faceDiameter)
                                                    height: width
                                                    radius: width / 2
                                                    color: parent.modelData
                                                }
                                                // Geometry-only sample: never expose fake OS actions.
                                            }
                                        }
                                    }
                                }
                                Rectangle {
                                    visible: editor.draft.toolbar
                                    Layout.fillWidth: true
                                    Layout.preferredHeight: 26
                                    radius: parseInt(editor.designTokens.foundations.radius.sm)
                                    color: editor.draft.style === "unified" ? "transparent" : editor.colors["surface-tonal"]
                                    Label { anchors.centerIn: parent; text: qsTr("Toolbar"); color: editor.colors.text }
                                }
                            }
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
                    visible: editor.previewExpanded && editor.styleFallback
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    color: editor.uiColors.warning
                    text: qsTr("This style currently previews the standard layout.")
                }
                Label {
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                    visible: editor.previewExpanded
                    text: qsTr("Preview only · no changes until saved")
                    color: editor.uiColors["text-soft"]
                }
                }
                ColumnLayout {
                    objectName: "studioSettingsPane"
                    Layout.fillWidth: true
                    Layout.preferredWidth: editor.splitWorkspace ? 420 : -1
                    Layout.alignment: Qt.AlignTop
                    spacing: 12
                SectionHeading { text: qsTr("Appearance & layout") }
                StudioCheck {
                    objectName: "studioContrast"
                    text: editor.hostHighContrast ? qsTr("Stronger contrast (host preference)") : qsTr("Stronger editor contrast")
                    checked: editor.increasedContrast
                    enabled: !editor.hostHighContrast
                    onClicked: state.localContrast = checked
                    Accessible.description: qsTr("Changes editor controls only. Not saved in the application profile.")
                }
                Label { text: qsTr("Appearance"); color: editor.uiColors.text }
                StudioCombo {
                    objectName: "studioAppearance"
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Appearance")
                    model: ["system","light","dark"]
                    currentIndex: model.indexOf(editor.draft.appearance)
                    onActivated: editor.editField("appearance",currentText)
                }
                Label { text: qsTr("Layout"); color: editor.uiColors.text }
                StudioCombo {
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Layout")
                    model: ["standard","compact","unified","floating","immersive","studio"]
                    currentIndex: model.indexOf(editor.draft.style)
                    onActivated: editor.editField("style",currentText)
                }
                Label { text: qsTr("Corner radius"); color: editor.uiColors.text }
                StudioCombo {
                    Layout.fillWidth: true
                    Accessible.name: qsTr("Corner radius")
                    model: ["sm","md","lg","xl"]
                    currentIndex: model.indexOf(editor.draft.radius)
                    onActivated: editor.editField("radius",currentText)
                }
                StudioCheck { text: qsTr("Compact density"); checked: editor.draft.density === "compact"; onClicked: editor.editField("density",checked?"compact":"comfortable") }
                StudioCheck { objectName: "studioToolbarCheck"; text: qsTr("Show toolbar"); checked: editor.draft.toolbar; onClicked: editor.editField("toolbar",checked) }
                StudioCheck { text: qsTr("Show status bar"); checked: editor.draft.statusBar; onClicked: editor.editField("statusBar",checked) }
                SectionHeading { text: qsTr("Startup & behavior") }
                StudioCheck { text: qsTr("Remember size"); checked: editor.draft.rememberSize; onClicked: editor.editField("rememberSize",checked) }
                Label { text: qsTr("Width (logical pixels)"); color: editor.uiColors.text }
                StudioSpin { Layout.fillWidth: true; Accessible.name: qsTr("Window width"); from: 360; to: 8192; value: editor.draft.windowWidth; editable: true; onValueModified: editor.editField("windowWidth",value) }
                Label { text: qsTr("Height (logical pixels)"); color: editor.uiColors.text }
                StudioSpin { Layout.fillWidth: true; Accessible.name: qsTr("Window height"); from: 240; to: 8192; value: editor.draft.windowHeight; editable: true; onValueModified: editor.editField("windowHeight",value) }
                StudioCheck { text: qsTr("Request maximized startup (host permission required)"); checked: editor.draft.startupState === "maximized"; onClicked: editor.editField("startupState",checked?"maximized":"normal") }
                StudioCheck { text: qsTr("Reduce motion"); checked: editor.draft.motion === "reduced"; onClicked: editor.editField("motion",checked?"reduced":"system") }
                SectionHeading { text: qsTr("Profile transfer") }
                Label { text: qsTr("Import or export profile JSON"); color: editor.uiColors.text }
                StudioTextArea {
                    id: transfer
                    objectName: "studioTransfer"
                    Layout.fillWidth: true
                    Layout.preferredHeight: 100
                    Accessible.name: qsTr("Profile JSON")
                    wrapMode: TextEdit.Wrap
                    placeholderText: qsTr("Paste profile JSON here")
                }
                Flow {
                    Layout.fillWidth: true
                    spacing: editor.space
                    StudioButton { text: qsTr("Import draft"); onClicked: editor.importText(transfer.text) }
                    StudioButton { text: qsTr("Export draft"); onClicked: transfer.text = editor.exportText() }
                }
                SectionHeading { text: qsTr("Manage profiles") }
                Flow {
                    Layout.fillWidth: true
                    spacing: editor.space
                    StudioButton {
                        visible: editor.scopeManagement
                        text: qsTr("Use global settings")
                        enabled: editor.canUseGlobal && !editor.dirty
                        onClicked: inheritDialog.open()
                    }
                    StudioButton {
                        visible: editor.scopeManagement
                        text: qsTr("Recovery manager")
                        enabled: editor.scopeManagement && preferenceSession.scope !== "global"
                        onClicked: editor.reviewRecovery()
                    }
                    StudioButton {
                        visible: editor.scopeManagement
                        text: qsTr("Application catalog")
                        onClicked: editor.reviewApplications()
                    }
                    StudioButton { text: qsTr("Factory defaults"); onClicked: editor.resetDraft() }
                }
                }
            }
        }
        Label {
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            color: editor.uiColors["text-soft"]
            text: (editor.dirty ? qsTr("Unsaved changes") : qsTr("No unsaved changes")) + " · " + preferenceSession.status + (editor.feedback ? " · " + editor.feedback : "")
        }
        Flow {
            objectName: "studioActionBar"
            Layout.fillWidth: true
            spacing: editor.space
            StudioButton { text: qsTr("Revert draft"); enabled: editor.dirty; onClicked: editor.revertDraft() }
            StudioButton { text: qsTr("Reload"); onClicked: { if (editor.dirty) discardDialog.open(); else editor.reloadSaved(false) } }
            StudioButton { objectName: "studioSave"; primary: true; text: qsTr("Save profile"); enabled: editor.dirty && preferenceSession.ready; onClicked: editor.saveDraft() }
        }
    }
    StudioDialog {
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
                            color: editor.uiColors.surface
                            border.color: editor.uiColors["outline-soft"]
                            ColumnLayout {
                                id: detail
                                anchors.fill: parent
                                anchors.margins: 10
                                Label { text: modelData.name; color: editor.uiColors.text; font.bold: true }
                                Label {
                                    Layout.fillWidth: true
                                    wrapMode: Text.WordWrap
                                    color: editor.uiColors["text-soft"]
                                    text: modelData.observation + qsTr(" · Production not qualified") + (modelData.previewScope ? qsTr(" · Preview editable") : "")
                                }
                                Label {
                                    visible: modelData.launcherId !== ""
                                    Layout.fillWidth: true
                                    wrapMode: Text.WrapAnywhere
                                    color: editor.uiColors["text-soft"]
                                    text: modelData.launcherId
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    StudioDialog {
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
            StudioCombo {
                id: recoveryChoice
                objectName: "studioRecoveryChoice"
                Layout.fillWidth: true
                Accessible.name: qsTr("Recovery copy")
                model: recoveryDialog.catalog.entries
                textRole: "name"
                currentIndex: -1
            }
            StudioTextArea {
                Layout.fillWidth: true
                Layout.preferredHeight: 150
                readOnly: true
                wrapMode: TextEdit.Wrap
                Accessible.name: qsTr("Validated recovery profile")
                text: recoveryChoice.currentIndex >= 0 && recoveryChoice.currentIndex < recoveryDialog.catalog.entries.length ? recoveryDialog.catalog.entries[recoveryChoice.currentIndex].text : ""
            }
            StudioButton {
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
    StudioDialog {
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
    StudioDialog {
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
    StudioDialog {
        id: scopeDialog
        objectName: "studioScopeDialog"
        property string targetScope: ""
        title: qsTr("Discard draft and switch profile?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.switchScope(targetScope,true)
        Label { text: qsTr("The current unsaved draft will be replaced.") }
    }
    StudioDialog {
        id: closeDialog
        objectName: "studioCloseDialog"
        title: qsTr("Discard unsaved changes and close?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.discardCloseConfirmed()
        Label { text: qsTr("Unsaved changes will be lost.") }
    }
    StudioDialog {
        id: discardDialog
        title: qsTr("Discard unsaved changes?")
        standardButtons: Dialog.Ok | Dialog.Cancel
        modal: true
        onAccepted: editor.reloadSaved(true)
        Label { text: qsTr("Reload the saved profile and replace your draft?") }
    }
}
