import QtQuick
import "../profile.mjs" as Profile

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
    // Host supplies current usable client-area bounds in logical pixels before startup.
    property int availableClientWidth: 0
    property int availableClientHeight: 0
    property bool allowStartupMaximized: false
    readonly property bool startupPrepared: startup.prepared
    QtObject {
        id: startup
        property bool prepared: false
    }
    function showWithPreferences() {
        // One-shot: do not resize an already shown window on reload or subsequent calls.
        if (startup.prepared || window.visible)
            return false
        const decision = Profile.resolveWindowStartup(preferenceSession.profileText, {
            availableWidth: availableClientWidth,
            availableHeight: availableClientHeight,
            allowStartupMaximized: allowStartupMaximized
        })
        window.minimumWidth = decision.minWidth
        window.minimumHeight = decision.minHeight
        window.width = decision.width
        window.height = decision.height
        startup.prepared = true
        if (decision.state === "maximized")
            window.showMaximized()
        else
            window.showNormal()
        return true
    }
    function rememberCurrentSize() {
        // Explicit user action; never capture maximized, minimized or hidden geometry.
        if (!window.visible || window.visibility !== Window.Windowed || !preferencesWritable)
            return false
        const next = Object.assign({}, Profile.parseWindowProfile(preferenceSession.profileText))
        next.rememberSize = true
        next.windowWidth = window.width
        next.windowHeight = window.height
        return preferenceSession.save(JSON.stringify(next))
    }
    Connections {
        target: window.preferenceSession
        function onChanged() {
            if (window.preferenceSession.status === "ok")
                window.applyProfile(window.preferenceSession.profileText)
        }
    }
}
