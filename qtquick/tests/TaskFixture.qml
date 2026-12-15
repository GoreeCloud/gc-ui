import QtQuick
import QtQuick.Controls
import ".."

ApplicationWindow {
    id: window
    width: 360
    height: 420
    visible: true
    property bool reviewDark: false
    property bool reviewRtl: false
    property int reviewPixelSize: 16
    property int recoveries: 0
    property var reviewTask: ({phase: "working", done: 1, total: 3})
    property string reviewStatus: "Review in progress"
    property bool reviewAction: false
    property bool reviewContrast: false
    color: palette.window
    font.pixelSize: reviewPixelSize
    palette.window: reviewDark ? "#202124" : "#ffffff"
    palette.windowText: reviewDark ? "#f4f4f4" : "#202124"
    palette.button: reviewDark ? "#303236" : "#f4f5f6"
    palette.buttonText: reviewDark ? "#f4f4f4" : "#202124"
    palette.mid: reviewDark ? "#a0a4a9" : "#6a7077"
    palette.highlight: reviewDark ? "#bdb0ff" : "#6654bb"
    LayoutMirroring.enabled: reviewRtl
    LayoutMirroring.childrenInherit: true
    GoreeTaskFeedback {
        objectName: "subject"
        anchors.top: parent.top
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.margins: 16
        task: window.reviewTask
        taskLabel: "Document review"
        statusLabel: window.reviewStatus
        actionLabel: "Retry"
        recoveryEnabled: window.reviewAction
        highContrast: window.reviewContrast
        onRecoveryRequested: window.recoveries += 1
    }
}
