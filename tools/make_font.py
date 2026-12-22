"""Noto Sans KR(가변 글꼴)에서 달력에 쓰는 글자만 골라 three.js typeface JSON 으로 만든다.
사용: py -3.12 tools/make_font.py <NotoSansKR[wght].ttf> [굵기=700]
결과: tools/font-kr.json (index.html 의 KR_FONT 에 그대로 붙여 넣는다)"""
import json, sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen

CHARS = "0123456789월년일화수목금토"
src, wght = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 700
f = TTFont(src)
if "fvar" in f: f = instantiateVariableFont(f, {"wght": wght})
gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
upm = f["head"].unitsPerEm

class P(BasePen):
    def __init__(s, gs): super().__init__(gs); s.o = []
    def _moveTo(s, p): s.o += ["m", p[0], p[1]]
    def _lineTo(s, p): s.o += ["l", p[0], p[1]]
    def _qCurveToOne(s, c, p): s.o += ["q", p[0], p[1], c[0], c[1]]          # three: 끝점 먼저, 다음 조절점
    def _curveToOne(s, c1, c2, p): s.o += ["b", p[0], p[1], c1[0], c1[1], c2[0], c2[1]]
    def _closePath(s): pass

glyphs = {}
for ch in CHARS:
    gn = cmap[ord(ch)]; pen = P(gs); gs[gn].draw(pen)
    xs = [v for i, v in enumerate(pen.o) if isinstance(v, (int, float)) and i % 1 == 0]
    glyphs[ch] = {"ha": hmtx[gn][0], "x_min": 0, "x_max": hmtx[gn][0],
                  "o": " ".join(str(round(v)) if not isinstance(v, str) else v for v in pen.o)}
hh = f["hhea"]
out = {"glyphs": glyphs, "familyName": "Noto Sans KR", "ascender": hh.ascent, "descender": hh.descent,
       "underlinePosition": -100, "underlineThickness": 50, "boundingBox": {"yMin": hh.descent, "xMin": 0, "yMax": hh.ascent, "xMax": upm},
       "resolution": upm, "original_font_information": {"license": "SIL Open Font License 1.1 (Noto Sans KR)"}}
p = pathlib.Path(__file__).with_name("font-kr.json")
p.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(p, p.stat().st_size, "bytes", len(glyphs), "glyphs")
