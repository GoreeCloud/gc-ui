"""Prove the shared screenshot setting on the disposable hosted emulator.

Each step reads Android's own window flags and takes a real screen capture: a blocked window comes out as
one flat color. Only the made-up lab screens are used.
"""
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.goreecloud.ui.samples.interop"
REMOTE = "/sdcard/gc_ui_screenshot_lab.xml"
WIDTH, HEIGHT, DENSITY = 1080, 1920, 420


def secure_windows(dump, package=PACKAGE):
    """Map each of the app's windows in `dumpsys window windows` to whether it is protected."""
    windows = {}
    for block in re.split(r"\n(?=\s*Window #\d+ Window\{)", dump):
        head = re.match(r"\s*Window #\d+ Window\{(\S+) [^}]*?" + re.escape(package) + r"/[^}]*\}", block)
        if not head:
            continue
        flags = re.search(r"\bfl=([^\n]*)", block)
        assert flags, "Window without flags"
        windows[head.group(1)] = "SECURE" in flags.group(1).split()
    return windows


def is_flat(raw):
    """Whether the middle of a raw `screencap` is one color."""
    width, height = struct.unpack("<II", raw[:8])
    pixels = raw[len(raw) - width * height * 4:]
    colors = set()
    for y in range(height * 3 // 10, height * 7 // 10, 3):
        row = pixels[y * width * 4:(y + 1) * width * 4]
        colors.update(row[x:x + 3] for x in range(0, len(row), 12))
        if len(colors) > 1:
            return False
    return True


def main():
    assert os.environ.get("GITHUB_ACTIONS") == "true"
    assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
    assert os.environ.get("GC_HOSTED_ANDROID_QA_ACK") == "ephemeral-github-runner-only"
    serial = os.environ["GC_HOSTED_SERIAL"]
    assert serial == "emulator-5556"
    adb = [os.environ["GC_HOSTED_ADB"], "-s", serial]
    out = Path(os.environ["GC_HOSTED_EVIDENCE_DIR"]).resolve()
    assert out.parent == Path(os.environ["RUNNER_TEMP"]).resolve()
    steps = []

    def call(*args):
        return subprocess.check_output(adb + list(args), timeout=30)

    def nodes():
        call("shell", "uiautomator", "dump", REMOTE)
        return list(ET.fromstring(call("exec-out", "cat", REMOTE)).iter("node"))

    def find(label):
        """Visible nodes with this text, from top to bottom."""
        found = []
        for node in nodes():
            if node.get("package") == PACKAGE and node.get("text") == label:
                box = tuple(map(int, re.fullmatch(r"\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]", node.get("bounds")).groups()))
                if box[3] > box[1]:
                    found.append(box)
        return sorted(found, key=lambda box: box[1])

    def wait(label, present=True):
        for _ in range(12):
            try:
                found = find(label)
                if bool(found) == present:
                    return found
            except (ET.ParseError, subprocess.CalledProcessError):
                pass
            time.sleep(1)
        raise AssertionError(("Missing: " if present else "Still visible: ") + label)

    def tap(label, which=0):
        box = wait(label)[which]
        call("shell", "input", "tap", str((box[0] + box[2]) // 2), str((box[1] + box[3]) // 2))
        time.sleep(0.8)

    def scroll(start, end):
        call("shell", "input", "swipe", str(WIDTH // 2), str(int(HEIGHT * start)), str(WIDTH // 2), str(int(HEIGHT * end)), "500")
        time.sleep(1)

    def tap_for_secrets(label):
        """The second group repeats the labels, so only a match below its own heading counts."""
        for _ in range(6):
            heading, found = find("Passwords, PINs and keys"), find(label)
            if heading and found and found[-1][1] > heading[0][1]:
                tap(label, -1)
                return
            scroll(0.7, 0.5)
        raise AssertionError("The PIN choice must be separate: " + label)

    def expect(step, blocked, windows=1):
        """The flag and the real capture must agree on every window of the app that is on screen."""
        for attempt in range(10):
            state = secure_windows(call("shell", "dumpsys", "window", "visible").decode(errors="replace"))
            flat = is_flat(call("exec-out", "screencap"))
            if len(state) == windows and set(state.values()) == {blocked} and flat == blocked:
                steps.append({"step": step, "blocked": blocked, "windows": len(state)})
                print("PASS:", step, "->", "blocked" if blocked else "allowed")
                return
            time.sleep(1)
        raise AssertionError(f"{step}: expected blocked={blocked} in {windows} window(s), got {state}, flat capture={flat}")

    def launch():
        call("shell", "am", "start", "-W", "-a", "android.intent.action.MAIN", "-c", "android.intent.category.LAUNCHER",
             "-n", PACKAGE + "/.IntegrationActivity")
        time.sleep(1.5)

    def open_lab():
        for _ in range(6):
            if find("Open screenshot settings"):
                break
            call("shell", "input", "swipe", str(WIDTH // 2), str(HEIGHT * 3 // 4), str(WIDTH // 2), str(HEIGHT // 3), "400")
            time.sleep(0.8)
        tap("Open screenshot settings")
        wait("Open PIN screen")

    def restart():
        call("shell", "am", "force-stop", PACKAGE)
        launch()

    def picture(name):
        (out / name).write_bytes(call("exec-out", "screencap", "-p"))

    try:
        assert call("shell", "getprop", "ro.kernel.qemu").strip() == b"1"
        call("shell", "wm", "size", f"{WIDTH}x{HEIGHT}")
        call("shell", "wm", "density", str(DENSITY))
        call("shell", "settings", "put", "system", "accelerometer_rotation", "0")
        call("shell", "settings", "put", "system", "user_rotation", "0")
        restart()
        open_lab()
        expect("an app that starts open", False)
        picture("gc-ui-android-screenshots-open.png")

        tap("Open PIN screen")
        wait("Sample PIN screen")
        expect("a PIN screen starts blocked", True)
        tap("Close PIN screen")
        wait("Screenshots")
        expect("leaving the PIN screen", False)
        tap("Open PIN dialog")
        wait("Sample PIN dialog")
        expect("a PIN dialog and the screen behind it", True, windows=2)
        tap("Close PIN dialog")
        wait("Sample PIN dialog", present=False)
        expect("closing the PIN dialog", False)

        tap("Block")
        expect("choosing Block", True)
        wait("Passwords, PINs and keys", present=False)
        restart()
        expect("Block is remembered, on another screen too", True)
        open_lab()

        tap("Allow until I leave")
        expect("choosing Allow until I leave", False)
        call("shell", "settings", "put", "system", "user_rotation", "1")
        time.sleep(3)
        expect("turning the phone is not leaving", False)
        call("shell", "settings", "put", "system", "user_rotation", "0")
        time.sleep(3)
        call("shell", "input", "keyevent", "KEYCODE_HOME")
        time.sleep(2)
        launch()
        expect("coming back after leaving", True)
        restart()
        expect("a temporary choice is not remembered", True)
        open_lab()

        tap("Always allow")
        expect("choosing Always allow", False)
        restart()
        expect("Always allow is remembered", False)
        open_lab()
        tap_for_secrets("Always allow")
        for _ in range(3):
            scroll(0.7, 0.3)
        assert find("Hide the picture in recent apps"), "The recent apps choice must be reachable"
        picture("gc-ui-android-screenshots-all-allowed.png")
        for _ in range(3):
            scroll(0.3, 0.7)
        tap("Open PIN screen")
        wait("Sample PIN screen")
        expect("a PIN screen the person allowed", False)
        tap("Close PIN screen")
        wait("Screenshots")
        tap("Block")
        tap("Always allow")
        tap("Open PIN screen")
        wait("Sample PIN screen")
        expect("blocking the app also closes its PIN screens again", True)

        (out / "screenshot-setting.json").write_text(json.dumps({
            "sourceSha": (out / "SOURCE_COMMIT").read_text().strip(), "apkSha256": os.environ["GC_HOSTED_EXPECTED_APK_SHA"],
            "steps": steps, "recentAppsPictureChecked": False, "screenRecordingChecked": False,
            "physicalDeviceAcceptance": False, "talkBackAcceptance": False
        }, indent=2) + "\n")
        print(f"PASS: screenshot setting, {len(steps)} states; recent apps, recording and a real phone not checked")
    finally:
        call("shell", "rm", "-f", REMOTE)
        call("shell", "settings", "put", "system", "user_rotation", "0")


if __name__ == "__main__":
    main()
