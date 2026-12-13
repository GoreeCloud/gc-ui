#!/usr/bin/env python3
"""Build a read-only identity inventory from exact local brand Git objects."""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("flat", Path(__file__).with_name("audit-flat-identity.py"))
flat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(flat)

ROLES = {
    "app-icon": ("app-icon.svg",),
    "symbol": ("symbol.svg", "gc-ui-symbol.svg"),
    "logo-light": ("logo.svg", "logo-light.svg", "gc-ui-logo.svg"),
    "logo-dark": ("logo-dark.svg", "gc-ui-logo-dark.svg"),
    "monochrome": ("monochrome.svg",),
    "favicon-svg": ("favicon.svg",),
}
def run(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args], timeout=30)
def build(repo, revision):
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("An exact lowercase 40-character revision is required")
    if run(repo, "cat-file", "-t", revision).strip() != b"commit":
        raise ValueError("Revision must identify a commit")
    products = run(repo, "ls-tree", "-d", "--name-only", revision+":products").decode().splitlines()
    rows = []
    for product in sorted(products):
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", product):
            raise ValueError("Unexpected product ID")
        base = "products/"+product+"/"
        tree = run(repo, "ls-tree", "-z", revision+":"+base.rstrip("/")).decode().split("\0")
        entries = {}
        for line in filter(None, tree):
            meta, name = line.split("\t", 1)
            mode, kind, oid = meta.split()
            if kind == "blob" and mode in {"100644", "100755"}:
                entries[name] = oid
        assets = []
        for role, names in ROLES.items():
            for name in names:
                if name not in entries:
                    continue
                oid = entries[name]
                if int(run(repo, "cat-file", "-s", oid)) > flat.LIMIT:
                    raise ValueError("Core SVG exceeds preflight limit: "+base+name)
                data = run(repo, "cat-file", "blob", oid)
                result = flat.audit(data)
                assets.append({"role":role,"path":base+name,"gitBlob":oid,
                    "sha256":result["sha256"],"bytes":len(data),
                    "sourceStatus":"review-required" if result["findings"] else "source-pass",
                    "findingsCount":len(result["findings"]),
                    "gradient":any("Gradient)" in v for v in result["findings"]),
                    "explicitColors":result["explicitColors"],"visualAcceptance":"not-reviewed"})
        rows.append({"id":product,"path":base.rstrip("/"),"assets":assets,
                     "appIconStatus":next((a["sourceStatus"] for a in assets if a["role"]=="app-icon"),"not-found"),
                     "visualAcceptance":"not-reviewed"})
    return {"schemaVersion":1,"repository":"GoreeCloud/brand-assets","revision":revision,
            "scope":"Direct recognized SVG roles in product directories; not full coverage or approval.",
            "products":rows}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("brand_checkout",type=Path)
    p.add_argument("revision")
    a=p.parse_args()
    print(json.dumps(build(a.brand_checkout,a.revision),indent=2,ensure_ascii=True))
if __name__=="__main__":
    main()
