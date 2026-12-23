import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {verifyKeylinePackage} from "../scripts/verify-keyline-package.mjs";
test("the optional Keyline package installs offline with exact files and stays unpublished",()=>{
 const result=verifyKeylinePackage();
 assert.equal(result.files.length,13);assert.equal(result.published,false);
 assert.match(result.tarball,/^goreecloud-ui-keyline-/);
});
test("another archive or version is refused",()=>{
 const dir=mkdtempSync(join(tmpdir(),"gc-ui-keyline-other-"));
 try{
  const other=join(dir,"x.tgz");writeFileSync(other,"not the package");
  assert.throws(()=>verifyKeylinePackage({archivePath:other}),/identical/);
  assert.throws(()=>verifyKeylinePackage({expectedVersion:"9.9.9"}),/version/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
