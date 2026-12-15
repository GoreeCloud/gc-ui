"""Pinned Qt synthetic task feedback tests; no installed consumer claim."""
import os
import unittest
from pathlib import Path
from PySide6.QtCore import QObject, QUrl, Qt, qVersion, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication, QAccessible
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

class TaskFeedbackTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        assert qVersion() == "6.12.0"
        if QGuiApplication.instance() is None:
            QQuickStyle.setStyle("Basic")
        cls.app = QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.messages = []
        self.old_handler = qInstallMessageHandler(lambda mode, context, msg: self.messages.append(msg))
        self.engine = QQmlApplicationEngine()
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("TaskFixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(), str(self.messages))
        self.window = self.engine.rootObjects()[0]
        self.subject = self.window.findChild(QObject, "subject")
        self.progress = self.subject.findChild(QObject, "taskProgress")
        self.count = self.subject.findChild(QObject, "taskCount")
        self.button = self.subject.findChild(QObject, "taskRecovery")
        QTest.qWait(50)

    def tearDown(self):
        self.window.close()
        qInstallMessageHandler(self.old_handler)
        self.assertFalse([m for m in self.messages if any(x in m for x in
            ("ReferenceError", "TypeError", "Unable to assign", "Binding loop detected"))], self.messages)

    def task(self, **value):
        self.window.setProperty("reviewTask", value)
        QTest.qWait(30)

    def test_measurements_and_completion(self):
        self.assertTrue(self.subject.property("valid"))
        self.assertAlmostEqual(self.progress.property("value"), 1/3)
        self.assertEqual(self.count.property("text"), "1 / 3")
        interface = QAccessible.queryAccessibleInterface(self.progress)
        self.assertIsNotNone(interface)
        self.assertEqual(interface.text(QAccessible.Text.Name), "Document review")
        for value in (dict(phase="working", done=4, total=3),
                      dict(phase="working", done=1.2, total=3),
                      dict(phase="working", done=1),
                      dict(phase="working", done=0, total=0),
                      dict(phase="working", done=1, total=2**53),
                      dict(phase="complete", done=3, total=3),
                      dict(phase="complete", done=1, total=3, confirmed=True)):
            self.task(**value)
            self.assertFalse(self.subject.property("valid"), value)
            self.assertFalse(self.progress.property("visible"))
        self.task(phase="complete", done=3, total=3, confirmed=True)
        self.assertEqual(self.progress.property("value"), 1)
        self.assertTrue(self.progress.property("visible"))

    def test_unknown_duration_and_actual_recovery(self):
        for phase in ("queued", "working", "paused", "failed", "cancelled"):
            self.task(phase=phase)
            self.assertTrue(self.subject.property("valid"))
            self.assertFalse(self.progress.property("visible"))
            self.assertFalse(self.count.property("visible"))
        self.task(phase="failed", done=1, total=3)
        self.window.setProperty("reviewStatus", "Guide unavailable")
        self.window.setProperty("reviewAction", True)
        QTest.qWait(30)
        self.button.forceActiveFocus()
        QTest.keyClick(self.window, Qt.Key.Key_Space)
        self.assertEqual(self.window.property("recoveries"), 1)
        center = self.button.mapToScene(self.button.boundingRect().center()).toPoint()
        QTest.mouseClick(self.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, center)
        self.assertEqual(self.window.property("recoveries"), 2)

    def test_compact_dark_rtl_and_screenshots(self):
        target = os.environ.get("GC_QT_TASK_SCREENSHOT_DIR")
        for dark, rtl, size in ((False, False, 16), (True, True, 28)):
            self.window.setWidth(280)
            self.window.setProperty("reviewDark", dark)
            self.window.setProperty("reviewRtl", rtl)
            self.window.setProperty("reviewPixelSize", size)
            self.window.setProperty("reviewContrast", dark)
            self.window.setProperty("reviewAction", True)
            self.task(phase="failed", done=1, total=3)
            self.window.setProperty("reviewStatus", "Unable to load the next guide")
            QTest.qWait(80)
            self.assertEqual(self.subject.findChild(QObject, "taskHeading").property("font").pixelSize(), size)
            self.assertLessEqual(self.subject.width(), 280)
            self.assertGreaterEqual(self.button.height(), 44)
            self.assertGreaterEqual(self.button.width(), 44)
            self.assertLess(self.button.width(), self.subject.width())
            self.assertLessEqual(self.subject.height(), self.window.height())
            if target:
                image = self.window.grabWindow()
                self.assertFalse(image.isNull())
                self.assertTrue(image.save(str(Path(target) / ("dark-rtl.png" if dark else "light.png"))))

if __name__ == "__main__":
    unittest.main()
