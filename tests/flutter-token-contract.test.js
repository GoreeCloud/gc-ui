import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

test('canonical Flutter palettes are reproducible for all accents and appearances', () => {
  assert.doesNotThrow(() => execFileSync(process.execPath,
    ['scripts/generate-flutter-tokens.mjs', '--check'],
    {cwd: new URL('../', import.meta.url), stdio: 'pipe'}));
  const source = readFileSync(new URL('../flutter/gc_ui_expressive/lib/src/generated/gc_ui_palettes.g.dart', import.meta.url), 'utf8');
  for (const accent of ['iris', 'lagoon', 'ember', 'moss'])
    for (const mode of ['light', 'dark']) assert.ok(source.includes("'" + accent + "/" + mode + "'"));
});

test('Flutter public shape constants consume generated canonical radius roles', () => {
  const manifest = JSON.parse(readFileSync(new URL('../tokens/gc.tokens.json', import.meta.url), 'utf8'));
  const generated = readFileSync(new URL('../flutter/gc_ui_expressive/lib/src/generated/gc_ui_palettes.g.dart', import.meta.url), 'utf8');
  const theme = readFileSync(new URL('../flutter/gc_ui_expressive/lib/goreecloud_ui_expressive.dart', import.meta.url), 'utf8');
  for (const [name, role] of [['Chip','sm'],['Button','md'],['Surface','lg'],['Dialog','xl']]) {
    const value=manifest.foundations.radius[role];
    assert.match(value,/^[1-9][0-9]*px$/);
    const constant='generatedGoreeRadius'+role.toUpperCase();
    assert.ok(generated.includes('const double '+constant+' = '+parseInt(value,10)+';'));
    assert.ok(theme.includes('static const double radius'+name+' = '+constant+';'));
  }
});
