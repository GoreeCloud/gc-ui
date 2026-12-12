import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".."

ApplicationWindow {
    id: window
    width: 680
    height: 540
    visible: true
    title: "Action workspace · native reference"
    // Reference-only neutral palette, copied from src/tokens.css.
    property bool darkAppearance: false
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
    property bool hideReopen: false
    property bool selected: false
    property bool reviewed: false
    property int executions: 0
    property double token: 0
    property int cancellations: 0
    property bool hold: false
    property bool failDispatch: false
    property string feedback: "Select the sample document."
    property string lastOutcome: ""
    GoreeActionCoordinator {
        id: actionCoordinator
        objectName: "coordinator"
        definitions: [
            {id:"review.mark",label:"Mark reviewed",keywords:"approve complete résumé",surfaces:["toolbar","menu","shortcut","palette"]},
            {id:"review.sync",label:"Sync review state",keywords:"devices cloud",surfaces:["toolbar","palette"]},
            {id:"review.reopen",label:"Return to review",keywords:"reopen",surfaces:["toolbar","menu","palette"]}
        ]
        availability: function(id) {
            if (id === "review.sync") return "planned"
            if (id === "review.mark") return window.selected && !window.reviewed ? "enabled" : "disabled"
            return window.hideReopen ? "hidden" : window.selected && window.reviewed ? "enabled" : "disabled"
        }
        dispatch: function(id, requestToken) {
            window.executions++
            window.token = requestToken
            if (window.failDispatch) throw Error("Private host error")
            if (!window.hold) {
                window.reviewed = id === "review.mark"
                actionCoordinator.finish(id, requestToken, "completed")
            }
        }
        cancelDispatch: function(id, requestToken) {
            window.cancellations++
            window.feedback = "Cancellation requested; awaiting settlement."
        }
        onSettled: function(id, outcome) {
            window.lastOutcome = outcome
            window.feedback = outcome === "completed" ? "Local review state updated."
                : outcome === "cancelled" ? "Action cancelled." : "Action failed. Try again."
            feedbackLabel.Accessible.announce(window.feedback, Accessible.Polite)
        }
    }
    onSelectedChanged: {
        actionCoordinator.refresh()
        feedback = selected ? "Selection ready." : "Select the sample document."
    }
    onReviewedChanged: actionCoordinator.refresh()
    onHideReopenChanged: actionCoordinator.refresh()
    function request(surface) { return actionCoordinator.invoke("review.mark", surface) }
    function cancelCurrent() { return actionCoordinator.cancel("review.mark", token) }
    function completeCurrent(outcome) {
        if (outcome === "completed") reviewed = true
        return actionCoordinator.finish("review.mark", token, outcome)
    }
    function staleCompletion() { return actionCoordinator.finish("review.mark", token - 1, "completed") }
    function currentState() { return actionCoordinator.state("review.mark", "toolbar") }
    function invokeOther(id, surface) { return actionCoordinator.invoke(id, surface) }
    function invalidCompletion() { return actionCoordinator.finish("review.mark", token, "invalid") }
    function closeCoordinator() { actionCoordinator.dispose() }

    Shortcut {
        sequence: "Ctrl+Shift+Return"
        enabled: !moreMenu.opened && !commandPalette.opened && markButton.actionState === "enabled"
        onActivated: actionCoordinator.invoke("review.mark", "shortcut")
    }
    Shortcut {
        sequence: "Ctrl+K"
        enabled: !moreMenu.opened && !commandPalette.opened
        onActivated: commandPalette.open()
    }
    GoreeCommandPalette {
        id: commandPalette
        objectName: "commandPalette"
        coordinator: actionCoordinator
        returnFocus: commandsButton
        anchors.centerIn: Overlay.overlay
        width: Math.min(520,window.width-24)
        height: Math.min(340,window.height-24)
    }
    function openPalette() { commandPalette.open() }
    function discoverCommands(query) { return actionCoordinator.discover("palette",query) }
    ScrollView {
        id: scroll
        anchors.fill: parent
        anchors.margins: 20
        contentWidth: availableWidth
        ColumnLayout {
            width: scroll.availableWidth
            spacing: 12
            Label {
                Layout.fillWidth: true
                text: "Review queue"
                font.pixelSize: 28
                font.bold: true
                wrapMode: Text.Wrap
            }
            Label {
                Layout.fillWidth: true
                text: "Local sample · No storage connection"
                wrapMode: Text.Wrap
            }
            Button {
                id: commandsButton
                objectName: "commandsButton"
                text: "Commands · Ctrl K"
                implicitHeight: 44
                onClicked: commandPalette.open()
                background: Rectangle {
                    radius: 12
                    color: window.palette.button
                    border.color: window.palette.mid
                }
            }
            CheckBox {
                objectName: "selection"
                text: "Navigation specification"
                checked: window.selected
                onToggled: window.selected = checked
                Layout.fillWidth: true
            }
            Label {
                objectName: "reviewStatus"
                text: window.reviewed ? "Reviewed" : "Needs review"
                Layout.fillWidth: true
            }
            Flow {
                id: actions
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                spacing: 8
                GoreeActionButton {
                    id: markButton
                    objectName: "markButton"
                    coordinator: actionCoordinator
                    actionId: "review.mark"
                    actionLabel: "Mark reviewed"
                    unavailableReason: "Select a document that needs review."
                    width: Math.min(implicitWidth, actions.width)
                }
                GoreeActionButton {
                    objectName: "reopenButton"
                    coordinator: actionCoordinator
                    actionId: "review.reopen"
                    actionLabel: "Return to review"
                    width: Math.min(implicitWidth, actions.width)
                }
                Button {
                    objectName: "moreButton"
                    text: "More actions"
                    width: Math.min(implicitWidth, actions.width)
                    implicitHeight: Math.max(44, contentItem.implicitHeight + topPadding + bottomPadding)
                    background: Rectangle {
                        radius: 12
                        color: parent.down || parent.hovered ? parent.palette.midlight : parent.palette.button
                        border.width: parent.visualFocus ? 2 : 1
                        border.color: parent.visualFocus ? parent.palette.highlight : parent.palette.mid
                    }
                    onClicked: moreMenu.open()
                    Menu {
                        id: moreMenu
                        MenuItem {
                            objectName: "menuMark"
                            text: "Mark reviewed"
                            enabled: markButton.actionState === "enabled"
                            onTriggered: actionCoordinator.invoke("review.mark", "menu")
                        }
                        MenuItem {
                            objectName: "menuReopen"
                            text: "Return to review"
                            enabled: actionCoordinator.state("review.reopen", "menu") === "enabled"
                            onTriggered: actionCoordinator.invoke("review.reopen", "menu")
                        }
                    }
                }
            }
            GoreeActionButton {
                Layout.fillWidth: true
                coordinator: actionCoordinator
                actionId: "review.sync"
                actionLabel: "Sync review state"
                unavailableReason: "Cross-device review sync is not connected."
            }
            Label {
                Layout.fillWidth: true
                text: "Cross-device review sync is not connected."
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
            }
            Label {
                id: feedbackLabel
                objectName: "actionFeedback"
                Layout.fillWidth: true
                text: window.feedback
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
                Accessible.name: text
            }
        }
    }
}
