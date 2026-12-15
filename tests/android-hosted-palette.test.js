import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const matrix=readFileSync(new URL('scripts/hosted-android-visual-matrix.py',root),'utf8');
test('hosted palette probe visits all five explicit accents and restores the initial state',()=>{
  assert.match(matrix,/accent_order = \("Lagoon", "Ember", "Moss", "Neutral", "Iris"\)/);
  assert.match(matrix,/for appearance in \("light", "dark"\)/);
  assert.match(matrix,/wait\("Accent: " \+ accent_name\)/);
  assert.match(matrix,/wait\(appearance_label\)/);
  assert.match(matrix,/tap\("Next accent", width, height\)/);
  assert.match(matrix,/wait\("Accent: Lagoon"\)\n        palette_manifest/);
  assert.match(matrix,/palette_verdict\["verifiedCaptureFiles"\] == 10/);
  assert.match(matrix,/not palette_verdict\["paletteCoverage"\]\["missing"\]/);
  assert.match(matrix,/not palette_verdict\["visualAcceptance"\]/);
  const r=spawnSync('python3',['-c','import ast,sys; ast.parse(open(sys.argv[1]).read())',new URL('scripts/hosted-android-visual-matrix.py',root).pathname]);
  assert.equal(r.status,0,String(r.stderr));
});
