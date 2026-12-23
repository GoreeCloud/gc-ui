import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { linkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const script = new URL("../scripts/visual-review.mjs", import.meta.url);
const rubric = JSON.parse(readFileSync(new URL("../registry/visual-quality-rubric.v1.json", import.meta.url), "utf8"));
function run(...args) { return spawnSync(process.execPath, [script.pathname, ...args], { encoding: "utf8" }); }
const tinyPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO4FnSsAAAAASUVORK5CYII=", "base64");
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "gc-review-test-"));
  const image = join(dir, "review.png");
  const reportPath = join(dir, "review.json");
  writeFileSync(image, tinyPng);
  const report = {
    schema: "gc.visual-review.v1",
    product: "Example local consumer",
    sourceSha: "a".repeat(40),
    reviewer: "Independent QA reviewer",
    reviewedAt: "2026-11-15",
    supportedFormFactors: ["desktop", "mobile"],
    supportedAppearances: ["light", "dark"],
    surfaces: [
      { id: "workbench", name: "Primary workbench", formFactor: "desktop", appearance: "light", state: "default", viewport: { width: 1440, height: 900 }, evidence: [{ path: "review.png", sha256: createHash("sha256").update(tinyPng).digest("hex") }] },
      { id: "compact", name: "Compact navigation", formFactor: "mobile", appearance: "dark", state: "empty", viewport: { width: 390, height: 844 }, evidence: [{ path: "review.png", sha256: createHash("sha256").update(tinyPng).digest("hex") }] }
    ],
    criteria: rubric.criteria.map(c => ({ id: c.id, status: "pass", notes: "Reviewed composition and task-specific behavior.", surfaceIds: ["workbench", "compact"] }))
  };
  return { dir, image, reportPath, report, save() { writeFileSync(reportPath, JSON.stringify(report)); }, dispose() { rmSync(dir, { recursive: true, force: true }); } };
}

test("rubric contract has all twenty ranked checks", () => {
  const result = run("--registry");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(rubric.criteria.length, 20);
});

test("initializer produces only pending review and never overwrites evidence", () => {
  const f = fixture();
  try {
    const initial = run("--init", f.reportPath);
    assert.equal(initial.status, 0, initial.stderr);
    const doc = JSON.parse(readFileSync(f.reportPath, "utf8"));
    assert.ok(doc.criteria.every(c => c.status === "not-reviewed"));
    assert.notEqual(run("--gate", f.reportPath).status, 0, "template must not falsely pass");
    assert.notEqual(run("--init", f.reportPath).status, 0, "must not overwrite existing report");
  } finally { f.dispose(); }
});

test("evidence contract accepts explicit full review with hash-backed surfaces", () => {
  const f = fixture();
  try { f.save(); const result = run("--gate", f.reportPath); assert.equal(result.status, 0, result.stderr); }
  finally { f.dispose(); }
});

test("tampered screenshots and missing reviewed contexts fail closed", () => {
  const f = fixture();
  try {
    f.save();
    writeFileSync(f.image, Buffer.concat([tinyPng, Buffer.from("tampered")]));
    assert.match(run("--gate", f.reportPath).stderr, /hash mismatch/i);
    writeFileSync(f.image, tinyPng);
    f.report.surfaces.pop();
    f.save();
    assert.match(run("--gate", f.reportPath).stderr, /no screenshot for declared form factor/i);
  } finally { f.dispose(); }
});

test("unreviewed, unsubstantiated, and duplicate criteria are rejected", () => {
  const f = fixture();
  try {
    f.report.criteria[0].status = "not-reviewed";
    f.save();
    assert.notEqual(run("--gate", f.reportPath).status, 0);
    f.report.criteria[0].status = "pass";
    f.report.criteria[0].notes = "";
    f.save();
    assert.match(run("--gate", f.reportPath).stderr, /reviewer note/i);
    f.report.criteria[0].notes = "Reviewed composition and task-specific behavior.";
    f.report.criteria[1].id = f.report.criteria[0].id;
    f.save();
    assert.match(run("--gate", f.reportPath).stderr, /duplicate review criterion/i);
  } finally { f.dispose(); }
});

test("evidence cannot point to an absolute or escaping path", () => {
  const f = fixture();
  try {
    f.report.surfaces[0].evidence[0].path = "/etc/passwd";
    f.save();
    assert.match(run("--gate", f.reportPath).stderr, /relative and safe/i);
  } finally { f.dispose(); }
});

