"""Capture the 12 initial viewport/section/appearance combinations on hosted QA.
All interactions are limited to the synthetic lab on a disposable runner.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from hosted_android_accessibility import action_node, require_target

PACKAGE = "com.goreecloud.ui.samples.interop"
SECTIONS = {"controls": ("Controls", "Action controls"),
            "text": ("Text", "Text controls"),
            "menus": ("Menus", "Menus and settings")}
VIEWPORTS = {"tablet": (1280, 800, 160, "rail"), "phone": (1080, 1920, 420, "bottom")}

def main():
    assert os.environ.get("GITHUB_ACTIONS") == "true"
    assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
    assert os.environ.get("GC_HOSTED_ANDROID_QA_ACK") == "ephemeral-github-runner-only"
    serial = os.environ["GC_HOSTED_SERIAL"]
    assert serial == "emulator-5556"
    adb = [os.environ["GC_HOSTED_ADB"], "-s", serial]
    root = Path(__file__).resolve().parent.parent
    out = Path(os.environ["GC_HOSTED_EVIDENCE_DIR"]).resolve()
    assert out.parent == Path(os.environ["RUNNER_TEMP"]).resolve()
    captures = out / "matrix"
    captures.mkdir(mode=0o700)
    expected = os.environ["GC_HOSTED_EXPECTED_APK_SHA"]
    source = (out / "SOURCE_COMMIT").read_text().strip()
    assert re.fullmatch(r"[a-f0-9]{64}", expected)
    assert re.fullmatch(r"[a-f0-9]{40}", source)
    assert hashlib.sha256((out / "app-debug.apk").read_bytes()).hexdigest() == expected

    def call(*args):
        return subprocess.check_output(adb + list(args), timeout=30)

    def foreground():
        rows = [x for x in call("shell", "dumpsys", "activity", "activities").decode().splitlines()
                if "topResumedActivity=" in x]
        assert len(rows) == 1 and re.search(
            r"com\.goreecloud\.ui\.samples\.interop/(?:com\.goreecloud\.ui\.samples\.interop)?\.ExpressiveLabActivity(?=\s|\})", rows[0])

    remote = "/sdcard/gc_ui_hosted_matrix.xml"

    def snapshot():
        foreground()
        call("shell", "uiautomator", "dump", remote)
        return list(ET.fromstring(call("exec-out", "cat", remote)).iter("node"))

    def find(nodes, label):
        return [n for n in nodes if n.get("package") == PACKAGE and n.get("text") == label
                and n.get("enabled") == "true"]

    def wait(label):
        for _ in range(8):
            try:
                nodes = snapshot()
                if find(nodes, label):
                    return nodes
            except (AssertionError, ET.ParseError, subprocess.CalledProcessError):
                pass
            time.sleep(1)
        raise AssertionError("Expected visible synthetic label: " + label)

    def tap(label, width, height):
        nodes = wait(label)
        matches = find(nodes, label)
        assert len(matches) == 1, "Ambiguous synthetic label: " + label
        bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", matches[0].get("bounds", ""))
        assert bounds
        x1, y1, x2, y2 = map(int, bounds.groups())
        assert 0 <= x1 < x2 <= width and 0 <= y1 < y2 <= height
        foreground()
        call("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
        time.sleep(0.6)

    rows = []
    try:
        assert call("shell", "getprop", "ro.kernel.qemu").strip() == b"1"
        assert call("emu", "avd", "name").decode().splitlines()[0] == "GC_UI_QA_TABLET_API36"
        # One emulator exercises two viewport configurations, not two physical devices.
        call("shell", "settings", "put", "system", "font_scale", "1.0")
        assert float(call("shell", "settings", "get", "system", "font_scale").strip()) == 1.0
        locale = call("shell", "getprop", "persist.sys.locale").decode().strip() or call("shell", "getprop", "ro.product.locale").decode().strip()
        assert locale.startswith("en"), "Baseline requires an English LTR system locale"
        assert call("shell", "settings", "get", "global", "debug.force_rtl").strip() in (b"0", b"null")
        for form, (width, height, density, navigation) in VIEWPORTS.items():
            foreground()
            call("shell", "wm", "size", f"{width}x{height}")
            call("shell", "wm", "density", str(density))
            time.sleep(2)
            wait("GoreeCloud Android Lab")
            assert call("shell", "wm", "density").decode().strip().endswith(str(density))
            for mode in ("light", "dark"):
                current = snapshot()
                label = f"{mode.title()} appearance active"
                if not find(current, label):
                    if form == "phone":
                        tap("Show lab configuration", width, height)
                    tap("Dark appearance", width, height)
                    wait(label)
                    if form == "phone":
                        tap("Hide lab configuration", width, height)
                for section, (nav_label, heading) in SECTIONS.items():
                    if not find(snapshot(), heading):
                        tap(nav_label, width, height)
                    wait(heading)
                    wait(label)
                    name = f"gc-ui-android-{form}-{section}-{mode}.png"
                    env = dict(os.environ, GC_ADB_BIN=adb[0], GC_ANDROID_LAB_ACK="dedicated-synthetic-lab")
                    receipt = json.loads(subprocess.check_output([
                        "node", str(root / "scripts/capture-android-lab.mjs"),
                        "--serial", serial, "--source-sha", source, "--apk-sha", expected,
                        "--output", str(captures / name)], env=env, timeout=120))
                    assert (receipt["width"], receipt["height"]) == (width, height)
                    rows.append(dict(receipt, formFactor=form, section=section, appearance=mode,
                                     accent="lagoon", densityDpi=density, fontScale=1,
                                     direction="ltr", navigation=navigation, reducedMotion=False))
        manifest = dict(schemaVersion=1, kind="android-visual-lab-evidence",
                        status="development-evidence-not-stable", packageName=PACKAGE,
                        versionName="0.0.0-dev", sourceSha=source, apkSha256=expected, captures=rows)
        (out / "matrix-receipt.json").write_text(json.dumps(manifest, indent=2) + "\n")
        result = subprocess.check_output(["node", str(root / "scripts/verify-android-visual-evidence.mjs"),
            "--source-sha", source, "--apk-sha", expected, "--apk", str(out / "app-debug.apk"),
            "--manifest", str(out / "matrix-receipt.json"), "--screenshots", str(captures)], timeout=60)
        verdict = json.loads(result)
        assert verdict["verifiedCaptureFiles"] == 12 and not verdict["baselineCoverage"]["missing"]
        assert not verdict["visualAcceptance"] and not verdict["stableReleaseReady"]
        (out / "matrix-integrity.json").write_bytes(result)
        print("PASS: 12 viewport/section/appearance captures; independent visual review remains required")
        # Separate accessibility smoke after the unchanged twelve-case baseline.
        # Use only this disposable AVD, and do not label it TalkBack acceptance.
        width, height, density = 1280, 800, 160
        foreground()
        call("shell", "wm", "size", f"{width}x{height}")
        call("shell", "wm", "density", str(density))
        time.sleep(2)
        wait("GoreeCloud Android Lab")
        if not find(snapshot(), "Action controls"):
            tap("Controls", width, height)
        nodes = wait("Action controls")
        # Retain a minimal semantic diagnostic even when a control fails.
        diagnostic = [{k: n.get(k) for k in ("class","text","enabled","clickable","checkable","checked","bounds")}
                      for n in nodes if n.get("package") == PACKAGE]
        (out / "accessibility-node-diagnostic.json").write_text(json.dumps(diagnostic, indent=2) + "\n")
        disabled = action_node(nodes, "Unavailable action", enabled=False)
        action_node(nodes, "Count local action")
        targets = {"count": require_target(action_node(nodes, "Count local action"), width, height, density)}
        assert disabled.get("enabled") == "false"

        call("shell", "settings", "put", "system", "font_scale", "1.5")
        time.sleep(2)
        assert float(call("shell", "settings", "get", "system", "font_scale").strip()) == 1.5
        wait("GoreeCloud Android Lab")
        if not find(snapshot(), "Action controls"):
            tap("Controls", width, height)
        wait("Show lab configuration")
        tap("Show lab configuration", width, height)
        nodes = wait("Reduce motion")
        toggle = action_node(nodes, "Reduce motion", checkable=True)
        targets["reduceMotion"] = require_target(toggle, width, height, density)
        if toggle.get("checked") == "false":
            tap("Reduce motion", width, height)
        assert action_node(wait("Reduce motion"), "Reduce motion", checkable=True).get("checked") == "true"
        env = dict(os.environ, GC_ADB_BIN=adb[0], GC_ANDROID_LAB_ACK="dedicated-synthetic-lab")
        accessibility = out / "accessibility"
        accessibility.mkdir(mode=0o700)
        def capture_accessibility(name):
            result = json.loads(subprocess.check_output([
                "node", str(root / "scripts/capture-android-lab.mjs"),
                "--serial", serial, "--source-sha", source, "--apk-sha", expected,
                "--output", str(accessibility / name)], env=env, timeout=120))
            assert (result["width"], result["height"]) == (width, height)
            return result
        config_receipt = capture_accessibility("gc-ui-android-large-text-reduced-motion.png")
        tap("Hide lab configuration", width, height)
        nodes = wait("Count local action")
        targets["largeTextCount"] = require_target(action_node(nodes, "Count local action"), width, height, density)
        tap("Reset local count", width, height)
        wait("Local actions: 0")
        tap("Count local action", width, height)
        wait("Local actions: 1")
        tap("Reset local count", width, height)
        wait("Local actions: 0")
        control_receipt = capture_accessibility("gc-ui-android-large-text-controls.png")
        (out / "accessibility-smoke.json").write_text(json.dumps({
            "sourceSha": source, "apkSha256": expected, "fontScale": 1.5,
            "compactDisclosureObserved": True, "reducedMotionToggleChecked": True,
            "disabledButtonObserved": True, "counterTransitions": [0, 1, 0],
            "exposedTargetBounds": targets, "captures": [config_receipt, control_receipt],
            "talkBackAcceptance": False, "rtlAcceptance": False,
            "motionTimingMeasured": False, "physicalDeviceAcceptance": False,
            "visualAcceptance": False, "stableReleaseReady": False
        }, indent=2) + "\n")
        print("PASS: large-text disclosure, labeled toggle, disabled state and local count smoke; TalkBack review pending")
        # Independently exercise the Compose direction override and synthetic text entry.
        call("shell", "settings", "put", "system", "font_scale", "1.0")
        time.sleep(2)
        assert float(call("shell", "settings", "get", "system", "font_scale").strip()) == 1.0
        wait("GoreeCloud Android Lab")
        if not find(snapshot(), "Action controls"):
            tap("Controls", width, height)
        def center_x(label):
            nodes = wait(label)
            matches = find(nodes, label)
            assert len(matches) == 1, "Ambiguous layout probe"
            bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", matches[0].get("bounds", ""))
            assert bounds
            x1, _, x2, _ = map(int, bounds.groups())
            return (x1+x2)/2
        assert center_x("Controls") < width/2, "Expected initial leading rail"
        tap("Mirror layout (RTL)", width, height)
        assert action_node(wait("Mirror layout (RTL)"), "Mirror layout (RTL)", checkable=True).get("checked") == "true"
        assert center_x("Controls") > width/2, "Expected mirrored rail"
        assert center_x("Lab configuration") < width/2, "Expected mirrored inspector"
        rtl_capture = capture_accessibility("gc-ui-android-rtl-layout.png")
        tap("Mirror layout (RTL)", width, height)
        assert action_node(wait("Mirror layout (RTL)"), "Mirror layout (RTL)", checkable=True).get("checked") == "false"
        assert center_x("Controls") < width/2

        # Explicitly exercise all canonical accents in both appearances.
        # The baseline remains independent, and the starting fixture state is restored.
        palette_dir = out / "palettes"
        palette_dir.mkdir(mode=0o700)
        palette_rows = []
        accent_order = ("Lagoon", "Ember", "Moss", "Neutral", "Iris")
        wait("Light appearance active")
        wait("Accent: Lagoon")
        toggle = action_node(wait("Reduce motion"), "Reduce motion", checkable=True)
        if toggle.get("checked") == "true":
            tap("Reduce motion", width, height)
        assert action_node(wait("Reduce motion"), "Reduce motion", checkable=True).get("checked") == "false"
        for index, accent_name in enumerate(accent_order):
            wait("Accent: " + accent_name)
            for appearance in ("light", "dark"):
                appearance_label = appearance.title() + " appearance active"
                if not find(snapshot(), appearance_label):
                    tap("Dark appearance", width, height)
                wait(appearance_label)
                wait("Accent: " + accent_name)
                wait("Action controls")
                name = f"gc-ui-android-palette-{accent_name.lower()}-{appearance}.png"
                receipt = json.loads(subprocess.check_output([
                    "node", str(root / "scripts/capture-android-lab.mjs"),
                    "--serial", serial, "--source-sha", source, "--apk-sha", expected,
                    "--output", str(palette_dir / name)], env=env, timeout=120))
                assert (receipt["width"], receipt["height"]) == (width, height)
                palette_rows.append(dict(receipt, formFactor="tablet", section="controls",
                    appearance=appearance, accent=accent_name.lower(), densityDpi=density,
                    fontScale=1, direction="ltr", navigation="rail", reducedMotion=False))
            tap("Dark appearance", width, height)
            wait("Light appearance active")
            tap("Next accent", width, height)
            wait("Accent: " + accent_order[(index+1) % len(accent_order)])
        wait("Accent: Lagoon")
        palette_manifest = dict(manifest, captures=palette_rows)
        (out / "palette-receipt.json").write_text(json.dumps(palette_manifest, indent=2) + "\n")
        palette_result = subprocess.check_output([
            "node", str(root / "scripts/verify-android-visual-evidence.mjs"),
            "--source-sha", source, "--apk-sha", expected, "--apk", str(out / "app-debug.apk"),
            "--manifest", str(out / "palette-receipt.json"), "--screenshots", str(palette_dir)], timeout=60)
        palette_verdict = json.loads(palette_result)
        assert palette_verdict["verifiedCaptureFiles"] == 10
        assert not palette_verdict["paletteCoverage"]["missing"]
        assert not palette_verdict["visualAcceptance"] and not palette_verdict["stableReleaseReady"]
        (out / "palette-integrity.json").write_bytes(palette_result)
        print("PASS: five explicit accents in both appearances; visual review required")

        tap("Text", width, height)
        wait("Text controls")

        def focus_and_type(label, value):
            tap(label, width, height)
            nodes = snapshot()
            focused = [n for n in nodes if n.get("package") == PACKAGE
                       and n.get("class") == "android.widget.EditText"
                       and n.get("focused") == "true"]
            assert len(focused) == 1, "Expected one focused synthetic text field"
            foreground()
            call("shell", "input", "text", value)
            wait(value)

        def dismiss_keyboard_if_visible():
            # Only dismiss a reported active IME, never navigate out of the lab.
            state = call("shell", "dumpsys", "input_method").decode()
            visible = bool(re.search(r"\bmInputShown=true\b", state))
            if visible:
                foreground()
                call("shell", "input", "keyevent", "KEYCODE_BACK")
                time.sleep(0.8)
                foreground()
            return visible

        focus_and_type("Search sample", "LocalProbe")
        keyboard_observed = dismiss_keyboard_if_visible()
        wait("No local action yet")
        tap("Search", width, height)
        wait("Local search: LocalProbe")
        tap("Clear", width, height)
        wait("Search sample")
        focus_and_type("Synthetic draft", "DraftProbe")
        keyboard_observed = dismiss_keyboard_if_visible() or keyboard_observed
        wait("10 / 120")
        wait("Local search: LocalProbe")
        tap("Submit locally", width, height)
        wait("Local draft submitted: 10")
        wait("0 / 120")
        text_capture = capture_accessibility("gc-ui-android-text-interaction.png")
        (out / "rtl-text-smoke.json").write_text(json.dumps({
            "sourceSha": source, "apkSha256": expected,
            "composeRtlRailMirrored": True, "composeRtlInspectorMirrored": True,
            "ltrRestored": True, "syntheticTextEntry": True,
            "explicitSearchAndClear": True, "explicitComposerSubmitAndReset": True,
            "softwareKeyboardReportedVisible": keyboard_observed,
            "captures": [rtl_capture, text_capture],
            "localeAcceptance": False, "imeCompositionAcceptance": False,
            "talkBackAcceptance": False, "physicalDeviceAcceptance": False,
            "visualAcceptance": False, "stableReleaseReady": False
        }, indent=2) + "\n")
        print("PASS: mirrored Compose layout and explicit synthetic text actions; locale/IME/TalkBack review pending")


    finally:
        call("shell", "rm", "-f", remote)

if __name__ == "__main__":
    main()
