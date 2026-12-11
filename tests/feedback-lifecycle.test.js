import {test} from "node:test";
import assert from "node:assert/strict";
import {createLocalInbox,reviewProgress} from "../lab/feedback-lifecycle.js";
test("review progress derives only from real boolean state",() => {
  assert.deepEqual(reviewProgress([true,false,true]),{done:2,total:3,percent:67});
  assert.deepEqual(reviewProgress([true,true,true]),{done:3,total:3,percent:100});
  assert.throws(()=>reviewProgress([]));
  assert.throws(()=>reviewProgress([1]));
});
test("local notification lifecycle preserves read state through undo",() => {
  const inbox=createLocalInbox([{id:"a",title:"A",group:"Work"},{id:"b",title:"B",group:"Work"}]);
  assert.equal(inbox.read("a"),true);
  assert.equal(inbox.read("a"),false);
  assert.equal(inbox.archive("a"),true);
  assert.equal(inbox.archive("a"),false);
  assert.equal(inbox.snapshot().length,1);
  assert.equal(inbox.canUndo,true);
  assert.equal(inbox.undo(),true);
  assert.equal(inbox.snapshot()[0].read,true);
  assert.equal(inbox.undo(),false);
});
test("archive undo is single-level and snapshots cannot mutate state",() => {
  const inbox=createLocalInbox([{id:"a",title:"A",group:"Work"},{id:"b",title:"B",group:"Work"}]);
  inbox.snapshot()[0].title="changed";
  assert.equal(inbox.snapshot()[0].title,"A");
  inbox.archive("a"); inbox.archive("b"); inbox.undo();
  assert.deepEqual(inbox.snapshot().map(item=>item.id),["b"]);
  assert.throws(()=>createLocalInbox([{id:"a",title:"A",group:"Work"},{id:"a",title:"B",group:"Work"}]));
});
