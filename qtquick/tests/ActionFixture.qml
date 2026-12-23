import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import ".."
import "../MembershipHistory.js" as History

ApplicationWindow {
    id: window
    width: 680
    height: 540
    visible: true
    title: "Action workspace · native reference"
    // Reference-only neutral palette, copied from src/tokens.css.
    property bool darkAppearance: false
    property bool reducedMotion: true
    property bool presentationActive: true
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
    property int selectionRevision: 0
    property var history: History.createMembershipHistory({ids:["navigation"]})
    property var historySnapshot: history.snapshot()
    readonly property bool reviewed: historySnapshot.members.includes("navigation")
    property var pendingOperation: null
    function historyProbe() {
        const h = History.createMembershipHistory({ids:["a","b","c"],limit:2})
        const apply = (ids, member, rev) => h.apply({ids:ids,member:member,label:"Change",expectedRevision:rev})
        const first=apply(["a","b"],true,0)
        const stale=apply(["c"],true,0)
        const second=apply(["b","c"],false,1)
        const undo=h.undo(2)
        const noop=apply(["c"],false,3)
        const redo=h.redo(3)
        const third=apply(["c"],true,4)
        h.undo(5); const bounded=h.undo(6)
        let invalid=false; try { apply(["outside"],true,7) } catch (_) { invalid=true }
        const old=h.snapshot();h.dispose()
        return {first:first,stale:stale,second:second,undo:undo,noop:noop,redo:redo,third:third,bounded:bounded,invalid:invalid,old:old,disposed:h.snapshot(),frozen:Object.isFrozen(old)&&Object.isFrozen(old.members)}
    }
    function resetReviewForTest() {
        selectionRevision++
        history.dispose()
        history = History.createMembershipHistory({ids:["navigation"]})
        historySnapshot = history.snapshot()
    }
    function applyOperation(id, revision) {
        const result = id === "review.undo" ? history.undo(revision)
            : id === "review.redo" ? history.redo(revision)
            : history.apply({ids:["navigation"],member:id === "review.mark",
                label:id === "review.mark" ? "Mark reviewed" : "Return to review",expectedRevision:revision})
        historySnapshot = result.snapshot
        return result.status === "changed"
    }
    onHistorySnapshotChanged: actionCoordinator.refresh()
    property int executions: 0
    property double token: 0
    property int cancellations: 0
    property bool hold: false
    property int operationDeadlineMs: 5000
    property bool failDispatch: false
    property bool feedbackIsPulse: false
    property string feedback: "Select the sample document."
    property string lastOutcome: ""
    GoreeActionCoordinator {
        id: actionCoordinator
        objectName: "coordinator"
        definitions: [
            {id:"review.mark",label:"Mark reviewed",keywords:"approve complete résumé",surfaces:["toolbar","menu","shortcut","palette","lens"]},
            {id:"review.sync",label:"Sync review state",keywords:"devices cloud",surfaces:["toolbar","palette"]},
            {id:"review.reopen",label:"Return to review",keywords:"reopen",surfaces:["toolbar","menu","palette","lens"]},
            {id:"review.undo",label:"Undo last change",keywords:"history undo",surfaces:["toolbar","menu","palette","shortcut","lens"]},
            {id:"review.redo",label:"Redo last change",keywords:"history redo",surfaces:["toolbar","menu","palette","shortcut","lens"]}
        ]
        availability: function(id) {
            if (id === "review.sync") return "planned"
            if (id === "review.reopen" && window.hideReopen) return "hidden"
            if (window.pendingOperation) return "disabled"
            if (id === "review.undo") return window.historySnapshot.canUndo ? "enabled" : "disabled"
            if (id === "review.redo") return window.historySnapshot.canRedo ? "enabled" : "disabled"
            if (id === "review.mark") return window.selected && !window.reviewed ? "enabled" : "disabled"
            return window.hideReopen ? "hidden" : window.selected && window.reviewed ? "enabled" : "disabled"
        }
        dispatch: function(id, requestToken) {
            window.executions++
            window.token = requestToken
            window.feedbackIsPulse = true
            if (!pulse.begin(requestToken,2)) throw Error("Operation unavailable")
            if (window.failDispatch) throw Error("Private host error")
            window.pendingOperation = {id:id,token:requestToken,revision:window.historySnapshot.revision}
            actionCoordinator.refresh()
            if (!window.hold) window.settleOperation(id,requestToken,"completed")
        }
        cancelDispatch: function(id, requestToken) {
            window.feedbackIsPulse = true
            window.cancellations++
            pulse.requestCancel(requestToken)
            window.feedback = pulse.phase === "timing-out" ? "Deadline reached; awaiting settlement." : "Cancellation requested; awaiting settlement."
        }
        onSettled: function(id, outcome, requestToken) {
            window.feedbackIsPulse = true
            pulse.settle(requestToken,outcome)
            window.lastOutcome = outcome
            window.feedback = outcome === "completed" ? "Local review state updated."
                : pulse.phase === "timed-out" ? pulse.timedOutText : outcome === "cancelled" ? "Action cancelled." : "Action failed. Try again."
            pulse.announceSettlement(window.feedback)
        }
    }
    onSelectedChanged: {
        selectionRevision++
        actionCoordinator.refresh()
        feedbackIsPulse = false
        feedback = selected ? "Selection ready." : "Select the sample document."
    }
    onReviewedChanged: {
        actionCoordinator.refresh()
        if (reviewFlow) reviewFlow.reveal()
    }
    onHideReopenChanged: { selectionRevision++; actionCoordinator.refresh() }
    function request(surface) { return actionCoordinator.invoke("review.mark", surface) }
    function cancelCurrent() { return pendingOperation ? actionCoordinator.cancel(pendingOperation.id, pendingOperation.token) : false }
    function settleOperation(id, requestToken, outcome) {
        const pending = pendingOperation
        if (!pending || pending.id !== id || pending.token !== requestToken ||
                !["completed","failed","cancelled"].includes(outcome)) return false
        if (outcome === "completed") {
            if (pending.revision !== historySnapshot.revision) outcome = "failed"
            else {
                pulse.measure(requestToken,1)
                if (!applyOperation(id,pending.revision)) outcome = "failed"
                else pulse.measure(requestToken,2)
            }
        }
        pendingOperation = null
        actionCoordinator.refresh()
        return actionCoordinator.finish(id,requestToken,outcome)
    }
    function completeCurrent(outcome) {
        return pendingOperation ? settleOperation(pendingOperation.id,pendingOperation.token,outcome) : false
    }
    function staleCompletion() { return actionCoordinator.finish("review.mark", token - 1, "completed") }
    function currentState() { return actionCoordinator.state("review.mark", "toolbar") }
    function invokeOther(id, surface) { return actionCoordinator.invoke(id, surface) }
    function invalidCompletion() { return actionCoordinator.finish("review.mark", token, "invalid") }
    function closeCoordinator() { actionCoordinator.dispose(); pulse.dispose(); pendingOperation = null; history.dispose(); historySnapshot = history.snapshot() }

    GoreeFlow {
        id: reviewFlow
        objectName: "reviewFlow"
        targetItem: reviewStatus
        reducedMotion: window.reducedMotion
        motionAllowed: window.visible && window.presentationActive && !commandPalette.opened && !moreMenu.opened
    }
    function disposeFlow() { reviewFlow.dispose() }
    function restartFlow() { return reviewFlow.reveal() }
    Shortcut {
        sequence: "Ctrl+Shift+Return"
        enabled: !moreMenu.opened && !commandPalette.opened && markButton.actionState === "enabled"
        onActivated: actionCoordinator.invoke("review.mark", "shortcut")
    }
    Shortcut {
        sequences: [StandardKey.Undo]
        enabled: !moreMenu.opened && !commandPalette.opened && undoButton.actionState === "enabled"
        onActivated: actionCoordinator.invoke("review.undo","shortcut")
    }
    Shortcut {
        sequences: ["Ctrl+Shift+Z", "Ctrl+Y"]
        enabled: !moreMenu.opened && !commandPalette.opened && redoButton.actionState === "enabled"
        onActivated: actionCoordinator.invoke("review.redo","shortcut")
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
    property var savedLensProjection: null
    function saveLens() { savedLensProjection = actionLens.projection }
    function invokeSavedLens(id) { return actionLens.activate(savedLensProjection,id) }
    function lensButton(id) { return actionLens.controlFor(id) }
    function lensItems() { return actionLens.projection.items }
    function forgeLens(id) { return actionLens.activate({key:actionLens.projection.key,items:actionLens.projection.items},id) }
    function openPalette() { commandPalette.open() }
    function discoverCommands(query) { return actionCoordinator.discover("palette",query) }
    component SampleCheck: CheckBox {
        id: check
        leftPadding: 0
        spacing: 12
        implicitHeight: 44
        indicator: Rectangle {
            y: (check.height - height) / 2
            x: check.mirrored ? check.width - width : 0
            implicitWidth: 24
            implicitHeight: 24
            radius: 8
            color: check.checked ? check.palette.highlight : check.palette.base
            border.width: check.visualFocus ? 2 : 1
            border.color: check.checked || check.visualFocus ? check.palette.highlight : check.palette.mid
            Text {
                anchors.centerIn: parent
                visible: check.checked
                text: "\u2713"
                font.bold: true
                color: check.palette.highlightedText
            }
        }
    }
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
                leftPadding: 16
                rightPadding: 16
                onClicked: commandPalette.open()
                background: Rectangle {
                    radius: 12
                    color: window.palette.button
                    border.color: window.palette.mid
                }
            }
            SampleCheck {
                objectName: "selection"
                text: "Navigation specification"
                checked: window.selected
                onToggled: window.selected = checked
                Layout.fillWidth: true
            }
            Label {
                id: reviewStatus
                objectName: "reviewStatus"
                transform: reviewFlow.translation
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
                GoreeActionButton {
                    id: undoButton
                    objectName: "undoButton"
                    coordinator: actionCoordinator
                    actionId: "review.undo"
                    actionLabel: "Undo"
                    width: Math.min(implicitWidth,actions.width)
                }
                GoreeActionButton {
                    id: redoButton
                    objectName: "redoButton"
                    coordinator: actionCoordinator
                    actionId: "review.redo"
                    actionLabel: "Redo"
                    width: Math.min(implicitWidth,actions.width)
                }
                Button {
                    objectName: "moreButton"
                    text: "More actions"
                    width: Math.min(implicitWidth, actions.width)
                    implicitHeight: Math.max(44, contentItem.implicitHeight + topPadding + bottomPadding)
                    leftPadding: 16
                    rightPadding: 16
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
                            objectName: "menuUndo"
                            text: "Undo last change"
                            enabled: undoButton.actionState === "enabled"
                            onTriggered: actionCoordinator.invoke("review.undo","menu")
                        }
                        MenuItem {
                            objectName: "menuRedo"
                            text: "Redo last change"
                            enabled: redoButton.actionState === "enabled"
                            onTriggered: actionCoordinator.invoke("review.redo","menu")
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
            GoreeActionLens {
                id: actionLens
                objectName: "actionLens"
                Layout.fillWidth: true
                coordinator: actionCoordinator
                contextKey: window.selectionRevision + ":" + window.historySnapshot.revision
                contextKind: window.selected ? (window.reviewed ? "reviewed" : "needs-review") : "empty"
                returnFocus: commandsButton
                rules: [
                    {id:"review.mark",when:c=>c.kind==="needs-review",reason:qsTr("Complete review of the selected document.")},
                    {id:"review.reopen",when:c=>c.kind==="reviewed",reason:qsTr("Return the selected document to review.")},
                    {id:"review.undo",when:()=>true,reason:qsTr("Reverse the last local review change."),label:qsTr("Undo")},
                    {id:"review.redo",when:()=>true,reason:qsTr("Restore the last undone review change."),label:qsTr("Redo")}
                ]
                onRejected: outcome => { window.feedbackIsPulse = false; window.feedback = outcome === "stale" ? qsTr("Context changed. Choose an action again.") : qsTr("Action unavailable. Try again.") }
            }
            GoreeActionTrail {
                objectName: "actionTrail"
                Layout.fillWidth: true
                snapshot: window.historySnapshot
            }
            GoreeActionButton {
                Layout.fillWidth: true
                Layout.maximumWidth: implicitWidth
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
            SampleCheck {
                objectName: "reduceMotion"
                text: "Reduce optional motion"
                checked: window.reducedMotion
                onToggled: window.reducedMotion = checked
                Layout.fillWidth: true
            }
            GoreePulse {
                id: pulse
                objectName: "pulse"
                Layout.fillWidth: true
                returnFocus: commandsButton
                deadlineMs: window.operationDeadlineMs
                timedOutText: qsTr("Deadline reached. Review change cancelled. Try again.")
                operationLabel: qsTr("Review operation")
                workingText: qsTr("Working · validating and applying local review state.")
                completedText: qsTr("Completed. Local review state updated.")
                cancelledText: qsTr("Cancelled. Review change not applied.")
                onDeadlineRequested: operationToken => {
                    if (window.pendingOperation && window.pendingOperation.token === operationToken)
                        actionCoordinator.cancel(window.pendingOperation.id,operationToken)
                }
                onCancellationRequested: operationToken => {
                    if (window.pendingOperation && window.pendingOperation.token === operationToken)
                        actionCoordinator.cancel(window.pendingOperation.id,operationToken)
                }
            }
            Label {
                id: feedbackLabel
                objectName: "actionFeedback"
                visible: !window.feedbackIsPulse
                Layout.fillWidth: true
                text: window.feedback
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
                Accessible.name: text
            }
        }
    }
}
