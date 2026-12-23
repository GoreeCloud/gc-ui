import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

// Source preview. Geometry only; supplied pane items retain their identity.
Item {
    id: root
    property alias browseContent: browse.data
    property alias detailContent: detail.data
    required property Item returnFocus
    property bool rightToLeft: Qt.application.layoutDirection === Qt.RightToLeft
    readonly property int ratio: state.ratio
    readonly property int committedRatio: state.dragging ? state.startRatio : state.ratio
    readonly property bool wide: state.wide
    readonly property real usableWidth: Math.max(0,width - 44)
    implicitHeight: body.y + body.height
    QtObject {
        id: state
        property int ratio: 40
        property bool wide: false
        property bool dragging: false
        property real startX: 0
        property int startRatio: 40
    }
    function setRatio(value) {
        if (typeof value !== "number" || !Number.isFinite(value)) return false
        state.ratio = Math.max(30,Math.min(55,Math.round(value)))
        return true
    }
    function reset() { setRatio(40) }
    function updateMode() {
        const next = width >= 720
        if (!next && wide) {
            if (state.dragging) setRatio(state.startRatio)
            state.dragging = false
            if (divider.activeFocus || slider.activeFocus || resetButton.activeFocus) {
                if (returnFocus && returnFocus.visible && returnFocus.enabled) returnFocus.forceActiveFocus()
            }
        }
        state.wide = next
    }
    onWidthChanged: updateMode()
    Component.onCompleted: updateMode()

    RowLayout {
        id: controls
        visible: root.wide
        x: 0
        width: root.width
        spacing: 8
        layoutDirection: root.rightToLeft ? Qt.RightToLeft : Qt.LeftToRight
        Item { Layout.fillWidth: true }
        Label {
            text: qsTr("Browse width: %1%").arg(root.ratio)
            wrapMode: Text.Wrap
        }
        Slider {
            id: slider
            objectName: "splitRange"
            Layout.preferredWidth: 144
            Layout.minimumHeight: 44
            from: 30
            to: 55
            stepSize: 1
            value: root.ratio
            Accessible.name: qsTr("Browse width")
            LayoutMirroring.enabled: root.rightToLeft
            background: Item {
                x: slider.leftPadding
                y: slider.topPadding + slider.availableHeight/2 - 2
                width: slider.availableWidth
                height: 4
                Rectangle {
                    anchors.fill: parent
                    radius: 2
                    color: slider.palette.windowText
                    opacity: 0.45
                }
                Rectangle {
                    x: slider.mirrored ? parent.width*(1-slider.position) : 0
                    width: parent.width*slider.position
                    height: parent.height
                    radius: 2
                    color: slider.palette.highlight
                }
            }
            handle: Rectangle {
                x: slider.leftPadding + slider.visualPosition*(slider.availableWidth-width)
                y: slider.topPadding + slider.availableHeight/2-height/2
                width: 20
                height: 20
                radius: 10
                color: slider.palette.base
                border.width: slider.visualFocus ? 3 : 2
                border.color: slider.palette.highlight
            }
            onMoved: root.setRatio(value)
        }
        Button {
            id: resetButton
            objectName: "splitReset"
            text: qsTr("Reset layout")
            implicitHeight: Math.max(44,contentItem.implicitHeight+topPadding+bottomPadding)
            leftPadding: 16
            rightPadding: 16
            onClicked: root.reset()
            background: Rectangle {
                radius: 12
                color: resetButton.down || resetButton.hovered ? resetButton.palette.midlight : resetButton.palette.button
                border.width: resetButton.visualFocus ? 2 : 1
                border.color: resetButton.visualFocus ? resetButton.palette.highlight : resetButton.palette.mid
            }
        }
    }
    Item {
        id: body
        y: root.wide ? controls.height + 12 : 0
        width: root.width
        height: root.wide ? Math.max(browse.height,detail.height) : browse.height+25+detail.height
        Item {
            id: browse
            objectName: "browseHost"
            width: root.wide ? root.usableWidth*root.ratio/100 : body.width
            x: root.wide && root.rightToLeft ? body.width-width : 0
            height: childrenRect.height
        }
        Control {
            id: divider
            objectName: "splitHandle"
            visible: root.wide
            x: root.rightToLeft ? browse.x-width : browse.width
            width: 44
            height: body.height
            focusPolicy: Qt.StrongFocus
            Accessible.role: Accessible.Splitter
            Accessible.name: qsTr("Browse pane width: %1%").arg(root.ratio)
            Accessible.description: qsTr("Use left or right arrows, Home or End. A width slider is also available.")
            Keys.onPressed: event => {
                if (event.modifiers !== Qt.NoModifier) return
                const step = root.rightToLeft ? -5 : 5
                if (event.key === Qt.Key_Left) root.setRatio(root.ratio-step)
                else if (event.key === Qt.Key_Right) root.setRatio(root.ratio+step)
                else if (event.key === Qt.Key_Home) root.setRatio(30)
                else if (event.key === Qt.Key_End) root.setRatio(55)
                else return
                event.accepted = true
            }
            background: Rectangle {
                color: "transparent"
                radius: 12
                border.width: divider.visualFocus ? 2 : 0
                border.color: divider.palette.highlight
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: 1
                    height: parent.height
                    color: divider.palette.mid
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 16
                    width: 5
                    height: Math.min(44,Math.max(0,parent.height-16))
                    radius: 3
                    color: pointer.containsMouse || state.dragging || divider.visualFocus ? divider.palette.highlight : divider.palette.windowText
                }
            }
            MouseArea {
                id: pointer
                anchors.fill: parent
                enabled: root.wide
                hoverEnabled: true
                cursorShape: Qt.SplitHCursor
                preventStealing: true
                onPressed: mouse => {
                    divider.forceActiveFocus()
                    state.startX = mapToItem(root,mouse.x,mouse.y).x
                    state.startRatio = root.ratio
                    state.dragging = true
                }
                onPositionChanged: mouse => {
                    if (!state.dragging || !pressed || root.usableWidth <= 0) return
                    const delta = mapToItem(root,mouse.x,mouse.y).x-state.startX
                    root.setRatio(state.startRatio+(root.rightToLeft?-1:1)*delta*100/root.usableWidth)
                }
                onReleased: state.dragging = false
                onCanceled: {
                    if (state.dragging) root.setRatio(state.startRatio)
                    state.dragging = false
                }
            }
        }
        Rectangle {
            visible: !root.wide
            y: browse.height+12
            width: body.width
            height: 1
            color: divider.palette.mid
        }
        Item {
            id: detail
            objectName: "detailHost"
            width: root.wide ? root.usableWidth-browse.width : body.width
            x: root.wide && !root.rightToLeft ? browse.width+44 : 0
            y: root.wide ? 0 : browse.height+25
            height: childrenRect.height
        }
    }
}
