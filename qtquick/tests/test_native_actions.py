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
        self.assertFalse([m for m in self.messages if any(x in m for x in ("ReferenceError","TypeError","Unable to assign","Binding loop","Cannot assign","Accessible attached property","Injection of parameters","Only binding to one"))],str(self.messages))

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
        self.window.resetReviewForTest()
        self.window.setProperty("failDispatch",True)
        self.request()
        self.assertEqual(self.window.property("lastOutcome"),"failed")
        self.assertNotIn("Private host error",self.window.property("feedback"))
        self.assertTrue(self.button.property("enabled"))

    def test_dispose_invalidates_late_settlement_and_surface_scope(self):
        self.window.setProperty("selected",True)
        self.assertEqual(self.request("bulk")["status"],"unavailable")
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
        self.window.resetReviewForTest()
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

    def open_palette(self):
        QTest.keyClick(self.window,Qt.Key.Key_K,Qt.KeyboardModifier.ControlModifier)
        QTest.qWait(100)
        palette=self.window.findChild(QObject,"commandPalette")
        self.assertTrue(palette.property("opened"))
        search=self.window.findChild(QObject,"commandSearch")
        self.assertTrue(search.property("activeFocus"))
        return palette,search

    def test_discovery_filters_hidden_and_normalizes_keywords(self):
        self.window.setProperty("hideReopen",True)
        self.assertEqual([x["id"] for x in variant(self.window.discoverCommands(""))],["review.mark","review.sync","review.undo","review.redo"])
        self.assertEqual(variant(self.window.discoverCommands("RESUME approve"))[0]["id"],"review.mark")
        self.assertEqual(variant(self.window.discoverCommands("sync"))[0]["state"],"planned")
        self.assertEqual(variant(self.window.discoverCommands("x"*257)),[])
        self.assertEqual(variant(self.window.discoverCommands("no such action")),[])

    def test_palette_keyboard_search_success_and_focus(self):
        self.window.setProperty("selected",True)
        palette,search=self.open_palette()
        for char in "approve":
            QTest.keyClick(self.window,getattr(Qt.Key,"Key_"+char.upper()))
        QTest.qWait(30)
        self.assertEqual(search.property("text"),"approve")
        self.assertEqual(len(variant(palette.property("results"))),1)
        QTest.keyClick(self.window,Qt.Key.Key_Down)
        self.assertEqual(palette.property("currentIndex"),0)
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        QTest.qWait(100)
        self.assertFalse(palette.property("opened"))
        self.assertTrue(self.window.property("reviewed"))
        self.assertTrue(self.window.findChild(QObject,"commandsButton").property("activeFocus"))

    def test_palette_planned_disabled_and_failed_actions(self):
        palette,search=self.open_palette()
        search.setProperty("text","sync")
        QTest.qWait(20)
        self.assertEqual(palette.property("currentIndex"),-1)
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        self.assertTrue(palette.property("opened"))
        self.assertEqual(self.window.property("executions"),0)
        search.setProperty("text","approve")
        self.window.setProperty("selected",True)
        self.window.setProperty("failDispatch",True)
        QTest.qWait(20)
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        QTest.qWait(30)
        self.assertTrue(palette.property("opened"))
        self.assertEqual(palette.property("feedback"),"Action could not be completed.")
        self.assertEqual(self.window.property("executions"),1)
        self.assertTrue(search.property("activeFocus"))

    def test_palette_dismissal_retains_lock_until_settlement(self):
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        palette,search=self.open_palette()
        search.setProperty("text","approve")
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        QTest.qWait(20)
        self.assertEqual(palette.property("pendingId"),"review.mark")
        self.assertEqual(self.request("toolbar")["status"],"busy")
        QTest.keyClick(self.window,Qt.Key.Key_Escape)
        QTest.qWait(80)
        self.assertFalse(palette.property("opened"))
        self.assertEqual(self.window.property("cancellations"),1)
        self.assertEqual(self.request("menu")["status"],"busy")
        palette,search=self.open_palette()
        self.assertTrue(variant(self.window.completeCurrent("cancelled")))
        QTest.qWait(30)
        self.assertTrue(palette.property("opened"))
        self.assertEqual(palette.property("pendingId"),"")
        self.assertEqual(palette.property("feedback"),"")
        self.assertEqual(variant(self.window.discoverCommands("approve"))[0]["state"],"enabled")

    def test_palette_async_completion_and_modal_shortcut_guard(self):
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        palette,search=self.open_palette()
        QTest.keyClick(self.window,Qt.Key.Key_Return,Qt.KeyboardModifier.ControlModifier|Qt.KeyboardModifier.ShiftModifier)
        QTest.qWait(20)
        # The search input must not run a modified Return as a palette action.
        self.assertEqual(self.window.property("executions"),0)
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        QTest.qWait(20)
        self.assertTrue(palette.property("opened"))
        self.assertEqual(self.window.property("executions"),1)
        self.assertFalse(variant(self.window.staleCompletion()))
        self.assertTrue(variant(self.window.completeCurrent("completed")))
        QTest.qWait(100)
        self.assertFalse(palette.property("opened"))
        self.assertTrue(self.window.property("reviewed"))

    def test_membership_history_contract(self):
        r=variant(self.window.historyProbe())
        self.assertEqual(r["first"]["changed"],2)
        self.assertEqual(r["stale"]["status"],"stale")
        self.assertEqual(r["second"]["changed"],1)
        self.assertEqual(r["undo"]["snapshot"]["members"],["a","b"])
        self.assertEqual(r["noop"]["status"],"unchanged")
        self.assertTrue(r["noop"]["snapshot"]["canRedo"])
        self.assertEqual(r["redo"]["snapshot"]["members"],["a"])
        self.assertFalse(r["bounded"]["snapshot"]["canUndo"])
        self.assertEqual(r["bounded"]["snapshot"]["members"],["a","b"])
        self.assertTrue(r["invalid"])
        self.assertTrue(r["frozen"])
        self.assertEqual(r["disposed"]["members"],[])

    def test_action_trail_undo_redo_across_surfaces(self):
        self.window.setProperty("selected",True)
        self.request()
        self.window.setProperty("selected",False)
        undo=self.window.findChild(QObject,"undoButton")
        redo=self.window.findChild(QObject,"redoButton")
        trail=self.window.findChild(QObject,"actionTrail")
        self.assertTrue(undo.property("enabled"))
        self.assertIn("Last change: Mark reviewed",trail.property("text"))
        self.click(undo)
        self.assertFalse(self.window.property("reviewed"))
        self.assertTrue(redo.property("enabled"))
        self.assertIn("Next redo: Mark reviewed",trail.property("text"))
        palette,search=self.open_palette()
        search.setProperty("text","redo")
        QTest.keyClick(self.window,Qt.Key.Key_Return)
        QTest.qWait(80)
        self.assertTrue(self.window.property("reviewed"))
        self.assertFalse(palette.property("opened"))
        self.click(self.window.findChild(QObject,"moreButton"))
        QTest.qWait(50)
        self.click(self.window.findChild(QObject,"menuUndo"))
        self.assertFalse(self.window.property("reviewed"))
        self.assertTrue(redo.property("enabled"))

    def test_history_keyboard_and_new_branch(self):
        self.window.setProperty("selected",True)
        self.request()
        self.window.findChild(QObject,"selection").forceActiveFocus()
        QTest.keyClick(self.window,Qt.Key.Key_Z,Qt.KeyboardModifier.ControlModifier)
        QTest.qWait(50)
        self.assertFalse(self.window.property("reviewed"))
        QTest.keyClick(self.window,Qt.Key.Key_Z,Qt.KeyboardModifier.ControlModifier|Qt.KeyboardModifier.ShiftModifier)
        QTest.qWait(50)
        self.assertTrue(self.window.property("reviewed"))
        QTest.keyClick(self.window,Qt.Key.Key_Z,Qt.KeyboardModifier.ControlModifier)
        QTest.qWait(50)
        self.assertFalse(self.window.property("reviewed"))
        QTest.keyClick(self.window,Qt.Key.Key_Y,Qt.KeyboardModifier.ControlModifier)
        QTest.qWait(50)
        self.assertTrue(self.window.property("reviewed"))
        QTest.keyClick(self.window,Qt.Key.Key_Z,Qt.KeyboardModifier.ControlModifier)
        QTest.qWait(50)
        self.assertFalse(self.window.property("reviewed"))
        self.request()
        self.assertFalse(self.window.findChild(QObject,"redoButton").property("enabled"))

    def test_pending_mutation_blocks_conflicting_history(self):
        self.window.setProperty("selected",True)
        self.request()
        self.window.setProperty("hold",True)
        result=variant(self.window.invokeOther("review.undo","toolbar"))
        self.assertEqual(result["status"],"started")
        self.assertEqual(variant(self.window.invokeOther("review.reopen","menu"))["status"],"disabled")
        self.assertEqual(self.request()["status"],"disabled")
        self.assertFalse(variant(self.window.staleCompletion()))
        self.assertTrue(variant(self.window.completeCurrent("cancelled")))
        self.assertTrue(self.window.property("reviewed"))
        self.assertTrue(self.window.findChild(QObject,"undoButton").property("enabled"))
        self.assertFalse(variant(self.window.completeCurrent("completed")))

    def lens_ids(self):
        QTest.qWait(50)
        return [x["id"] for x in variant(self.window.lensItems())]

    def test_lens_context_and_focus_recovery(self):
        self.window.setHeight(850)
        self.assertEqual(self.lens_ids(),[])
        self.window.setProperty("selected",True)
        self.assertEqual(self.lens_ids(),["review.mark"])
        mark=variant(self.window.lensButton("review.mark"))
        self.assertTrue(mark.property("visible"))
        self.assertIn("selected document",QAccessible.queryAccessibleInterface(mark).text(QAccessible.Text.Description))
        mark.forceActiveFocus()
        QTest.keyClick(self.window,Qt.Key.Key_Space)
        self.assertEqual(self.lens_ids(),["review.reopen","review.undo"])
        self.assertTrue(self.window.property("reviewed"))
        self.assertTrue(self.window.findChild(QObject,"commandsButton").property("activeFocus"))
        self.window.setProperty("selected",False)
        self.assertEqual(self.lens_ids(),["review.undo"])
        self.click(variant(self.window.lensButton("review.undo")))
        self.assertEqual(self.lens_ids(),["review.redo"])
        self.assertFalse(self.window.property("reviewed"))

    def test_lens_rejects_stale_and_forged_projection(self):
        self.window.setProperty("selected",True)
        self.assertEqual(self.lens_ids(),["review.mark"])
        self.window.saveLens()
        self.assertEqual(variant(self.window.forgeLens("review.mark"))["status"],"unavailable")
        self.window.setProperty("selected",False)
        self.window.setProperty("selected",True)
        self.assertEqual(variant(self.window.invokeSavedLens("review.mark"))["status"],"stale")
        self.assertEqual(self.window.property("executions"),0)
        self.lens_ids()
        self.window.saveLens()
        self.assertEqual(variant(self.window.invokeSavedLens("review.mark"))["status"],"started")
        self.assertTrue(self.window.property("reviewed"))
        self.assertEqual(variant(self.window.invokeSavedLens("review.mark"))["status"],"stale")

    def test_lens_busy_hidden_and_cancelled_actions(self):
        self.window.setProperty("selected",True)
        self.window.setProperty("hold",True)
        self.assertEqual(self.lens_ids(),["review.mark"])
        self.window.saveLens()
        self.assertEqual(variant(self.window.invokeSavedLens("review.mark"))["status"],"started")
        self.assertEqual(self.lens_ids(),[])
        self.assertEqual(variant(self.window.invokeSavedLens("review.mark"))["status"],"unavailable")
        self.assertTrue(variant(self.window.cancelCurrent()))
        self.assertEqual(self.lens_ids(),[])
        self.assertTrue(variant(self.window.completeCurrent("cancelled")))
        self.assertEqual(self.lens_ids(),["review.mark"])
        self.window.setProperty("hold",False)
        self.request()
        self.assertEqual(self.lens_ids(),["review.reopen","review.undo"])
        self.window.setProperty("hideReopen",True)
        self.assertEqual(self.lens_ids(),["review.undo"])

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
