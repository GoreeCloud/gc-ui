import QtQuick
import QtQuick.Controls
import ".."

ApplicationWindow {
    width: 360
    height: 500
    visible: true
    GoreeUnavailableAction {
        objectName: "subject"
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.margins: 12
        availabilityState: "in-development"
        featureLabel: "Backup automation"
        statusLabel: "In Development"
        explanation: "Backup automation is in development."
    }
}
