# Cuts assets/fonts/anybody-poster.woff2 out of anybody-var.woff2: weight 800, only the letters in site/widths.json.
# Run after tools/measure.mjs, from the repo folder. Needs fonttools and brotli.
import json
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
f = instancer.instantiateVariableFont(TTFont("assets/fonts/anybody-var.woff2"), {"wght": 800})
o = subset.Options(layout_features=["kern", "liga", "calt", "ccmp", "locl", "mark"])
s = subset.Subsetter(o)
s.populate(text="".join(json.load(open("site/widths.json", encoding="utf8"))))
s.subset(f)
f.flavor = "woff2"
f.save("assets/fonts/anybody-poster.woff2")
