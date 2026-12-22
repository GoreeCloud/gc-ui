import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createApplicationAbout} from "../lab/application-about.js";
const registry=JSON.parse(readFileSync(new URL("../registry/official-links.v1.json",import.meta.url),"utf8"));
const info={name:"Example",externalVersion:"1.0.0",internalVersion:"rev.4",buildId:"17",builtAt:"2026-12-10T12:00:00Z",revision:"a".repeat(40),channel:"candidate",license:"MIT",acknowledgments:[],releaseNotes:["Example update"],knownIssues:[]};
class Node{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";}
  setAttribute(k,v){this.attrs[k]=v;}
  append(...children){this.children.push(...children);}
}
const document={createElement:tag=>new Node(tag)};
const nodes=n=>[n,...n.children.flatMap(nodes)];
const run=(patch={},productId="gc-ui",r=registry)=>createApplicationAbout(document,{info:{...info,...patch},registry:r,productId});
test("accessible semantic About and actual build values",()=>{const root=run();assert.equal(root.attrs["aria-label"],"About Example");const all=nodes(root);assert.equal(all.filter(n=>n.tag==="dt").length,7);for(const v of [info.externalVersion,info.internalVersion,info.buildId,info.builtAt,info.revision,info.channel,info.license])assert.ok(all.some(n=>n.tag==="dd"&&n.textContent===v));});
test("only confirmed official links are clickable; no referrer",()=>{const a=nodes(run()).filter(n=>n.tag==="a");assert.equal(a.length,3);for(const x of a){assert.equal(x.attrs.referrerpolicy,"no-referrer");assert.equal(x.attrs.rel,"noreferrer");assert.equal(x.attrs.target,undefined);}assert.ok(nodes(run()).some(n=>n.textContent==="Pinterest — verification pending"));});
test("unknown product displays pending link rather than guessing",()=>{assert.equal(nodes(run({},"unknown")).filter(n=>n.tag==="a").length,2);});
test("release notes and empty states do not invent release evidence",()=>{const all=nodes(run());assert.equal(all.filter(n=>n.tag==="details").length,3);assert.ok(all.some(n=>n.textContent==="Example update"));assert.ok(all.some(n=>n.textContent==="Known-issue information not supplied"));});
test("invalid missing or impossible build metadata rejected",()=>{for(const patch of [{revision:"unknown"},{builtAt:"2026-02-30T00:00:00Z"},{channel:"unknown"},{license:""},{internalVersion:undefined}])assert.throws(()=>run(patch));});
test("untrusted strings remain literal text",()=>{const x="<img src=x onerror=alert(1)>";const all=nodes(run({releaseNotes:[x]}));assert.ok(all.some(n=>n.tag==="li"&&n.textContent===x));assert.ok(!all.some(n=>n.tag==="img"));});
test("tampered link registry rejected",()=>{const r=structuredClone(registry);r.ecosystem[0].url="https://evil.example";assert.throws(()=>run({},"gc-ui",r));});
test("bounded input and control characters rejected",()=>{assert.throws(()=>run({releaseNotes:Array(31).fill("x")}));assert.throws(()=>run({name:"bad\u202e"}));});
