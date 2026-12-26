/** Pure, no-network validation of each release's own gates. */
const PUBLISHED_1_0_SHA="31513cd3fd72c760b4540cd864fd0e0d87446d95";
/** Released versions and their exact source. They can never be published again. */
export const PUBLISHED_RELEASES=Object.freeze({"1.0.0":PUBLISHED_1_0_SHA,"1.1.0":"62ba36999a7adde2636e69a6492d129012029a38",
  "1.2.0":"a7a4028de66309b98f14b59fac939d22fc0554df","1.3.0":"d5453dba7bf9dd2be63e0c528c3aae874fef9f37"});
/** Each later release has its own scope and rollback version. */
const TRACKS=Object.freeze({
  "1.1.0":Object.freeze({from:"1.0.0",scopeId:"content-first-web-foundation"}),
  "1.2.0":Object.freeze({from:"1.1.0",scopeId:"compatible-web-corrections"}),
  "1.3.0":Object.freeze({from:"1.2.0",scopeId:"first-android-library",gates:Object.freeze(["android-library"])}),
  "1.4.0":Object.freeze({from:"1.3.0",scopeId:"glass-sidebar-ai-settings",gates:Object.freeze(["android-library"])})
});
const supportedTarget=v=>v==="1.0.0"||Object.hasOwn(TRACKS,v??"");
const baselineOf=(track,version)=>track?.baselineTag==="v"+version&&track?.baselineSourceSha===PUBLISHED_RELEASES[version];
export const REQUIRED_RELEASE_GATES=Object.freeze([
  "public-api-contract",
  "reproducible-package",
  "candidate-ci",
  "real-web-acceptance",
  "source-security-privacy",
  "quality-and-recovery",
  "repository-release-controls",
  "release-record"
]);
/** Every version after 1.2.0 also ships the Android library. */
export const DEVELOPMENT_GATES=Object.freeze([...REQUIRED_RELEASE_GATES,"android-library"]);
/** A release that ships more than the web package also needs a gate for that part. */
export const releaseGatesFor=version=>[...REQUIRED_RELEASE_GATES,...(TRACKS[version]?.gates??[])];
export const STABLE_1_0_PATHS=Object.freeze([
  "./foundation","./tokens","./tokens.css","./components.css","./glass.css",
  "./icons","./icon-sprite","./icon-registry","./theme","./patterns"
]);
export const STABLE_1_0_SYMBOLS=Object.freeze([
  "ACCENTS","ICON_NAMES","MODES","TRANSPARENCY_MODES","applyTheme",
  "bindRangeOutput","contrastRatio","createThemeController","deriveAccent",
  "getAccentColor","hasIcon","iconSvg","initAccordion","initDrawer","initToggleGroup"
]);
/** Everything the foundation offers now. An unlisted addition or a missing entry blocks a release. */
export const FOUNDATION_SYMBOLS=Object.freeze([...STABLE_1_0_SYMBOLS,"GLASS_MODES"]);
const shaPattern=/^[a-f0-9]{40}$/;
/**
 * RFC3339 date with explicit timezone. Date.parse alone normalizes impossible
 * calendar days (for example February 31) and accepts some ambiguous formats.
 * Reject future evidence (allowing at most five minutes of clock skew).
 */
export function parseReleaseEvidenceTimestamp(value,now=Date.now()){
  if(typeof value!=="string"||
    !/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.test(value))return null;
  const zone=value.match(/([+-])(\d{2}):(\d{2})$/);
  if(zone&&Number(zone[2])===14&&Number(zone[3])!==0)return null;
  const stamp=Date.parse(value);
  if(!Number.isFinite(stamp)||stamp>now+300000)return null;
  const minutes=zone?(zone[1]==="+"?1:-1)*(Number(zone[2])*60+Number(zone[3])):0;
  const local=new Date(stamp+minutes*60000);
  if(!Number.isFinite(local.getTime())||local.toISOString().slice(0,19)!==value.slice(0,19))
    return null;
  return stamp;
}
const fail=(failures,condition,message)=>{if(!condition) failures.push(message);};
const safeHttpsUrl=text=>{
  if(typeof text!=="string" || text.length>2048) return false;
  try{
    const url=new URL(text);
    return url.protocol==="https:" && !!url.hostname && !url.username && !url.password &&
      !["example.com","example.net","example.org","localhost"].includes(url.hostname) &&
      !url.hostname.endsWith(".invalid");
  }catch{return false;}
};
const isValidEvidence=(item,sha)=>{
  if(!item || typeof item!=="object" || Array.isArray(item))return false;
  if(!shaPattern.test(item.sourceSha||"") || item.sourceSha!==sha)return false;
  if(!safeHttpsUrl(item.url))return false;
  if(typeof item.summary!=="string"||item.summary.trim().length<15)return false;
  if(parseReleaseEvidenceTimestamp(item.testedAt)===null)return false;
  return true;
};
const exactSet=(expected,actual)=>
  Array.isArray(actual) && actual.length===expected.length &&
  new Set(actual).size===actual.length && expected.every(v=>actual.includes(v));

