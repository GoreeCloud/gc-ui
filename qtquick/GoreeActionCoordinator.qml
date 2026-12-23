import QtQuick

// Source preview: host-owned execution. No authorization, network or persistence.
QtObject {
    id: root
    required property var definitions
    required property var availability
    required property var dispatch
    required property var cancelDispatch
    readonly property int revision: internal.revision
    signal settled(string actionId, string outcome, double requestToken)
    property QtObject internal: QtObject {
        property int revision: 0
        property double sequence: 0
        property var active: Object.create(null)
        property bool disposed: false
    }
    function descriptor(id, surface) {
        if (typeof id !== "string" || !/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(id)
                || id.length > 80 || !["toolbar","menu","shortcut","palette","bulk","lens"].includes(surface)
                || !Array.isArray(definitions) || definitions.length > 256)
            return null
        let found = null
        for (const item of definitions) {
            if (item && item.id === id) {
                if (found || typeof item.label !== "string" || !item.label.trim()
                        || item.label.length > 120 || !Array.isArray(item.surfaces))
                    return null
                found = item
            }
        }
        return found && found.surfaces.includes(surface) ? found : null
    }
    function state(id, surface) {
        // Bind callers to revision, including host-driven availability changes.
        const epoch = revision
        if (internal.disposed || !descriptor(id, surface)) return "hidden"
        let value
        try { value = availability(id) } catch (_) { return "hidden" }
        if (!["enabled","disabled","planned","in-development","unavailable","hidden"].includes(value))
            return "hidden"
        if (value === "hidden") return value
        return internal.active[id] ? "busy" : value
    }
    function normalize(text) {
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()
    }
    function discover(surface, query) {
        const epoch = revision
        if (internal.disposed || !Array.isArray(definitions) || definitions.length > 256 ||
                typeof query !== "string" || query.length > 256) return []
        const terms = normalize(query).split(/\s+/).filter(Boolean)
        const result = []
        for (const item of definitions) {
            if (!item || !descriptor(item.id,surface)) continue
            const current = state(item.id,surface)
            if (current === "hidden") continue
            const keywords = typeof item.keywords === "string" ? item.keywords.slice(0,512) : ""
            const searchable = normalize(item.label + " " + keywords)
            if (terms.every(term => searchable.includes(term)))
                result.push({id:item.id,label:item.label,state:current})
        }
        return result
    }
    function refresh() {
        if (!internal.disposed) internal.revision++
    }
    function invoke(id, surface) {
        const current = state(id, surface)
        if (current !== "enabled") return {status: current === "hidden" ? "unavailable" : current}
        if (internal.sequence >= Number.MAX_SAFE_INTEGER) return {status:"unavailable"}
        const token = ++internal.sequence
        internal.active[id] = { token:token, cancelled:false }
        refresh()
        try { dispatch(id, token) } catch (_) { finish(id, token, "failed") }
        return {status:"started", token:token}
    }
    function cancel(id, token) {
        const pending = internal.active[id]
        if (internal.disposed || !pending || pending.token !== token || pending.cancelled) return false
        pending.cancelled = true
        refresh()
        try { cancelDispatch(id, token) } catch (_) { /* retain lock until settlement */ }
        return true
    }
    function finish(id, token, outcome) {
        const pending = internal.active[id]
        if (internal.disposed || !pending || pending.token !== token
                || !["completed","failed","cancelled"].includes(outcome)) return false
        // Cancellation is a request, not proof of rollback: report the host outcome.
        delete internal.active[id]
        refresh()
        settled(id, outcome, token)
        return true
    }
    function dispose() {
        if (internal.disposed) return
        internal.disposed = true
        const active = internal.active
        internal.active = Object.create(null)
        internal.revision++
        for (const id of Object.keys(active)) {
            if (!active[id].cancelled) {
                try { cancelDispatch(id, active[id].token) } catch (_) {}
            }
        }
    }
    Component.onDestruction: dispose()
}
