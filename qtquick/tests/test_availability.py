"""Exact Qt 6.12.0 synthetic native input and accessible-name checks."""
import unittest
from pathlib import Path
from importlib import metadata
from PySide6.QtCore import QObject, QPoint, QUrl, Qt, qVersion, qInstallMessageHandler
from PySide6.QtGui import QAccessible, QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

class AvailabilityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if qVersion() != "6.12.0":
            raise RuntimeError("Exact approved Qt 6.12.0 required")
        for name in ("PySide6_Essentials", "shiboken6"):
            dist = metadata.distribution(name)
            if dist.version != "6.12.0" or dist.metadata.get("License") != "LGPL-3.0-only OR GPL-2.0-only OR GPL-3.0-only":
                raise RuntimeError("Runtime provenance or license metadata mismatch")
        QQuickStyle.setStyle("Basic")
        cls.app = QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.messages = []
        self.old_handler = qInstallMessageHandler(
            lambda mode, context, msg: self.messages.append(msg))
        self.engine = QQmlApplicationEngine()
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("Fixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(), str(self.messages))
        self.window = self.engine.rootObjects()[0]
        self.subject = self.window.findChild(QObject, "subject")
        self.button = self.subject.findChild(QObject, "availabilityAction")
        self.feedback = self.subject.findChild(QObject, "availabilityFeedback")
        QTest.qWait(50)

    def tearDown(self):
        if hasattr(self, "window"):
            self.window.close()
        qInstallMessageHandler(self.old_handler)
        self.assertFalse([m for m in self.messages if "ReferenceError" in m or "TypeError" in m or "Unable to assign" in m or "Binding loop detected" in m], str(self.messages))

    def test_accessible_label_keyboard_and_deduplication(self):
        self.assertTrue(self.subject.property("valid"))
        self.assertFalse(self.subject.property("feedbackVisible"))
        interface = QAccessible.queryAccessibleInterface(self.button)
        self.assertIsNotNone(interface)
        self.assertEqual(interface.text(QAccessible.Text.Name), "Backup automation · In Development")
        self.button.forceActiveFocus()
        self.assertTrue(self.button.property("activeFocus"))
        QTest.keyClick(self.window, Qt.Key.Key_Space)
        QTest.qWait(50)
        self.assertTrue(self.subject.property("feedbackVisible"))
        self.assertEqual(self.feedback.property("text"), "Backup automation is in development.")
        QTest.keyClick(self.window, Qt.Key.Key_Space)
        self.assertTrue(self.subject.property("feedbackVisible"))

    def test_pointer_state_reset_and_invalid_data(self):
        center = self.button.mapToScene(self.button.boundingRect().center()).toPoint()
        QTest.mouseClick(self.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, center)
        QTest.qWait(50)
        self.assertTrue(self.subject.property("feedbackVisible"))
        self.subject.setProperty("availabilityState", "unavailable")
        self.subject.setProperty("statusLabel", "Unavailable")
        self.subject.setProperty("explanation", "Not available yet.")
        self.assertFalse(self.subject.property("feedbackVisible"))
        self.assertEqual(self.button.property("text"), "Backup automation · Unavailable")
        self.subject.setProperty("availabilityState", "implemented")
        self.assertFalse(self.subject.property("valid"))
        self.assertFalse(self.button.property("enabled"))
        self.assertFalse(self.subject.property("feedbackVisible"))
        self.subject.setProperty("availabilityState", "planned")
        self.subject.setProperty("explanation", " ")
        self.assertFalse(self.button.property("enabled"))

    def test_compact_large_text_and_literal_copy(self):
        self.window.setWidth(280)
        self.subject.setProperty("featureLabel", "<b>Backup automation</b>")
        font = self.button.property("font")
        font.setPointSize(24)
        self.button.setProperty("font", font)
        QTest.qWait(50)
        self.assertTrue(self.button.property("visible"))
        self.assertGreaterEqual(self.button.property("height"), 44)
        self.assertLessEqual(self.button.property("width"), self.window.width())
        self.assertIn("<b>Backup automation</b>", self.button.property("text"))
        self.button.forceActiveFocus()
        QTest.keyClick(self.window, Qt.Key.Key_Space)
        QTest.qWait(50)
        self.assertTrue(self.subject.property("feedbackVisible"))
        self.assertGreater(self.feedback.property("height"), 0)
        self.assertLessEqual(self.feedback.property("width"), self.window.width())

    def test_rounded_clearance_dark_and_enlarged_text(self):
        self.window.setWidth(280)
        self.window.setProperty("reviewDark", True)
        self.window.setProperty("reviewRtl", True)
        self.window.setProperty("reviewPixelSize", 32)
        QTest.qWait(60)
        content = self.button.property("contentItem")
        background = self.button.property("background")
        self.assertEqual(background.property("radius"), 18)
        self.assertGreaterEqual(content.property("x"), 15.5)
        self.assertGreaterEqual(content.property("y"), 11.5)
        self.assertGreaterEqual(self.button.property("width") -
                                content.property("x") - content.property("width"), 15.5)
        self.assertGreaterEqual(self.button.property("height") -
                                content.property("y") - content.property("height"), 11.5)
        self.assertGreaterEqual(content.property("height") + 0.5, content.property("contentHeight"))
        self.assertGreaterEqual(content.property("width") + 0.5, content.property("contentWidth"))
        self.assertEqual(content.property("font").pixelSize(), 32)
        self.assertEqual(background.property("color").name(), "#303236")
        self.assertEqual(content.property("color").name(), "#f4f4f4")
        self.button.forceActiveFocus()
        QTest.keyClick(self.window, Qt.Key.Key_Space)
        QTest.qWait(60)
        self.assertTrue(self.subject.property("feedbackVisible"))
        self.assertGreaterEqual(self.feedback.property("y") -
                                self.button.property("y") - self.button.property("height"), 7.5)
        self.assertEqual(self.feedback.property("font").pixelSize(), 32)
        self.assertEqual(self.feedback.property("color").name(), "#f4f4f4")
        self.assertGreaterEqual(self.feedback.property("height") + 0.5, self.feedback.property("contentHeight"))
        self.subject.setVisible(False)
        QTest.qWait(20)
        self.assertTrue(self.subject.property("feedbackVisible"))
        self.subject.setVisible(True)
        QTest.qWait(20)
        self.assertTrue(self.feedback.property("visible"))
        self.subject.setProperty("explanation", "Changed explanation.")
        self.assertFalse(self.subject.property("feedbackVisible"))

if __name__ == "__main__":
    unittest.main(verbosity=2)
