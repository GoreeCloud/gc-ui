#!/usr/bin/env python3
"""Generate standalone SVG and Android VectorDrawable from the canonical sprite.

Offline, stdlib only; new output directory required. Never modifies a consumer.
"""
import argparse
import copy
import hashlib
import json
import re
import xml.etree.ElementTree as E
from pathlib import Path

SVG = "http://www.w3.org/2000/svg"
ANDROID = "http://schemas.android.com/apk/res/android"
A = "{"+ANDROID+"}"
S = "{"+SVG+"}"
E.register_namespace("android", ANDROID)
E.register_namespace("", SVG)

def number(value):
    if not re.fullmatch(r"-?(?:\d+(?:\.\d+)?|\.\d+)", str(value)):
        raise ValueError("Unsupported number")
    n = float(value)
    if abs(n)>100: raise ValueError("Coordinate out of range")
    return n

def fmt(n):
    return f"{n:.6f}".rstrip("0").rstrip(".") or "0"

def primitive_path(e):
    a=e.attrib; kind=e.tag.removeprefix(S)
    if kind=="path":
        d=a["d"]
        if not re.fullmatch(r"[MmLlHhVvCcSsQqTtAaZz0-9., +\-]+",d):
            raise ValueError("Unsupported path data")
        return d
    if kind in ("circle","ellipse"):
        x,y=number(a["cx"]),number(a["cy"])
        rx=number(a["r"] if kind=="circle" else a["rx"])
        ry=rx if kind=="circle" else number(a["ry"])
        if min(rx,ry)<=0: raise ValueError("Nonpositive ellipse")
        return ("M%s %s A%s %s 0 1 0 %s %s A%s %s 0 1 0 %s %s Z"
                % tuple(map(fmt,(x-rx,y,rx,ry,x+rx,y,rx,ry,x-rx,y))))
    if kind=="rect":
        x,y,w,h=map(number,(a["x"],a["y"],a["width"],a["height"]))
        r=min(number(a.get("rx","0")),w/2,h/2)
        if min(w,h)<=0 or r<0: raise ValueError("Invalid rectangle")
        if not r:
            return f"M{fmt(x)} {fmt(y)} H{fmt(x+w)} V{fmt(y+h)} H{fmt(x)} Z"
        return (f"M{fmt(x+r)} {fmt(y)} H{fmt(x+w-r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+w)} {fmt(y+r)} "
                f"V{fmt(y+h-r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+w-r)} {fmt(y+h)} "
                f"H{fmt(x+r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x)} {fmt(y+h-r)} "
                f"V{fmt(y+r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+r)} {fmt(y)} Z")
    raise ValueError("Unsupported SVG primitive")

def vector(symbol):
    expected={"viewBox":"0 0 24 24","fill":"none","stroke":"currentColor",
              "stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round"}
    if {k:v for k,v in symbol.attrib.items() if k!="id"}!=expected:
        raise ValueError("Unsupported symbol styling")
    root=E.Element("vector",{A+"width":"24dp",A+"height":"24dp",A+"viewportWidth":"24",A+"viewportHeight":"24"})
    allowed={"path":{"d","fill","stroke","fill-rule"},"circle":{"cx","cy","r"},
             "ellipse":{"cx","cy","rx","ry"},"rect":{"x","y","width","height","rx","transform"}}
    for e in symbol:
        kind=e.tag.removeprefix(S)
        if kind not in allowed or set(e.attrib)-allowed[kind] or len(e):
            raise ValueError("Unrecognized glyph content")
        fill=e.get("fill","none");stroke=e.get("stroke","currentColor");rule=e.get("fill-rule","nonzero")
        if fill not in ("none","currentColor") or stroke not in ("none","currentColor") or rule not in ("nonzero","evenodd"):
            raise ValueError("Unsupported color or rule")
        parent=root
        if "transform" in e.attrib:
            m=re.fullmatch(r"rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)",e.get("transform"))
            if not m: raise ValueError("Unsupported transform")
            angle,x,y=map(number,m.groups())
            parent=E.SubElement(root,"group",{A+"rotation":fmt(angle),A+"pivotX":fmt(x),A+"pivotY":fmt(y)})
        attrs={A+"pathData":primitive_path(e),
               A+"fillColor":"#FF000000" if fill=="currentColor" else "#00000000",
               A+"fillType":"evenOdd" if rule=="evenodd" else "nonZero"}
        if stroke=="currentColor":
            attrs.update({A+"strokeColor":"#FF000000",A+"strokeWidth":"1.8",
                          A+"strokeLineCap":"round",A+"strokeLineJoin":"round"})
        E.SubElement(parent,"path",attrs)
    return root

def standalone(symbol):
    attrs={k:v for k,v in symbol.attrib.items() if k!="id"}
    # Fixed neutral source color for clients that do not inherit SVG currentColor.
    attrs.update(width="24",height="24",color="#000000")
    svg=E.Element(S+"svg",attrs);svg.extend(copy.deepcopy(list(symbol)))
    for e in svg.iter():
        for key in ("fill","stroke"):
            if e.get(key)=="currentColor": e.set(key,"#000000")
    return svg

def encode(root):
    E.indent(root,space="  ")
    return E.tostring(root,encoding="utf-8",xml_declaration=True)+b"\n"

def export(root, out):
    symbols=list(E.parse(root/"assets/gc-icons.svg").getroot())
    registry=json.loads((root/"assets/gc-icons.json").read_text())
    if [s.get("id") for s in symbols]!=[x["symbolId"] for x in registry["icons"]]:
        raise ValueError("Registry mismatch")
    if len(symbols)!=registry["count"]:raise ValueError("Count mismatch")
    files={}; items=[]
    for symbol,item in zip(symbols,registry["icons"]):
        name=item["name"]
        if not re.fullmatch(r"[a-z][A-Za-z0-9]*",name):raise ValueError("Unsafe name")
        snake=re.sub(r"(?<!^)(?=[A-Z])","_",name).lower()
        a="android/res/drawable/gc_"+snake+".xml"
        s="svg/gc-"+name+".svg"
        for key,element in ((a,vector(symbol)),(s,standalone(symbol))):
            if key in files:raise ValueError("Filename collision")
            files[key]=encode(element)
        items.append({"name":name,"variant":"filled" if name.endswith("Filled") else "compact" if name.endswith("Compact") else "outline",
                      "android":a,"svg":s})
    # No partially generated output on validation error; no overwrites of existing files.
    out.mkdir(mode=0o700,parents=False,exist_ok=False)
    for name,content in sorted(files.items()):
        path=out/name;path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(content)
    manifest={"schemaVersion":1,"count":len(items),"androidMinSdk":24,
              "tint":"consumer semantic foreground; black source mask",
              "icons":items,"sha256":{k:hashlib.sha256(v).hexdigest() for k,v in sorted(files.items())}}
    (out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    return manifest

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--output",required=True,type=Path)
    args=p.parse_args()
    result=export(Path(__file__).resolve().parents[1],args.output)
    print(f"Generated {result['count']} Android vectors and {result['count']} standalone SVGs")
