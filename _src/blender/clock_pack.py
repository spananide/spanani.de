"""Everything around blender/clock.py that needs normal Python (Pillow, shapely).

python blender/clock_pack.py outlines   before the render: digit outlines without overlaps, to frames/clock/outlines.json
python blender/clock_pack.py [target]   after it: WebP files, default target drafts/uhr/img
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "frames" / "clock"
SPIN, REST, FRONT = (240, 320), (600, 800), (480, 640)
STRIP = (480, 0, 720, 1200)  # the hands only need the middle fifth of the dial picture


def flatten(glyph):
    rings, nums, i = [], glyph["p"][1], 0
    for cmd in glyph["c"]:
        if cmd == "Q":
            (px, py), (cx, cy, x, y) = rings[-1][-1], nums[i:i + 4]
            i += 4
            rings[-1] += [((1 - t) ** 2 * px + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * py + 2 * t * (1 - t) * cy + t * t * y) for t in (k / 10 for k in range(1, 11))]
        elif cmd != "Z":
            p = tuple(nums[i:i + 2])
            i += 2
            rings.append([p]) if cmd == "M" else rings[-1].append(p)
    return rings


def winding(p, rings):
    n = 0
    for r in rings:
        for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
            side = (x2 - x1) * (p.y - y1) - (p.x - x1) * (y2 - y1)
            n += (y1 <= p.y < y2 and side > 0) - (y2 <= p.y < y1 and side < 0)
    return n


def outlines():
    from shapely.geometry import LineString
    from shapely.ops import polygonize, unary_union
    out = {}
    for d in "0123456789":
        rings = flatten(json.loads((ROOT / "site" / "digits.json").read_text())[d])
        # The font draws 5, 6, 8 and 9 from overlapping strokes; Blender would cut holes there.
        faces = polygonize(unary_union([LineString(r + r[:1]) for r in rings]))
        shape = unary_union([f for f in faces if winding(f.representative_point(), rings)]).simplify(0.6)
        # Close needle-thin notches (the 3 has one): the bevel would shoot spikes out of them.
        shape = shape.buffer(26).buffer(-26).simplify(0.4)
        x0, y0, x1, y1 = shape.bounds
        k = 2.0 / 1376
        parts = getattr(shape, "geoms", [shape])
        assert len(parts) == 1, d
        # The outlines are stored for the screen, so y points down.
        out[d] = [[((x - (x0 + x1) / 2) * k, ((y0 + y1) / 2 - y) * k) for x, y in list(r.coords)[:-1]] for r in [parts[0].exterior, *parts[0].interiors]]
    assert [len(out[d]) - 1 for d in "0123456789"] == [1, 0, 0, 0, 1, 0, 1, 0, 2, 1], "wrong number of holes"
    SRC.mkdir(parents=True, exist_ok=True)
    (SRC / "outlines.json").write_text(json.dumps(out))
    # The marbles bounce off these.
    slim = {d: [[round(v, 3) for x, y in ring for v in (x, y)] for ring in rings] for d, rings in out.items()}
    (ROOT / "drafts" / "uhr" / "outlines.js").write_text(f"globalThis.OUTLINES = {json.dumps(slim, separators=(',', ':'))};\n")


def sheet(names, cols, tile):
    out = Image.new("RGBA", (cols * tile[0], -(-len(names) // cols) * tile[1]))
    for i, n in enumerate(names):
        out.paste(Image.open(SRC / f"{n}.png").convert("RGBA"), (i % cols * tile[0], i // cols * tile[1]))
    return out


def pack(dst):
    dst.mkdir(parents=True, exist_ok=True)

    def save(img, name, q):
        img.save(dst / f"{name}.webp", quality=q, method=6)
        print(f"{name}: {(dst / f'{name}.webp').stat().st_size / 1024:.0f} KB")

    save(sheet([f"spin-{d}-{k:02d}" for d in range(10) for k in range(13)], 13, SPIN), "spin", 78)
    save(sheet([f"rest-{d}" for d in range(10)], 5, REST), "rest", 88)
    save(sheet([f"front-{d}" for d in range(10)], 5, FRONT), "front", 86)
    # The slab's own shadow is baked in: a CSS filter would cost the phone work.
    slab = Image.open(SRC / "dial.png").convert("RGBA")
    shade = Image.new("RGBA", slab.size, "#1a0a33")
    shade.putalpha(slab.getchannel("A").point(lambda a: int(a * 0.5)))
    base = Image.new("RGBA", slab.size)
    base.paste(shade, (16, 20))
    base = base.filter(ImageFilter.GaussianBlur(13))
    base.alpha_composite(slab)
    save(base, "dial", 90)
    for n in ("hour", "minute", "second"):
        hand = Image.open(SRC / f"{n}.png").convert("RGBA")
        save(hand.crop(STRIP), n, 90)
        dark = Image.new("RGBA", hand.size, "#1a0a33")
        dark.putalpha(hand.getchannel("A").point(lambda a: int(a * 0.42)))
        save(dark.filter(ImageFilter.GaussianBlur(14)).crop(STRIP).resize((120, 600), Image.Resampling.LANCZOS), f"{n}-shadow", 80)
    for n in ("white", "lilac", "deep"):
        save(Image.open(SRC / f"ball-{n}.png"), f"ball-{n}", 90)
    for n in ("sun", "moon"):
        save(Image.open(SRC / f"{n}.png"), n, 88)


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else ""
    outlines() if arg == "outlines" else pack(Path(arg) if arg else ROOT / "drafts" / "uhr" / "img")
