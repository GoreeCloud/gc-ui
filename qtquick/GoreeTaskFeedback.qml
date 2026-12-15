import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// Source preview: caller owns operation state, localization and recovery.
Control {
    id: root
    required property var task
    required property string taskLabel
    required property string statusLabel
    property string actionLabel: ""
    property bool recoveryEnabled: false
    property bool highContrast: false
    signal recoveryRequested()

    function validate(value) {
        if (!value || !["queued", "working", "paused", "failed", "cancelled", "complete"].includes(value.phase))
            return false
        if (value.confirmed !== undefined && typeof value.confirmed !== "boolean")
            return false
        const measured = value.done !== null && value.done !== undefined
        const totalKnown = value.total !== null && value.total !== undefined
        if (measured !== totalKnown || (measured &&
            (!Number.isSafeInteger(value.done) || !Number.isSafeInteger(value.total)
             || value.total <= 0 || value.done < 0 || value.done > value.total)))
            return false
        return value.phase !== "complete" ||
            (value.confirmed === true && (!measured || value.done === value.total))
    }
    readonly property bool valid: validate(task) && taskLabel.trim().length > 0 &&
        statusLabel.trim().length > 0 && (!recoveryEnabled || actionLabel.trim().length > 0)
    readonly property bool measured: valid && task.done !== null && task.done !== undefined
    readonly property bool showProgress: valid && (measured || task.phase === "complete")
    readonly property real fraction: !showProgress ? 0 : measured ? task.done / task.total : 1
    padding: 0
    implicitWidth: 280
    implicitHeight: contentItem.implicitHeight
    contentItem: ColumnLayout {
        spacing: 8
        Label {
            objectName: "taskHeading"
            Layout.fillWidth: true
            text: root.valid ? root.taskLabel : qsTr("Task status unavailable")
            textFormat: Text.PlainText
            font.weight: Font.DemiBold
            color: root.palette.windowText
            wrapMode: Text.Wrap
        }
        Label {
            objectName: "taskStatus"
            Layout.fillWidth: true
            text: root.valid ? root.statusLabel : qsTr("Invalid task feedback")
            textFormat: Text.PlainText
            font: root.font
            color: root.palette.windowText
            wrapMode: Text.Wrap
        }
        Label {
            objectName: "taskCount"
            Layout.fillWidth: true
            visible: root.measured
            text: root.measured ? qsTr("%1 / %2").arg(root.task.done).arg(root.task.total) : ""
            textFormat: Text.PlainText
            font: root.font
            color: root.palette.windowText
            wrapMode: Text.Wrap
        }
        ProgressBar {
            id: progress
            objectName: "taskProgress"
            visible: root.showProgress
            Layout.fillWidth: true
            Layout.preferredHeight: root.highContrast ? 10 : 6
            from: 0
            to: 1
            value: root.fraction
            indeterminate: false
            Accessible.name: root.taskLabel
            background: Rectangle {
                radius: height / 2
                color: root.palette.window
                border.color: root.highContrast ? root.palette.windowText : root.palette.mid
                border.width: 1
            }
            contentItem: Item {
                Rectangle {
                    x: progress.mirrored ? parent.width - width : 0
                    width: parent.width * progress.position
                    height: parent.height
                    radius: height / 2
                    color: root.palette.highlight
                }
            }
        }
        Button {
            id: recovery
            objectName: "taskRecovery"
            visible: root.valid && root.recoveryEnabled
            enabled: visible
            Layout.alignment: Qt.AlignLeading
            Layout.maximumWidth: root.availableWidth
            Layout.minimumHeight: 44
            Layout.minimumWidth: 44
            leftPadding: 16
            rightPadding: 16
            topPadding: 12
            bottomPadding: 12
            text: root.actionLabel
            font: root.font
            focusPolicy: Qt.StrongFocus
            Accessible.name: text
            background: Rectangle {
                implicitWidth: 44
                implicitHeight: 44
                radius: 18
                color: recovery.palette.button
                border.color: recovery.activeFocus || recovery.hovered || recovery.down
                    ? recovery.palette.highlight : recovery.palette.mid
                border.width: recovery.activeFocus || recovery.down ? 2 : 1
            }
            contentItem: Text {
                text: recovery.text
                font: recovery.font
                color: recovery.palette.buttonText
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
                horizontalAlignment: Text.AlignHCenter
                verticalAlignment: Text.AlignVCenter
            }
            onClicked: if (root.valid && root.recoveryEnabled) root.recoveryRequested()
        }
    }
}
