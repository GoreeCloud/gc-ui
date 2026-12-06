#!/usr/bin/env python3
"""Audit explicit compact alternatives and exported standalone SVG alpha parity."""
import argparse
import importlib.util
import json
from pathlib import Path
import xml.etree.ElementTree as E
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("glyph_raster",ROOT/"scripts/audit-glyph-raster.py")
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)

def mask(symbol,size,color):
    return m.raster(symbol,size,color).getchannel("A")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--native",type=Path,required=True,help="Reviewed native exporter output")
    args=p.parse_args()
    args.output.mkdir(mode=0o700,parents=False,exist_ok=False)
    symbols={s.get("id").removeprefix("gc-icon-"):s for s in E.parse(ROOT/"assets/gc-icons.svg").getroot()}
    manifest=json.loads((args.native/"manifest.json").read_text())
    assert manifest["count"]==len(symbols)
    assert {x["name"] for x in manifest["icons"]}==set(symbols)
    pairs=[(n.removesuffix("Compact"),n) for n in symbols if n.endswith("Compact")]
    failures=[]; count=0; parity=0
    for base,compact in pairs:
        if base not in symbols: raise ValueError("Missing outline for "+compact)
        for size in (12,14,16):
            masks=[]
            for color in ("#171717","#f5f5f5"):
                a=mask(symbols[compact],size,color)
                b=mask(symbols[base],size,color)
                count+=1
                masks.append(a.tobytes())
                box=a.getbbox()
                if not box or max(box[2]-box[0],box[3]-box[1])<5:
                    failures.append([compact,size,color,"insufficient visible ink"])
                if a.tobytes()==b.tobytes():failures.append([compact,size,color,"identical compact/base raster"])
            if masks[0]!=masks[1]:failures.append([compact,size,"theme mismatch"])
    for item in manifest["icons"]:
        name=item["name"]
        # These are generated SVGs, fixed black masks; compare alpha only.
        svg=E.parse(args.native/item["svg"]).getroot()
        svg.set("id","gc-icon-"+name)
        for size in (16,24,32):
            a=mask(symbols[name],size,"#000000");b=mask(svg,size,"#000000")
            parity+=1
            if a.tobytes()!=b.tobytes():failures.append([name,size,"standalone SVG mask differs"])
    font=ImageFont.truetype("DejaVuSans.ttf",14)
    for dark in (False,True):
        bg="#141414" if dark else "#fafafa"; fg="#f5f5f5" if dark else "#171717"
        im=Image.new("RGB",(960,84+len(pairs)*58),bg);d=ImageDraw.Draw(im)
        d.text((16,14),"GoreeCloud | Original vs compact optical variants",font=font,fill=fg)
        d.text((16,45),"Name",font=font,fill=fg)
        d.text((280,45),"12px",font=font,fill=fg);d.text((500,45),"14px",font=font,fill=fg);d.text((720,45),"16px",font=font,fill=fg)
        for i,(base,compact) in enumerate(pairs):
            y=84+58*i;d.line((16,y-7,944,y-7),fill="#333333" if dark else "#dddddd")
            d.text((16,y+8),base,font=font,fill=fg)
            for size,x in ((12,280),(14,500),(16,720)):
                for name,offset in ((base,0),(compact,85)):
                    a=mask(symbols[name],size,fg);im.paste(fg,(x+offset,y+8,x+offset+size,y+8+size),a)
                    d.text((x+offset,y+29),"base" if offset==0 else "compact",font=font,fill=fg)
        im.save(args.output/("compact-dark.png" if dark else "compact-light.png"))
    report={"compactPairs":len(pairs),"compactCases":count,"standaloneSvgParityCases":parity,"failures":failures}
    (args.output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report));return bool(failures)
if __name__=="__main__":raise SystemExit(main())
