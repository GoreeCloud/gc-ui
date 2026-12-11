import test from "node:test";
import assert from "node:assert/strict";
import {createAttachmentSelection} from "../src/attachment-selection.js";
const file=(name,size,lastModified=1)=>({name,size,type:"text/plain",lastModified});
test("attachment limits, duplicate detection and local removal",()=>{
 const s=createAttachmentSelection({maxFiles:2,maxBytes:10});
 assert.equal(s.add([file("one",4),file("one",4),file("two",7)]).rejected,2);
 const result=s.add([file("two",6),file("three",0)]);
 assert.equal(result.rejected,1);
 assert.equal(result.items.length,2);
 assert.equal(s.remove(result.items[0].id),true);
 assert.equal(s.remove(result.items[0].id),false);
 assert.equal(s.files().length,1);
 s.clear();assert.deepEqual(s.snapshot(),[]);
});
test("attachment metadata is inert and immutable; invalid inputs rejected",()=>{
 const s=createAttachmentSelection();
 const f=file("<unsafe>.txt",1);
 const x=s.add([f,null,file("bad",-1)]);
 assert.equal(x.rejected,2);assert.equal(x.items[0].name,"<unsafe>.txt");
 assert.ok(Object.isFrozen(x.items[0]));assert.ok(Object.isFrozen(x.items));
 assert.equal(s.files()[0],f);
 assert.throws(()=>createAttachmentSelection({maxFiles:0}),RangeError);
});
