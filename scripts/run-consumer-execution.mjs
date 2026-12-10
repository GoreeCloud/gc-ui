#!/usr/bin/env node
// Trusted local pilot only. Never use this runner to execute unreviewed source or dependencies.
import {createHash} from "node:crypto";
import {existsSync,lstatSync,readFileSync,readdirSync,realpathSync,mkdirSync,writeFileSync} from "node:fs";
import {isAbsolute,resolve,join,dirname} from "node:path";
import {pathToFileURL,fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {gitBlobSha} from "./consumer-conformance.mjs";
import {getConsumerContract,inspectConsumerRun,consumerReceiptBytes} from "./consumer-run-evidence.mjs";
const insist=(ok,msg)=>{if(!ok)throw new Error(msg)};
const digest=b=>createHash("sha256").update(b).digest("hex");
const safePath=s=>typeof s==="string"&&s.length<=200&&s.split("/").every(p=>/^[A-Za-z0-9_.-]+$/.test(p)&&p!=="."&&p!=="..");
const engines=["chromium","firefox","webkit"];
function directory(path){
  insist(isAbsolute(path)&&resolve(path)===path&&realpathSync(path)===path&&lstatSync(path).isDirectory(),"Expected absolute regular directory");
}
function read(path,max=16*1024*1024){
  const before=lstatSync(path);
  insist(before.isFile()&&before.size>0&&before.size<=max,"Expected bounded regular file");
  const b=readFileSync(path),after=lstatSync(path);
  insist(b.length===before.size&&after.size===before.size&&after.mtimeMs===before.mtimeMs&&after.ctimeMs===before.ctimeMs,"File changed during read");
  return b;
}
function tree(root,ignored=[]){
  directory(root);
  const result=new Map();let total=0;
  function walk(dir,prefix="",depth=0){
    insist(depth<12,"Tree too deep");
    for(const name of readdirSync(dir).sort()){
      if(!prefix&&ignored.includes(name))continue;
      const rel=prefix+name,p=join(dir,name),st=lstatSync(p);
      insist(safePath(rel),"Unexpected filename");
      if(st.isDirectory())walk(p,rel+"/",depth+1);
      else{
        insist(result.size<250,"Too many files");
        const bytes=read(p);total+=bytes.length;insist(total<=128*1024*1024,"Tree size exceeds bound");
        result.set(rel,bytes);
      }
    }
  }
  walk(root);
  return result;
}
export function validateSource(root,manifest){
  insist(manifest.schema==="gc.consumer-execution-inputs.v1"&&((manifest.contractId==="database-web-phase15"&&manifest.repository==="GoreeCloud/database"&&manifest.sourceRoot==="apps/web"&&manifest.build==="typescript-vite")||(manifest.contractId==="calendar-web-phase10"&&manifest.repository==="GoreeCloud/calendar"&&manifest.sourceRoot==="web-client"&&manifest.build==="vite"))&&manifest.harnessPath==="scripts/content-first-render.mjs"&&/^[a-f0-9]{40}$/.test(manifest.sourceSha),"Unsupported execution manifest");
  insist(Array.isArray(manifest.files)&&manifest.files.length>0&&manifest.files.length<=100,"Invalid source inventory");
  const actual=tree(root,["node_modules","dist","tsconfig.tsbuildinfo"]);
  insist(actual.size===manifest.files.length,"Unexpected source inventory");
  const seen=new Set(),receipts=[];
  for(const f of manifest.files){
    insist(safePath(f.path)&&!seen.has(f.path)&&/^[a-f0-9]{40}$/.test(f.blobSha),"Invalid source entry");
    seen.add(f.path);
    const b=actual.get(f.path);
    insist(b&&b.length===f.bytes&&gitBlobSha(b)===f.blobSha,"Source mismatch: "+f.path);
    receipts.push({...f,sha256:digest(b)});
  }
  insist(seen.has(manifest.harnessPath)&&seen.has("package-lock.json")&&seen.has("package.json"),"Incomplete required source");
  return receipts;
}
export function snapshotBuild(root){
  const files=tree(root);
  insist(files.has("index.html")&&files.size>1&&[...files.keys()].some(p=>p.endsWith(".js")),"Missing build outputs");
  return [...files].map(([path,b])=>({path,bytes:b.length,sha256:digest(b)}));
}
export function unchanged(before,after,label){
  insist(JSON.stringify(before)===JSON.stringify(after),label+" changed during execution");
}
function identity(path,max=512*1024*1024){
  insist(isAbsolute(path),"Absolute executable/module path required");
  const real=realpathSync(path),b=read(real,max);
  return {bytes:b.length,sha256:digest(b)};
}
function execute(root,out,modulePath,binaries,calendar=false){
  directory(root);
  insist(isAbsolute(out)&&resolve(out)===out&&!existsSync(out),"Fresh absolute output directory required");
  directory(dirname(out));
  insist(out!==root&&!out.startsWith(root+"/"),"Evidence must be outside source");
  const inputBytes=readFileSync(new URL(calendar?"../registry/calendar-execution-inputs.v1.json":"../registry/consumer-execution-inputs.v1.json",import.meta.url));
  const manifest=JSON.parse(inputBytes);
  const registryBytes=readFileSync(new URL("../registry/consumer-run-contracts.v1.json",import.meta.url));
  const c=getConsumerContract(registryBytes,manifest.contractId);
  insist(c.repository===manifest.repository&&c.sourceSha===manifest.sourceSha&&c.harness.path===manifest.sourceRoot+"/"+manifest.harnessPath&&manifest.files.find(f=>f.path===manifest.harnessPath)?.blobSha===c.harness.blobSha,"Contract and input binding mismatch");
  const sources=validateSource(root,manifest);
  insist(!existsSync(join(root,"dist"))&&!existsSync(join(root,"tsconfig.tsbuildinfo")),"Fresh build required");
  directory(join(root,"node_modules"));
  const buildEntrypoints=manifest.build==="typescript-vite"?["node_modules/typescript/bin/tsc","node_modules/vite/bin/vite.js"]:["node_modules/vite/bin/vite.js"];
  const buildTools=buildEntrypoints.map(path=>({path,...identity(join(root,path),2*1024*1024)}));
  const moduleIdentity=identity(modulePath,2*1024*1024);
  const pwVersion=JSON.parse(read(join(dirname(realpathSync(modulePath)),"package.json"),2*1024*1024)).version;
  insist(typeof pwVersion==="string"&&/^\d+\.\d+\.\d+$/.test(pwVersion),"Unexpected Playwright version");
  const browserInputs=binaries.map((path,i)=>({engine:engines[i],entrypoint:identity(path)}));
  const nodeIdentity=identity(process.execPath);
  mkdirSync(out,{mode:0o700});mkdirSync(join(out,"home"),{mode:0o700});mkdirSync(join(out,"tmp"),{mode:0o700});
  // No inherited credentials, NODE_OPTIONS, npm config, or proxy environment.
  const env={PATH:"/usr/bin:/bin",HOME:join(out,"home"),TMPDIR:join(out,"tmp"),LANG:"C.UTF-8",TZ:"UTC",CI:"1"};
  const steps=[],start=new Date().toISOString();
  function run(label,args,extra={}){
    const started=new Date().toISOString();
    const r=spawnSync(process.execPath,args,{cwd:root,env:{...env,...extra},timeout:180000,maxBuffer:1024*1024,encoding:"utf8",windowsHide:true});
    // Deliberately omit raw stdout/stderr, absolute paths and inherited environment values.
    insist(!r.error&&r.status===0&&!r.signal,label+" failed or timed out");
    steps.push({label,started,finished:new Date().toISOString(),exitCode:0});
  }
  if(manifest.build==="typescript-vite")run("typescript",[join(root,buildEntrypoints[0]),"-b"]);
  run("vite",[join(root,"node_modules/vite/bin/vite.js"),"build"]);
  unchanged(sources,validateSource(root,manifest),"Source");
  const build=snapshotBuild(join(root,"dist"));
  const engineFiles=new Map();
  for(const [i,engine] of engines.entries()){
    const evidence=join(out,engine);
    run(engine,[join(root,manifest.harnessPath)],{PLAYWRIGHT_MODULE:modulePath,ENGINE:engine,ENGINE_BIN:binaries[i],EVIDENCE:evidence});
    unchanged(sources,validateSource(root,manifest),"Source");
    unchanged(build,snapshotBuild(join(root,"dist")),"Build");
    unchanged(browserInputs[i].entrypoint,identity(binaries[i]),"Browser entrypoint");
    engineFiles.set(engine,tree(evidence));
  }
  unchanged(moduleIdentity,identity(modulePath,2*1024*1024),"Playwright entrypoint");
  unchanged(buildTools,buildEntrypoints.map(path=>({path,...identity(join(root,path),2*1024*1024)})),"Build entrypoints");
  unchanged(nodeIdentity,identity(process.execPath),"Node entrypoint");
  const receipt=inspectConsumerRun({registryBytes,contractId:c.id,repository:c.repository,sourceSha:c.sourceSha,harnessBytes:read(join(root,manifest.harnessPath)),engineFiles});
  const bytes=consumerReceiptBytes(receipt);
  writeFileSync(join(out,"consumer-receipt.json"),bytes,{flag:"wx",mode:0o600});
  const execution={schema:"gc.consumer-execution-receipt.v1",contractId:c.id,repository:c.repository,sourceSha:c.sourceSha,inputManifestSha256:digest(inputBytes),registrySha256:digest(registryBytes),sources,build,tools:{nodeVersion:process.version,nodeEntrypoint:nodeIdentity,platform:process.platform,arch:process.arch,playwrightVersion:pwVersion,playwrightEntrypoint:moduleIdentity,buildEntrypoints:buildTools,browsers:browserInputs},started:start,finished:new Date().toISOString(),steps,consumerReceiptSha256:digest(bytes),regressionCases:receipt.regressionCases,screenshotCount:receipt.screenshotCount,resultFiles:receipt.resultFiles,provenance:"local-execution-observed",signed:false,acceptance:"not-assessed",limitations:["trusted-local-host","dependency-tree-not-attested","browser-installation-not-attested","no-os-network-sandbox","local-clock-not-attested"]};
  const executionBytes=Buffer.from(JSON.stringify(execution,null,2)+"\n");
  writeFileSync(join(out,"execution-receipt.json"),executionBytes,{flag:"wx",mode:0o600});
  console.log(JSON.stringify({executionReceiptSha256:digest(executionBytes),consumerReceiptSha256:digest(bytes),regressionCases:receipt.regressionCases,screenshotCount:receipt.screenshotCount,resultFiles:receipt.resultFiles,acceptance:execution.acceptance,provenance:execution.provenance}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2);
    const calendar=args.at(-1)==="--calendar";if(calendar)args.pop();
    const [root,out,pw,...binaries]=args;
    insist(args.length===6&&binaries.length===3&&[root,out,pw,...binaries].every(isAbsolute),"Usage: node scripts/run-consumer-execution.mjs ABS_SOURCE_ROOT ABS_NEW_OUTPUT ABS_PLAYWRIGHT_MODULE ABS_CHROMIUM ABS_FIREFOX ABS_WEBKIT [--calendar]");
    execute(root,out,pw,binaries,calendar);
  }catch(e){console.error("Consumer execution rejected: "+String(e?.message||e));process.exitCode=1;}
}
