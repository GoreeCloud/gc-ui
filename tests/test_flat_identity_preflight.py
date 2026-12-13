import importlib.util
from pathlib import Path
import unittest

path = Path(__file__).resolve().parents[1] / "scripts/audit-flat-identity.py"
spec = importlib.util.spec_from_file_location("identity", path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

def svg(body, attrs='viewBox="0 0 100 100"'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" {attrs}>{body}</svg>'.encode()

class FlatIdentityPreflight(unittest.TestCase):
    def test_flat(self):
        result = mod.audit(svg('<title>Test</title><g fill="#abc"><path d="M10 10H90V90Z"/><circle cx="50" cy="50" r="10" fill="white"/></g>'))
        self.assertFalse(result["findings"])
        self.assertEqual(result["explicitColors"], ["#aabbcc", "#ffffff"])
        self.assertEqual(result["visualAcceptance"], "not-reviewed")

    def test_effects_and_external_references(self):
        for content in ('<linearGradient/>', '<filter/>', '<image href="https://example.org/x"/>',
                        '<path d="M0 0" fill="url(#gradient)"/>', '<path style="fill:red"/>',
                        '<circle opacity=".5"/>', '<path fill="#12345678"/>', '<use href="#a"/>',
                        '<script/>', '<foreignObject/>', '<text>logo</text>', '<path onclick="x"/>'):
            with self.subTest(content=content):
                self.assertTrue(mod.audit(svg(content))["findings"])

    def test_invalid_xml(self):
        for data in (b'<svg>', b'<!DOCTYPE svg><svg/>', b'<?test x?><svg/>', b'\xff',
                     svg('<path/>', 'viewBox="0 0 NaN 100"'), svg('<path/>', 'viewBox="0 0 0 100"'),
                     svg('<title>No geometry</title>'), b'x' * (mod.LIMIT + 1)):
            with self.subTest(data=data[:80]):
                self.assertTrue(mod.audit(data)["findings"])

    def test_non_svg_namespace(self):
        self.assertTrue(mod.audit(b'<svg viewBox="0 0 100 100"><path/></svg>')["findings"])
        self.assertTrue(mod.audit(svg('<other:path xmlns:other="urn:other"/>'))["findings"])

if __name__ == "__main__":
    unittest.main()
