"""Native adaptive geometry, exact Qt runtime, offscreen."""
import unittest
from pathlib import Path
from PySide6.QtCore import QObject, Qt, QUrl, qVersion, qInstallMessageHandler, QPoint
from PySide6.QtGui import QAccessible, QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

class NativeSplitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if qVersion() != "6.12.0": raise RuntimeError("Exact Qt 6.12.0 required")
        if QGuiApplication.instance() is None: QQuickStyle.setStyle("Basic")
        cls.app = QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.messages=[]
        self.old=qInstallMessageHandler(lambda mode,context,msg:self.messages.append(msg))
        self.engine=QQmlApplicationEngine()
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("SplitFixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(),str(self.messages))
        self.window=self.engine.rootObjects()[0]
        QTest.qWait(80)
        self.split=self.item("split")
        self.handle=self.item("splitHandle")

    def tearDown(self):
        if hasattr(self,"window"):
            self.window.close()
            self.engine.deleteLater()
            QTest.qWait(10)
        qInstallMessageHandler(self.old)
        self.assertFalse([m for m in self.messages if any(x in m for x in ("ReferenceError","TypeError","Unable to assign","Binding loop","Cannot assign","Accessible attached property"))],str(self.messages))

    def item(self,name):
        return self.window.findChild(QObject,name)

    def ratio(self): return self.split.property("ratio")
    def key(self,item,key):
        item.forceActiveFocus()
        QTest.keyClick(self.window,key)
        QTest.qWait(20)

    def click(self,item):
        QTest.mouseClick(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,item.mapToScene(item.boundingRect().center()).toPoint())
        QTest.qWait(20)

    def test_keyboard_bounds_rtl_and_reset(self):
        self.assertEqual(self.ratio(),40)
        self.assertTrue(self.split.property("wide"))
        self.assertIn("40%",QAccessible.queryAccessibleInterface(self.handle).text(QAccessible.Text.Name))
        self.key(self.handle,Qt.Key.Key_Right);self.assertEqual(self.ratio(),45)
        self.key(self.handle,Qt.Key.Key_End);self.assertEqual(self.ratio(),55)
        self.key(self.handle,Qt.Key.Key_Home);self.assertEqual(self.ratio(),30)
        self.window.setProperty("rtl",True)
        self.key(self.handle,Qt.Key.Key_Left);self.assertEqual(self.ratio(),35)
        self.click(self.item("splitReset"));self.assertEqual(self.ratio(),40)

    def test_pointer_resize_and_rendered_width(self):
        p=self.handle.mapToScene(QPoint(22,24)).toPoint()
        QTest.mousePress(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,p)
        QTest.mouseMove(self.window,p+QPoint(100,0),30)
        QTest.mouseRelease(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,p+QPoint(100,0))
        QTest.qWait(50)
        self.assertGreater(self.ratio(),45)
        self.assertAlmostEqual(self.item("browseHost").width(),self.split.property("usableWidth")*self.ratio()/100,delta=1)

    def test_slider_compact_focus_state_and_restore(self):
        row=self.window.fileAt(1)
        if hasattr(row,"toVariant"): row=row.toVariant()
        self.click(row)
        self.click(row)
        self.assertTrue(row.property("checked"))
        self.assertEqual(self.window.property("selection"),1)
        self.item("filter").setProperty("text","recipe")
        self.key(self.item("splitRange"),Qt.Key.Key_Right)
        self.assertGreater(self.ratio(),40)
        ratio=self.ratio()
        self.handle.forceActiveFocus()
        self.window.setWidth(360)
        QTest.qWait(50)
        self.assertFalse(self.handle.property("visible"))
        self.assertFalse(self.item("splitRange").property("visible"))
        self.assertTrue(self.item("filter").property("activeFocus"))
        self.assertEqual(self.item("selectedName").property("text"),"Recipe index.md")
        self.assertAlmostEqual(self.item("browseHost").width(),self.split.width(),delta=1)
        self.assertGreater(self.item("detailHost").y(),self.item("browseHost").height())
        self.window.setWidth(1100)
        QTest.qWait(50)
        self.assertTrue(self.handle.property("visible"))
        self.assertEqual(self.ratio(),ratio)
        self.assertEqual(self.window.property("selection"),1)
        self.assertEqual(self.item("filter").property("text"),"recipe")

if __name__=="__main__": unittest.main()
