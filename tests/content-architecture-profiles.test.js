import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../registry/"+p,import.meta.url),"utf8"));
const registry=read("content-architecture-profiles.v1.json");
const catalogue=read("content-first-layouts.v1.json");
test("profiles preserve design authority and do not assert acceptance",()=>{
  assert.equal(registry.authority,catalogue.authority);
  assert.equal(registry.criterion,catalogue.criterion);
  assert.equal(registry.waivable,false);
  assert.equal(registry.status,"proposed-workflow-guidance-not-consumer-acceptance");
  assert.equal(registry.profiles.length,30);
  assert.equal(new Set(registry.profiles.map(p=>p.id)).size,30);
  const layouts=new Set(catalogue.layouts.map(l=>l.id));
  for(const p of registry.profiles){
    assert.match(p.id,/^[a-z]+(?:-[a-z]+)*$/);
    assert.equal(p.status,"not-audited");
    assert.ok(layouts.has(p.primary));
    assert.ok(p.secondary.every(x=>layouts.has(x)&&x!==p.primary));
    assert.equal(new Set(p.secondary).size,p.secondary.length);
    for(const key of ["name","workflow","compact"])assert.ok(typeof p[key]==="string"&&p[key].trim());
  }
});
test("mandatory platform domains and sensitive workflows retain explicit boundaries",()=>{
  const profiles=new Map(registry.profiles.map(p=>[p.id,p]));
  for(const id of ["ui","mesh","identity","open-sync","wardveil","goreeshield"])assert.ok(profiles.has(id));
  assert.match(profiles.get("vault").compact,/masked/);
  assert.match(profiles.get("health").compact,/consent/);
  assert.match(profiles.get("backup").compact,/restore/);
});
