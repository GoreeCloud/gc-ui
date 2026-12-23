import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import "ActionLens.js" as Lens

// Stable per-rule rows; no automatic execution or remote data.
ColumnLayout {
    id: root
    required property GoreeActionCoordinator coordinator
    required property string contextKey
    required property string contextKind
    required property var rules
    required property Item returnFocus
    property var engine: null
    property var projection: ({key:null,items:[]})
    function refreshProjection() {
        if (!engine) return
        const next = engine.snapshot()
        // Move focus before hiding a focused suggestion, outside dispatch.
        for (let i=0; i<rows.count; i++) {
            const row = rows.itemAt(i)
            if (row && row.actionControl.activeFocus && !next.items.some(a=>a.id===row.modelData.id)) {
                restoreFocus()
                break
            }
        }
        projection = next
    }
    function scheduleRefresh() { Qt.callLater(refreshProjection) }
    onContextKeyChanged: scheduleRefresh()
    onContextKindChanged: scheduleRefresh()
    Connections {
        target: root.coordinator
        function onRevisionChanged() { root.scheduleRefresh() }
    }
    Component.onCompleted: {
        engine = Lens.createActionLens(coordinator,()=>({key:root.contextKey,kind:root.contextKind}),rules)
        refreshProjection()
    }
    Component.onDestruction: if (engine) engine.dispose()
    signal rejected(string outcome)
    spacing: 8
    function activate(projection,id) {
        const result = engine ? engine.invoke(projection,id) : {status:"unavailable"}
        if (result.status !== "started") rejected(result.status)
        return result
    }
    function controlFor(id) {
        for (let i=0; i<rows.count; i++) {
            const row = rows.itemAt(i)
            if (row && row.modelData.id === id) return row.actionControl
        }
        return null
    }
    function restoreFocus() {
        if (returnFocus && returnFocus.visible && returnFocus.enabled) returnFocus.forceActiveFocus()
    }
    Rectangle {
        Layout.fillWidth: true
        Layout.preferredHeight: 1
        color: heading.palette.mid
    }
    Label {
        id: heading
        topPadding: 8
        text: qsTr("Suggested actions")
        font.bold: true
        Layout.fillWidth: true
        wrapMode: Text.Wrap
    }
    Label {
        Layout.fillWidth: true
        visible: root.projection.items.length === 0
        text: qsTr("No relevant actions right now.")
        wrapMode: Text.Wrap
    }
    Repeater {
        id: rows
        model: root.rules
        delegate: ColumnLayout {
            id: row
            required property var modelData
            readonly property var suggestion: root.projection.items.find(a=>a.id===modelData.id) ?? null
            visible: suggestion !== null
            Layout.fillWidth: true
            Layout.topMargin: 4
            spacing: 6
            readonly property alias actionControl: action
            Button {
                id: action
                objectName: "lens-" + row.modelData.id
                property var pressedProjection: null
                text: row.suggestion?.label ?? ""
                enabled: row.suggestion !== null
                Layout.fillWidth: true
                Layout.maximumWidth: implicitWidth
                Layout.alignment: Qt.AlignLeading
                implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
                leftPadding: 16
                rightPadding: 16
                Accessible.name: text
                Accessible.description: row.suggestion?.reason ?? ""
                background: Rectangle {
                    radius: 12
                    color: action.down || action.hovered ? action.palette.midlight : action.palette.button
                    border.width: action.visualFocus ? 2 : 1
                    border.color: action.visualFocus ? action.palette.highlight : action.palette.mid
                }
                contentItem: Text {
                    text: action.text
                    font: action.font
                    color: action.palette.buttonText
                    textFormat: Text.PlainText
                    wrapMode: Text.Wrap
                    verticalAlignment: Text.AlignVCenter
                }
                onPressed: pressedProjection = root.projection
                onCanceled: pressedProjection = null
                onClicked: {
                    const captured = pressedProjection ?? root.projection
                    pressedProjection = null
                    root.activate(captured,row.modelData.id)
                }
            }
            Label {
                Layout.fillWidth: true
                text: row.suggestion?.reason ?? ""
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
            }
        }
    }
}
