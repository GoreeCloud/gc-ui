"""Qt 6.12.0 offscreen runtime contract; synthetic state only."""
import unittest
from pathlib import Path
from PySide6.QtCore import QObject, Qt, QUrl, qVersion, qInstallMessageHandler
from PySide6.QtGui import QAccessible, QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

def variant(value):
    return value.toVariant() if hasattr(value, "toVariant") else value

class ActionCoordinatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if qVersion() != "6.12.0":
            raise RuntimeError("Exact approved Qt 6.12.0 required")
        if QGuiApplication.instance() is None:
            QQuickStyle.setStyle("Basic")
        cls.app = QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.messages = []
        self.old = qInstallMessageHandler(lambda mode, context, msg:self.messages.append(msg))
        self.engine = QQmlApplicationEngine()
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("ActionFixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(), str(self.messages))
        self.window = self.engine.rootObjects()[0]
        self.button = self.window.findChild(QObject, "markButton")
        self.reopen = self.window.findChild(QObject, "reopenButton")
        self.selection = self.window.findChild(QObject, "selection")
        QTest.qWait(80)

    def tearDown(self):
        if hasattr(self,"window"):
            self.window.close()
            self.engine.deleteLater()
            QTest.qWait(10)
        qInstallMessageHandler(self.old)
        self.assertFalse([m for m in self.messages if any(x in m for x in ("ReferenceError","TypeError","Unable to assign","Binding loop","Cannot assign"))],str(self.messages))

    def click(self, item):
        QTest.mouseClick(self.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier,
                         item.mapToScene(item.boundingRect().center()).toPoint())
        QTest.qWait(50)

    def request(self, surface="toolbar"):
        return variant(self.window.request(surface))

    def test_native_button_keyboard_and_accessibility(self):
        self.assertFalse(self.button.property("enabled"))
        self.assertEqual(self.request()["status"],"disabled")
        self.click(self.selection)
        self.assertTrue(self.button.property("enabled"))
        self.assertEqual(QAccessible.queryAccessibleInterface(self.button).text(QAccessible.Text.Name),"Mark reviewed")
        self.button.forceActiveFocus()
        QTest.keyClick(self.window,Qt.Key.Key_Space)
        QTest.qWait(50)
        self.assertTrue(self.window.property("reviewed"))
        self.assertEqual(self.window.property("executions"),1)
        self.assertEqual(self.window.property("lastOutcome"),"completed")
        self.assertTrue(self.reopen.property("enabled"))
        self.click(self.reopen)
        self.assertFalse(self.window.property("reviewed"))

    def test_shared_busy_lock_and_advisory_cancel(self):
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        first=self.request()
        self.assertEqual(first["status"],"started")
        self.assertEqual(self.request("menu")["status"],"busy")
        self.assertEqual(self.request("shortcut")["status"],"busy")
        self.assertFalse(self.button.property("enabled"))
        self.assertTrue(variant(self.window.cancelCurrent()))
        self.assertFalse(variant(self.window.cancelCurrent()))
        self.assertEqual(self.window.property("cancellations"),1)
        self.assertEqual(self.request()["status"],"busy")
        self.assertFalse(variant(self.window.staleCompletion()))
        self.assertTrue(variant(self.window.completeCurrent("cancelled")))
        self.assertEqual(self.window.property("lastOutcome"),"cancelled")
        self.assertTrue(self.button.property("enabled"))
        self.assertFalse(variant(self.window.completeCurrent("cancelled")))

    def test_host_settlement_truth_and_failure(self):
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        self.request()
        self.window.cancelCurrent()
        self.assertTrue(variant(self.window.completeCurrent("completed")))
        self.assertEqual(self.window.property("lastOutcome"),"completed")
        self.window.setProperty("reviewed",False)
        self.window.setProperty("failDispatch",True)
        self.request()
        self.assertEqual(self.window.property("lastOutcome"),"failed")
        self.assertNotIn("Private host error",self.window.property("feedback"))
        self.assertTrue(self.button.property("enabled"))

    def test_dispose_invalidates_late_settlement_and_surface_scope(self):
        self.window.setProperty("selected",True)
        self.assertEqual(self.request("palette")["status"],"unavailable")
        self.window.setProperty("hold",True)
        self.request("menu")
        self.window.closeCoordinator()
        self.assertEqual(self.window.property("cancellations"),1)
        self.assertFalse(variant(self.window.completeCurrent("cancelled")))
        self.assertEqual(self.request()["status"],"unavailable")

    def test_native_menu_and_shortcut(self):
        self.window.setProperty("selected",True)
        self.click(self.window.findChild(QObject,"moreButton"))
        item=self.window.findChild(QObject,"menuMark")
        self.assertTrue(item.property("visible"))
        self.click(item)
        self.assertTrue(self.window.property("reviewed"))
        self.window.setProperty("reviewed",False)
        self.button.forceActiveFocus()
        QTest.keyClick(self.window,Qt.Key.Key_Return,Qt.KeyboardModifier.ControlModifier|Qt.KeyboardModifier.ShiftModifier)
        QTest.qWait(50)
        self.assertTrue(self.window.property("reviewed"))
        self.assertEqual(self.window.property("executions"),2)

    def test_planned_unknown_and_invalid_outcome(self):
        self.assertEqual(variant(self.window.invokeOther("review.sync","toolbar"))["status"],"planned")
        self.assertEqual(variant(self.window.invokeOther("unknown","toolbar"))["status"],"unavailable")
        self.assertEqual(self.window.property("executions"),0)
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        self.request()
        self.assertFalse(variant(self.window.invalidCompletion()))
        self.assertEqual(self.request()["status"],"busy")
        self.assertTrue(variant(self.window.completeCurrent("cancelled")))

    def test_compact_large_text_and_literal_labels(self):
        self.window.setWidth(300)
        self.window.setProperty("selected",True)
        self.button.setProperty("actionLabel","<b>Mark reviewed</b>")
        font=self.button.property("font")
        font.setPointSize(24)
        self.button.setProperty("font",font)
        QTest.qWait(80)
        self.assertTrue(self.button.property("visible"))
        self.assertGreaterEqual(self.button.property("height"),44)
        self.assertLessEqual(self.button.property("width"),self.window.width())
        self.assertEqual(self.button.property("text"),"<b>Mark reviewed</b>")

if __name__ == "__main__":
    unittest.main(verbosity=2)
