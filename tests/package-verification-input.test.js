import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assertIdenticalArchive, parsePackageVerificationArgs } from "../scripts/package-verification-input.mjs";

test("explicit version and archive are paired; default CI usage is unchanged",()=>{
  assert.deepEqual(parsePackageVerificationArgs([]),{jsonMode:false,archivePath:null,expectedVersion:null});
  assert.equal(parsePackageVerificationArgs(["--json"]).jsonMode,true);
  assert.deepEqual(parsePackageVerificationArgs(["--expect-version","1.1.1","--json","--archive","/tmp/pkg.tgz"]),
    {jsonMode:true,archivePath:"/tmp/pkg.tgz",expectedVersion:"1.1.1"});
  for(const args of [["--archive","a"],["--expect-version","1.1.1"],["--json","--json"],
    ["--archive","--json"],["--release"],["--archive","a","--archive","b","--expect-version","1.1.1"]])
    assert.throws(()=>parsePackageVerificationArgs(args),/--expect-version/);
});

test("package verification compares actual archive bytes, rejects substitutions and length changes",()=>{
  const dir=mkdtempSync(join(tmpdir(),"gc-ui-archive-input-"));
  try {
    const path=join(dir,"package.tgz"),original=Buffer.from("opaque archive");
    writeFileSync(path,original);
    assert.doesNotThrow(()=>assertIdenticalArchive(path,original));
    for(const bad of [Buffer.from("Opaque archive"),original.subarray(1),Buffer.concat([original,Buffer.from("x")])]){
      writeFileSync(path,bad);
      assert.throws(()=>assertIdenticalArchive(path,original),/identical/);
    }
    assert.throws(()=>assertIdenticalArchive(dir,original),/regular file/);
    assert.throws(()=>assertIdenticalArchive(join(dir,"missing"),original),/regular file/);
    if(process.platform!=="win32"){
      writeFileSync(path,original);
      const link=join(dir,"link.tgz");
      symlinkSync(path,link);
      assert.throws(()=>assertIdenticalArchive(link,original),/regular file/);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
