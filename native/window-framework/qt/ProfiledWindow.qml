import QtQuick
import "../profile.mjs" as Profile

GcWindow {
    id: window
    // Inputs are deliberately separate: imported JSON cannot assert host capabilities.
    property string initialProfileText: '{"version":1}'
    property bool systemDark: false
    property var hostCapabilities: ({})
    readonly property var profile: state.current
    readonly property string profileError: state.error
    readonly property string effectiveMotion: hostCapabilities.reducedMotion === true ? "reduced" : profile.motion
    // No compositor effects are implemented in this prototype.
    readonly property string effectiveEffects: "solid"
    readonly property string effectiveStyle: ["standard", "compact", "unified"].indexOf(profile.style) >= 0 ? profile.style : "standard"
    readonly property bool styleFallback: profile.style !== effectiveStyle
    readonly property var hostDecision: Profile.resolveWindowChrome('{"version":1}', hostCapabilities)
    hostCustomChromeQualified: hostDecision.decoration === "goreecloud"
    unifiedChrome: effectiveStyle === "unified"
    radiusRole: profile.radius
    darkMode: profile.appearance === "system" ? systemDark : profile.appearance === "dark"
    compact: profile.density === "compact" || effectiveStyle === "compact"
    toolbarVisible: profile.toolbar
    statusBarVisible: profile.statusBar
    QtObject {
        id: state
        property var current: Profile.DEFAULT_PROFILE
        property string error: ""
    }
    function applyProfile(text) {
        try {
            const next = Profile.parseWindowProfile(text)
            state.current = next
            state.error = ""
            return true
        } catch (error) {
            // Preserve the last accepted profile; do not echo untrusted input.
            state.error = qsTr("Invalid window profile")
            return false
        }
    }
    Component.onCompleted: applyProfile(initialProfileText)
}
