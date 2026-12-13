#!/usr/bin/env python3
"""Non-rendering, strict-subset source preflight for new flat identity SVGs."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

NS = "{http://www.w3.org/2000/svg}"
LIMIT = 1024 * 1024
SHAPES = {"path", "rect", "circle", "ellipse", "line", "polyline", "polygon"}
ELEMENTS = SHAPES | {"svg", "g", "title", "desc"}
ATTRS = set("""id viewBox width height x y x1 x2 y1 y2 cx cy r rx ry d points
transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit
fill-rule clip-rule preserveAspectRatio role aria-label aria-labelledby
opacity fill-opacity stroke-opacity""".split())
PAINT = re.compile(r"#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$")

def audit(data):
    findings, colors = [], set()
    result = {"sha256": hashlib.sha256(data).hexdigest(), "explicitColors": [],
              "findings": findings, "visualAcceptance": "not-reviewed"}
    if len(data) > LIMIT:
        findings.append("SVG exceeds 1 MiB preflight limit")
        return result
    try:
        source = data.decode("utf-8-sig")
        if re.search(r"<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)", source, re.I):
            raise ValueError("DTD, entity declarations and processing instructions are not admitted")
        root = ET.fromstring(source)
    except (UnicodeError, ET.ParseError, ValueError) as exc:
        findings.append(f"Invalid or unsupported XML: {exc}")
        return result
    if root.tag != NS + "svg":
        findings.append("Root must be SVG in the SVG namespace")
    try:
        dims = [float(v) for v in re.split(r"[\s,]+", root.get("viewBox", "").strip())]
        if len(dims) != 4 or not all(map(math.isfinite, dims)) or min(dims[2:]) <= 0:
            raise ValueError
    except ValueError:
        findings.append("Root requires a finite, positive four-number viewBox")
    shapes = 0
    for i, el in enumerate(root.iter(), 1):
        tag = el.tag.removeprefix(NS)
        label = f"element {i} ({tag})"
        if el.tag != NS + tag or tag not in ELEMENTS or (tag == "svg" and el is not root):
            findings.append(f"{label}: unsupported element")
        if tag in SHAPES:
            shapes += 1
        if tag not in {"title", "desc"} and (el.text or "").strip():
            findings.append(f"{label}: live text is not admitted")
        if (el.tail or "").strip():
            findings.append(f"{label}: unexpected text")
        if tag in {"title", "desc"} and len(el):
            findings.append(f"{label}: metadata must be plain text")
        for key, raw in el.attrib.items():
            value = raw.strip()
            if key not in ATTRS:
                findings.append(f"{label}: unsupported attribute {key}")
                continue
            if re.search(r"url\s*\(|(?:https?|data|javascript):", value, re.I):
                findings.append(f"{label}: resource reference not admitted in {key}")
            if key in {"fill", "stroke"}:
                if PAINT.fullmatch(value):
                    h = value.lower()
                    colors.add("#" + "".join(c*2 for c in h[1:]) if len(h) == 4 else h)
                elif value.lower() not in {"none", "black", "white"}:
                    findings.append(f"{label}: {key} requires opaque hex, black, white or none")
                elif value.lower() != "none":
                    colors.add("#000000" if value.lower() == "black" else "#ffffff")
            if key in {"opacity", "fill-opacity", "stroke-opacity"}:
                if value not in {"1", "1.0", "100%"}:
                    findings.append(f"{label}: non-unit {key} is not admitted")
    if not shapes:
        findings.append("No basic vector geometry found")
    result["explicitColors"] = sorted(colors)
    return result

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true")
    parser.add_argument("paths", nargs="+", type=Path)
    args = parser.parse_args(argv)
    reports = []
    for path in args.paths:
        try:
            if not path.is_file():
                raise OSError("not a regular file")
            with path.open("rb") as handle:
                data = handle.read(LIMIT + 1)
            if len(data) > LIMIT:
                report = {"sha256": None, "explicitColors": [], "findings": ["SVG exceeds 1 MiB preflight limit"], "visualAcceptance": "not-reviewed"}
            else:
                report = audit(data)
        except OSError as exc:
            report = {"sha256": None, "explicitColors": [], "findings": [str(exc)], "visualAcceptance": "not-reviewed"}
        reports.append({"path": str(path), **report})
    if args.json:
        print(json.dumps(reports, indent=2))
    else:
        for report in reports:
            print(f"{report['path']}: {'REVIEW REQUIRED' if report['findings'] else 'source subset passed; visual review outstanding'}")
            for finding in report["findings"]:
                print(f"  - {finding}")
    return int(any(r["findings"] for r in reports))

if __name__ == "__main__":
    sys.exit(main())
