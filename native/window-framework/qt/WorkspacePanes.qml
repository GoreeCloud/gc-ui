import QtQuick
import QtQuick.Controls.Basic as Basic
import QtQuick.Layouts

// Reusable application-owned workspace; never changes window permissions or profiles.
Item {
    id: workspace
    required property var designTokens
    property bool darkMode: false
    property bool highContrast: false
    property Component navigationComponent
    required property Component contentComponent
    property Component inspectorComponent
    property string navigationLabel: qsTr("Navigation")
    property string contentLabel: qsTr("Content")
    property string inspectorLabel: qsTr("Details")
    property bool navigationRequested: true
    property bool inspectorRequested: true
    readonly property var colors: designTokens.semantic[darkMode ? "dark" : "light"]
    readonly property int controlSize: parseInt(designTokens.foundations.size.control)
    readonly property int inset: parseInt(designTokens.foundations.space["3"])
    readonly property int radius: parseInt(designTokens.foundations.radius.sm)
    readonly property int compactLimit: parseInt(designTokens.foundations.breakpoint.compact)
    readonly property int expandedLimit: parseInt(designTokens.foundations.breakpoint.expanded)
    readonly property bool hasNavigation: navigationComponent !== null && navigationRequested
    readonly property bool hasInspector: inspectorComponent !== null && inspectorRequested
    readonly property bool compact: width < compactLimit
    readonly property bool expanded: width >= expandedLimit
    readonly property string activePane: selection.pane
    readonly property Item navigationItem: navigationLoader.item
    readonly property Item contentItem: mainLoader.item
    readonly property Item inspectorItem: inspectorLoader.item
    readonly property bool showNavigation: hasNavigation && (compact ? activePane === "navigation" : true)
    readonly property bool showInspector: hasInspector && (expanded || activePane === "inspector")
    readonly property bool showContent: compact ? activePane === "content" :
        expanded || activePane !== "inspector" || !hasInspector
    // Inline navigation at medium widths; inspector replaces content on request.
    // Wide workspace shows all requested panes; no saved state is modified.
    function selectPane(pane) {
        if (pane !== "content" && !(pane === "navigation" && hasNavigation) &&
                !(pane === "inspector" && hasInspector))
            return false
        selection.pane = pane
        return true
    }
    QtObject { id: selection; property string pane: "content" }
    onCompactChanged: if (!compact && activePane === "navigation") selectPane("content")
    onHasNavigationChanged: if (!hasNavigation && activePane === "navigation") selectPane("content")
    onHasInspectorChanged: if (!hasInspector && activePane === "inspector") selectPane("content")
    // Keep keyboard focus reachable when a focused pane becomes hidden.
    function recoverFocus(loader, shown) {
        const focused = workspace.Window.window ? workspace.Window.window.activeFocusItem : null
        let item = focused
        while (item && item !== loader) item = item.parent
        if (!shown && item === loader) {
            if (contentChoice.visible) contentChoice.forceActiveFocus(Qt.TabFocusReason)
            else if (mainLoader.item) mainLoader.item.forceActiveFocus(Qt.TabFocusReason)
        }
    }
    onShowNavigationChanged: recoverFocus(navigationLoader, showNavigation)
    onShowInspectorChanged: recoverFocus(inspectorLoader, showInspector)
    onShowContentChanged: recoverFocus(mainLoader, showContent)

    component PaneChoice: Basic.Button {
        id: choice
        property string pane: "content"
        checked: workspace.activePane === pane
        checkable: true
        implicitHeight: workspace.controlSize
        implicitWidth: Math.max(80, implicitContentWidth + 24)
        // Basic uses brightText for a checked button, which would be white on a light surface.
        palette.buttonText: workspace.colors.text
        palette.brightText: workspace.colors.text
        background: Rectangle {
            radius: workspace.radius
            color: choice.checked ? workspace.colors["surface-tonal"] : workspace.colors.surface
            border.width: choice.visualFocus ? 3 : workspace.highContrast || choice.checked ? 2 : 1
            border.color: choice.visualFocus || workspace.highContrast ? workspace.colors.text :
                choice.checked ? workspace.colors.outline : workspace.colors["outline-soft"]
        }
        onClicked: { workspace.selectPane(pane); checked = Qt.binding(function(){return workspace.activePane === pane}) }
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0
        Flow {
            objectName: "gwfPaneSelector"
            Layout.fillWidth: true
            visible: (workspace.compact && (workspace.hasNavigation || workspace.hasInspector)) ||
                (!workspace.expanded && workspace.hasInspector)
            spacing: parseInt(workspace.designTokens.foundations.space["1"])
            Layout.bottomMargin: workspace.inset
            PaneChoice { objectName: "gwfPaneNavigationChoice"; visible: workspace.compact && workspace.hasNavigation; pane: "navigation"; text: workspace.navigationLabel }
            PaneChoice { id: contentChoice; pane: "content"; text: workspace.contentLabel; objectName: "gwfPaneContentChoice" }
            PaneChoice { objectName: "gwfPaneInspectorChoice"; visible: workspace.hasInspector; pane: "inspector"; text: workspace.inspectorLabel }
        }
        RowLayout {
            objectName: "gwfWorkspaceRow"
            Layout.fillWidth: true
            Layout.fillHeight: true
            spacing: 0
            Rectangle {
                objectName: "gwfNavigationPane"
                visible: workspace.showNavigation
                Layout.fillHeight: true
                Layout.fillWidth: workspace.compact
                Layout.preferredWidth: workspace.compact ? -1 : Math.min(260, Math.floor(workspace.width * 0.28))
                Layout.minimumWidth: 0
                color: workspace.highContrast ? workspace.colors.surface : workspace.colors["surface-tonal"]
                radius: workspace.radius
                clip: true
                Loader {
                    id: navigationLoader
                    anchors.fill: parent
                    anchors.margins: workspace.inset
                    sourceComponent: workspace.navigationComponent
                }
            }
            Rectangle {
                // Tone separates the panes. High contrast uses one tone, so it needs a line.
                visible: workspace.highContrast && workspace.showNavigation && !workspace.compact
                Layout.preferredWidth: 1
                Layout.fillHeight: true
                color: workspace.colors.text
            }
            Loader {
                id: mainLoader
                objectName: "gwfMainPane"
                visible: workspace.showContent
                Layout.fillHeight: true
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                clip: true
                sourceComponent: workspace.contentComponent
            }
            Rectangle {
                visible: workspace.highContrast && workspace.showInspector && workspace.showContent
                Layout.preferredWidth: 1
                Layout.fillHeight: true
                color: workspace.colors.text
            }
            Rectangle {
                objectName: "gwfInspectorPane"
                visible: workspace.showInspector
                Layout.fillHeight: true
                Layout.fillWidth: !workspace.expanded
                Layout.preferredWidth: workspace.expanded ? Math.min(300, Math.floor(workspace.width * 0.25)) : -1
                Layout.minimumWidth: 0
                color: workspace.highContrast ? workspace.colors.surface : workspace.colors["surface-tonal"]
                radius: workspace.radius
                clip: true
                Loader {
                    id: inspectorLoader
                    anchors.fill: parent
                    anchors.margins: workspace.inset
                    sourceComponent: workspace.inspectorComponent
                }
            }
        }
    }
}
