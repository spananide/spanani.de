"""Verify packed assets meet size, transparency, and metadata requirements."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
EXPECTED_IDS = {"clock", "flags", "bot", "games", "party", "school", "logo"}


def main():
    required = [
        "logo-sheet.webp",
        "logo.webp",
        "world-day.webp",
        "world-night.webp",
        "world.json",
        "mark.svg",
    ]
    for name in required:
        path = ASSETS / name
        assert path.exists(), f"Missing asset file: {path}"

    sheet = Image.open(ASSETS / "logo-sheet.webp")
    assert sheet.size == (3360, 2520), f"Unexpected sheet size: {sheet.size}"
    assert sheet.mode == "RGBA", f"Unexpected sheet mode: {sheet.mode}"

    for name in ("world-day.webp", "world-night.webp"):
        img = Image.open(ASSETS / name).convert("RGBA")
        w, h = img.size
        px = img.load()
        for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
            assert px[cx, cy][3] == 0, f"{name} corner {(cx, cy)} not transparent: {px[cx, cy]}"
        for x in range(w):
            assert px[x, 0][3] == 0, f"{name} top row opaque at x={x}"
            assert px[x, h - 1][3] == 0, f"{name} bottom row opaque at x={x}"
        for y in range(h):
            assert px[0, y][3] == 0, f"{name} left col opaque at y={y}"
            assert px[w - 1, y][3] == 0, f"{name} right col opaque at y={y}"

    data = json.loads((ASSETS / "world.json").read_text())
    assert set(data.keys()) == EXPECTED_IDS, f"Unexpected world.json keys: {set(data.keys())}"
    for sid, item in data.items():
        assert 3 <= item["x"] <= 97, f"{sid} x out of range: {item['x']}"
        assert 3 <= item["y"] <= 97, f"{sid} y out of range: {item['y']}"

    print("PASS")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as err:
        print(f"FAIL: {err}")
        raise SystemExit(1)
