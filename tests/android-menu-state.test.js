import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeExpressiveMenus.kt',import.meta.url),'utf8');
test('menus and settings use current Material APIs while preserving disabled state',()=>{
  assert.doesNotMatch(source,/rememberModalBottomSheetState|headlineContent\s*=/);
  assert.match(source,/rememberBottomSheetState\(SheetValue.Hidden, setOf\(SheetValue.Hidden, SheetValue.Expanded\)\)/);
  assert.match(source,/ListItem\(\s*enabled = action.enabled,/);
  assert.match(source,/ListItem\(\s*enabled = enabled,/);
  assert.match(source,/clickable\(enabled = action.enabled/);
  assert.match(source,/clickable\(enabled = enabled/);
});
