"""Pack rendered PNG frames into WebP assets and copy world.json."""
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FRAMES = ROOT / "frames"
ASSETS = ROOT / "assets"


def pack_logo_sheet(name="logo"):
    cols, rows, tile = 8, 6, 420
    sheet = Image.new("RGBA", (cols * tile, rows * tile), (0, 0, 0, 0))
    for i in range(cols * rows):
        frame = Image.open(FRAMES / name / f"{i + 1:04d}.png").convert("RGBA")
        if frame.size != (tile, tile):
            frame = frame.resize((tile, tile), Image.Resampling.LANCZOS)
        sheet.paste(frame, ((i % cols) * tile, (i // cols) * tile))
    out = ASSETS / f"{name}-sheet.webp"
    sheet.save(out, format="WEBP", quality=82, method=6)
    return out


def pack_logo_hero(name="logo"):
    frame = Image.open(FRAMES / name / "0005.png").convert("RGBA")
    out = ASSETS / f"{name}.webp"
    frame.save(out, format="WEBP", quality=90, method=6)
    return out


def pack_world(name):
    src = FRAMES / f"{name}.png"
    out = ASSETS / f"world-{name}.webp"
    img = Image.open(src).convert("RGBA").resize((1400, 1400), Image.Resampling.LANCZOS)
    quality = 84
    while quality >= 20:
        img.save(out, format="WEBP", quality=quality, method=6)
        if out.stat().st_size <= 260 * 1024:
            break
        quality -= 4
    return out


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    outputs = [
        pack_logo_sheet(),
        pack_logo_hero(),
        pack_world("day"),
        pack_world("night"),
    ]
    json_dst = ASSETS / "world.json"
    shutil.copyfile(FRAMES / "world.json", json_dst)
    outputs.append(json_dst)
    for path in outputs:
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
