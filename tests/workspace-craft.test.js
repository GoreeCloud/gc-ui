import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {summarize,nextReview,PERIODS} from "../lab/workspace-craft-model.js";
const read=name=>readFileSync(new URL("../lab/"+name,import.meta.url),"utf8");
test("dashboard model uses fixed periods with accurate summaries",()=>{
  assert.equal(summarize("week").total,144);
  assert.equal(summarize("prior").total,112);
  assert.equal(summarize("week").peak,28);
  assert.throws(()=>summarize("__proto__"),RangeError);
  assert.ok(Object.isFrozen(PERIODS.week));
});
test("review is a local bounded state machine",()=>{
  assert.equal(nextReview("pending","approved"),"approved");
  assert.equal(nextReview("pending","declined"),"declined");
  assert.equal(nextReview("approved","reset"),"pending");
  assert.throws(()=>nextReview("approved","declined"),RangeError);
  assert.throws(()=>nextReview("invalid","reset"),RangeError);
});
test("workspace preview keeps accessible native controls and a chart table",()=>{
  const html=read("workspace-craft.html"),css=read("workspace-craft.css"),js=read("workspace-craft.js");
  for(const text of ['data-gc-theme="light"','data-gc-accent="neutral"','<table','<caption>','scope="row"','type="range"','type="radio"','role="status"','<details>','aria-hidden="true"'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b/i);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/forced-colors:active/);
  assert.doesNotMatch(html+css+js,/https?:\/\/|fetch\(|localStorage|sessionStorage|innerHTML/);
});
