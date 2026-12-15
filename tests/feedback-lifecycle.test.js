import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewProgress} from "../lab/feedback-lifecycle.js";
import {createNotificationInbox as createLocalInbox} from "../src/feedback.js";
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
test("bounded inbox supports additions, bulk read, undo and irreversible disposal",()=>{
  const inbox=createLocalInbox([{id:"a",title:"A",group:"Work"},{id:"b",title:"B",group:"Work"}],{capacity:3});
  assert.equal(inbox.unreadCount,2);
  assert.equal(inbox.add({id:"c",title:"C",group:"Work",read:true}),true);
  assert.equal(inbox.add({id:"d",title:"D",group:"Work"}),false);
  assert.equal(inbox.archive("a"),true);
  assert.equal(inbox.markAllRead(),1);
  assert.equal(inbox.unreadCount,0);
  assert.equal(inbox.undo(),true);
  assert.equal(inbox.unreadCount,1);
  assert.deepEqual(inbox.snapshot().map(x=>x.id),["a","b","c"]);
  inbox.dispose();inbox.dispose();
  assert.deepEqual(inbox.snapshot(),[]);
  assert.equal(inbox.add({id:"d",title:"D",group:"Work"}),false);
  assert.equal(inbox.canUndo,false);
});
test("inbox rejects invalid metadata and duplicate ids",()=>{
  assert.throws(()=>createLocalInbox([],{capacity:0}));
  assert.throws(()=>createLocalInbox([{id:"x",title:"",group:"Work"}]));
  assert.throws(()=>createLocalInbox([{id:"x",title:"X",group:"Work",read:1}]));
  const inbox=createLocalInbox([{id:"x",title:"X",group:"Work"}]);
  assert.equal(inbox.add({id:"x",title:"Other",group:"Work"}),false);
});

test("shared web and Flutter notification lifecycle trace", async()=>{
  const {readFile}=await import("node:fs/promises");
  const fixture=JSON.parse(await readFile(new URL("../flutter/gc_ui_expressive/test/fixtures/notification_lifecycle.json",import.meta.url),"utf8"));
  const inbox=createLocalInbox(fixture.items,{capacity:fixture.capacity});
  for(const step of fixture.steps){
    let result;
    switch(step.op){
      case "add": result=inbox.add(step.item);break;
      case "read": result=inbox.read(step.id);break;
      case "archive": result=inbox.archive(step.id);break;
      case "markAllRead": result=inbox.markAllRead();break;
      case "undo": result=inbox.undo();break;
      case "dispose": inbox.dispose();result=null;break;
      default: throw Error("Unknown trace operation");
    }
    assert.equal(result,step.result,JSON.stringify(step));
    assert.deepEqual(inbox.snapshot().map(n=>n.id),step.ids);
    assert.equal(inbox.unreadCount,step.unread);
    assert.equal(inbox.canUndo,step.undo);
  }
});
