import {test} from "node:test";
import assert from "node:assert/strict";
import {createStudioDraft} from "../lab/theme-studio.js";
import {createThemeVault,vaultKey,VAULT_CAPACITY,VAULT_LIMIT} from "../lab/theme-vault.js";
function fixture(){
 const data=new Map([["unrelated","keep"]]),writes=[];
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v);},removeItem:k=>{writes.push(k);data.delete(k);}};
 return {data,writes,store,vault:createThemeVault(()=>store)};
}
test("explicit save, immutable restored collection, isolated removal and empty-key cleanup",()=>{
 const f=fixture(),d=createStudioDraft("dune");assert.equal(f.vault.read().status,"ready");assert.equal(f.writes.length,0);
 assert.equal(f.vault.save(f.vault.read(),d),"ok");
 const r=createThemeVault(()=>f.store).read();assert.deepEqual(r.themes,[d]);assert.ok(Object.isFrozen(r.themes[0].light));
 assert.equal(f.vault.remove(r,d.name),"ok");assert.deepEqual([...f.data],[["unrelated","keep"]]);assert.ok(f.writes.every(k=>k===vaultKey));
});
test("reject duplicates, unqualified drafts and stale revisions; no implicit overwrite",()=>{
 const f=fixture(),d=createStudioDraft("tidal"),initial=f.vault.read();
 assert.equal(f.vault.save(initial,d),"ok");assert.equal(f.vault.save(initial,createStudioDraft("dune")),"changed");
 assert.equal(f.vault.save(f.vault.read(),{...d,name:d.name.toUpperCase()}),"duplicate");
 d.dark.text=d.dark.canvas;assert.equal(f.vault.save(f.vault.read(),d),"unqualified");assert.equal(f.writes.length,1);
 assert.equal(f.vault.remove(initial,"Tidal custom"),"changed");
});
test("capacity is enforced without eviction",()=>{
 const f=fixture();for(let i=0;i<VAULT_CAPACITY;i++)assert.equal(f.vault.save(f.vault.read(),{...createStudioDraft("dune"),name:"Theme "+i}),"ok");
 assert.equal(f.vault.save(f.vault.read(),createStudioDraft("tidal")),"full");assert.equal(f.vault.read().themes.length,VAULT_CAPACITY);
});
test("corrupt, oversized, duplicate and unqualified stored collections remain untouched",()=>{
 const f=fixture(),d=createStudioDraft("dune"),bad=createStudioDraft("tidal");bad.dark.text=bad.dark.canvas;
 for(const raw of ["{"," ".repeat(VAULT_LIMIT+1),JSON.stringify({version:2,themes:[]}),JSON.stringify({version:1,themes:[d,d]}),JSON.stringify({version:1,themes:[bad]})]){
  f.data.set(vaultKey,raw);const r=f.vault.read();assert.equal(r.status,"invalid");assert.equal(f.vault.save(r,d),"invalid");assert.equal(f.vault.remove(r,d.name),"invalid");assert.equal(f.data.get(vaultKey),raw);
 }assert.equal(f.writes.length,0);
});
test("denied and silent storage failures never report success",()=>{
 const f=fixture(),d=createStudioDraft("tidal"),deny=createThemeVault(()=>{throw Error("denied")});
 assert.equal(deny.read().status,"unavailable");assert.equal(deny.save(deny.read(),d),"unavailable");
 f.store.setItem=()=>{};assert.equal(f.vault.save(f.vault.read(),d),"unavailable");
 f.data.set(vaultKey,JSON.stringify({version:1,themes:[d]}));f.store.removeItem=()=>{};assert.equal(f.vault.remove(f.vault.read(),d.name),"unavailable");
});
