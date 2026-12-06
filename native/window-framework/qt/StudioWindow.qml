import QtQuick
import QtQuick.Controls

GcWindow {
    id: host
    required property QtObject preferenceSession
    property bool temporarySession: true
    property bool scopeManagement: false
    readonly property bool hasUnsavedChanges: bodyItem ? bodyItem.dirty : false
    title: qsTr("GoreeCloud Window Studio — Developer Preview")
    width: 900
    height: 740
    minimumWidth: 480
    minimumHeight: 420
    hostCustomChromeQualified: false
    darkMode: Qt.styleHints.colorScheme === Qt.Dark
    statusText: temporarySession ? qsTr("Temporary preview · saved profiles are removed on exit") : qsTr("Dedicated preview profile · local storage")
    bodyComponent: StudioEditor {
        id: studio
        objectName: "studioEditor"
        designTokens: host.designTokens
        preferenceSession: host.preferenceSession
        systemDark: host.darkMode
        hostHighContrast: host.highContrast
        scopeManagement: host.scopeManagement
        onDiscardCloseConfirmed: {
            studio.revertDraft()
            Qt.callLater(function() { host.close() })
        }
    }
    onClosing: function(event) {
        if (hasUnsavedChanges) {
            event.accepted = false
            bodyItem.confirmDiscardClose()
        }
    }
}
