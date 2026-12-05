import QtQuick
import QtQuick.Controls.Basic as Basic

Basic.ComboBox {
    id: control
    required property GCUIControlPalette gcTheme
    GCUIShapeTokens { id: shapes }
    // This preview is a selection-only control, not an editable search box.
    editable: false
    implicitHeight: Math.max(gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding, implicitIndicatorHeight + topPadding + bottomPadding)
    opacity: enabled ? 1 : gcTheme.disabledOpacity
    palette.buttonText: gcTheme.colors["text"]
    palette.text: gcTheme.colors["text"]
    palette.dark: gcTheme.colors["text"]
    background: Rectangle {
        implicitWidth: 160
        radius: shapes.radiusSm
        color: control.gcTheme.colors["surface"]
        border.width: control.activeFocus ? 2 : 1
        border.color: control.gcTheme.colors[control.activeFocus ? "focus-ring" : "outline"]
    }
    delegate: Basic.ItemDelegate {
        required property var model
        required property int index
        width: ListView.view.width
        text: control.textRole ? model[control.textRole] : control.textAt(index)
        highlighted: control.highlightedIndex === index
        font.weight: control.currentIndex === index ? Font.DemiBold : Font.Normal
        implicitHeight: Math.max(control.gcTheme.controlMinimum, implicitContentHeight + topPadding + bottomPadding)
        palette.text: control.gcTheme.colors[highlighted ? "on-brand-container" : "text"]
        palette.highlightedText: control.gcTheme.colors["on-brand-container"]
        background: Rectangle {
            radius: shapes.radiusSm
            color: parent.highlighted ? control.gcTheme.colors["brand-container"] : "transparent"
        }
    }
    popup: Basic.Popup {
        y: control.height
        width: control.width
        padding: 8
        margins: 8
        height: Math.min(contentItem.implicitHeight + topPadding + bottomPadding,
                         Math.max(0, control.Window.height - topMargin - bottomMargin))
        contentItem: ListView {
            clip: true
            implicitHeight: contentHeight
            model: control.delegateModel
            currentIndex: control.highlightedIndex
            highlightMoveDuration: 0
            Basic.ScrollIndicator.vertical: Basic.ScrollIndicator {}
        }
        background: Rectangle {
            radius: shapes.radiusLg
            color: control.gcTheme.colors["surface"]
            border.color: control.gcTheme.colors["outline"]
            border.width: 1
        }
    }
}
