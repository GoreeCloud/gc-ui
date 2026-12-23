/** Source-only projection of bounded local reversible changes; not an audit log. */
export function projectActionTrail(snapshot){
 const label=value=>typeof value==="string"&&value.length>0&&value.length<=100&&value.trim()===value&&!/[\x00-\x1f\x7f]/.test(value);
 if(!snapshot||typeof snapshot.canUndo!=="boolean"||typeof snapshot.canRedo!=="boolean"||
   (snapshot.canUndo?!label(snapshot.undoLabel):snapshot.undoLabel!==null)||
   (snapshot.canRedo?!label(snapshot.redoLabel):snapshot.redoLabel!==null))
  throw new TypeError("Invalid history snapshot");
 return Object.freeze({
  previous:snapshot.canUndo?"Last change: "+snapshot.undoLabel:"Nothing to undo",
  next:snapshot.canRedo?"Can be redone: "+snapshot.redoLabel:null
 });
}
export function renderActionTrail({previous,next},snapshot){
 const state=projectActionTrail(snapshot);
 previous.textContent=state.previous;
 next.textContent=state.next??"";
 next.hidden=state.next===null;
}