/** Separately recorded post-commit gate decisions avoid a self-referential SHA. */
export function validateExternalReleaseEvidence(record,pkg,sha,targetVersion=pkg?.version){
  if(!supportedTarget(targetVersion)||pkg?.version!==targetVersion)return false;
  return validateGateRecord(record,{name:pkg?.name,version:targetVersion,sha,ids:releaseGatesFor(targetVersion)});
}
/** Checks one evidence record: exact package, version, source, gates and dates. */
export function validateGateRecord(record,{name,version,sha,ids}){
  if(!record || typeof record!=="object" || Array.isArray(record))return false;
  if(record.schemaVersion!==1 || record.packageName!==name ||
    record.targetVersion!==version || record.sourceSha!==sha ||
    !shaPattern.test(record.sourceSha||"") || record.decision!=="verified" ||
    record.maintainerApproval!==true ||
    typeof record.reviewer!=="string" || record.reviewer.trim().length<5 ||
    !safeHttpsUrl(record.reviewUrl) ||
    !/^https:\/\/github\.com\/GoreeCloud\/gc-ui\/(?:issues|pull)\/\d+/.test(record.reviewUrl) ||
    parseReleaseEvidenceTimestamp(record.reviewedAt)===null)return false;
  const items=record.gates;
  if(!exactSet(ids,Array.isArray(items)?items.map(v=>v?.id):null))return false;
  const decisionAt=parseReleaseEvidenceTimestamp(record.reviewedAt);
  return items.every(g=>g.status==="verified" && Array.isArray(g.evidence) &&
    g.evidence.length>0 && g.evidence.every(e=>isValidEvidence(e,sha) &&
      parseReleaseEvidenceTimestamp(e.testedAt)<=decisionAt));
}

/** A development version is always blocked. Releasing needs a reviewed exact-version gate. */
function evaluateDevelopment(plan,pkg,{sourceSha,cleanTree,targetVersion}){
  const blockers=["Development version is not eligible for Stable publication"];
  const track=plan?.developmentCandidate;
  fail(blockers,track?.version===pkg?.version&&plan?.currentPackageVersion===pkg?.version,"Package/development plan version mismatch");
  fail(blockers,targetVersion===pkg?.version||targetVersion===track?.targetVersion,"Package is not version "+targetVersion);
  fail(blockers,track?.status==="development"&&track?.published===false&&track?.publicationAllowed===false,"Development publication lock is missing");
  fail(blockers,baselineOf(track,Object.keys(PUBLISHED_RELEASES).at(-1)),"Published rollback baseline is missing or changed");
  fail(blockers,shaPattern.test(sourceSha||""),"Exact development source SHA unavailable");
  fail(blockers,cleanTree===true,"Development working tree is not verified clean");
  const gates=Array.isArray(track?.gates)?track.gates:[];
  fail(blockers,exactSet(DEVELOPMENT_GATES,gates.map(g=>g?.id)),"Mandatory release gate inventory changed");
  for(const id of DEVELOPMENT_GATES){
    const gate=gates.find(g=>g?.id===id);
    fail(blockers,gate?.blocking===true&&gate?.status==="open"&&Array.isArray(gate?.evidence)&&gate.evidence.length===0,"Development gate record invalid: "+id);
    blockers.push("Open gate: "+id);
  }
  return {target:targetVersion,current:pkg?.version,ready:false,blockers};
}
/** Applied by the command: a published version stays blocked even with complete evidence. */
export function blockRepublication(result,plan,pkg){
  const add=message=>{result.ready=false;if(!result.blockers.includes(message))result.blockers.push(message);};
  const records=Array.isArray(plan?.publishedBaselines)?plan.publishedBaselines:[];
  if(records.length!==Object.keys(PUBLISHED_RELEASES).length||Object.entries(PUBLISHED_RELEASES).some(([version,sha])=>
    records.filter(r=>r?.version===version&&r.tag==="v"+version&&r.sourceSha===sha).length!==1))add("Published release inventory missing or changed");
  if(Object.hasOwn(PUBLISHED_RELEASES,pkg?.version??""))add("Version "+pkg.version+" is already published and cannot be published again");
  return result;
}

/**
 * Validates STRUCTURE and referenced evidence metadata only. It cannot attest
 * that a URL exists, a CI run actually passed, or a human tested a real device.
 * Those assertions require an independent review of the referenced evidence.
 */
