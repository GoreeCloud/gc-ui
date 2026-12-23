import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".."
import "../MembershipHistory.js" as History

ApplicationWindow {
    id: window
    width: 1100
    height: 780
    visible: true
    title: "Files · native workspace reference"
    property bool darkAppearance: false
    property bool rtl: false
    property int selection: 0
    readonly property var sampleIds: ["travel","recipes","reading"]
    property var membership: History.createMembershipHistory({ids: sampleIds})
    property var membershipState: membership.snapshot()
    readonly property bool hasSelection: selection >= 0 && selection < names.length
    readonly property bool isFavorite: hasSelection && membershipState.members.includes(sampleIds[selection])
    function toggleFavorite() {
        if (!hasSelection) return
        membershipState = membership.apply({ids:[sampleIds[selection]],member:!isFavorite,
            label:isFavorite?"Remove favorite":"Add favorite",expectedRevision:membershipState.revision}).snapshot
    }
    function undoFavorite() {
        membershipState = membership.undo(membershipState.revision).snapshot
    }
    function reconcileSelection() {
        if (hasSelection && !names[selection].toLowerCase().includes(filter.text.toLowerCase()))
            selection = -1
    }
    onClosing: membership.dispose()
    property var layoutStore: null
    property alias layoutPreferencesOpen: layoutDisclosure.expanded
    GoreeDisclosure {
        id: layoutDisclosure
        objectName: "layoutDisclosure"
        trigger: layoutToggle
        panel: layoutPreferences
    }
    function closeLayoutPreferences() { layoutDisclosure.dismiss() }
    function saveLayout() { continuum.save() }
    function layoutControl(index) { return continuum.controlAt(index) }
    function forgetLayout() { continuum.forget() }
    color: darkAppearance ? "#121212" : "#F7F7F7"
    palette.window: color
    palette.windowText: darkAppearance ? "#F4F4F4" : "#202020"
    palette.text: darkAppearance ? "#F4F4F4" : "#202020"
    palette.base: darkAppearance ? "#1C1C1C" : "#FFFFFF"
    palette.button: darkAppearance ? "#292929" : "#EEEEEE"
    palette.buttonText: darkAppearance ? "#F4F4F4" : "#202020"
    palette.mid: darkAppearance ? "#595959" : "#D2D2D2"
    palette.midlight: darkAppearance ? "#404040" : "#E1E1E1"
    palette.highlight: darkAppearance ? "#E0E0E0" : "#303030"
    palette.highlightedText: darkAppearance ? "#121212" : "#FFFFFF"
    readonly property var names: ["Travel notes.md","Recipe index.md","Reading list.md"]
    readonly property var contents: ["Friday — settle in.\nSaturday — explore the waterfront.\nSunday — return home.","Roasted vegetables\nHerb chicken\nFresh summer salad","Design principles\nSoftware architecture\nCreative thinking"]
    ButtonGroup { id: fileGroup }
    function fileAt(index) { return files.itemAt(index) }
    ScrollView {
        id: scroll
        objectName: "workspaceScroll"
        anchors.fill: parent
        anchors.margins: 20
        contentWidth: availableWidth
        Column {
            width: scroll.availableWidth
            spacing: 12
            RowLayout {
                width: parent.width
                spacing: 8
                layoutDirection: window.rtl ? Qt.RightToLeft : Qt.LeftToRight
                Label {
                    text: "Files"
                    font.pixelSize: 28
                    font.bold: true
                    wrapMode: Text.Wrap
                    Layout.fillWidth: true
                }
                Button {
                    id: layoutToggle
                    objectName: "layoutToggle"
                    text: window.layoutPreferencesOpen ? "Hide layout" : "Layout"
                    Accessible.name: window.layoutPreferencesOpen ? "Hide layout preferences" : "Layout preferences"
                    Accessible.description: (window.layoutPreferencesOpen ? "Expanded. " : "Collapsed. ") + continuum.statusText
                    Layout.maximumWidth: Math.max(44,parent.width*0.6)
                    implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
                    leftPadding: 16
                    rightPadding: 16
                    contentItem: Text {
                        text: layoutToggle.text
                        font: layoutToggle.font
                        color: layoutToggle.palette.buttonText
                        wrapMode: Text.Wrap
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                    }
                    background: Rectangle {
                        radius: 12
                        color: layoutToggle.down || layoutToggle.hovered ? layoutToggle.palette.midlight : "transparent"
                        border.width: layoutToggle.visualFocus ? 2 : 1
                        border.color: layoutToggle.visualFocus ? layoutToggle.palette.highlight : layoutToggle.palette.mid
                    }
                    onClicked: layoutDisclosure.toggle()
                }
            }
            Label {
                width: parent.width
                text: "Local samples · No file-service connection"
                wrapMode: Text.Wrap
            }
            Column {
                id: layoutPreferences
                objectName: "layoutPreferences"
                width: parent.width
                visible: window.layoutPreferencesOpen
                spacing: 8
                Keys.onPressed: event => layoutDisclosure.handleKey(event)
                GoreeContinuum {
                    id: continuum
                    objectName: "continuum"
                    width: parent.width
                    workspace: split
                    store: window.layoutStore
                    rightToLeft: window.rtl
                }
                Rectangle { width: parent.width; height: 1; color: window.palette.mid }
            }
            GoreeWorkspaceSplit {
                id: split
                objectName: "split"
                width: parent.width
                height: implicitHeight
                returnFocus: filter
                rightToLeft: window.rtl
                browseContent: ColumnLayout {
                    LayoutMirroring.enabled: window.rtl
                    LayoutMirroring.childrenInherit: true
                    width: parent.width
                    spacing: 8
                    Label {
                        text: "Browse"
                        font.bold: true
                        Layout.fillWidth: true
                    }
                    TextField {
                        id: filter
                        objectName: "filter"
                        placeholderText: "Filter files"
                        placeholderTextColor: window.palette.text
                        color: window.palette.text
                        Accessible.name: placeholderText
                        onTextChanged: window.reconcileSelection()
                        Layout.fillWidth: true
                        implicitHeight: 44
                        leftPadding: 16
                        rightPadding: 16
                        background: Rectangle {
                            radius: 12
                            color: window.palette.base
                            border.color: filter.activeFocus ? window.palette.highlight : window.palette.mid
                        }
                    }
                    Repeater {
                        id: files
                        model: window.names
                        delegate: Button {
                            id: fileRow
                            required property string modelData
                            required property int index
                            objectName: "file-"+index
                            Layout.fillWidth: true
                            implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
                            leftPadding: 16
                            rightPadding: 16
                            visible: modelData.toLowerCase().includes(filter.text.toLowerCase())
                            text: modelData
                            checkable: true
                            ButtonGroup.group: fileGroup
                            checked: window.selection===index
                            onClicked: window.selection=index
                            contentItem: Text {
                                text: fileRow.text
                                textFormat: Text.PlainText
                                font: fileRow.font
                                color: fileRow.palette.buttonText
                                wrapMode: Text.Wrap
                                verticalAlignment: Text.AlignVCenter
                            }
                            background: Rectangle {
                                color: fileRow.checked ? window.palette.midlight : "transparent"
                                border.width: fileRow.visualFocus ? 2 : 0
                                border.color: window.palette.highlight
                                radius: 12
                            }
                        }
                    }
                }
                detailContent: ColumnLayout {
                    LayoutMirroring.enabled: window.rtl
                    LayoutMirroring.childrenInherit: true
                    width: parent.width
                    spacing: 12
                    Label {
                        text: "Preview"
                        font.bold: true
                        Layout.fillWidth: true
                    }
                    Label {
                        objectName: "selectedName"
                        text: window.hasSelection ? window.names[window.selection] : "Select a sample file"
                        font.pixelSize: 22
                        font.bold: true
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        Layout.fillWidth: true
                    }
                    Label {
                        text: window.hasSelection ? "Markdown document · Local sample" : "No file selected."
                        wrapMode: Text.Wrap
                        Layout.fillWidth: true
                    }
                    Flow {
                        Layout.fillWidth: true
                        spacing: 8
                        layoutDirection: window.rtl ? Qt.RightToLeft : Qt.LeftToRight
                        component SampleAction: Button {
                            id: action
                            width: Math.min(parent.width,Math.max(44,implicitWidth))
                            implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
                            leftPadding: 16
                            rightPadding: 16
                            contentItem: Text {
                                text: action.text
                                font: action.font
                                textFormat: Text.PlainText
                                color: action.palette.buttonText
                                opacity: action.enabled ? 1 : 0.55
                                wrapMode: Text.Wrap
                                verticalAlignment: Text.AlignVCenter
                                horizontalAlignment: Text.AlignHCenter
                            }
                            background: Rectangle {
                                radius: 12
                                color: action.down || action.hovered ? action.palette.midlight : "transparent"
                                border.width: action.visualFocus ? 2 : 1
                                border.color: action.visualFocus ? action.palette.highlight : action.palette.mid
                            }
                        }
                        SampleAction {
                            objectName: "sampleFavorite"
                            text: window.isFavorite ? "Remove favorite" : "Add favorite"
                            enabled: window.hasSelection
                            onClicked: window.toggleFavorite()
                        }
                        SampleAction {
                            objectName: "sampleUndo"
                            text: "Undo"
                            enabled: window.membershipState.canUndo
                            onClicked: window.undoFavorite()
                        }
                    }
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.preferredHeight: 1
                        color: window.palette.mid
                    }
                    Label {
                        objectName: "previewText"
                        font.pixelSize: 16
                        lineHeight: 1.35
                        visible: window.hasSelection
                        text: window.hasSelection ? window.contents[window.selection] : ""
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        Layout.fillWidth: true
                    }
                    SampleInspector {
                        objectName: "inspector"
                        Layout.fillWidth: true
                        sample: window.hasSelection ? {name:window.names[window.selection],
                            kind:"Markdown document",body:window.contents[window.selection],
                            favorite:window.isFavorite} : null
                    }
                }
            }
        }
    }
}
