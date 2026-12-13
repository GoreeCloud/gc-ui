import QtQuick
import QtQuick.Controls
import ".."

ApplicationWindow {
    width: 360
    height: 500
    visible: true
    id: window
    property bool reviewDark: false
    property bool reviewRtl: false
    property int reviewPixelSize: 14
    color: palette.window
    font.pixelSize: reviewPixelSize
    palette.window: reviewDark ? "#202124" : "#ffffff"
    palette.windowText: reviewDark ? "#f4f4f4" : "#202124"
    palette.button: reviewDark ? "#303236" : "#f4f5f6"
    palette.buttonText: reviewDark ? "#f4f4f4" : "#202124"
    palette.text: reviewDark ? "#f4f4f4" : "#202124"
    palette.mid: reviewDark ? "#a0a4a9" : "#6a7077"
    palette.highlight: reviewDark ? "#83c8ff" : "#0066a8"
    LayoutMirroring.enabled: reviewRtl
    LayoutMirroring.childrenInherit: true
    GoreeUnavailableAction {
        objectName: "subject"
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.top: parent.top
        anchors.topMargin: 12
        anchors.margins: 12
        availabilityState: "in-development"
        featureLabel: "Backup automation"
        statusLabel: "In Development"
        explanation: "Backup automation is in development."
    }
}
