import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeAdaptiveNavigation.kt',import.meta.url),'utf8');
test('adaptive native navigation preserves host routing and safe workspace insets',()=>{
  assert.match(source,/BoxWithConstraints/);
  assert.match(source,/contentWindowInsets = WindowInsets.safeDrawing/);
  assert.match(source,/padding\(insets\)\.consumeWindowInsets\(insets\)/);
  assert.match(source,/WindowInsets.safeDrawing.only\(WindowInsetsSides.Horizontal\)/);
  assert.match(source,/\.imePadding\(\)/);
  assert.match(source,/if \(layout == GoreeNavigationLayout.Bottom\)/);
  assert.match(source,/if \(layout == GoreeNavigationLayout.Rail\)/);
  assert.match(source,/if \(destination.id != selectedId\) onDestinationSelected\(destination.id\)/);
  assert.match(source,/alwaysShowLabel = true/);
});
