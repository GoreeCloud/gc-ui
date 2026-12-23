"""Native Inspector integration on the exact Qt runtime."""
import unittest
from pathlib import Path
from PySide6.QtCore import QObject, Qt, QUrl, qVersion, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication, QAccessible
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

class NativeInspectorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if qVersion() != "6.12.0": raise RuntimeError("Exact Qt 6.12.0 required")
        if QGuiApplication.instance() is None: QQuickStyle.setStyle("Basic")
        cls.app=QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.messages=[]
        self.old=qInstallMessageHandler(lambda mode,context,msg:self.messages.append(msg))
        self.engine=QQmlApplicationEngine()
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("SplitFixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(),str(self.messages))
        self.window=self.engine.rootObjects()[0]
        QTest.qWait(80)

    def tearDown(self):
        if hasattr(self,"window"):
            self.window.close();self.engine.deleteLater();QTest.qWait(10)
        qInstallMessageHandler(self.old)
        self.assertFalse([m for m in self.messages if any(x in m for x in ("ReferenceError","TypeError","Unable to assign","Binding loop","Cannot assign","Cannot read property"))],str(self.messages))

    def item(self,name): return self.window.findChild(QObject,name)
    def text(self,name): return self.item(name).property("text")
    def key(self,item,key):
        item.forceActiveFocus();QTest.keyClick(self.window,key);QTest.qWait(20)
    def click(self,item):
        QTest.mouseClick(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,item.mapToScene(item.boundingRect().center()).toPoint())
        QTest.qWait(20)
    def open(self):
        self.key(self.item("inspectorToggle"),Qt.Key.Key_Space)
        self.assertTrue(self.item("inspectorPanel").property("visible"))

    def test_disclosure_keyboard_and_focus_recovery(self):
        toggle=self.item("inspectorToggle")
        self.assertFalse(self.item("inspectorPanel").property("visible"))
        self.assertGreaterEqual(toggle.width(),44)
        self.assertLessEqual(toggle.width(),self.item("detailHost").width())
        self.assertIn("collapsed",QAccessible.queryAccessibleInterface(toggle).text(QAccessible.Text.Description))
        self.open()
        self.assertEqual(self.text("inspectorName"),"Travel notes.md")
        self.assertEqual(self.text("inspectorLines"),"3")
        self.assertIn("expanded",QAccessible.queryAccessibleInterface(toggle).text(QAccessible.Text.Description))
        self.key(self.item("inspectorClose"),Qt.Key.Key_Escape)
        self.assertFalse(self.item("inspectorPanel").property("visible"))
        self.assertTrue(toggle.property("activeFocus"))
        self.open()
        self.click(self.item("inspectorClose"))
        self.assertFalse(self.item("inspectorPanel").property("visible"))
        self.assertTrue(toggle.property("activeFocus"))

    def test_live_selection_membership_undo_and_empty(self):
        self.open()
        self.click(self.item("sampleFavorite"))
        self.assertEqual(self.text("inspectorFavorite"),"Yes")
        self.click(self.item("sampleUndo"))
        self.assertEqual(self.text("inspectorFavorite"),"No")
        row=self.window.fileAt(1)
        if hasattr(row,"toVariant"): row=row.toVariant()
        self.click(row)
        self.assertEqual(self.text("inspectorName"),"Recipe index.md")
        self.item("filter").setProperty("text","no match")
        QTest.qWait(20)
        self.assertEqual(self.window.property("selection"),-1)
        self.assertTrue(self.item("inspectorEmpty").property("visible"))
        self.assertFalse(self.item("inspectorProperties").property("visible"))
        self.assertEqual(self.text("inspectorName"),"")
        self.assertEqual(self.text("previewText"),"")
        self.assertFalse(self.item("sampleFavorite").property("enabled"))

    def test_compact_rtl_geometry_and_state_retention(self):
        self.open()
        self.window.setProperty("rtl",True)
        self.window.setWidth(300);QTest.qWait(60)
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        self.assertEqual(self.item("inspectorProperties").property("columns"),1)
        self.assertEqual(self.text("inspectorName"),"Travel notes.md")
        self.assertLessEqual(self.item("inspectorProperties").width(),self.item("detailHost").width()+1)
        self.window.setWidth(1100);QTest.qWait(60)
        self.assertEqual(self.item("inspectorProperties").property("columns"),2)
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        self.assertEqual(self.window.property("selection"),0)

    def test_content_first_composition_and_layout_disclosure(self):
        self.window.setWidth(360);QTest.qWait(50)
        toggle=self.item("layoutToggle")
        preferences=self.item("layoutPreferences")
        self.assertFalse(preferences.property("visible"))
        preview=self.item("previewText")
        before=preview.mapToScene(preview.boundingRect().topLeft()).y()
        self.key(toggle,Qt.Key.Key_Space)
        self.assertTrue(preferences.property("visible"))
        self.assertGreater(preview.mapToScene(preview.boundingRect().topLeft()).y(),before+44)
        save=self.window.layoutControl(0)
        if hasattr(save,"toVariant"): save=save.toVariant()
        self.key(save,Qt.Key.Key_Escape)
        self.assertFalse(preferences.property("visible"))
        self.assertTrue(toggle.property("activeFocus"))
        self.assertAlmostEqual(preview.mapToScene(preview.boundingRect().topLeft()).y(),before,delta=2)
        x= self.item("inspectorToggle").mapToScene(self.item("inspectorToggle").boundingRect().topLeft()).x()
        self.open()
        self.assertAlmostEqual(self.item("inspectorToggle").mapToScene(self.item("inspectorToggle").boundingRect().topLeft()).x(),x,delta=2)
        self.assertAlmostEqual(preview.mapToScene(preview.boundingRect().topLeft()).y(),before,delta=2)
        self.assertGreater(self.item("inspectorPanel").mapToScene(self.item("inspectorPanel").boundingRect().topLeft()).y(),before+preview.height())
        self.assertEqual(self.window.property("selection"),0)
        self.assertGreaterEqual(self.item("sampleUndo").width(),44)
        self.key(self.item("inspectorClose"),Qt.Key.Key_Escape)
        QTest.qWait(20)
        inspector_toggle=self.item("inspectorToggle")
        self.assertGreaterEqual(inspector_toggle.width(),44)
        self.assertLessEqual(inspector_toggle.width(),self.item("detailHost").width())
        self.assertTrue(inspector_toggle.property("activeFocus"))

    def test_shared_disclosure_independence_and_focus(self):
        layout=self.item("layoutDisclosure")
        inspector=self.item("inspectorDisclosure")
        toggle=self.item("layoutToggle")
        filter_input=self.item("filter")
        self.open()
        self.key(toggle,Qt.Key.Key_Space)
        self.assertTrue(self.item("layoutPreferences").property("visible"))
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        save=self.window.layoutControl(0)
        if hasattr(save,"toVariant"): save=save.toVariant()
        self.key(save,Qt.Key.Key_Escape)
        self.assertFalse(self.item("layoutPreferences").property("visible"))
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        self.assertTrue(toggle.property("activeFocus"))
        layout.setOpen(True)
        filter_input.forceActiveFocus()
        layout.setOpen(False)
        self.assertTrue(filter_input.property("activeFocus"))
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        self.key(filter_input,Qt.Key.Key_Escape)
        self.assertTrue(self.item("inspectorPanel").property("visible"))
        close=self.item("inspectorClose")
        close.forceActiveFocus()
        inspector.setOpen(False)
        self.assertFalse(self.item("inspectorPanel").property("visible"))
        self.assertTrue(self.item("inspectorToggle").property("activeFocus"))
        layout.setOpen(True)
        self.open()
        self.key(close,Qt.Key.Key_Escape)
        self.assertTrue(self.item("layoutPreferences").property("visible"))
        self.assertFalse(self.item("inspectorPanel").property("visible"))
        self.assertTrue(self.item("inspectorToggle").property("activeFocus"))
        self.assertEqual(self.window.property("selection"),0)
