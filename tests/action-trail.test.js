import {test} from "node:test";
import assert from "node:assert/strict";
import {createMembershipHistory} from "../lab/action-history.js";
import {projectActionTrail,renderActionTrail} from "../lab/action-trail.js";
const setup=()=>createMembershipHistory({ids:["a","b"]});
const apply=(h,id,label)=>h.apply({ids:[id],member:true,label,expectedRevision:h.snapshot().revision});
test("empty, undo-only, both directions and redo-only match native semantics",()=>{
 const h=setup(),read=()=>projectActionTrail(h.snapshot());
 assert.deepEqual(read(),{previous:"Nothing to undo",next:null});
 apply(h,"a","First");assert.deepEqual(read(),{previous:"Last change: First",next:null});
 apply(h,"b","Second");h.undo(2);assert.deepEqual(read(),{previous:"Last change: First",next:"Can be redone: Second"});
 h.undo(3);assert.deepEqual(read(),{previous:"Nothing to undo",next:"Can be redone: First"});
 h.redo(4);assert.deepEqual(read(),{previous:"Last change: First",next:"Can be redone: Second"});
});
test("branch invalidation and disposal clear stale redo labels",()=>{
 const h=setup();apply(h,"a","First");h.undo(1);
 apply(h,"b","Replacement");assert.deepEqual(projectActionTrail(h.snapshot()),{previous:"Last change: Replacement",next:null});
 h.dispose();assert.deepEqual(projectActionTrail(h.snapshot()),{previous:"Nothing to undo",next:null});
});
test("literal text projection is immutable and clears hidden text",()=>{
 const h=setup(),nodes={previous:{},next:{}};
 apply(h,"a","<b>Literal</b>");h.undo(1);renderActionTrail(nodes,h.snapshot());
 assert.equal(nodes.next.textContent,"Can be redone: <b>Literal</b>");assert.equal(nodes.next.hidden,false);
 h.redo(2);renderActionTrail(nodes,h.snapshot());
 assert.equal(nodes.previous.textContent,"Last change: <b>Literal</b>");
 assert.equal(nodes.next.textContent,"");assert.equal(nodes.next.hidden,true);
 assert.ok(Object.isFrozen(projectActionTrail(h.snapshot())));
});
test("rejects inconsistent or malformed snapshot labels",()=>{
 for(const snapshot of [null,{}, {canUndo:false,canRedo:false,undoLabel:"Stale",redoLabel:null},{canUndo:true,canRedo:false,undoLabel:"\nBad",redoLabel:null},{canUndo:false,canRedo:true,undoLabel:null,redoLabel:"x".repeat(101)}])
  assert.throws(()=>projectActionTrail(snapshot),TypeError);
});
