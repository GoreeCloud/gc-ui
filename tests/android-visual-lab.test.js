import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root='samples/android-compose-integration/app/src/main/';
const read=p=>readFileSync(new URL('../'+root+p,import.meta.url),'utf8');
test('visual lab is a non-exported, synthetic host using real native controls',()=>{
 const manifest=read('AndroidManifest.xml');
 assert.match(manifest,/android:name="\.ExpressiveLabActivity" android:exported="false"/);
 assert.doesNotMatch(manifest,/<uses-permission\b/);
 const integration=read('java/com/goreecloud/ui/samples/interop/IntegrationActivity.kt');
 assert.match(integration,/Intent\(this, ExpressiveLabActivity::class.java\)/);
 assert.match(integration,/Open Android visual lab/);
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 for(const name of ['GoreeExpressiveButton','GoreeExpressiveSwitch','GoreeExpressiveSegments','GoreeExpressiveSlider','GoreeExpressiveSearch','GoreeExpressiveComposer','goreeAnimatedShape']) assert.match(lab,new RegExp(name+'\\('));
 assert.match(lab,/GoreeCloudExpressiveTheme\(darkTheme = dark, accent = accent, reduceMotion = reduced\)/);
 assert.match(lab,/GoreeAccent.entries/);
 assert.doesNotMatch(lab,/https?:\/\/|SharedPreferences|DataStore|HttpClient|Retrofit/);
});
