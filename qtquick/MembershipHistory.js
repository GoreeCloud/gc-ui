.pragma library
// Port of web FE-04 membership history at a270546; no shared runtime dependency.
/** Advanced preview: bounded, synchronous history for local membership state.
 * Not an event log, persistence mechanism, or undo for external side effects.
 */
const validId = id => typeof id === "string" && id.length <= 80 && /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/.test(id);
const validLabel = label => typeof label === "string" && label.length > 0 && label.length <= 100 && label.trim() === label && !/[\x00-\x1f\x7f]/.test(label);

function createMembershipHistory({ids, initial = [], limit = 32} = {}) {
  if (!Array.isArray(ids) || ids.length > 256 || !Array.from(ids).every(validId) ||
      new Set(ids).size !== ids.length || !Number.isInteger(limit) || limit < 1 || limit > 64)
    throw new TypeError("Invalid history configuration");
  const universe = new Set(ids);
  const validate = values => {
    if (!Array.isArray(values) || values.length > universe.size ||
        !Array.from(values).every(id => universe.has(id)) || new Set(values).size !== values.length)
      throw new TypeError("Invalid history membership");
  };
  validate(initial);
  let current = new Set(initial), revision = 0, disposed = false;
  const past = [], future = [];
  const snapshot = () => Object.freeze({
    revision, members:Object.freeze([...universe].filter(id=>current.has(id))),
    canUndo:!disposed && past.length>0, canRedo:!disposed && future.length>0,
    undoLabel:!disposed ? (past.length ? past[past.length-1].label : null) : null,
    redoLabel:!disposed ? (future.length ? future[future.length-1].label : null) : null
  });
  const result = (status, changed = 0) => Object.freeze({status,changed,snapshot:snapshot()});
  function check(expectedRevision) {
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision<0) throw new TypeError("Invalid expected revision");
    return disposed?"unavailable":expectedRevision!==revision?"stale":null;
  }
  function apply({ids: targets, member, label, expectedRevision} = {}) {
    const denied = check(expectedRevision); if (denied) return result(denied);
    validate(targets);
    if (typeof member !== "boolean" || !validLabel(label)) throw new TypeError("Invalid history operation");
    const changed = targets.filter(id => current.has(id)!==member);
    if (!changed.length) return result("unchanged");
    const entry = Object.freeze({ids:Object.freeze(changed),member,label});
    for (const id of changed) { if (member) current.add(id); else current.delete(id); }
    past.push(entry);
    if (past.length>limit) past.shift();
    future.length=0;revision++;
    return result("changed",changed.length);
  }
  function move(expectedRevision, undo) {
    const denied = check(expectedRevision); if (denied) return result(denied);
    const from=undo?past:future, to=undo?future:past;
    const entry=from.pop(); if(!entry)return result("unavailable");
    const member=undo?!entry.member:entry.member;
    for(const id of entry.ids){if(member)current.add(id);else current.delete(id);}
    to.push(entry);revision++;
    return result("changed",entry.ids.length);
  }
  return Object.freeze({snapshot,apply,undo:expectedRevision=>move(expectedRevision,true),
    redo:expectedRevision=>move(expectedRevision,false),dispose(){
      if(disposed)return;
      disposed=true;past.length=0;future.length=0;current.clear();revision++;
    }});
}
