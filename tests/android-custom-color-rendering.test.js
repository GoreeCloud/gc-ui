import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native lab accepts freeform RGB seed through actual custom theme overload',()=>{
 const lab=read('samples/android-compose-integration/app/src/main/java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 assert.match(lab,/Regex\("\[0-9a-fA-F\]\{6\}"\)/);
 assert.match(lab,/GoreeCloudExpressiveTheme\(customAccent = chosen/);
 assert.match(lab,/enabled = parsed != null && colorDraft.composition == null/);
 assert.match(lab,/labHex\(MaterialTheme.colorScheme.primary\)/);
 const matrix=read('scripts/hosted-android-visual-matrix.py');
 assert.match(matrix,/focus_and_type\("Six-digit RGB color", "D1A600"\)/);
 assert.match(matrix,/all\(contrast\(actual,surface\) >= 4.5/);
 assert.match(matrix,/wait\("Legacy example: Lagoon"\)/);
 const parse=spawnSync('python3',['-c','import ast,sys;ast.parse(open(sys.argv[1]).read())',new URL('../scripts/hosted-android-visual-matrix.py',import.meta.url).pathname]);
 assert.equal(parse.status,0,String(parse.stderr));
});
