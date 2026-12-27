"""Runs the shared examples of the report format inside Qt's own JavaScript engine, and once from QML."""
import hashlib
import json
import unittest
from pathlib import Path

from PySide6.QtCore import QCoreApplication, QUrl
from PySide6.QtQml import QJSEngine, QQmlComponent, QQmlEngine

HERE = Path(__file__).resolve().parent.parent
APP = QCoreApplication.instance() or QCoreApplication([])


def long(value):
    if isinstance(value, dict):
        return value["repeat"] * value["times"] if "repeat" in value else {k: long(v) for k, v in value.items()}
    return [long(v) for v in value] if isinstance(value, list) else value


EXAMPLES = long(json.loads((HERE / "examples.json").read_text(encoding="utf-8")))


class SupportReport(unittest.TestCase):
    def setUp(self):
        self.engine = QJSEngine()
        self.module = self.engine.importModule(str(HERE / "report.mjs"))
        self.assertFalse(self.module.isError(), self.module.toString())
        self.parse = self.engine.globalObject().property("JSON").property("parse")

    def call(self, name, *values):
        result = self.module.property(name).call([self.parse.call([json.dumps(v)]) for v in values])
        return None if result.isError() else result

    def test_right_examples_give_the_agreed_bytes(self):
        for example in EXAMPLES["accepted"]:
            with self.subTest(example["name"]):
                body = self.call("encodeReport", example["report"])
                self.assertIsNotNone(body)
                self.assertEqual(hashlib.sha256(body.toString().encode()).hexdigest(), example["sha256"])
                self.assertEqual(example.get("body", body.toString()), body.toString())

    def test_wrong_examples_are_refused(self):
        self.assertGreaterEqual(len(EXAMPLES["refused"]), 58)
        for example in EXAMPLES["refused"]:
            with self.subTest(example["name"]):
                self.assertIsNone(self.call("encodeReport", example["report"]))

    def test_receipts(self):
        r = EXAMPLES["receipts"]
        asked = (r["requestId"], r["destinationId"], r["sha256"])
        for receipt in r["accepted"]:
            self.assertEqual(self.call("checkReceipt", receipt, *asked).property("reference").toString(), receipt["reference"])
        for example in r["refused"]:
            with self.subTest(example["name"]):
                self.assertIsNone(self.call("checkReceipt", example["receipt"], *asked))
        unknown = {"requestId": asked[0], "destinationId": asked[1], "status": "unknown"}
        self.assertTrue(self.call("isUnknownRequest", unknown, *asked[:2]).toBool())
        for bad in (None, {}, {"status": "unknown"}, {**unknown, "more": 1}):
            self.assertFalse(self.call("isUnknownRequest", bad, *asked[:2]).toBool())

    def test_qml_can_use_the_same_file(self):
        engine = QQmlEngine()
        component = QQmlComponent(engine)
        component.setData(b'import QtQml\nimport "report.mjs" as Report\nQtObject { property int version: Report.REPORT_VERSION; property bool fine: Report.isRequestId("%s") }' % EXAMPLES["receipts"]["requestId"].encode(), QUrl.fromLocalFile(str(HERE / "Test.qml")))
        item = component.create()
        self.assertIsNotNone(item, component.errorString())
        self.assertEqual((item.property("version"), item.property("fine")), (3, True))


if __name__ == "__main__":
    unittest.main()
