#!/usr/bin/env bash
# ONLY the disposable GitHub-hosted runner; never invoke on a personal emulator.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted &&
   "${GC_HOSTED_ANDROID_QA_ACK:-}" == ephemeral-github-runner-only ]]
: "${ANDROID_HOME:?}" "${RUNNER_TEMP:?}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
sdk="$ANDROID_HOME"
adb="$sdk/platform-tools/adb"
emu="$sdk/emulator/emulator"
serial=emulator-5556
avd=GC_UI_QA_TABLET_API36
pkg=com.goreecloud.ui.samples.interop
apk=samples/android-compose-integration/app/build/outputs/apk/debug/app-debug.apk
out="$RUNNER_TEMP/gc-ui-android-hosted-evidence"
test ! -e "$out"
mkdir -m 700 "$out"
test -s "$apk"
signer="$(find "$sdk/build-tools" -name apksigner -type f | sort -V | tail -1)"
aapt="$(find "$sdk/build-tools" -name aapt -type f | sort -V | tail -1)"
"$signer" verify "$apk"
"$aapt" dump badging "$apk" | grep -F "package: name='$pkg'"
requested="$("$aapt" dump permissions "$apk" | grep '^uses-permission' || true)"
[[ -z "$requested" || "$requested" == "uses-permission: name='$pkg.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'" ]]
# Reject pre-existing devices and existing AVDs; never repurpose a session.
"$adb" start-server
[[ -z "$("$adb" devices | tail -n +2 | tr -d '[:space:]')" ]]
export ANDROID_AVD_HOME="$RUNNER_TEMP/gc-ui-hosted-avds"
mkdir -m 700 "$ANDROID_AVD_HOME"
printf 'no\n' | "$sdk/cmdline-tools/latest/bin/avdmanager" create avd -n "$avd" -k 'system-images;android-36;default;x86_64'
"$emu" -avd "$avd" -port 5556 -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu software -memory 2048 -cores 2 > "$RUNNER_TEMP/gc-ui-emulator.log" 2>&1 &
emulator_pid=$!
trap 'kill "$emulator_pid" 2>/dev/null || true; wait "$emulator_pid" 2>/dev/null || true' EXIT
booted=false
for attempt in $(seq 1 90); do
  kill -0 "$emulator_pid"
  if [[ "$("$adb" -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == 1 ]]; then booted=true; break; fi
  sleep 3
done
[[ "$booted" == true ]]
[[ "$("$adb" -s "$serial" shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
[[ "$("$adb" -s "$serial" emu avd name | head -1 | tr -d '\r')" == "$avd" ]]
"$adb" -s "$serial" shell wm size 1280x800
"$adb" -s "$serial" shell wm density 160
"$adb" -s "$serial" shell input keyevent 82
"$adb" -s "$serial" install "$apk"
expected="$(sha256sum "$apk" | cut -d' ' -f1)"
installed="$("$adb" -s "$serial" shell pm path "$pkg" | tr -d '\r')"
[[ "$installed" =~ ^package:/data/app/[a-zA-Z0-9_~./=+-]+/base\.apk$ ]]
[[ "$("$adb" -s "$serial" shell sha256sum "${installed#package:}" | cut -d' ' -f1)" == "$expected" ]]
GC_ADB_BIN="$adb" node scripts/verify-android-emulator.mjs --serial "$serial" | tee "$out/runtime-smoke.txt"
# Find the visible synthetic entry using its native accessibility node, not fixed coordinates.
export GC_HOSTED_ADB="$adb" GC_HOSTED_SERIAL="$serial"
python3 - <<'PY'
import os, re, subprocess, xml.etree.ElementTree as ET
adb=[os.environ['GC_HOSTED_ADB'],'-s',os.environ['GC_HOSTED_SERIAL']]
remote='/sdcard/gc_ui_hosted_lab.xml'
def call(*args):
    return subprocess.check_output(adb+list(args),timeout=25)
def foreground(activity):
    rows=[row for row in call('shell','dumpsys','activity','activities').decode().splitlines() if 'topResumedActivity=' in row]
    assert len(rows)==1 and re.search(r'com\.goreecloud\.ui\.samples\.interop/(?:com\.goreecloud\.ui\.samples\.interop)?\.'+activity+r'(?=\s|\})',rows[0]), 'Unexpected foreground fixture'
def snapshot():
    call('shell','uiautomator','dump',remote)
    return ET.fromstring(call('exec-out','cat',remote))
try:
    foreground('IntegrationActivity')
    matches=[n for n in snapshot().iter('node') if n.get('text')=='Open Android visual lab' and n.get('package')=='com.goreecloud.ui.samples.interop' and n.get('enabled')=='true']
    assert len(matches)==1,'Missing visible lab entry'
    bounds=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',matches[0].get('bounds',''))
    assert bounds,'Invalid lab entry bounds'
    x1,y1,x2,y2=map(int,bounds.groups())
    assert 0<=x1<x2<=1280 and 0<=y1<y2<=800
    call('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2))
    import time
    for attempt in range(6):
        time.sleep(1)
        try:
            foreground('ExpressiveLabActivity')
            nodes=list(snapshot().iter('node'))
            assert any(n.get('text')=='GoreeCloud Android Lab' and n.get('package')=='com.goreecloud.ui.samples.interop' for n in nodes)
            break
        except AssertionError:
            if attempt==5: raise
finally:
    call('shell','rm','-f',remote)
PY
# Capture only the synthetic foreground lab, without attempting to claim visual approval.
foreground="$("$adb" -s "$serial" shell dumpsys activity activities | grep 'topResumedActivity=')"
[[ "$foreground" == *"$pkg/"*ExpressiveLabActivity* ]]
"$adb" -s "$serial" exec-out screencap -p > "$out/gc-ui-android-tablet-controls-light.png"
[[ "$("$adb" -s "$serial" shell dumpsys activity activities | grep 'topResumedActivity=')" == "$foreground" ]]
[[ "$("$adb" -s "$serial" shell sha256sum "${installed#package:}" | cut -d' ' -f1)" == "$expected" ]]
node --input-type=module - "$out/gc-ui-android-tablet-controls-light.png" <<'JS'
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {pngReceipt} from './scripts/record-browser-evidence.mjs';
const file=process.argv[2], receipt=pngReceipt(basename(file),readFileSync(file));
if(receipt.width!==1280||receipt.height!==800)throw Error('Unexpected runtime viewport');
console.log(JSON.stringify(receipt));
JS
git rev-parse HEAD > "$out/SOURCE_COMMIT"
printf '%s  app-debug.apk\n' "$expected" > "$out/APK_SHA256"
cp "$apk" "$out/app-debug.apk"
(cd "$out" && sha256sum gc-ui-android-tablet-controls-light.png > SCREENSHOT_SHA256)
export GC_HOSTED_EXPECTED_APK_SHA="$expected" GC_HOSTED_EVIDENCE_DIR="$out"
python3 scripts/hosted-android-visual-matrix.py
python3 scripts/hosted-android-screenshots.py
# The library's own tests, against Android's real key storage. They use made-up keys and no network.
# The screen has the size of the approved drawing of the AI settings, 390 by 844. Android allows at most
# 1920 pixels in height on this emulator, so the density makes up for it.
"$adb" -s "$serial" shell wm size 887x1920
"$adb" -s "$serial" shell wm density 364
device_tests=0
ANDROID_SERIAL="$serial" gradle -p android/material3-expressive :gc-ui-compose:connectedDebugAndroidTest --no-daemon --stacktrace -Dorg.gradle.jvmargs=-Xmx2g || device_tests=$?
# Keep the results and pictures of a failed run too. They show what went wrong.
cp -r android/material3-expressive/gc-ui-compose/build/outputs/androidTest-results/connected "$out/device-tests"
mkdir "$out/ai-settings" "$out/integrations"
find android/material3-expressive/gc-ui-compose/build/outputs/connected_android_test_additional_output -name 'ai-settings-*.png' -exec cp {} "$out/ai-settings/" \;
find android/material3-expressive/gc-ui-compose/build/outputs/connected_android_test_additional_output -name 'integrations-*.png' -exec cp {} "$out/integrations/" \;
[[ "$device_tests" == 0 ]]
test "$(find "$out/ai-settings" -name '*.png' | wc -l)" -ge 13
test "$(find "$out/integrations" -name '*.png' | wc -l)" -ge 11
printf 'Development runtime smoke only; visual/AT review pending.\n' > "$out/STATUS"
