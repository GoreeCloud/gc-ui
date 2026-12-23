"""Actual Qt Quick and isolated atomic preference-store tests."""
import json
import tempfile
import unittest
from pathlib import Path
from PySide6.QtCore import QObject, Qt, QUrl, qVersion, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication, QAccessible
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest
from qtquick.continuum_store import ContinuumStore

class ContinuumStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)/"layout.json"
        self.store=ContinuumStore(self.path)

    def test_save_restore_fresh_instance_and_scoped_forget(self):
        self.assertEqual(self.store.read(),{"status":"empty","ratio":40})
        self.assertFalse(self.path.exists())
        other=self.path.with_name("unrelated.txt");other.write_text("keep")
        self.assertEqual(self.store.save(54),"saved")
        self.assertEqual(json.loads(self.path.read_text()),{"version":1,"ratio":54})
        self.assertEqual(ContinuumStore(self.path).read(),{"status":"restored","ratio":54})
        self.assertEqual(self.store.forget(),"forgotten")
        self.assertFalse(self.path.exists())
        self.assertEqual(other.read_text(),"keep")

    def test_invalid_records_preserved_and_bounded(self):
        for raw in (b"{",b"null",b"[]",b'{"version":2,"ratio":40}',b'{"version":true,"ratio":40}',
                    b'{"version":1,"ratio":40.5}',b'{"version":1,"ratio":99}',
                    b'{"version":1,"ratio":40,"file":"private"}',b"x"*97,b"\xff"):
            with self.subTest(raw=raw):
                self.path.write_bytes(raw)
                self.assertEqual(self.store.read(),{"status":"invalid","ratio":40})
                self.assertEqual(self.path.read_bytes(),raw)

    def test_invalid_write_does_not_replace_previous_record(self):
        self.assertEqual(self.store.save(30),"saved")
        for ratio in (None,True,"40",30.5,56,29,float("nan"),float("inf")):
            self.assertEqual(self.store.save(ratio),"invalid")
        self.assertEqual(self.store.read(),{"status":"restored","ratio":30})

    def test_unavailable_target_and_absolute_scope(self):
        self.path.mkdir()
        self.assertEqual(self.store.read(),{"status":"unavailable","ratio":40})
        self.assertEqual(self.store.save(40),"unavailable")
        self.assertEqual(self.store.forget(),"unavailable")
        self.assertTrue(self.path.is_dir())
        with self.assertRaises(ValueError): ContinuumStore("relative.json")

class NativeContinuumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if qVersion() != "6.12.0": raise RuntimeError("Exact Qt 6.12.0 required")
        if QGuiApplication.instance() is None: QQuickStyle.setStyle("Basic")
        cls.app=QGuiApplication.instance() or QGuiApplication([])

    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)/"layout.json"
        self.messages=[]
        self.old=qInstallMessageHandler(lambda mode,context,msg:self.messages.append(msg))
        self.engine=None

    def launch(self, width=1100):
        self.close()
        self.store=ContinuumStore(self.path)
        self.engine=QQmlApplicationEngine()
        self.engine.setInitialProperties({"layoutStore":self.store,"width":width})
        self.engine.load(QUrl.fromLocalFile(str(Path(__file__).with_name("SplitFixture.qml").resolve())))
        self.assertTrue(self.engine.rootObjects(),str(self.messages))
        self.window=self.engine.rootObjects()[0]
        QTest.qWait(80)

    def close(self):
        if self.engine is not None:
            self.window.close()
            self.engine.deleteLater()
            QTest.qWait(20)
            self.engine=None

    def tearDown(self):
        self.close()
        qInstallMessageHandler(self.old)
        self.assertFalse([m for m in self.messages if any(x in m for x in ("ReferenceError","TypeError","Unable to assign","Binding loop","Cannot assign","Cannot read property"))],str(self.messages))

    def item(self,name): return self.window.findChild(QObject,name)
    def status(self): return self.item("layoutStatus").property("text")
    def ratio(self): return self.item("split").property("ratio")
    def click(self,index):
        if not self.window.property("layoutPreferencesOpen"):
            toggle=self.item("layoutToggle")
            toggle.forceActiveFocus()
            QTest.keyClick(self.window,Qt.Key.Key_Space)
            QTest.qWait(30)
        control=self.window.layoutControl(index)
        if hasattr(control,"toVariant"):control=control.toVariant()
        self.assertIsNotNone(control)
        QTest.mouseClick(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,control.mapToScene(control.boundingRect().center()).toPoint())
        QTest.qWait(20)

    def test_explicit_save_restore_and_forget(self):
        self.launch()
        self.assertEqual(self.status(),"Layout is not saved.")
        self.item("split").setRatio(55)
        self.assertFalse(self.path.exists())
        self.click(0)
        self.assertEqual(self.status(),"Layout saved on this device.")
        self.assertEqual(self.store.read()["ratio"],55)
        self.item("split").setRatio(35)
        self.assertEqual(self.status(),"Current layout is not saved.")
        self.assertEqual(self.store.read()["ratio"],55)
        self.window.setProperty("selection",1)
        self.item("filter").setProperty("text","recipe")
        self.launch(360)
        self.assertEqual(self.ratio(),55)
        self.assertEqual(self.status(),"Saved layout restored.")
        self.assertEqual(self.window.property("selection"),0)
        self.assertEqual(self.item("filter").property("text"),"")
        self.assertFalse(self.item("splitHandle").property("visible"))
        self.window.setWidth(1100);QTest.qWait(40)
        self.assertEqual(self.ratio(),55)
        self.click(1)
        self.assertEqual(self.status(),"Saved layout forgotten. Current width unchanged.")
        self.assertEqual(self.ratio(),55)
        self.assertFalse(self.path.exists())
        self.launch()
        self.assertEqual(self.ratio(),40)

    def test_invalid_and_unavailable_recovery(self):
        raw=b'{"version":99,"ratio":54}'
        self.path.write_bytes(raw)
        self.launch()
        self.assertEqual(self.ratio(),40)
        self.assertEqual(self.status(),"Saved layout invalid. Using default width.")
        self.assertEqual(self.path.read_bytes(),raw)
        self.close()
        self.path.unlink();self.path.mkdir()
        self.launch()
        self.assertEqual(self.status(),"Local layout storage unavailable.")
        self.item("split").setRatio(45)
        self.click(0)
        self.assertEqual(self.status(),"Could not save layout. Current layout is unchanged.")
        self.click(1)
        self.assertEqual(self.status(),"Could not forget saved layout.")
        self.assertEqual(self.ratio(),45)
        self.assertTrue(self.path.is_dir())

    def test_save_during_drag_uses_committed_width(self):
        self.launch()
        handle=self.item("splitHandle")
        from PySide6.QtCore import QPoint
        p=handle.mapToScene(QPoint(22,24)).toPoint()
        QTest.mousePress(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,p)
        QTest.mouseMove(self.window,p+QPoint(100,0),30)
        self.assertGreater(self.ratio(),40)
        self.window.saveLayout()
        self.assertEqual(self.store.read()["ratio"],40)
        QTest.mouseRelease(self.window,Qt.MouseButton.LeftButton,Qt.KeyboardModifier.NoModifier,p+QPoint(100,0))
        QTest.qWait(20)
        self.assertEqual(self.status(),"Current layout is not saved.")
        self.click(0)
        self.assertEqual(self.store.read()["ratio"],self.ratio())
