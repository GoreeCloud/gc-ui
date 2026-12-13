import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAppServer} from '../server.mjs';
import http from 'node:http';
test('built workspace is local, exact-path, read-only and denies unexpected hosts',async()=>{
 const server=await createAppServer();
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const response=await fetch(base+'/');
  assert.equal(response.status,200);
  const body=await response.text();
  assert.match(response.headers.get('content-security-policy'),/connect-src 'none'/);
  assert.match(response.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(body,/\.\/assets\//);
  const js=body.match(/src="\.\/(assets\/[^"]+\.js)"/)[1];
  assert.equal((await fetch(base+'/'+js)).status,200);
  assert.deepEqual(await (await fetch(base+'/healthz')).json(),{status:'ok'});
  assert.equal((await fetch(base+'/',{method:'HEAD'})).status,200);
  assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
  for(const route of ['/package.json','/src/main.jsx','/assets/../server.mjs','/assets/%2e%2e%2fserver.mjs','/healthz?test=1','/unknown'])assert.equal((await fetch(base+route)).status,404);
  const status=await new Promise((r,j)=>http.get(base+'/',{headers:{Host:'unexpected.example.invalid'}},res=>{res.resume();r(res.statusCode);}).on('error',j));
  assert.equal(status,421);
 }finally{await new Promise(r=>server.close(r));}
});
test('allowed host rejects URL and path inputs',async()=>{
 await assert.rejects(createAppServer({allowedHost:'https://example.invalid'}),/Invalid/);
});
