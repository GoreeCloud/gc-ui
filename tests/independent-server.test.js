import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initial, transition as t, canonicalOrigin} from "../lab/independent-server-state.js";
test("no configured or implicit default and consent separate from server choice", () => {
  const s = initial();
  assert.deepEqual(t(s,"consent",true),s);
  const saved=t(s,"save","https://A.example:443/");
  assert.deepEqual(saved,{origin:"https://a.example",consent:false});
  const enabled=t(saved,"consent",true);
  assert.equal(enabled.consent,true);
  assert.equal(t(enabled,"save","https://a.example").consent,false);
  assert.deepEqual(t(enabled,"save","https://b.example:8443"),{origin:"https://b.example:8443",consent:false});
  assert.deepEqual(t(enabled,"clear"),s);
  assert.equal(t(enabled,"consent",false).consent,false);
  assert.deepEqual(t({origin:null,consent:true},"consent",true),s);
});
test("reject ambiguous, credential-bearing, malformed and non-HTTPS origins",()=>{
  for(const raw of [null,"","http://a.example","https://user:synthetic@a.example","https://a.example/path","https://a.example?","https://a.example#","https://a.example:0","https://a.example:65536","https://a.example:0443","https://a.example:","https://127.0.0.1","https://127.1","https://0x7f000001","https://[::1]","https://a..example","https://a.example.","https://%61.example","https://a.example\\@evil.example"]){
    assert.equal(canonicalOrigin(raw),null);
    assert.deepEqual(t(initial(),"save",raw),initial());
  }
});
test("lab native accessible controls and no transport or persistence",()=>{
  const html=readFileSync(new URL("../lab/independent-server.html",import.meta.url),"utf8");
  const js=readFileSync(new URL("../lab/independent-server.js",import.meta.url),"utf8");
  assert.match(html,/<label for="server-origin">/);
  assert.match(html,/id="server-consent" type="checkbox" disabled/);
  assert.match(html,/role="alert"/);
  assert.match(html,/role="status"/);
  assert.doesNotMatch(html,/class="[^"]*gc-card/);
  assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|innerHTML/);
});
