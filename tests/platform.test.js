import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const load = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("native token exporter output stays byte-for-byte in sync with source", () => {
  assert.match(execFileSync(process.execPath, ["scripts/export-platform-tokens.mjs", "--check"], { cwd: new URL("../", import.meta.url), encoding:"utf8" }), /match canonical tokens/);
});
test("all ten palette variants exist across target platform resources", () => {
  const p=JSON.parse(load("platform/generated/GCUI.palettes.json"));
  assert.equal(Object.keys(p.palettes).length, 10);
  const android=load("platform/generated/android/gc-colors.xml");
  const windows=load("platform/generated/windows/GCUIColors.xaml");
  const swift=load("platform/generated/swift/GCUIColors.swift");
  const kotlinMissing=android.includes("invalid");
  assert.equal(kotlinMissing,false);
  const gtk=load("platform/generated/gtk/gc-colors.css");
  for(const a of ["iris","lagoon","ember","moss","neutral"]) for(const m of ["light","dark"]) {
    const key=a+"/"+m;
    assert.ok(p.palettes[key]);
    assert.ok(android.includes('name="gc_'+a+'_'+m+'_brand"'));
    assert.ok(gtk.includes("gc_"+a+"_"+m+"_brand"));
    assert.ok(windows.includes('x:Key="Gc'+a[0].toUpperCase()+a.slice(1)+m[0].toUpperCase()+m.slice(1)+'Brand"'));
    assert.ok(swift.includes(" "+a+m[0].toUpperCase()+m.slice(1)+": [String: Color]"));
  }
  assert.match(load("platform/generated/android/gc-dimensions.xml"), /gc_radius_md/);
});
test("generator uses controlled paths and has no network or telemetry", () => {
  const source=load("scripts/export-platform-tokens.mjs");
  assert.doesNotMatch(source,/\bfetch\s*\(/);
  assert.doesNotMatch(source,/sendBeacon/);
  assert.match(source,/throw new TypeError/);
});

test("Qt Quick shape resource matches canonical logical-pixel radii", () => {
  const manifest=JSON.parse(load("tokens/gc.tokens.json"));
  const qml=load("platform/generated/qt/GCUIShapeTokens.qml");
  assert.match(qml,/^import QtQml$/m);
  for (const role of ["sm","md","lg","xl"]) {
    const radius=manifest.foundations.radius[role];
    assert.match(radius,/^[1-9][0-9]*px$/);
    const property="radius"+role[0].toUpperCase()+role.slice(1);
    assert.ok(qml.includes("    readonly property int "+property+": "+parseInt(radius,10)+"\n"));
  }
});

test("Qt Quick exports native controls and canonical semantic palette", () => {
  const manifest=JSON.parse(load("tokens/gc.tokens.json"));
  const qml=load("platform/generated/qt/GCUIControlPalette.qml");
  const row=qml.split("\n").find(line=>line.startsWith("    readonly property var palettes: ("));
  assert.ok(row);
  const matrix=JSON.parse(row.slice("    readonly property var palettes: (".length,-1));
  assert.equal(Object.keys(matrix).length,10);
  for(const [name,colors] of Object.entries(matrix)){
    const [accent,mode]=name.split("/");
    const source={...manifest.semantic[mode],...manifest.accents[accent][mode]};
    assert.deepEqual(Object.keys(colors).sort(),Object.keys(source).sort());
    for(const [role,color] of Object.entries(source)){
      const expected=color.startsWith("#")?"#FF"+color.slice(1).toUpperCase():"#"+(()=>{const [r,g,b,a]=color.slice(5,-1).split(",").map(Number);return [Math.round(a*255),r,g,b].map(n=>n.toString(16).padStart(2,"0")).join("").toUpperCase()})();
      assert.equal(colors[role],expected,name+"/"+role);
    }
  }
  assert.ok(qml.includes("readonly property int controlMinimum: "+parseInt(manifest.foundations.size.touch,10)));
  assert.ok(qml.includes("readonly property real disabledOpacity: "+Number(manifest.foundations.opacity.disabled)));
  for(const name of ["GCUIRoundedButton","GCUIRoundedField","GCUIRoundedMenuItem","GCUIRoundedMenu","GCUIRoundedSelector","GCUIRoundedDialog","GCUIConfirmationDialog","GCUIRoundedToolButton","GCUIRoundedToolBar","GCUIRoundedTabButton","GCUIFlatTabBar","GCUIFloatingDestination","GCUIFloatingNavigation"])
    assert.equal(load("platform/generated/qt/"+name+".qml"),load("qt/controls/"+name+".qml"));
});