function fidelityFixture() {
  const f=fixture();
  const reference=Buffer.concat([tinyPng,Buffer.from("synthetic-reference-fixture")]);
  writeFileSync(join(f.dir,"reference.png"),reference);
  const checks=(n)=>Array.from({length:n},(_,i)=>({id:"check-"+i,expectation:"Predeclared reference requirement",observation:"Synthetic fixture observation",severity:"minor",status:"pass"}));
  f.report.fidelity={schema:"gc.visual-fidelity.v1",implementer:"Fixture implementer",independentReviewer:"Fixture reviewer",
    approval:{status:"approved",reference:"Synthetic test approval",approvedBy:"Fixture founder"},
    review:{status:"pass",evidence:"Synthetic review receipt"},accessibility:{status:"pass",evidence:"Synthetic accessibility receipt"},device:{status:"pass",evidence:"Synthetic target-device receipt"},
    comparisons:f.report.surfaces.map(s=>({surfaceId:s.id,referenceRevision:"fixture-reference",checklistRevision:"fixture-checklist",matchedConditions:"Synthetic matched viewport and theme",reference:{path:"reference.png",sha256:createHash("sha256").update(reference).digest("hex")},actual:s.evidence[0],referenceCapture:{id:"reference-run",evidence:"https://example.test/reference",revision:"fixture-reference"},actualCapture:{id:"actual-run",evidence:"https://example.test/actual",revision:f.report.sourceSha},layout:checks(20),typography:checks(20),tokens:checks(1),genericCardViolations:0,cardReview:"Synthetic content-first review",deviations:[]}))};
  return f;
}
test("VFS evidence accepts exact source and 95 percent minor-only layout threshold",()=>{
  const f=fidelityFixture();try{
    f.report.fidelity.comparisons[0].layout[0].status="fail";
    f.save();const r=run("--fidelity",f.reportPath,f.report.sourceSha);assert.equal(r.status,0,r.stderr);
    assert.notEqual(run("--fidelity",f.reportPath,"b".repeat(40)).status,0);
    f.report.fidelity.comparisons[0].layout[1].status="fail";f.save();assert.match(run("--fidelity",f.reportPath,f.report.sourceSha).stderr,/below threshold/);
  }finally{f.dispose();}
});
test("VFS blocks missing references, major defects, token failure, generic cards and duplicate surface",()=>{
  const cases=[
    c=>{delete c.reference;},
    c=>{c.typography[0].severity="major";c.typography[0].status="fail";},
    c=>{c.tokens[0].status="fail";},
    c=>{c.genericCardViolations=1;},
    c=>{c.layout[1].id=c.layout[0].id;},
    c=>{c.reference=c.actual;},
    c=>{delete c.referenceCapture;},
    c=>{c.actualCapture.id=c.referenceCapture.id;},
    c=>{c.actualCapture.evidence=c.referenceCapture.evidence;},
    c=>{c.actualCapture.revision="b".repeat(40);},
    c=>{c.referenceCapture.revision="wrong-reference";},
    c=>{c.actualCapture.evidence="http://example.test/actual";}
  ];
  for(const mutate of cases){const f=fidelityFixture();try{mutate(f.report.fidelity.comparisons[0]);f.save();assert.notEqual(run("--fidelity",f.reportPath,f.report.sourceSha).status,0);}finally{f.dispose();}}
  const f=fidelityFixture();try{f.report.fidelity.comparisons.pop();f.save();assert.notEqual(run("--fidelity",f.reportPath,f.report.sourceSha).status,0);delete f.report.fidelity;f.save();assert.notEqual(run("--fidelity",f.reportPath,f.report.sourceSha).status,0);}finally{f.dispose();}
});

test("VFS accepts byte-identical independent captures but rejects reused files and hardlinks",()=>{
  const f=fidelityFixture();try{
    const reference=join(f.dir,"reference.png");
    writeFileSync(reference,tinyPng);
    for(const c of f.report.fidelity.comparisons)c.reference.sha256=c.actual.sha256;
    f.save();const r=run("--fidelity",f.reportPath,f.report.sourceSha);assert.equal(r.status,0,r.stderr);
    rmSync(reference);linkSync(f.image,reference);
    f.save();assert.match(run("--fidelity",f.reportPath,f.report.sourceSha).stderr,/separate files/);
  }finally{f.dispose();}
});

function candidateFixture(){
  const f=fidelityFixture();delete f.report.fidelity;f.report.reviewer="Release engineer";
  const reference=join(f.dir,"before.png");writeFileSync(reference,tinyPng);
  const hash=createHash("sha256").update(tinyPng).digest("hex");
  f.report.candidate={schema:"gc.visual-candidate.v1",reviewKind:"self-review",referenceVersion:"1.1.0",
    comparisons:f.report.surfaces.map(s=>({surfaceId:s.id,reference:{path:"before.png",sha256:hash},actual:s.evidence[0],
      differences:[{description:"Icons are centered in buttons.",disposition:"intended"}]})),
    genericCardViolations:0,cardReview:"No surface uses a generic card grid.",notTested:["Screen readers were not tested."],
    founderDecision:{status:"approved",decidedAt:f.report.reviewedAt,reference:"https://github.com/GoreeCloud/gc-ui/issues/202"}};
  f.save();return f;
}
test("a release candidate review is honest, compared and approved by the founder",()=>{
  const f=candidateFixture();
  try{const r=run("--candidate",f.reportPath,f.report.sourceSha);assert.equal(r.status,0,r.stderr);
    assert.notEqual(run("--candidate",f.reportPath,"b".repeat(40)).status,0);}finally{f.dispose();}
  for(const [edit,message] of [
    [r=>r.reviewer="Independent reviewer",/must not be called independent/],[r=>r.candidate.reviewKind="independent",/self-review/],
    [r=>r.candidate.comparisons.pop(),/every surface/],[r=>r.candidate.comparisons[0].reference=r.candidate.comparisons[0].actual,/separate screenshot/],
    [r=>r.candidate.comparisons[0].differences[0].disposition="major",/settle every difference/],[r=>r.candidate.genericCardViolations=1,/Card-layout/],
    [r=>r.candidate.notTested=[],/not tested/],[r=>r.candidate.founderDecision.status="pending",/Founder approval/],
    [r=>r.candidate.founderDecision.decidedAt="2020-01-01",/Founder approval/],[r=>r.candidate.founderDecision.reference="http://github.com/x",/Founder approval/]
  ]){const g=candidateFixture();try{edit(g.report);g.save();const r=run("--candidate",g.reportPath,g.report.sourceSha);assert.notEqual(r.status,0,String(message));assert.match(r.stderr,message);}finally{g.dispose();}}
});
