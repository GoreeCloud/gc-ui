import test from "node:test";
import assert from "node:assert/strict";
import {vertexSource,fragmentSource,shaderAllowed,drawSyntheticLens} from "../lab/glass-shader.js";
test("original synthetic GPU optics are explicit opt-in and respect preferences",()=>{
  assert.equal(shaderAllowed(),false);
  assert.equal(shaderAllowed({requested:true}),true);
  for(const flag of ["reduced","conserve","forced","contrast","reducedMotion","reducedData"])
    assert.equal(shaderAllowed({requested:true,[flag]:true}),false,flag);
});
test("shader does not sample media or use any external texture",()=>{
  assert.match(vertexSource,/^#version 300 es/);
  assert.match(fragmentSource,/^#version 300 es/);
  assert.match(fragmentSource,/displaced/);
  assert.doesNotMatch(fragmentSource,/sampler|texture\s*\(/);
});
test("unsupported WebGL returns a solid fallback instead of throwing",()=>{
  assert.equal(drawSyntheticLens({getContext:()=>null}),false);
  assert.equal(drawSyntheticLens({getContext:()=>({isContextLost:()=>true})}),false);
});
