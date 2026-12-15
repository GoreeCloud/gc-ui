import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const workflow=readFileSync(new URL('../.github/workflows/android-hosted-runtime.yml',import.meta.url),'utf8');
const shell=readFileSync(new URL('../scripts/hosted-android-lab-smoke.sh',import.meta.url),'utf8');
test('hosted Android runtime is a scoped read-only workflow without self-hosted runner use',()=>{
  assert.match(workflow,/workflow_dispatch:/);
  assert.match(workflow,/contents: read/);
  assert.match(workflow,/runs-on: ubuntu-latest/);
  assert.match(workflow,/persist-credentials: false/);
  assert.match(workflow,/ephemeral-github-runner-only/);
  assert.doesNotMatch(workflow,/pull_request_target|secrets\.|self-hosted/);
  assert.match(workflow,/test "\$\{RUNNER_ENVIRONMENT:-\}" = github-hosted/);
});
test('runtime smoke refuses ordinary local invocation and retains scoped receipts',()=>{
  assert.match(shell,/GITHUB_ACTIONS:-/);
  assert.match(shell,/RUNNER_ENVIRONMENT:-/);
  assert.match(shell,/GC_HOSTED_ANDROID_QA_ACK:-/);
  assert.match(shell,/verify-android-emulator\.mjs --serial/);
  assert.match(shell,/Open Android visual lab/);
  assert.match(shell,/ExpressiveLabActivity/);
  assert.match(shell,/SOURCE_COMMIT/);
  assert.match(shell,/APK_SHA256/);
  assert.match(shell,/SCREENSHOT_SHA256/);
  assert.match(shell,/visual\/AT review pending/);
  const result=spawnSync('bash',['-n',new URL('../scripts/hosted-android-lab-smoke.sh',import.meta.url).pathname]);
  assert.equal(result.status,0,String(result.stderr));
  const denied=spawnSync('bash',[new URL('../scripts/hosted-android-lab-smoke.sh',import.meta.url).pathname],{env:{PATH:process.env.PATH}});
  assert.notEqual(denied.status,0);
});

test('hosted baseline captures 12 cases without claiming physical device acceptance',()=>{
 const matrix=readFileSync(new URL('../scripts/hosted-android-visual-matrix.py',import.meta.url),'utf8');
 assert.match(shell,/python3 scripts\/hosted-android-visual-matrix\.py/);
 assert.match(matrix,/ephemeral-github-runner-only/);
 assert.match(matrix,/capture-android-lab\.mjs/);
 assert.match(matrix,/verify-android-visual-evidence\.mjs/);
 assert.match(matrix,/verifiedCaptureFiles.*== 12/);
 assert.match(matrix,/not verdict\["visualAcceptance"\]/);
 const parse=spawnSync('python3',['-c','import ast,sys; ast.parse(open(sys.argv[1]).read())',new URL('../scripts/hosted-android-visual-matrix.py',import.meta.url).pathname]);
 assert.equal(parse.status,0,String(parse.stderr));
});
