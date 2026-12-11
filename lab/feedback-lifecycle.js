// Local preview model. No transport, timers, storage or trust claims.
export function reviewProgress(values) {
  if (!Array.isArray(values) || !values.length || values.some(value => typeof value !== "boolean")) {
    throw new TypeError("Expected nonempty boolean review states");
  }
  const done = values.filter(Boolean).length;
  return { done, total: values.length, percent: Math.round(100 * done / values.length) };
}

export function createLocalInbox(items) {
  if (!Array.isArray(items)) throw new TypeError("Expected local items");
  const entries = items.map(({id, title, group}) => {
    if (![id,title,group].every(value => typeof value === "string" && value.trim())) throw new TypeError("Invalid item");
    return {id,title,group,read:false,archived:false};
  });
  if (new Set(entries.map(item => item.id)).size !== entries.length) throw new RangeError("Duplicate item");
  let undoId = null;
  const find = id => entries.find(item => item.id === id && !item.archived);
  return Object.freeze({
    snapshot() { return entries.filter(item => !item.archived).map(item => ({...item})); },
    get canUndo() { return undoId !== null; },
    read(id) {
      const item = find(id);
      if (!item || item.read) return false;
      item.read = true;
      return true;
    },
    archive(id) {
      const item = find(id);
      if (!item) return false;
      item.archived = true;
      undoId = id;
      return true;
    },
    undo() {
      if (undoId === null) return false;
      entries.find(item => item.id === undoId).archived = false;
      undoId = null;
      return true;
    }
  });
}
