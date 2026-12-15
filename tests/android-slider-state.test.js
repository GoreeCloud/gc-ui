import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeExpressiveControls.kt',import.meta.url),'utf8');
test('native slider uses the current state API without taking ownership from its host',()=>{
  assert.match(source,/remember\(valueRange.start, valueRange.endInclusive, steps\)/);
  assert.match(source,/SliderState\(value, steps, valueRange\)/);
  assert.match(source,/sliderState.value = value/);
  assert.match(source,/Slider\(\s*state = sliderState,\s*onValueChange = onValueChange/);
  assert.match(source,/onValueChangeFinished = onValueChangeFinished/);
});
