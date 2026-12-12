import {test} from "node:test";
import assert from "node:assert/strict";
import {createMembershipHistory} from "../lab/action-history.js";
const setup=(options={})=>createMembershipHistory({ids:["a","b","c"],...options});
const change=(h,ids,member=true,expectedRevision=h.snapshot().revision)=>h.apply({ids,member,label:member?"Mark reviewed":"Return to review",expectedRevision});
test("bulk mutation remembers only actual membership differences",()=>{
 const h=setup({initial:["a"]});
 assert.equal(change(h,["a","b"]).changed,1);
 assert.deepEqual(h.snapshot().members,["a","b"]);
 assert.deepEqual(h.undo(1).snapshot.members,["a"]);
 assert.deepEqual(h.redo(2).snapshot.members,["a","b"]);
});
test("undo and redo are independent of current selection and preserve operation order",()=>{
 const h=setup();change(h,["a","b"]);change(h,["b","c"],false);change(h,["c"]);
 assert.deepEqual(h.undo(3).snapshot.members,["a"]);
 assert.deepEqual(h.undo(4).snapshot.members,["a","b"]);
 assert.deepEqual(h.redo(5).snapshot.members,["a"]);
 assert.deepEqual(h.redo(6).snapshot.members,["a","c"]);
});
test("no-op does not consume capacity, advance revision or erase redo",()=>{
 const h=setup();change(h,["a"]);h.undo(1);
 assert.equal(change(h,["b"],false).status,"unchanged");
 assert.equal(h.snapshot().revision,2);assert.equal(h.snapshot().canRedo,true);
 assert.deepEqual(h.redo(2).snapshot.members,["a"]);
});
test("new actual operation invalidates redo branch",()=>{
 const h=setup();change(h,["a"]);h.undo(1);change(h,["b"]);
 assert.equal(h.snapshot().canRedo,false);assert.equal(h.redo(3).status,"unavailable");
});
test("stale revision prevents apply, undo and redo without mutation",()=>{
 const h=setup();change(h,["a"]);const old=h.snapshot();
 assert.equal(change(h,["b"],true,0).status,"stale");assert.equal(h.undo(0).status,"stale");
 h.undo(1);assert.equal(h.redo(1).status,"stale");assert.deepEqual(old.members,["a"]);
});
test("validation is atomic and rejects unknown/duplicate ids, invalid labels and limits",()=>{
 const h=setup();
 for(const ids of [["a","unknown"],["a","a"]])assert.throws(()=>change(h,ids),TypeError);
 assert.throws(()=>h.apply({ids:["a"],member:true,label:"\nsecret",expectedRevision:0}),TypeError);
 assert.throws(()=>setup({limit:65}),TypeError);assert.throws(()=>setup({ids:["a","a"]}),TypeError);
 assert.throws(()=>setup({initial:["outside"]}),TypeError);
 assert.deepEqual(h.snapshot().members,[]);assert.equal(h.snapshot().revision,0);
});
test("bounded history evicts oldest operation without reverting its result",()=>{
 const h=setup({limit:2});change(h,["a"]);change(h,["b"]);change(h,["c"]);
 h.undo(3);h.undo(4);assert.deepEqual(h.snapshot().members,["a"]);assert.equal(h.snapshot().canUndo,false);
});
test("snapshots are frozen, input arrays are copied and disposal clears retained state",()=>{
 const ids=["a","b"],initial=["a"],h=setup({ids,initial});ids.push("c");initial.push("b");
 const old=h.snapshot();assert.ok(Object.isFrozen(old)&&Object.isFrozen(old.members));
 change(h,["b"]);h.dispose();h.dispose();
 assert.deepEqual(h.snapshot().members,[]);assert.equal(h.snapshot().canUndo,false);
 assert.equal(h.undo(h.snapshot().revision).status,"unavailable");assert.deepEqual(old.members,["a"]);
});

test("sparse arrays are rejected before mutation",()=>{
 assert.throws(()=>setup({ids:Array(1)}),TypeError);
 const h=setup();assert.throws(()=>change(h,Array(1)),TypeError);
 assert.equal(h.snapshot().revision,0);
});
