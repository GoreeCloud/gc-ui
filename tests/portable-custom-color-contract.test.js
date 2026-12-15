import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('portable adapters provide custom color entry points independent of legacy identifiers',()=>{
 const kotlin=read('compose-multiplatform/gc-ui-compose/src/commonMain/kotlin/com/goreecloud/ui/multiplatform/GoreeCloudUi.kt');
 assert.match(kotlin,/fun colors\(customAccent: Color, dark: Boolean\)/);
 assert.match(kotlin,/fun scheme\(customAccent: Color, dark: Boolean\)/);
 assert.match(kotlin,/GoreeCloudMultiplatformTheme\(\s*customAccent: Color/);
 const flutter=read('flutter/gc_ui_expressive/lib/goreecloud_ui_expressive.dart');
 assert.match(flutter,/Color\? customAccent/);
 assert.match(flutter,/return fromColor\(customAccent, brightness: brightness\)/);
 assert.match(flutter,/backgrounds.every\(\(background\) => ratio\(candidate, background\) >= 4.5\)/);
});
