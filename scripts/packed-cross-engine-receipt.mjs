import assert from "node:assert/strict";
/** Validate structure and scope, not independent third-party certification. */
export function validatePackedCrossEngineReceipt(record,{sourceCommit,pkg,runtime}){
 assert.equal(record?.schemaVersion,1);
 assert.match(sourceCommit,/^[0-9a-f]{40}$/);
 assert.equal(record.sourceCommit,sourceCommit);
 assert.equal(record.packageName,pkg.name);assert.equal(record.packageVersion,pkg.version);
 assert.match(record.archiveIntegrity,/^sha512-[A-Za-z0-9+/]{86}==$/);
 assert.ok(Number.isSafeInteger(record.packedFileCount)&&record.packedFileCount>=Object.keys(pkg.exports).length&&record.packedFileCount<=500);
 assert.equal(record.playwrightCoreVersion,runtime.playwrightCore);
 assert.deepEqual(Object.keys(record.engines).sort(),["firefox","webkit"]);
 for(const engine of ["firefox","webkit"]){
  const result=record.engines[engine];
  assert.match(result.version,/^\d+(?:\.\d+){0,3}/);
  assert.equal(result.version,runtime.engines[engine]);
  assert.equal(result.installedFixture,true);assert.equal(result.realViewportKeyboard,true);
 }
 return true;
}
