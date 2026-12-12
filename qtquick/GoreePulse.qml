import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// Source preview. Host reports measured work and owns execution/settlement.
ColumnLayout {
    id: root
    required property Item returnFocus
    signal cancellationRequested(double operationToken)
    property string operationLabel: qsTr("Operation")
    property string workingText: qsTr("Working.")
    property string completedText: qsTr("Completed.")
    property string cancelledText: qsTr("Cancelled.")
    property string failedText: qsTr("Failed. Try the action again.")
    readonly property string phase: state.phase
    readonly property int done: state.done
    readonly property int total: state.total
    readonly property bool active: phase === "working" || phase === "cancelling"
    visible: phase !== "idle"
    spacing: 6
    QtObject {
        id: state
        property string phase: "idle"
        property int done: 0
        property int total: 0
        property double token: 0
        property double lastToken: 0
        property bool disposed: false
    }
    function announceSettlement(message) { statusLabel.Accessible.announce(message,Accessible.Polite) }
    function accepts(token) {
        return !state.disposed && root.active && token === state.token
    }
    function begin(token,total) {
        if (state.disposed || root.active || !Number.isSafeInteger(token) || token <= state.lastToken ||
                !Number.isSafeInteger(total) || total < 1 || total > 256) return false
        state.token = token
        state.lastToken = token
        state.done = 0
        state.total = total
        state.phase = "working"
        return true
    }
    function measure(token,done) {
        if (!accepts(token) || !Number.isSafeInteger(done) || done < state.done || done > state.total) return false
        // Native host can report real committed work after advisory cancellation.
        state.done = done
        return true
    }
    function recoverFocus() {
        if (cancelButton.activeFocus && returnFocus && returnFocus.visible && returnFocus.enabled)
            returnFocus.forceActiveFocus()
    }
    function requestCancel(token) {
        if (!accepts(token) || phase !== "working") return false
        recoverFocus()
        state.phase = "cancelling"
        statusLabel.Accessible.announce(statusLabel.text,Accessible.Polite)
        return true
    }
    function settle(token,outcome) {
        if (!accepts(token) || !["completed","failed","cancelled"].includes(outcome) ||
                (outcome === "completed" && done !== total)) return false
        recoverFocus()
        state.phase = outcome === "completed" ? "complete" : outcome
        return true
    }
    function dispose() {
        if (state.disposed) return
        recoverFocus()
        state.disposed = true
        state.phase = "idle"
    }
    Rectangle {
        Layout.fillWidth: true
        Layout.preferredHeight: 1
        color: heading.palette.mid
    }
    Label {
        id: heading
        text: qsTr("Pulse · %1").arg(root.operationLabel)
        font.bold: true
        Layout.fillWidth: true
        wrapMode: Text.Wrap
    }
    ProgressBar {
        id: progress
        objectName: "pulseProgress"
        Layout.fillWidth: true
        from: 0
        to: Math.max(1,root.total)
        value: root.done
        visible: root.phase !== "cancelled"
        Accessible.name: qsTr("%1 checks").arg(root.operationLabel)
        background: Rectangle {
            implicitHeight: 8
            implicitWidth: 120
            radius: 4
            color: progress.palette.mid
        }
        contentItem: Item {
            implicitHeight: 8
            implicitWidth: 120
            Rectangle {
                width: progress.position * parent.width
                height: parent.height
                radius: 4
                color: progress.palette.highlight
                x: progress.mirrored ? parent.width-width : 0
            }
        }
    }
    Label {
        objectName: "pulseCount"
        Layout.fillWidth: true
        text: qsTr("%1 of %2 checks").arg(root.done).arg(root.total)
        wrapMode: Text.Wrap
    }
    Label {
        id: statusLabel
        objectName: "pulseStatus"
        Layout.fillWidth: true
        text: root.phase === "working" ? root.workingText :
            root.phase === "cancelling" ? qsTr("Cancellation requested. Awaiting host settlement.") :
            root.phase === "complete" ? root.completedText :
            root.phase === "failed" ? root.failedText :
            root.phase === "cancelled" ? root.cancelledText : ""
        wrapMode: Text.Wrap
    }
    Button {
        id: cancelButton
        objectName: "pulseCancel"
        text: qsTr("Cancel operation")
        visible: root.phase === "working"
        Layout.maximumWidth: root.width
        implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
        background: Rectangle {
            radius: 12
            color: cancelButton.down || cancelButton.hovered ? cancelButton.palette.midlight : "transparent"
            border.width: cancelButton.visualFocus ? 2 : 1
            border.color: cancelButton.visualFocus ? cancelButton.palette.highlight : cancelButton.palette.mid
        }
        onClicked: root.cancellationRequested(state.token)
    }
}
