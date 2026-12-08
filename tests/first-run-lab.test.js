import test from "node:test";
import assert from "node:assert/strict";
import {initial, transition as t} from "../lab/first-run-state.js";
import {readFileSync} from "node:fs";
const ready = () => t(t(t(initial(),"next"),"density","compact"),"next");
test("fresh launch requires density and cannot skip required setup", () => {
  const s = t(initial(),"next");
  assert.equal(s.step,1);
  assert.equal(t(s,"skip"),s);
  assert.equal(t(s,"next"),s);
  assert.equal(t(s,"density","invalid"),s);
  assert.equal(t(s,"back").step,0);
});
test("optional appearance may be skipped, choice and back navigation preserved", () => {
  const s = ready();
  assert.equal(s.step,2);
  assert.equal(t(s,"back").density,"compact");
  const done = t(t(s,"appearance","dark"),"next");
  assert.equal(done.completed,true);
  assert.equal(done.appearance,"dark");
  assert.equal(t(s,"skip").completed,true);
  assert.equal(t(done,"back"),done);
});
test("interactive filter and clear advance tips, replay preserves choices and search", () => {
  let s = t(ready(),"skip");
  assert.equal(s.tip,"filter");
  assert.equal(t(s,"filter"," ").tip,"filter");
  s=t(s,"filter","garden"); assert.equal(s.tip,"clear");
  s=t(s,"dismiss"); assert.equal(s.tip,"dismissed");
  s=t(s,"replay"); assert.equal(s.query,"garden"); assert.equal(s.density,"compact");
  s=t(t(s,"filter","plan"),"clear"); assert.equal(s.tip,"done"); assert.equal(s.query,"");
  assert.equal(t(s,"replay").completed,true);
});
test("fixture uses native controls, no card composition or implicit persistence", () => {
  const html=readFileSync(new URL("../lab/first-run.html",import.meta.url),"utf8");
  const js=readFileSync(new URL("../lab/first-run.js",import.meta.url),"utf8");
  assert.match(html,/<fieldset>/); assert.match(html,/role="status"/);
  assert.match(html,/id="replay"/); assert.doesNotMatch(html,/class="[^"]*gc-card/);
  assert.doesNotMatch(js,/localStorage|fetch\(|innerHTML/);
  assert.match(html,/id="remember"/); assert.match(js,/if \(remembered/);
});
