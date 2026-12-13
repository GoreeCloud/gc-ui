import {test} from "node:test";
import assert from "node:assert/strict";
import {readTextStream,scrollPercent} from "../src/feedback.js";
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

async function promptlyRejects(promise, expected) {
  let timer;
  try {
    await assert.rejects(Promise.race([promise,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error("Cancellation stalled")),500);
    })]),expected);
  } finally { clearTimeout(timer); }
}

test("abort rejects promptly even if the underlying cancellation never settles",async()=>{
  const controller=new AbortController();
  let cancellations=0, reason;
  const response=new Response(new ReadableStream({cancel(value){
    cancellations++;reason=value;return new Promise(()=>{});
  }}));
  const promise=readTextStream(response,{signal:controller.signal});
  const error=new Error("Caller cancelled");
  controller.abort(error);
  await promptlyRejects(promise,error);
  assert.equal(cancellations,1);
  assert.equal(reason,error);
  assert.equal(response.body.locked,false);
});

test("oversize and callback failures release reader even when cancellation stalls",async()=>{
  for(const kind of ["oversize","callback"]) {
    let cancellations=0;
    const response=new Response(new ReadableStream({
      start(c){c.enqueue(new TextEncoder().encode("content"));},
      cancel(){cancellations++;return new Promise(()=>{});}
    }));
    const options=kind==="oversize"?{limit:1}:{onChunk(){throw new Error("Render failed");}};
    await promptlyRejects(readTextStream(response,options),kind==="oversize"?/exceeds configured limit/:/Render failed/);
    assert.equal(cancellations,1);
    assert.equal(response.body.locked,false);
  }
});

test("callback-triggered cancellation cannot return successful completion",async()=>{
  const controller=new AbortController();
  const response=new Response("complete");
  await assert.rejects(readTextStream(response,{signal:controller.signal,onChunk(){controller.abort();}}),{name:"AbortError"});
  assert.equal(response.body.locked,false);
});
