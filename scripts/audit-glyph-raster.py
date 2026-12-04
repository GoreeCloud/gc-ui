#!/usr/bin/env python3
"""Offline Linux raster audit using installed librsvg/Cairo; Pillow for contact sheets."""
import argparse
import ctypes as C
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont

def bind(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.restype = result
    fn.argtypes = args
    return fn

P, I, D = C.c_void_p, C.c_int, C.c_double
rsvg = C.CDLL("librsvg-2.so.2")
cairo = C.CDLL("libcairo.so.2")
gobject = C.CDLL("libgobject-2.0.so.0")
class Rect(C.Structure):
    _fields_ = [(k,D) for k in ("x","y","width","height")]
new = bind(rsvg,"rsvg_handle_new_from_data",P,C.c_char_p,C.c_size_t,P)
render = bind(rsvg,"rsvg_handle_render_document",I,P,P,C.POINTER(Rect),P)
unref = bind(gobject,"g_object_unref",None,P)
surface = bind(cairo,"cairo_image_surface_create",P,I,I,I)
context = bind(cairo,"cairo_create",P,P)
flush = bind(cairo,"cairo_surface_flush",None,P)
data = bind(cairo,"cairo_image_surface_get_data",P,P)
stride = bind(cairo,"cairo_image_surface_get_stride",I,P)
destroy = bind(cairo,"cairo_destroy",None,P)
destroy_surface = bind(cairo,"cairo_surface_destroy",None,P)

def raster(symbol, size, color, pad=0):
    svg = ET.Element("{http://www.w3.org/2000/svg}svg",
                     dict(symbol.attrib, width=str(size), height=str(size), color=color))
    svg.attrib.pop("id")
    svg.extend(list(symbol))
    raw = ET.tostring(svg, encoding="utf-8")
    h = new(raw,len(raw),None)
    if not h: raise ValueError("Invalid SVG")
    n=size+2*pad
    s=surface(0,n,n); c=context(s)
    try:
        if not render(h,c,C.byref(Rect(pad,pad,size,size)),None):
            raise ValueError("SVG render failed")
        flush(s)
        raw=C.string_at(data(s),stride(s)*n)
        return Image.frombytes("RGBA",(n,n),raw,"raw","BGRA",stride(s))
    finally:
        destroy(c); destroy_surface(s); unref(h)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",required=True,type=Path)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    root=Path(__file__).resolve().parents[1]
    symbols=list(ET.parse(root/"assets/gc-icons.svg").getroot())
    registry=json.loads((root/"assets/gc-icons.json").read_text())
    assert len(symbols)==registry["count"]
    failures=[]; hashes={}; audit=[]
    for sym in symbols:
        name=sym.attrib["id"].removeprefix("gc-icon-")
        masks=[]
        for size in (16,20,24,32):
            for color in ("#171717","#f5f5f5"):
                im=raster(sym,size,color)
                a=im.getchannel("A")
                box=a.getbbox()
                if not box or max(box[2]-box[0],box[3]-box[1])<6:
                    failures.append([name,size,color,"empty or tiny"])
                if box and (box[0]==0 or box[1]==0 or box[2]==size or box[3]==size):
                    # A low-alpha fringe can reach a boundary at small size. Strong ink may not.
                    strong=a.point(lambda x:255 if x>=128 else 0).getbbox()
                    if strong and (strong[0]==0 or strong[1]==0 or strong[2]==size or strong[3]==size):
                        failures.append([name,size,color,"strong ink reaches boundary"])
                masks.append(hashlib.sha256(a.tobytes()).hexdigest())
        if any(masks[i]!=masks[i+1] for i in range(0,8,2)):
            failures.append([name,"theme geometry differs"])
        large=raster(sym,96,"#171717")
        a=large.getchannel("A")
        box=a.getbbox()
        if not box or min(box[0],box[1],96-box[2],96-box[3])<2:
            failures.append([name,"96px edge clearance",box])
        digest=hashlib.sha256(a.tobytes()).hexdigest()
        if digest in hashes: failures.append([name,"identical raster",hashes[digest]])
        hashes[digest]=name
        audit.append({"name":name,"bounds96":box,"alphaSHA256":digest})
    for start in range(0,len(symbols),80):
        page=symbols[start:start+80]
        cols=8; rows=(len(page)+cols-1)//cols; w=cols*150; h=rows*100+48
        for dark in (False,True):
            bg="#151515" if dark else "#fafafa"; fg="#f5f5f5" if dark else "#171717"
            sheet=Image.new("RGB",(w,h),bg); draw=ImageDraw.Draw(sheet)
            font=ImageFont.truetype("DejaVuSans.ttf",12)
            draw.text((16,14),f"GoreeCloud glyphs | {start+1}–{start+len(page)} | {'dark' if dark else 'light'} | 16 / 24 / 32",font=font,fill=fg)
            for i,sym in enumerate(page):
                x=i%cols*150;y=i//cols*100+48
                for size,dx in ((16,17),(24,54),(32,101)):
                    im=raster(sym,size,fg);sheet.paste(fg,(x+dx,y+42-size//2,x+dx+size,y+42-size//2+size),im.getchannel("A"))
                draw.text((x+7,y+70),sym.attrib["id"][8:],font=font,fill=fg)
            sheet.save(args.output/f"sheet-{start//80+1}-{'dark' if dark else 'light'}.png")
    report={"glyphs":len(symbols),"sizes":[16,20,24,32],"themes":2,"renders":len(symbols)*8,
            "unique96":len(hashes),"failures":failures,"audit":audit}
    (args.output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="audit"}))
    return bool(failures)
if __name__=="__main__":
    raise SystemExit(main())
