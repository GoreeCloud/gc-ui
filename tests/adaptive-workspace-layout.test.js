import test from "node:test";
import assert from "node:assert/strict";
import {createWorkspaceLayoutPolicy} from "../lab/adaptive-workspace-layout.js";
const configs=[
  {limits:{nav:[192,240,288],list:[256,320,384]},readerMin:320,divider:12},
  {limits:{nav:[160,200,300],list:[220,300,480]},readerMin:400,divider:16}
];
for(const [index,config] of configs.entries()){
  test("policy "+index+" capacity boundaries and preference recovery",()=>{
    const policy=createWorkspaceLayoutPolicy(config);
    const preferred={nav:config.limits.nav[2],list:config.limits.list[2]};
    const at=size=>policy.resolve({inlineSize:size,requestedMode:"three",preferred});
    assert.equal(at(policy.minimum.three-1).mode,"split");
    assert.equal(at(policy.minimum.three).mode,"three");
    assert.equal(at(policy.minimum.split-1).mode,"compact");
    assert.equal(at(policy.minimum.split).mode,"split");
    assert.equal(at(policy.minimum.three).reader,config.readerMin);
    assert.deepEqual(at(2000).values,preferred);
    assert.deepEqual(preferred,{nav:config.limits.nav[2],list:config.limits.list[2]});
  });
  test("policy "+index+" bounded geometry exhaustive integer capacities",()=>{
    const policy=createWorkspaceLayoutPolicy(config);
    let checked=0;
    for(let inlineSize=0;inlineSize<=1600;inlineSize++){
      for(const requestedMode of ["three","split","compact","reader"]){
        for(const nav of config.limits.nav)for(const list of config.limits.list){
          const preferred={nav,list};
          const result=policy.resolve({inlineSize,requestedMode,preferred});
          assert.ok(result.reader>=0);
          assert.ok(result.values.nav>=config.limits.nav[0]&&result.values.nav<=result.max.nav);
          assert.ok(result.values.list>=config.limits.list[0]&&result.values.list<=result.max.list);
          assert.ok(result.max.nav<=config.limits.nav[2]&&result.max.list<=config.limits.list[2]);
          assert.equal(result.reader+result.reserved+(result.showNav?result.values.nav:0)+(result.showSplit?result.values.list:0),inlineSize);
          if(result.showSplit)assert.ok(result.reader>=config.readerMin);
          if(requestedMode==="reader"||requestedMode==="compact")assert.equal(result.mode,requestedMode);
          if(requestedMode==="split")assert.equal(result.showNav,false);
          checked++;
        }
      }
    }
    assert.equal(checked,57636);
  });
}
test("invalid configuration and malformed input fail closed",()=>{
  for(const config of [{...configs[0],readerMin:0},{...configs[0],divider:-1},{...configs[0],limits:{nav:[300,200,400],list:[200,300,400]}},{...configs[0],limits:{nav:[0,1,2],list:[1,2,3]}}])assert.throws(()=>createWorkspaceLayoutPolicy(config),TypeError);
  const p=createWorkspaceLayoutPolicy(configs[0]);
  for(const input of [{inlineSize:-1},{inlineSize:NaN},{inlineSize:Infinity},{requestedMode:"unknown"},{preferred:{nav:NaN,list:320}}])assert.throws(()=>p.resolve({inlineSize:1000,requestedMode:"three",preferred:{nav:240,list:320},...input}),TypeError);
  const mutable={limits:{nav:[192,240,288],list:[256,320,384]},readerMin:320,divider:12};
  const isolated=createWorkspaceLayoutPolicy(mutable);mutable.limits.nav[0]=900;
  assert.equal(isolated.minimum.three,792);
  assert.equal(isolated.resolve({inlineSize:792,requestedMode:"three",preferred:{nav:288,list:384}}).reader,320);
});
