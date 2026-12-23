#!/usr/bin/env node
/**
 * Release gate for the optional Keyline icon package. Publishes nothing.
 * Keyline ships as an extra file of the GoreeCloud UI release with the same version, never through npm.
 */
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,realpathSync,rmSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {isAbsolute,join,relative,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {PUBLISHED_RELEASES,validateGateRecord} from "./release-gate-core.mjs";
import {buildKeyline,checkKeyline} from "./keyline-assets.mjs";
import {verifyKeylinePackage} from "./verify-keyline-package.mjs";

export const KEYLINE_GATES=Object.freeze(["upstream-source","reproducible-package","candidate-ci","icon-acceptance","release-record"]);
const root=fileURLToPath(new URL("../",import.meta.url)),read=p=>JSON.parse(readFileSync(join(root,p),"utf8"));

/** Pure decision. `live` holds the results of the checks this command runs itself. */
export function evaluateKeylineRelease({pkg,main,sha=null,clean=false,live={},evidence=null}){
  const blockers=[],need=(ok,message)=>{if(!ok)blockers.push(message);};
  need(pkg?.name==="@goreecloud/ui-keyline"&&pkg.private===true,"The package must stay private so npm refuses it");
  need(/^\d+\.\d+\.\d+$/.test(pkg?.version??""),"A development version cannot be released");
  need(pkg?.version===main?.version,"Keyline must have the same version as GoreeCloud UI");
  need(!Object.hasOwn(PUBLISHED_RELEASES,pkg?.version??""),"This version is already published; a release cannot gain files later");
  need(/^[a-f0-9]{40}$/.test(sha??""),"Exact source revision unavailable");
  need(clean===true,"The working tree is not clean");
  need(live.package===true,"The package check did not pass");
  need(live.upstream===true,"The icons were not compared with the original package; use --upstream");
  if(evidence===null)for(const id of KEYLINE_GATES)blockers.push("Open gate: "+id);
  else need(validateGateRecord(evidence,{name:pkg?.name,version:pkg?.version,sha,ids:KEYLINE_GATES}),"The evidence record is invalid or belongs to another revision");
  return {name:pkg?.name,version:pkg?.version,ready:blockers.length===0,blockers};
}
/** Compares every icon file with one rebuilt from the original npm archive, after checking its recorded hash. */
export function matchesUpstream(archive,{integrity,assets,names}){
  const data=readFileSync(archive);
  if("sha512-"+createHash("sha512").update(data).digest("base64")!==integrity)throw new Error("This is not the recorded original icon archive");
  const temp=mkdtempSync(join(tmpdir(),"gc-ui-keyline-upstream-"));
  try{
    execFileSync("tar",["-xzf",archive,"-C",temp,"package/icons.json"],{timeout:60000});
    const built=buildKeyline(JSON.parse(readFileSync(join(temp,"package/icons.json"),"utf8")));
    return JSON.stringify(built.names)===JSON.stringify(names)&&Object.keys(assets).length===Object.keys(built.files).length&&
      Object.entries(built.files).every(([variant,text])=>assets[variant]?.sha256===createHash("sha256").update(text).digest("hex"));
  }finally{rmSync(temp,{recursive:true,force:true});}
}
function loadEvidence(input){
  if(!input)return null;
  if(!isAbsolute(input))throw new Error("The evidence path must be absolute");
  const path=realpathSync(input),out=relative(root,path);
  if(!out.startsWith(".."+sep)&&!isAbsolute(out))throw new Error("Evidence must be outside the repository");
  if(!statSync(path).isFile()||statSync(path).size>262144)throw new Error("Invalid evidence file");
  return JSON.parse(readFileSync(path,"utf8"));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode,flag,archive,...rest]=process.argv.slice(2);
  if(!["--status","--require-ready"].includes(mode)||rest.length||(flag!==undefined&&(flag!=="--upstream"||!archive||!isAbsolute(archive)))){
    console.error("Usage: keyline-release.mjs --status|--require-ready [--upstream /absolute/path/original.tgz]");process.exit(2);
  }
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",timeout:10000}).trim(),live={},problems=[];
  let sha=null,clean=false,evidence=null;
  const attempt=work=>{try{work();}catch(error){problems.push(String(error.message||error).split("\n")[0]);}};
  attempt(()=>{sha=git("rev-parse","--verify","HEAD");clean=git("status","--porcelain","--untracked-files=normal")==="";});
  attempt(()=>{checkKeyline();live.sha256=verifyKeylinePackage().sha256;live.package=true;});
  if(archive)attempt(()=>{const registry=read("packages/keyline/assets/keyline-registry.json");live.upstream=matchesUpstream(archive,{integrity:registry.source.integrity,assets:registry.assets,names:registry.names});});
  attempt(()=>{evidence=loadEvidence(process.env.GC_UI_KEYLINE_EVIDENCE_FILE);});
  const result=evaluateKeylineRelease({pkg:read("packages/keyline/package.json"),main:read("package.json"),sha,clean,live,evidence});
  result.blockers.push(...problems);result.ready=result.blockers.length===0;
  if(mode==="--status")console.log(JSON.stringify({...result,sourceSha:sha,...live,published:false},null,2));
  else if(result.ready)console.log("Keyline "+result.version+" record validated for "+sha+". Open and check the linked evidence before any release");
  else{console.error("Keyline "+result.version+" blocked:\n"+result.blockers.map(b=>"- "+b).join("\n"));process.exitCode=1;}
}
