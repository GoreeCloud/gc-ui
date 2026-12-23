.pragma library
// Native source preview; deterministic context discovery, never authorization.
const validId = id => typeof id === "string" && id.length <= 80 && /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(id)
const validText = (s,n) => typeof s === "string" && s.length > 0 && s.length <= n && s.trim() === s && !/[\x00-\x1f\x7f]/.test(s)
function createActionLens(coordinator, context, rules) {
    if (!Array.isArray(rules) || rules.length > 32) throw Error("Invalid Action Lens rules")
    const ordered = new Map()
    for (const rule of rules) {
        if (!validId(rule?.id) || ordered.has(rule.id) || typeof rule.when !== "function" ||
                !validText(rule.reason,160) || (rule.label !== undefined && typeof rule.label !== "function" && !validText(rule.label,120)))
            throw Error("Invalid Action Lens rule")
        ordered.set(rule.id,Object.freeze({id:rule.id,when:rule.when,reason:rule.reason,label:rule.label}))
    }
    // Bounded identity ring avoids QV4 weak-collection instability.
    const issued = []
    let disposed = false
    function snapshot() {
        let key = null, items = []
        if (!disposed) {
            try {
                const value = context()
                if (value instanceof Promise) void value.catch(()=>{})
                if (!validText(value?.key,256) || !validId(value.kind)) throw Error("Invalid context")
                const safe = Object.freeze({key:value.key,kind:value.kind})
                key = safe.key
                const live = new Map(coordinator.discover("lens","").map(a=>[a.id,a]))
                for (const rule of ordered.values()) {
                    const action = live.get(rule.id)
                    if (!action || action.state !== "enabled") continue
                    const relevant = rule.when(safe)
                    if (relevant instanceof Promise) void relevant.catch(()=>{})
                    if (relevant !== true) continue
                    const label = typeof rule.label === "function" ? rule.label(safe) : rule.label ?? action.label
                    if (label instanceof Promise) void label.catch(()=>{})
                    if (!validText(label,160)) continue
                    items.push(Object.freeze({id:rule.id,label:label,reason:rule.reason}))
                    if (items.length === 3) break
                }
            } catch (_) { key = null; items = [] }
        }
        const result = Object.freeze({key:key,items:Object.freeze(items)})
        issued.push(result)
        if (issued.length > 16) issued.shift()
        return result
    }
    function invoke(projection,id) {
        if (disposed || !validId(id) || !projection || !issued.some(item=>item===projection) ||
                projection.key === null || !projection.items.some(a=>a.id===id)) return {status:"unavailable"}
        const fresh = snapshot()
        if (fresh.key !== projection.key) return {status:"stale"}
        if (!fresh.items.some(a=>a.id===id)) return {status:"unavailable"}
        try { return coordinator.invoke(id,"lens") } catch (_) { return {status:"failed"} }
    }
    return Object.freeze({snapshot:snapshot,invoke:invoke,dispose:()=>{disposed=true;issued.length=0}})
}
