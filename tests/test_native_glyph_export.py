"""Offline native exporter contract."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as E

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("native_export",ROOT/"scripts/export-native-glyphs.py")
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class NativeGlyphExport(unittest.TestCase):
    def test_all_assets_reproducible_and_named(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            a=m.export(ROOT,p/"a")
            b=m.export(ROOT,p/"b")
            self.assertEqual(a,b)
            self.assertEqual(a["count"],327)
            self.assertEqual(sum(x["variant"]=="filled" for x in a["icons"]),30)
            self.assertEqual(sum(x["variant"]=="compact" for x in a["icons"]),12)
            self.assertEqual(len(a["sha256"]),654)
            for name,digest in a["sha256"].items():
                data=(p/"a"/name).read_bytes()
                self.assertEqual(hashlib.sha256(data).hexdigest(),digest)
                self.assertEqual(data,(p/"b"/name).read_bytes())
                E.fromstring(data)
            for x in a["icons"]:
                svg=(p/"a"/x["svg"]).read_text()
                self.assertNotIn("currentColor",svg)
                self.assertNotIn("href=",svg)
                vector=E.parse(p/"a"/x["android"]).getroot()
                self.assertEqual(vector.get(m.A+"viewportWidth"),"24")
                if x["variant"]=="filled":
                    self.assertEqual(vector[0].get(m.A+"fillType"),"evenOdd")
    def test_no_overwrite(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"existing";p.mkdir()
            (p/"sentinel").write_text("untouched")
            with self.assertRaises(FileExistsError):m.export(ROOT,p)
            self.assertEqual((p/"sentinel").read_text(),"untouched")
    def test_reject_untrusted_elements_and_transforms(self):
        s=E.parse(ROOT/"assets/gc-icons.svg").getroot()[0]
        E.SubElement(s,m.S+"script")
        with self.assertRaises(ValueError):m.vector(s)
        s=E.parse(ROOT/"assets/gc-icons.svg").getroot()[0]
        s[0].set("fill","url(https://invalid.example/x)")
        with self.assertRaises(ValueError):m.vector(s)

if __name__=="__main__":unittest.main()
