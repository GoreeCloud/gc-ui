"""Run the QML control tests on the pinned Qt runtime. Generate platform resources first."""
import sys
from pathlib import Path
from PySide6.QtCore import qVersion
from PySide6.QtQuickTest import QUICK_TEST_MAIN

here = Path(__file__).resolve().parent
if qVersion() != "6.12.0":
    sys.exit("Expected Qt 6.12.0, found " + qVersion())
if not (here.parents[1] / "platform/generated/qt/GCUIShapeTokens.qml").is_file():
    sys.exit("Run: node scripts/export-platform-tokens.mjs")
# An empty directory must not count as a pass.
if not list(here.glob("tst_*.qml")):
    sys.exit("No QML tests found")
sys.exit(QUICK_TEST_MAIN("gc-ui", ["gc-ui", "-input", str(here)], str(here)))
