import QtQuick

ProfiledWindow {
    id: window
    // Host supplies a fixed-scope ProfileSession, already reloaded before creation.
    required property QtObject preferenceSession
    initialProfileText: preferenceSession.profileText
    readonly property string persistenceStatus: preferenceSession.status
    readonly property string persistenceSource: preferenceSession.source
    readonly property bool preferencesWritable: preferenceSession.ready
    function reloadPreferences() {
        return preferenceSession.reload()
    }
    function savePreferences(text) {
        return preferenceSession.save(text)
    }
    function resetPreferences() {
        return preferenceSession.reset()
    }
    Connections {
        target: window.preferenceSession
        function onChanged() {
            if (window.preferenceSession.status === "ok")
                window.applyProfile(window.preferenceSession.profileText)
        }
    }
}
