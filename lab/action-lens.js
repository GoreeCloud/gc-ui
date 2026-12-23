/** Action Lens: bounded, deterministic contextual discovery, not authorization. */
const validId = id => typeof id === "string" && id.length <= 80 && /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(id);
const validText = (s,n) => typeof s === "string" && s.length > 0 && s.length <= n && s.trim() === s && !/[\x00-\x1f\x7f]/.test(s);
const denied = status => Object.freeze({status});

export function createActionLens({registry, adapter, context, rules, limit=3} = {}) {
  if (typeof registry?.list !== "function" || typeof adapter?.invoke !== "function" ||
      typeof context !== "function" || !Array.isArray(rules) || rules.length > 32 ||
      !Number.isInteger(limit) || limit<1 || limit>3) throw new TypeError("Invalid Action Lens configuration");
  const ordered = new Map();
  for (const rule of rules) {
    if (!validId(rule?.id) || ordered.has(rule.id) || typeof rule.when !== "function" ||
        !validText(rule.reason,160) || (rule.label !== undefined && typeof rule.label !== "function" && !validText(rule.label,120)))
      throw new TypeError("Invalid Action Lens rule");
    ordered.set(rule.id,Object.freeze({id:rule.id,when:rule.when,reason:rule.reason,label:rule.label}));
  }
  let disposed=false;
  const issued=new WeakSet();
  function snapshot() {
    let key=null, items=[];
    if (!disposed) {
      try {
        // Host provides a revision key; must change whenever the target or relevant state changes.
        const value=context();
        if(value instanceof Promise)void value.catch(()=>{});
        if (!validText(value?.key,256) || typeof value.kind !== "string" || !validId(value.kind))
          throw Error("Invalid context");
        const safe=Object.freeze({key:value.key,kind:value.kind});
        key=safe.key;
        const live=new Map(registry.list({surface:"lens"}).map(a=>[a.id,a]));
        for(const rule of ordered.values()){
          const action=live.get(rule.id);
          if(!action || action.state!=="enabled" || action.busy)continue;
          const relevant=rule.when(safe);
          if(relevant instanceof Promise)void relevant.catch(()=>{});
          if(relevant!==true)continue;
          const label=typeof rule.label==="function"?rule.label(safe):rule.label??action.label;
          if(label instanceof Promise)void label.catch(()=>{});
          if(!validText(label,160))continue;
          items.push(Object.freeze({id:action.id,label,reason:rule.reason}));
          if(items.length===limit)break;
        }
      } catch { key=null;items=[]; }
    }
    const result=Object.freeze({key,items:Object.freeze(items)});
    issued.add(result);
    return result;
  }
  async function invoke(projection,id,{signal}={}) {
    if (disposed || !validId(id) || !projection || !issued.has(projection)) return denied("unavailable");
    const item=projection.items.find(a=>a.id===id);
    if (!item || projection.key===null) return denied("unavailable");
    const fresh=snapshot();
    if (fresh.key!==projection.key) return denied("stale");
    if (!fresh.items.some(a=>a.id===id)) return denied("unavailable");
    try { return await adapter.invoke(id,{surface:"lens",signal}); }
    catch { return denied("failed"); }
  }
  return Object.freeze({snapshot,invoke,dispose(){disposed=true;}});
}
