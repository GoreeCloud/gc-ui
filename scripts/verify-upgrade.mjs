#!/usr/bin/env node
/** Offline rehearsal: published 1.3.0, then this source, then 1.3.0 again. Publishes nothing. */
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {isAbsolute,join,relative} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

const usage="Use --from /absolute/path/goreecloud-ui-1.3.0.tgz";
const PUBLISHED_SHA256="18e929d21dd79b0f3881f70724043b0b334c631b33867d5d9663f58ab873e296";
const [flag,archive,...rest]=process.argv.slice(2);
if(flag!=="--from"||!archive||!isAbsolute(archive)||rest.length)throw new Error(usage);
const sha=data=>createHash("sha256").update(data).digest("hex");
assert.equal(sha(readFileSync(archive)),PUBLISHED_SHA256,"This is not the published 1.3.0 archive");
const root=fileURLToPath(new URL("../",import.meta.url)),read=p=>JSON.parse(readFileSync(join(root,p),"utf8"));
const contract=read("registry/stable-contract-1.3.0.json"),version=read("package.json").version;
const temp=mkdtempSync(join(tmpdir(),"gc-ui-upgrade-")),app=join(temp,"app"),lib=join(app,"node_modules/@goreecloud/ui");
const run=(cmd,args,cwd)=>execFileSync(cmd,args,{cwd,encoding:"utf8",timeout:120000,maxBuffer:1<<24,env:{...process.env,npm_config_cache:join(temp,"cache"),npm_config_update_notifier:"false"}});
const npm=process.platform==="win32"?"npm.cmd":"npm";
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>{assert.ok(e.isDirectory()||e.isFile(),"Unexpected file type");return e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)];});
const files=()=>Object.fromEntries(walk(lib).sort().map(f=>[relative(lib,f),sha(readFileSync(f))]));
const install=file=>run(npm,["install","--offline","--ignore-scripts","--no-audit","--no-fund",file],app);
// The same small program runs against each version, exactly as an app would.
const use=`import * as ui from "@goreecloud/ui/foundation";
import {createRequire} from "node:module";import {readFileSync} from "node:fs";
const r=createRequire(import.meta.url),css=n=>readFileSync(r.resolve("@goreecloud/ui/"+n),"utf8").replace(/\\/\\*[\\s\\S]*?\\*\\//g,"");
const c=JSON.parse(process.argv[2]),lost=[];
for(const n of c.symbols)if(ui[n]===undefined)lost.push(n);
for(const p of Object.keys(c.exports))try{r.resolve("@goreecloud/ui"+p.slice(1))}catch{lost.push(p)}
for(const [f,list] of Object.entries(c.classes)){const have=new Set(Array.from(css(f).matchAll(/\\.(gc-[A-Za-z0-9_-]+)/g),m=>m[1]));for(const n of list)if(!have.has(n))lost.push(n)}
for(const t of c.tokens)if(!css("tokens.css").includes(t+":"))lost.push(t);
for(const i of c.icons)if(!ui.hasIcon(i)||!ui.iconSvg(i).includes("<svg"))lost.push(i);
console.log(JSON.stringify({version:JSON.parse(readFileSync(new URL("./node_modules/@goreecloud/ui/package.json",import.meta.url))).version,lost,accent:ui.getAccentColor("iris")}));`;
try{
  mkdirSync(app);writeFileSync(join(app,"package.json"),'{"name":"upgrade-rehearsal","private":true,"type":"module"}');writeFileSync(join(app,"use.mjs"),use);
  const check=want=>{const got=JSON.parse(run(process.execPath,["use.mjs",JSON.stringify(contract)],app));assert.equal(got.version,want);assert.deepEqual(got.lost,[],want+" is missing something 1.3.0 promised");return got;};
  install(archive);const before=files(),old=check("1.3.0");
  const [meta]=JSON.parse(run(npm,["pack","--json","--offline","--ignore-scripts","--pack-destination",temp],root)),next=join(temp,meta.filename);
  install(next);const during=files(),now=check(version);
  assert.notDeepEqual(during,before);assert.equal(now.accent,old.accent,"A named accent changed");
  install(archive);check("1.3.0");assert.deepEqual(files(),before,"Going back did not restore every 1.3.0 file");
  console.log(JSON.stringify({from:"1.3.0",to:version,candidateSha256:sha(readFileSync(next)),upgrade:"passed",rollback:"every file restored",filesBefore:Object.keys(before).length,filesAfter:Object.keys(during).length,
    changed:Object.keys(during).filter(f=>before[f]!==during[f]),published:false},null,2));
}finally{rmSync(temp,{recursive:true,force:true});}
