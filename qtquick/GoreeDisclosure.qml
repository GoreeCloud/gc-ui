import QtQuick
import QtQuick.Window

// Source-preview behavior for an inline disclosure. Host owns layout and content.
// Use setOpen for focus-safe programmatic changes; no global key handlers.
QtObject {
    id: root
    required property Item trigger
    required property Item panel
    property bool expanded: false

    function focusInside() {
        const window = panel.Window.window
        let item = window ? window.activeFocusItem : null
        while (item) {
            if (item === panel) return true
            item = item.parent
        }
        return false
    }
    function returnFocus() {
        if (trigger.visible && trigger.enabled) trigger.forceActiveFocus()
    }
    function setOpen(open) {
        if (typeof open !== "boolean") return false
        if (!open && expanded && focusInside()) returnFocus()
        expanded = open
        return true
    }
    function toggle() { return setOpen(!expanded) }
    function dismiss() {
        if (!expanded) return false
        returnFocus()
        return setOpen(false)
    }
    function handleKey(event) {
        if (expanded && event.key === Qt.Key_Escape && !event.accepted) {
            event.accepted = true
            return dismiss()
        }
        return false
    }
}
