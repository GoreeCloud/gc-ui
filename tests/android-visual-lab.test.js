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
 for(const name of ['GoreeExpressiveButton','GoreeExpressiveSwitch','GoreeExpressiveSegments','GoreeExpressiveSlider','GoreeExpressiveSearch','GoreeExpressiveComposer','goreeAnimatedShape','GoreeAdaptiveNavigation','GoreeExpressiveMenu','GoreeCommandPalette','GoreeExpressiveBottomSheet','GoreeSettingsAction','GoreeExpressiveTextInput']) assert.match(lab,new RegExp(name+'\\('));
 assert.match(lab,/GoreeCloudExpressiveTheme\(darkTheme = dark, accent = accent, reduceMotion = reduced, content = labContent\)/);
 assert.match(lab,/GoreeAccent.entries/);
 assert.doesNotMatch(lab,/https?:\/\/|SharedPreferences|DataStore|HttpClient|Retrofit/);
});

test('lab exposes three actual navigation destinations and local menu actions',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 for(const route of ['controls','text','menus']) assert.ok(lab.includes('GoreeDestination("'+route+'"'));
 assert.match(lab,/preferBottom = forceBottom/);
 assert.match(lab,/onDestinationSelected:|onDestinationSelected =/);
 assert.match(lab,/enabled = false/);
 assert.match(lab,/Local review confirmed/);
});

test('visual lab separates wide workspace and settings with compact disclosure fallback',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 assert.match(lab,/maxWidth >= 900\.dp && LocalDensity.current.fontScale <= 1\.3f/);
 assert.match(lab,/Modifier.width\(260\.dp\)/);
 assert.match(lab,/if \(settingsExpanded\) configuration\(\)/);
 assert.match(lab,/VerticalDivider\(\)/);
});

test('fixture uses a step-aligned initial slider value',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 assert.match(lab,/mutableFloatStateOf\(0\.5f\)/);
 assert.match(lab,/GoreeExpressiveSlider\("Intensity".*steps = 3\)/);
 assert.match(lab,/Dark appearance active/);
});

test('lab coordinates system bars with its explicit appearance and compacts phone header',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 assert.match(lab,/SystemBarStyle.dark\(canvas\)/);
 assert.match(lab,/SystemBarStyle.light\(canvas, android.graphics.Color.BLACK\)/);
 assert.match(lab,/enableEdgeToEdge\(statusBarStyle = style, navigationBarStyle = SystemBarStyle.dark\(LabNavigationBacking.toArgb\(\)\)\)/);
 assert.match(lab,/LaunchedEffect\(dark, canvas\)/);
 assert.match(lab,/maxWidth >= 360\.dp && LocalDensity.current.fontScale <= 1\.3f/);
});

test('lab explicitly requests contrasting system glyphs and reapplies on window focus',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 assert.match(lab,/WindowCompat.getInsetsController\(window, window.decorView\)/);
 assert.match(lab,/isAppearanceLightStatusBars = !requestedDarkAppearance/);
 assert.match(lab,/isAppearanceLightNavigationBars = false/);
 assert.match(lab,/if \(hasFocus\) applySystemIconAppearance\(\)/);
 assert.match(lab,/requestedDarkAppearance = dark/);
});

test('system navigation fallback paints actual navigation insets only',()=>{
 const lab=read('java/com/goreecloud/ui/samples/interop/ExpressiveLabActivity.kt');
 for(const modifier of ['windowInsetsBottomHeight','windowInsetsStartWidth','windowInsetsEndWidth'])
   assert.ok(lab.includes(modifier+'(WindowInsets.navigationBars).background(LabNavigationBacking)'));
 assert.match(lab,/LabNavigationBacking = Color\(0xFF202124\)/);
});
