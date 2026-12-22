import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('founder color freedom is cross-platform and not a finite palette contract',()=>{
 const policy=JSON.parse(read('registry/design-authority.v1.json')).colorPolicy;
 assert.equal(policy.huePolicy,'unrestricted');
 assert.equal(policy.dedicatedColorPalettes,false);
 assert.equal(policy.presetAllowlist,false);
 assert.equal(policy.legacyAccentFamiliesStatus,'compatibility-fixtures-only');
 assert.match(read('docs/DESIGN_LANGUAGE.md'),/Any hue and combination may be/);
 assert.doesNotMatch(read('docs/ANDROID_MATERIAL3_EXPRESSIVE.md'),/choose a suitable non-purple/);
 const theme=read('android/material3-expressive/gc-ui-compose/src/main/java/com/goreecloud/ui/material3/GoreeCloudExpressiveTheme.kt');
 assert.match(theme,/customAccent: Color/);
 assert.match(theme,/customColorRoles\(customAccent, false\)/);
});
test('applications may share the same or similar colors',()=>{
 const policy=JSON.parse(read('registry/design-authority.v1.json')).colorPolicy;
 assert.equal(policy.sharedOrSimilarProductColors,'allowed');
 assert.match(read('docs/DESIGN_LANGUAGE.md'),/applications may share the same or similar colors/);
 for(const file of ['docs/DESIGN_LANGUAGE.md','docs/VISUAL_QUALITY.md','docs/CONTENT_FIRST_ADAPTIVE_LAYOUTS.md','docs/APPLICATION_ICON_SEMANTICS.md'])
  assert.doesNotMatch(read(file),/distinct (?:product (?:color|palette)|approved color|chromatic default)/i,file);
});
