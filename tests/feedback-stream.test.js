import {test} from "node:test";
import assert from "node:assert/strict";
import {readTextStream,scrollPercent} from "../lab/feedback-stream.js";
test("scroll position clamps overscroll and avoids divide by zero",()=>{
  assert.equal(scrollPercent(50,200,100),50);
  assert.equal(scrollPercent(-5,200,100),0);
  assert.equal(scrollPercent(300,200,100),100);
  assert.equal(scrollPercent(0,100,100),0);
  assert.throws(()=>scrollPercent(NaN,200,100));
});
test("stream counts bytes and decodes split multibyte text",async()=>{
  const bytes=new TextEncoder().encode("Aé日");
  const response=new Response(new ReadableStream({start(c){c.enqueue(bytes.slice(0,2));c.enqueue(bytes.slice(2));c.close();}}));
  const result=await readTextStream(response);
  assert.deepEqual(result,{bytes:bytes.length,text:"Aé日"});
});
test("stream rejects failure, invalid UTF-8, oversize and pre-aborted input",async()=>{
  await assert.rejects(readTextStream(new Response("bad",{status:404})));
  await assert.rejects(readTextStream(new Response(new Uint8Array([255]))));
  await assert.rejects(readTextStream(new Response("abcd"),{limit:3}));
  const controller=new AbortController();controller.abort();
  await assert.rejects(readTextStream(new Response("ok"),{signal:controller.signal}));
});
test("abort cancels an in-flight read",async()=>{
  const controller=new AbortController();let cancelled=false;
  const response=new Response(new ReadableStream({cancel(){cancelled=true;}}));
  const promise=readTextStream(response,{signal:controller.signal});
  controller.abort();
  await assert.rejects(promise,{name:"AbortError"});
  assert.equal(cancelled,true);
});
