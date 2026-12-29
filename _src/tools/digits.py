"""Outlines of 0-9 from the Anybody font at three widths, so a script can draw digits of any width without measuring text.
Run from the repo: python tools/digits.py  ->  site/digits.json
Each digit: c = commands (M L Q Z), p = [points at wdth 50, 100, 150] (x from the left edge, y down from the top), w = [ink widths]. h = digit height."""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment

out = {}
for wdth in (50, 100, 150):
    f = instantiateVariableFont(TTFont("assets/fonts/anybody-var.woff2"), {"wdth": wdth, "wght": 800})
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    top = None
    for ch in "1023456789":
        pen = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(pen)
        cmds, pts = "", []
        for op, args in pen.value:
            if op == "moveTo": cmds += "M"; pts += args
            elif op == "lineTo": cmds += "L"; pts += args
            elif op == "qCurveTo":
                assert args[-1] is not None
                for seg in decomposeQuadraticSegment(args): cmds += "Q"; pts += seg
            elif op in ("closePath", "endPath"): cmds += "Z"
            else: raise SystemExit(op)
        if top is None: top = max(y for _, y in pts)
        x0 = min(x for x, _ in pts); x1 = max(x for x, _ in pts)
        d = out.setdefault(ch, {"c": cmds, "p": [], "w": []}); assert d["c"] == cmds, ch
        d["p"].append([round(v) for x, y in pts for v in (x - x0, top - y)]); d["w"].append(round(x1 - x0))
    out["h"] = round(top)
json.dump(out, open("site/digits.json", "w"), separators=(",", ":"))
print(out["h"], {k: v["w"] for k, v in out.items() if k != "h"})