export function evaluateReleaseReadiness(plan,pkg,{sourceSha=null,cleanTree=false,externalEvidence=null,targetVersion=pkg?.version??"1.0.0"}={}){
  if(!supportedTarget(targetVersion)||!supportedTarget(pkg?.version))
    return evaluateDevelopment(plan,pkg,{sourceSha,cleanTree,targetVersion});
  const blockers=[];
  fail(blockers,plan?.schemaVersion===1 && plan?.authority==="GoreeCloud UI",
    "Release schema/authority mismatch");
  fail(blockers,plan?.strategy==="web-first-incremental-stable","Release strategy mismatch");
  fail(blockers,supportedTarget(targetVersion)&&plan?.targetStableVersion==="1.0.0","Unexpected Stable target");
  fail(blockers,plan?.currentPackageVersion===pkg?.version,"Package/plan version mismatch");
  fail(blockers,pkg?.version===targetVersion,"Package is not version "+targetVersion);
  const minor=Object.hasOwn(TRACKS,targetVersion);
  const tracks=Array.isArray(plan?.followOnReleases)?plan.followOnReleases.filter(x=>x?.version===targetVersion):[];
  const track=minor&&tracks.length===1?tracks[0]:null;
  if(minor){
    fail(blockers,track?.status==="candidate-verified",targetVersion+" scope has not been frozen");
    fail(blockers,baselineOf(track,TRACKS[targetVersion].from),
      "Published "+TRACKS[targetVersion].from+" rollback baseline is missing or changed");
    fail(blockers,track?.scopeId===TRACKS[targetVersion].scopeId,"Unqualified "+targetVersion+" release scope");
    fail(blockers,externalEvidence!==null,"Evidence collected after the commit is required for "+targetVersion);
  }else fail(blockers,plan?.status==="candidate-verified","Candidate has not been verified");
  const foundation=plan?.webFoundations;
  fail(blockers,foundation?.status==="verified","Web foundation has not been verified");
  fail(blockers,foundation?.rootEntryStatus==="preview-compatibility",
    "Legacy root preview compatibility was not preserved");
  const stable=foundation?.candidateStableExports;
  const preview=foundation?.deferredPreviewExports;
  const review=foundation?.requiringClassification;
  const all=[...(Array.isArray(stable)?stable:[]),...(Array.isArray(preview)?preview:[]),...(Array.isArray(review)?review:[])];
  fail(blockers,Array.isArray(stable)&&stable.includes("./foundation") &&
    Array.isArray(preview)&&preview.includes(".") &&
    Array.isArray(review)&&review.length===0,"Stable/preview entry-point boundary unresolved");
  fail(blockers,exactSet(STABLE_1_0_PATHS,stable),
    "Stable 1.0 public export contract changed without explicit core review");
  fail(blockers,exactSet(FOUNDATION_SYMBOLS,foundation?.rootSymbolClassification?.candidateStable),
    "Stable 1.0 JS symbol contract changed without explicit core review");
  fail(blockers,pkg?.exports && typeof pkg.exports==="object" && !Array.isArray(pkg.exports) &&
    exactSet(Object.keys(pkg.exports),all),"Public package exports not completely classified");
  const classes=foundation?.rootSymbolClassification;
  fail(blockers,classes && Array.isArray(classes.candidateStable) && Array.isArray(classes.deferredPreview) &&
    classes.candidateStable.length>0 && classes.deferredPreview.length>0 &&
    new Set([...classes.candidateStable,...classes.deferredPreview]).size===
      classes.candidateStable.length+classes.deferredPreview.length,
    "Stable/preview root symbol classification incomplete");
  fail(blockers,shaPattern.test(sourceSha||""),"Exact release candidate source SHA unavailable");
  fail(blockers,cleanTree===true,"Release candidate working tree is not verified clean");
  const gates=minor?track?.gates:plan?.gates;
  const ids=Array.isArray(gates)?gates.map(g=>g?.id):[];
  const required=releaseGatesFor(targetVersion);
  fail(blockers,exactSet(required,ids),
    "Mandatory release gate inventory changed");
  const usingExternal=externalEvidence!==null;
  if(usingExternal){
    fail(blockers,validateExternalReleaseEvidence(externalEvidence,pkg,sourceSha,targetVersion),
      "External post-commit evidence record is invalid or stale");
  }
  for(const id of required){
    const gate=Array.isArray(gates)?gates.find(g=>g?.id===id):null;
    if(!gate) {blockers.push("Missing mandatory gate: "+id);continue;}
    if(gate.blocking!==true){blockers.push("Mandatory gate disabled: "+id);continue;}
    if(minor&&(gate.status!=="open"||!Array.isArray(gate.evidence)||gate.evidence.length!==0)){
      blockers.push("Source gate must stay open; evidence belongs outside the source: "+id);continue;
    }
    // Evidence collected after the tested commit must live OUTSIDE its Git
    // tree. Otherwise the commit hash changes as soon as the proof is saved.
    const decision=usingExternal ? externalEvidence?.gates?.find(x=>x?.id===id) : gate;
    if(decision?.status!=="verified"){blockers.push("Open gate: "+id);continue;}
    if(!Array.isArray(decision.evidence)||decision.evidence.length===0){
      blockers.push("Missing evidence: "+id);continue;
    }
    if(decision.evidence.some(e=>!isValidEvidence(e,sourceSha))){
      blockers.push("Invalid or stale evidence: "+id);
    }
  }
  return {target:targetVersion,current:pkg?.version,ready:blockers.length===0,blockers};
}
