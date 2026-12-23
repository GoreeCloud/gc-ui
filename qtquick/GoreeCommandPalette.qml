import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// Source preview. One palette session owns at most one pending request.
Dialog {
    id: root
    required property GoreeActionCoordinator coordinator
    property Item returnFocus: null
    property string pendingId: ""
    property double pendingToken: 0
    property bool dispatching: false
    readonly property var results: coordinator.discover("palette", search.text)
    property int currentIndex: -1
    property string feedback: ""
    modal: true
    focus: true
    closePolicy: Popup.CloseOnEscape
    padding: 16
    title: qsTr("Commands")
    header: Label {
        text: root.title
        textFormat: Text.PlainText
        font.bold: true
        padding: 16
        bottomPadding: 0
        color: root.palette.text
        Accessible.name: text
    }
    background: Rectangle {
        radius: 18
        color: root.palette.base
        border.color: root.palette.mid
    }
    function move(step) {
        if (!results.length || pendingId) return
        let index = currentIndex < 0 && step < 0 ? 0 : currentIndex
        for (let i=0; i<results.length; i++) {
            index = (index + step + results.length) % results.length
            if (results[index].state === "enabled") {
                currentIndex = index
                list.positionViewAtIndex(index, ListView.Contain)
                return
            }
        }
        currentIndex = -1
    }
    function resetSelection() {
        currentIndex = -1
        move(1)
    }
    function activate(id) {
        if (!opened || pendingId || coordinator.state(id,"palette") !== "enabled") return
        pendingId = id
        pendingToken = 0
        dispatching = true
        feedback = qsTr("Working…")
        const result = coordinator.invoke(id,"palette")
        dispatching = false
        if (pendingId === id) {
            if (result.status === "started") pendingToken = result.token
            else {
                pendingId = ""
                feedback = qsTr("Action unavailable.")
            }
        }
    }
    onOpened: {
        search.text = ""
        feedback = ""
        resetSelection()
        search.forceActiveFocus()
    }
    onAboutToHide: {
        const id = pendingId, token = pendingToken
        pendingId = ""
        pendingToken = 0
        if (id && token) coordinator.cancel(id,token)
    }
    onClosed: {
        if (returnFocus && returnFocus.visible && returnFocus.enabled)
            returnFocus.forceActiveFocus()
    }
    onResultsChanged: resetSelection()
    Connections {
        target: root.coordinator
        function onSettled(actionId, outcome, requestToken) {
            if (root.pendingId !== actionId || !(root.pendingToken === requestToken ||
                    (root.dispatching && root.pendingToken === 0))) return
            root.pendingId = ""
            root.pendingToken = 0
            if (!root.opened) return
            if (outcome === "completed") root.close()
            else {
                root.feedback = outcome === "cancelled" ? qsTr("Action cancelled.") : qsTr("Action could not be completed.")
                root.resetSelection()
                search.forceActiveFocus()
            }
        }
    }
    contentItem: ColumnLayout {
        spacing: 8
        TextField {
            id: search
            objectName: "commandSearch"
            Layout.fillWidth: true
            placeholderText: qsTr("Find an action")
            placeholderTextColor: root.palette.text
            color: root.palette.text
            implicitHeight: Math.max(44, contentHeight + topPadding + bottomPadding)
            Accessible.name: placeholderText
            maximumLength: 256
            selectByMouse: true
            background: Rectangle {
                radius: 12
                color: root.palette.base
                border.width: search.activeFocus ? 2 : 1
                border.color: search.activeFocus ? root.palette.highlight : root.palette.mid
            }
            Keys.onDownPressed: event => { root.move(1); event.accepted = true }
            Keys.onUpPressed: event => { root.move(-1); event.accepted = true }
            Keys.onReturnPressed: event => {
                if (!search.inputMethodComposing && event.modifiers === Qt.NoModifier && root.currentIndex >= 0)
                    root.activate(root.results[root.currentIndex].id)
                event.accepted = !search.inputMethodComposing
            }
        }
        Label {
            Layout.fillWidth: true
            visible: root.results.length === 0
            text: qsTr("No matching commands.")
            wrapMode: Text.Wrap
        }
        ListView {
            id: list
            objectName: "commandResults"
            Layout.fillWidth: true
            Layout.fillHeight: true
            clip: true
            spacing: 4
            model: root.results
            currentIndex: root.currentIndex
            ScrollBar.vertical: ScrollBar {}
            delegate: Button {
                id: command
                required property var modelData
                required property int index
                objectName: "command-" + modelData.id
                width: list.width
                implicitHeight: Math.max(44, contentItem.implicitHeight + topPadding + bottomPadding)
                leftPadding: 16
                rightPadding: 16
                enabled: modelData.state === "enabled" && !root.pendingId
                text: modelData.label + (modelData.state === "enabled" ? "" : " · " + ({
                    busy: qsTr("Working"), disabled: qsTr("Disabled"), planned: qsTr("Planned"),
                    unavailable: qsTr("Unavailable"), "in-development": qsTr("In development")
                })[modelData.state])
                Accessible.name: text
                background: Rectangle {
                    radius: 12
                    color: command.hovered || command.index === root.currentIndex ? root.palette.midlight : root.palette.base
                    border.width: command.visualFocus || command.index === root.currentIndex ? 2 : 0
                    border.color: root.palette.highlight
                }
                contentItem: Text {
                    text: command.text
                    font: command.font
                    color: root.palette.text
                    opacity: command.modelData.state === "enabled" || command.modelData.state === "busy" ? 1 : 0.6
                    textFormat: Text.PlainText
                    wrapMode: Text.Wrap
                    verticalAlignment: Text.AlignVCenter
                }
                onClicked: root.activate(modelData.id)
            }
        }
        Label {
            id: status
            objectName: "commandFeedback"
            Layout.fillWidth: true
            visible: text.length > 0
            text: root.feedback
            wrapMode: Text.Wrap
            textFormat: Text.PlainText
            Accessible.name: text
            onTextChanged: if (root.opened && status.text) status.Accessible.announce(status.text, Accessible.Polite)
        }
        Button {
            Layout.alignment: Qt.AlignRight
            text: qsTr("Close")
            implicitHeight: 44
            leftPadding: 16
            rightPadding: 16
            onClicked: root.close()
            background: Rectangle {
                radius: 12
                color: root.palette.button
                border.color: root.palette.mid
            }
        }
    }
}
