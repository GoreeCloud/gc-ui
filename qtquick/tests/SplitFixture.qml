import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".."

ApplicationWindow {
    id: window
    width: 1100
    height: 780
    visible: true
    title: "Files · native workspace reference"
    property bool darkAppearance: false
    property bool rtl: false
    property int selection: 0
    property var layoutStore: null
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
        anchors.fill: parent
        anchors.margins: 20
        contentWidth: availableWidth
        Column {
            width: scroll.availableWidth
            spacing: 12
            Label {
                width: parent.width
                text: "Files"
                font.pixelSize: 28
                font.bold: true
            }
            Label {
                width: parent.width
                text: "Local samples · No file-service connection"
                wrapMode: Text.Wrap
            }
            GoreeContinuum {
                id: continuum
                objectName: "continuum"
                width: parent.width
                workspace: split
                store: window.layoutStore
                rightToLeft: window.rtl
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
                        Layout.fillWidth: true
                        implicitHeight: 44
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
                        text: window.names[window.selection]
                        font.pixelSize: 22
                        font.bold: true
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        Layout.fillWidth: true
                    }
                    Label {
                        text: "Markdown document · Local sample"
                        wrapMode: Text.Wrap
                        Layout.fillWidth: true
                    }
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.preferredHeight: 1
                        color: window.palette.mid
                    }
                    Label {
                        objectName: "previewText"
                        text: window.contents[window.selection]
                        wrapMode: Text.Wrap
                        textFormat: Text.PlainText
                        Layout.fillWidth: true
                    }
                }
            }
        }
    }
}
