import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Window {
    id: shell
    // Host-owned startup qualification; never grant from imported profile data.
    // Change custom chrome / contrast mode only before showing the window.
    property bool hostCustomChromeQualified: false
    // A trusted native host binds its per-window C++ adapter before showing.
    property var hostGeometryAdapter: null
    readonly property string geometryFeedback: geometryState.message
    signal geometryRequestRefused(string operation)
    QtObject {
        id: geometryState
        property string message: ""
    }
    function requestSystemGeometry(operation, edges) {
        if (!customChrome || visibility !== Window.Windowed)
            return false
        if (operation !== "move" && operation !== "resize")
            return false
        if (operation === "resize" && [Qt.LeftEdge, Qt.RightEdge, Qt.TopEdge, Qt.BottomEdge,
            Qt.LeftEdge | Qt.TopEdge, Qt.RightEdge | Qt.TopEdge,
            Qt.LeftEdge | Qt.BottomEdge, Qt.RightEdge | Qt.BottomEdge].indexOf(edges) < 0)
            return false
        let accepted = false
        try {
            accepted = (operation === "move" ? hostGeometryAdapter.beginMove()
                        : hostGeometryAdapter.beginResize(edges)) === true
        } catch (error) {
            accepted = false
        }
        // True means the platform accepted the request, not that geometry changed.
        geometryState.message = accepted ? "" :
            qsTr("Window manager did not accept the request. Retry, or reopen with native decorations.")
        if (!accepted)
            geometryRequestRefused(operation)
        return accepted
    }
    property bool highContrast: false
    property bool darkMode: false
    property string radiusRole: "xl"
    property bool compact: false
    property bool unifiedChrome: false
    readonly property bool unifiedSurface: unifiedChrome && !highContrast
    readonly property bool inlineToolbar: unifiedSurface && customChrome && toolbarVisible &&
        toolbarComponent !== null && toolbarLoader.item !== null &&
        toolbarLoader.item.implicitWidth > 0 && toolbarLoader.item.implicitHeight <= nodeTarget &&
        width >= parseInt(designTokens.foundations.breakpoint.medium) &&
        toolbarLoader.item.implicitWidth + 3 * nodeTarget + 200 + 16 <= header.width
    property bool statusBarVisible: true
    property string statusText: ""
    property bool toolbarVisible: true
    property Component toolbarComponent
    property Component bodyComponent
    readonly property Item bodyItem: contentLoader.item
    required property var designTokens
    readonly property bool customChrome: hostCustomChromeQualified && !highContrast && hostGeometryAdapter !== null && hostGeometryAdapter.ready === true
    readonly property var colors: designTokens.semantic[darkMode ? "dark" : "light"]
    readonly property var nodeColors: designTokens.windowCommandNodes.colors[darkMode ? "dark" : "light"]
    readonly property int frameRadius: parseInt(designTokens.foundations.radius[
        ["sm", "md", "lg", "xl"].indexOf(radiusRole) >= 0 ? radiusRole : "xl"])
    // Rounded corners belong only to a floating window that draws its own frame. A maximized window
    // would show the desktop through them, and a native frame already has its own shape.
    readonly property bool floatingFrame: customChrome && visibility === Window.Windowed
    function toggleMaximized() {
        if (visibility === Window.Maximized)
            showNormal()
        else
            showMaximized()
    }
    readonly property int nodeFace: parseInt(designTokens.windowCommandNodes.faceDiameter)
    readonly property int nodeTarget: parseInt(designTokens.windowCommandNodes.hitTarget)
    width: 800
    height: 540
    minimumWidth: 360
    minimumHeight: 240
    visible: false
    flags: customChrome ? Qt.Window | Qt.FramelessWindowHint : Qt.Window
    color: customChrome ? "transparent" : colors.canvas

    Rectangle {
        anchors.fill: parent
        objectName: "gwfFrame"
        color: shell.colors.surface
        radius: shell.floatingFrame ? shell.frameRadius : 0
        border.color: shell.colors["outline-soft"]
        border.width: shell.floatingFrame ? 1 : 0

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: shell.compact ? 12 : 16
            spacing: shell.compact ? 8 : 12
            Rectangle {
                id: header
                objectName: "gwfHeaderSurface"
                visible: shell.customChrome || (shell.toolbarVisible && shell.toolbarComponent !== null)
                Layout.fillWidth: true
                readonly property int inset: shell.unifiedSurface ? 4 : 0
                Layout.preferredHeight: headerStack.implicitHeight + 2 * inset
                color: shell.unifiedSurface ? (shell.colors["surface-tonal"] || shell.colors.surface) : "transparent"
                radius: shell.unifiedSurface ? parseInt(shell.designTokens.foundations.radius.sm) : 0
                ColumnLayout {
                    id: headerStack
                    anchors.fill: parent
                    anchors.topMargin: header.inset
                    anchors.bottomMargin: header.inset
                    spacing: shell.unifiedSurface ? 4 : (shell.compact ? 8 : 12)
                    Item {
                        objectName: "gwfTitleBar"
                        Layout.fillWidth: true
                        Layout.preferredHeight: shell.nodeTarget
                        visible: shell.customChrome
                        // Do not mirror the official right-hand command group.
                        LayoutMirroring.enabled: false
                        LayoutMirroring.childrenInherit: true
                        RowLayout {
                            anchors.fill: parent
                            layoutDirection: Qt.LeftToRight
                            spacing: 8
                            Item {
                                objectName: "gwfMoveArea"
                                Layout.fillWidth: true
                                Layout.fillHeight: true
                                Text {
                                    anchors.verticalCenter: parent.verticalCenter
                                    x: shell.unifiedSurface ? 12 : 0
                                    width: parent.width - x
                                    elide: Text.ElideRight
                                    text: shell.title
                                    color: shell.colors.text
                                    font.pixelSize: 16
                                }
                                // A click must not start a move, or a double-click could never maximize.
                                MouseArea {
                                    anchors.fill: parent
                                    acceptedButtons: Qt.LeftButton
                                    onDoubleClicked: shell.toggleMaximized()
                                }
                                DragHandler {
                                    target: null
                                    enabled: shell.visibility === Window.Windowed
                                    onActiveChanged: if (active) shell.requestSystemGeometry("move", 0)
                                }
                            }
                            RowLayout {
                                id: inlineSlot
                                visible: shell.inlineToolbar
                                spacing: 0
                                Layout.preferredWidth: shell.inlineToolbar ? toolbarLoader.item.implicitWidth : 0
                            }
                            RowLayout {
                                objectName: "gwfCommandGroup"
                                spacing: 0
                                layoutDirection: Qt.LeftToRight
                                LayoutMirroring.enabled: false
                                LayoutMirroring.childrenInherit: true
                                Layout.preferredWidth: shell.nodeTarget * 3
                                Layout.minimumWidth: shell.nodeTarget * 3
                                Layout.maximumWidth: shell.nodeTarget * 3
                                CommandNode {
                                    objectName: "gwfDismiss"
                                    actionName: qsTr("Close window")
                                    faceColor: shell.nodeColors.crimson
                                    focusColor: shell.colors["focus-ring"]
                                    faceSize: shell.nodeFace
                                    targetSize: shell.nodeTarget
                                    onClicked: shell.close()
                                }
                                CommandNode {
                                    objectName: "gwfDock"
                                    actionName: qsTr("Minimize window")
                                    faceColor: shell.nodeColors.amber
                                    focusColor: shell.colors["focus-ring"]
                                    faceSize: shell.nodeFace
                                    targetSize: shell.nodeTarget
                                    onClicked: shell.showMinimized()
                                }
                                CommandNode {
                                    objectName: "gwfExpand"
                                    actionName: shell.visibility === Window.Maximized ? qsTr("Restore window") : qsTr("Maximize window")
                                    faceColor: shell.nodeColors.teal
                                    focusColor: shell.colors["focus-ring"]
                                    faceSize: shell.nodeFace
                                    targetSize: shell.nodeTarget
                                    onClicked: shell.toggleMaximized()
                                }
                            }
                        }
                    }
                    Loader {
                        id: toolbarLoader
                        objectName: "gwfToolbar"
                        parent: shell.inlineToolbar ? inlineSlot : headerStack
                        Layout.preferredWidth: shell.inlineToolbar ? item.implicitWidth : -1
                        Layout.preferredHeight: shell.inlineToolbar ? shell.nodeTarget : -1
                        Layout.fillWidth: !shell.inlineToolbar
                        visible: shell.toolbarVisible && shell.toolbarComponent !== null
                        sourceComponent: shell.toolbarComponent
                    }
                }
            }
            Text {
                objectName: "gwfGeometryFeedback"
                visible: shell.customChrome && shell.geometryFeedback.length > 0
                Layout.fillWidth: true
                text: shell.geometryFeedback
                color: shell.colors.text
                wrapMode: Text.WordWrap
                Accessible.name: text
            }
            Loader {
                id: contentLoader
                objectName: "gwfContent"
                Layout.fillWidth: true
                Layout.fillHeight: true
                sourceComponent: shell.bodyComponent
            }
            Text {
                objectName: "gwfStatus"
                visible: shell.statusBarVisible && shell.statusText.length > 0
                Layout.fillWidth: true
                text: shell.statusText
                color: shell.colors["text-soft"]
                elide: Text.ElideRight
            }
        }
    }

    // Eight edge/corner zones delegate resizing to the compositor.
    // No absolute positioning or manual geometry manipulation.
    Repeater {
        model: [
            { e: Qt.LeftEdge | Qt.TopEdge, x: 0, y: 0, w: 1, h: 1, c: Qt.SizeFDiagCursor },
            { e: Qt.RightEdge | Qt.TopEdge, x: 2, y: 0, w: 1, h: 1, c: Qt.SizeBDiagCursor },
            { e: Qt.LeftEdge | Qt.BottomEdge, x: 0, y: 2, w: 1, h: 1, c: Qt.SizeBDiagCursor },
            { e: Qt.RightEdge | Qt.BottomEdge, x: 2, y: 2, w: 1, h: 1, c: Qt.SizeFDiagCursor },
            { e: Qt.TopEdge, x: 1, y: 0, w: 0, h: 1, c: Qt.SizeVerCursor },
            { e: Qt.BottomEdge, x: 1, y: 2, w: 0, h: 1, c: Qt.SizeVerCursor },
            { e: Qt.LeftEdge, x: 0, y: 1, w: 1, h: 0, c: Qt.SizeHorCursor },
            { e: Qt.RightEdge, x: 2, y: 1, w: 1, h: 0, c: Qt.SizeHorCursor }
        ]
        delegate: MouseArea {
            required property var modelData
            readonly property int grip: 8
            x: modelData.x === 0 ? 0 : modelData.x === 1 ? grip : shell.width - grip
            y: modelData.y === 0 ? 0 : modelData.y === 1 ? grip : shell.height - grip
            width: modelData.w ? grip : shell.width - 2 * grip
            height: modelData.h ? grip : shell.height - 2 * grip
            visible: shell.customChrome && shell.visibility === Window.Windowed
            enabled: visible
            cursorShape: modelData.c
            acceptedButtons: Qt.LeftButton
            objectName: "gwfResizeArea" + modelData.e
            onPressed: shell.requestSystemGeometry("resize", modelData.e)
        }
    }
}
