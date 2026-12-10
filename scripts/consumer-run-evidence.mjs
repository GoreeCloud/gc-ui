// Offline, retrospective consumer evidence. Not a run attestation or visual approval.
import {createHash} from "node:crypto";
import {gitBlobSha} from "./consumer-conformance.mjs";
import {pngReceipt} from "./record-browser-evidence.mjs";

const digest=b=>createHash("sha256").update(b).digest("hex");
const insist=(ok,msg)=>{if(!ok)throw new Error(msg)};
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const slug=s=>typeof s==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=100;
function fields(o,keys){
  insist(o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),"Unexpected evidence fields");
}
function unique(a,p,min=1,max=100){
  insist(Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(p)&&new Set(a).size===a.length,"Invalid or duplicate contract entries");
}
function exact(actual,expected,msg){
  insist(actual.length===expected.length&&new Set(actual).size===actual.length&&actual.every(x=>expected.includes(x)),msg);
}
function json(b){
  insist(Buffer.isBuffer(b)&&b.length>0&&b.length<=1024*1024,"Invalid JSON evidence size");
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b));
}
export function getConsumerContract(registryBytes,id){
  const registry=json(registryBytes);
  fields(registry,["schema","contracts"]);
  insist(registry.schema==="gc.consumer-run-contracts.v1"&&Array.isArray(registry.contracts)&&registry.contracts.length>0&&registry.contracts.length<=50,"Invalid registry");
  unique(registry.contracts.map(c=>c.id),slug);
  const c=registry.contracts.find(c=>c.id===id);
  insist(c,"Unknown consumer contract");
  fields(c,["id","repository","sourceSha","harness","layout","widths","engines","variants","states","suites"]);
  fields(c.harness,["path","blobSha"]);
  insist(/^GoreeCloud\/[A-Za-z0-9_-]+$/.test(c.repository)&&sha(c.sourceSha)&&sha(c.harness.blobSha)&&typeof c.harness.path==="string"&&/^[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*\.mjs$/.test(c.harness.path),"Invalid source binding");
  insist(["calendar","database"].includes(c.layout),"Unsupported layout adapter");
  unique(c.widths,n=>Number.isSafeInteger(n)&&n>=100&&n<=8000,1,10);
  exact(c.engines,["chromium","firefox","webkit"],"Three-engine coverage required");
  unique(c.variants,slug,1,10);unique(c.states,slug,1,20);
  insist(Array.isArray(c.suites)&&c.suites.length<=20,"Invalid suites");
  unique(c.suites.map(s=>s.file),slug,0,20);
  for(const s of c.suites){
    fields(s,["file","prefix","cases","captures"]);
    insist(s.prefix===""||(typeof s.prefix==="string"&&s.prefix.endsWith("-")&&slug(s.prefix.slice(0,-1))),"Invalid capture prefix");
    unique(s.cases,slug);unique(s.captures,slug,0);
    insist(s.captures.every(x=>s.cases.includes(x)),"Unknown captured case");
  }
  return c;
}
function layoutRow(r,c,engine){
  const variantKey=c.layout==="calendar"?"colorScheme":"scope";
  const common=["engine","width",variantKey,"state","viewport","documentWidth","panels"];
  fields(r,c.layout==="calendar"?[...common,"targets"]:[...common,"disconnect","stats","status"]);
  insist(r.engine===engine&&c.widths.includes(r.width)&&c.variants.includes(r[variantKey])&&c.states.includes(r.state),"Unexpected matrix row");
  insist(r.viewport===r.width&&Number.isSafeInteger(r.documentWidth)&&r.documentWidth>=r.width&&r.documentWidth<=r.width+1,"Document overflow or invalid viewport");
  insist(Array.isArray(r.panels)&&r.panels.length<=100,"Invalid panels");
  if(c.layout==="calendar"){
    for(const p of r.panels){fields(p,["radius","border"]);insist(p.radius==="0px"&&["0px","1px"].includes(p.border),"Enclosing panel geometry");}
    insist(Array.isArray(r.targets)&&r.targets.length<=1000,"Invalid targets");
    for(const t of r.targets){
      fields(t,["kind","height"]);
      insist(["month","time","agenda"].includes(t.kind)&&Number.isSafeInteger(t.height)&&t.height>=0&&t.height<=8000,"Invalid target");
      insist(t.kind!=="agenda"||t.height>=44,"Agenda target below threshold");
    }
  }else{
    insist(Array.isArray(r.stats)&&r.stats.length<=100&&r.stats.every(v=>v==="0px")&&r.panels.every(v=>v==="0px"),"Decorative enclosure");
    insist(r.state==="login"?r.disconnect===false&&r.status===null:r.disconnect===true&&r.status==="Verified scope","Incorrect access or disconnect state");
  }
  return engine+"-"+r.width+"-"+r[variantKey]+"-"+r.state+".png";
}
export function inspectConsumerRun({registryBytes,contractId,repository,sourceSha,harnessBytes,engineFiles}){
  const c=getConsumerContract(registryBytes,contractId);
  insist(repository===c.repository&&sourceSha===c.sourceSha&&gitBlobSha(harnessBytes)===c.harness.blobSha,"Repository, source or harness mismatch");
  insist(engineFiles instanceof Map,"Expected engine evidence map");
  exact([...engineFiles.keys()],c.engines,"Missing or unexpected engines");
  let regressionCases=0,screenshotCount=0,resultFiles=0;
  const engines=[];
  for(const engine of c.engines){
    const files=engineFiles.get(engine);
    insist(files instanceof Map&&files.size<=250,"Invalid engine inventory");
    const captures=new Map(),results=new Set([engine+".json"]);
    for(const w of c.widths)for(const v of c.variants)for(const state of c.states){
      const name=engine+"-"+w+"-"+v+"-"+state+".png";
      insist(!captures.has(name),"Duplicate capture contract");captures.set(name,w);
    }
    const rows=json(files.get(engine+".json"));
    insist(Array.isArray(rows)&&rows.length===captures.size,"Incomplete layout matrix");
    exact(rows.map(r=>layoutRow(r,c,engine)),[...captures.keys()],"Duplicate or missing layout scenario");
    let count=rows.length;
    for(const s of c.suites){
      const name=engine+"-"+s.file+".json";
      insist(!results.has(name),"Duplicate result file");results.add(name);
      const cases=json(files.get(name));
      insist(Array.isArray(cases)&&cases.length===s.cases.length,"Incomplete suite");
      for(const row of cases){fields(row,["scenario","result"]);insist(row.result==="passed","Unsuccessful case");}
      exact(cases.map(row=>row.scenario),s.cases,"Duplicate or unexpected case");
      count+=cases.length;
      for(const cap of s.captures){
        const filename=engine+"-"+s.prefix+cap+".png";
        insist(!captures.has(filename),"Duplicate capture contract");captures.set(filename,390);
      }
    }
    exact([...files.keys()],[...results,...captures.keys()],"Missing or unexpected evidence file");
    const receipts=[];
    let total=0;
    for(const name of [...files.keys()].sort()){
      const bytes=files.get(name);
      insist(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=16*1024*1024,"Invalid evidence file size");
      total+=bytes.length;insist(total<=128*1024*1024,"Evidence exceeds bounded inventory");
      if(captures.has(name)){
        // Reuse the existing PNG header/dimension/hash helper with a reserved name.
        const p=pngReceipt("gc-ui-consumer-"+name,bytes);
        insist(p.width===captures.get(name)&&p.height>=900,"Capture dimensions mismatch");
        receipts.push({...p,name});
      }else receipts.push({name,bytes:bytes.length,sha256:digest(bytes)});
    }
    regressionCases+=count;screenshotCount+=captures.size;resultFiles+=results.size;
    engines.push({engine,regressionCases:count,screenshots:captures.size,resultFiles:results.size,files:receipts});
  }
  return {schema:"gc.consumer-run-receipt.v1",contractId,repository,sourceSha,harnessBlobSha:c.harness.blobSha,harnessSha256:digest(harnessBytes),registrySha256:digest(registryBytes),provenance:"retrospective-caller-supplied",signed:false,acceptance:"not-assessed",visualReviewRequired:true,regressionCases,screenshotCount,resultFiles,engines};
}
// Stable byte encoding used by the local recorder and independently pinned digests.
export function consumerReceiptBytes(receipt){
  return Buffer.from(JSON.stringify(receipt,null,2)+"\n","utf8");
}
export function verifyConsumerRunDigest(input,expectedDigest){
  insist(typeof expectedDigest==="string"&&/^[0-9a-f]{64}$/.test(expectedDigest),"Invalid expected receipt digest");
  const actual=inspectConsumerRun(input);
  insist(digest(consumerReceiptBytes(actual))===expectedDigest,"Receipt digest mismatch: evidence changed or incorrect expected digest");
  return actual;
}
export function verifyConsumerRun(input,expected){
  const actual=inspectConsumerRun(input);
  // Canonical receipts are produced by this module, not by an untrusted runner.
  insist(JSON.stringify(actual)===JSON.stringify(expected),"Receipt mismatch: evidence changed or incorrect expected receipt");
  return actual;
}
