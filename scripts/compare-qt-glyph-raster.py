#!/usr/bin/env python3
"""Compare real Qt SVG masks against canonical librsvg masks (offline QA)."""
import argparse
import importlib.util
import json
from pathlib import Path
import xml.etree.ElementTree as E
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("glyph_raster",ROOT/"scripts/audit-glyph-raster.py")
raster=importlib.util.module_from_spec(spec)
spec.loader.exec_module(raster)

def overlap(a,b):
    """Soft intersection/union; allows different antialiasing kernels."""
    pairs=list(zip(a.getdata(),b.getdata()))
    union=sum(max(x,y) for x,y in pairs)
    return sum(min(x,y) for x,y in pairs)/union if union else 0

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--qt",type=Path,required=True)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    args.output.mkdir(mode=0o700,exist_ok=False)
    symbols={s.get("id").removeprefix("gc-icon-"):s for s in E.parse(ROOT/"assets/gc-icons.svg").getroot()}
    qt=json.loads((args.qt/"report.json").read_text())
    if qt["glyphs"]!=len(symbols) or qt["failures"] or qt["rendered"]!=4*len(symbols):
        raise ValueError("Incomplete Qt evidence")
    failures=[]; scores=[]
    for name,symbol in symbols.items():
        for size in (16,24,32,96):
            a=raster.raster(symbol,size,"#000000").getchannel("A")
            with Image.open(args.qt/f"{name}-{size}.png") as im:
                if im.size!=(size,size):raise ValueError("Wrong raster dimensions")
                b=im.convert("RGBA").getchannel("A")
            score=overlap(a,b)
            scores.append({"name":name,"size":size,"overlap":round(score,4)})
            # Loose small-size tolerance, strict high-res silhouette fidelity.
            limit=.88 if size==96 else .72 if size==32 else .62 if size==24 else .52
            if score<limit:failures.append([name,size,round(score,4),limit])
    font=ImageFont.truetype("DejaVuSans.ttf",12)
    # All 327 designs in pairs of canonical/Qt renders, both neutral themes.
    names=list(symbols)
    for start in range(0,len(names),80):
        page=names[start:start+80]
        for dark in (False,True):
            bg="#141414" if dark else "#fafafa";fg="#f5f5f5" if dark else "#171717"
            sheet=Image.new("RGB",(1200,48+((len(page)+7)//8)*82),bg)
            d=ImageDraw.Draw(sheet)
            d.text((12,12),f"GoreeCloud | Qt {qt['qtVersion']} | canonical (left), Qt (right) | 24px | {start+1}-{start+len(page)}",font=font,fill=fg)
            for i,name in enumerate(page):
                x=i%8*150;y=i//8*82+48
                a=raster.raster(symbols[name],24,"#000000").getchannel("A")
                with Image.open(args.qt/f"{name}-24.png") as im:b=im.convert("RGBA").getchannel("A")
                for mask,offset in ((a,24),(b,91)):
                    sheet.paste(fg,(x+offset,y+4,x+offset+24,y+28),mask)
                d.text((x+5,y+38),name,font=font,fill=fg)
            sheet.save(args.output/f"qt-{start//80+1}-{'dark' if dark else 'light'}.png")
    report={"qtVersion":qt["qtVersion"],"glyphs":len(symbols),"comparisons":len(scores),"minimumOverlap":min(x["overlap"] for x in scores),"failures":failures,"scores":scores}
    (args.output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="scores"}))
    return bool(failures)
if __name__=="__main__":raise SystemExit(main())
