import QtQuick

// Source preview. A host must explicitly supply its accessibility and window policy.
// The host attaches translation to one noninteractive presentation item.
QtObject {
    id: root
    required property Item targetItem
    property bool reducedMotion: true
    property bool motionAllowed: false
    readonly property bool running: animation.running
    readonly property real offset: displacement.y
    readonly property alias translation: displacement
    property bool disposed: false

    property Translate displacementObject: Translate {
        id: displacement
        y: 0
    }
    property NumberAnimation animationObject: NumberAnimation {
        id: animation
        target: displacement
        property: "y"
        from: 4
        to: 0
        duration: 120
        easing.type: Easing.BezierSpline
        easing.bezierCurve: [0.2, 0.8, 0.2, 1, 1, 1]
    }
    function eligible() {
        return !disposed && !reducedMotion && motionAllowed &&
            targetItem && targetItem.visible && !targetItem.activeFocus
    }
    function cancel() {
        animation.stop()
        displacement.y = 0
    }
    function reveal() {
        cancel()
        if (!eligible()) return "skipped"
        animation.start()
        return "started"
    }
    function dispose() {
        if (disposed) return
        disposed = true
        cancel()
    }
    onReducedMotionChanged: if (reducedMotion) cancel()
    onMotionAllowedChanged: if (!motionAllowed) cancel()
    onTargetItemChanged: cancel()
    property Connections targetConnections: Connections {
        target: root.targetItem
        function onVisibleChanged() { if (!root.eligible()) root.cancel() }
        function onActiveFocusChanged() { if (!root.eligible()) root.cancel() }
    }
    Component.onDestruction: dispose()
}
