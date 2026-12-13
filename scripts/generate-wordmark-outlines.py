"""Build-time only: extract bounded printable ASCII outlines from licensed Lato sources.
Requires fonttools; no font binary is bundled. See apps/ui-web/licenses/lato-OFL.txt."""
import hashlib
import json
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

root=Path(sys.argv[1])
out=Path(sys.argv[2])
result={}
for weight, filename in [('regular','Lato-Regular.ttf'),('bold','Lato-Bold.ttf')]:
    source=root/filename
    font=TTFont(source)
    cmap=font.getBestCmap()
    glyphset=font.getGlyphSet()
    alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 &.-'
    mapping={c:cmap[ord(c)] for c in alphabet}
    glyphs={}
    for c,name in mapping.items():
        pen=SVGPathPen(glyphset)
        glyphset[name].draw(pen)
        bp=BoundsPen(glyphset)
        glyphset[name].draw(bp)
        glyphs[c]={'d':pen.getCommands(),'advance':font['hmtx'][name][0],'bounds':bp.bounds}
    reverse={v:k for k,v in mapping.items()}
    kern={}
    if 'kern' in font:
        for table in font['kern'].kernTables:
            if table.version==0 and table.coverage&1 and not table.coverage&6:
                for (a,b),v in table.kernTable.items():
                    if a in reverse and b in reverse and v:
                        pair=reverse[a]+reverse[b]
                        kern[pair]=v if table.coverage&8 else kern.get(pair,0)+v
    result[weight]={'units':font['head'].unitsPerEm,'glyphs':glyphs,'kern':kern,'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest()}
out.write_text(json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':'))+'\n')
