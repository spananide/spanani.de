"""3D pictures for the clock: digits (spin and rest), square dial with hands, marbles. White lacquer like the logo.

python blender/clock_pack.py outlines, then
blender -b -P blender/clock.py -- all|digits|rest|front|dial|ball [--samples N]
"""
import argparse
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector

import scenes as S

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frames" / "clock"
DEEP = "#2b0f52"
OUTLINES = json.loads((OUT / "outlines.json").read_text())


def fresh(w, h, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S._MATS.clear()
    scene = bpy.context.scene
    # Empty factory settings drop the add-on preferences that hold the GPU choice.
    if "cycles" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="cycles")
    S.setup_render(scene, w, h, samples)
    return scene


def shoot(scene, name):
    scene.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def digit_curve(d):
    curve = bpy.data.curves.new(f"digit{d}", "CURVE")
    curve.dimensions = "2D"
    for ring in OUTLINES[d]:
        spline = curve.splines.new("POLY")
        spline.points.add(len(ring) - 1)
        for point, (x, y) in zip(spline.points, ring):
            point.co = (x, y, 0.0, 1.0)
        spline.use_cyclic_u = True
    return curve


def digits(w, h, samples, colors=(S.WHITE, S.LILAC, S.WHITE), blur=0):
    scene = fresh(w, h, samples)
    S.set_world(scene, "#ece6f8", 0.8)
    pivot = bpy.data.objects.new("pivot", None)
    scene.collection.objects.link(pivot)
    slots = [S.lacquer(c) for c in colors]
    objs = {}
    for d in "0123456789":
        obj = S.solid(f"d{d}", digit_curve(d), 0.27, 0.03, slots)
        obj.rotation_euler = (math.pi / 2, 0, 0)
        obj.parent = pivot
        objs[d] = obj
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens, cam.data.sensor_fit, cam.data.sensor_height = 70, "VERTICAL", 36
    scene.collection.objects.link(cam)
    scene.camera = cam
    pitch = math.radians(8)
    direction = Vector((0, -math.cos(pitch), math.sin(pitch)))
    cam.location = direction * 5.2
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    S.area_light("key", (-4.2, -4.5, 4.0), (0, 0, 0), 4.5, 4.5, 560, S.WHITE)
    S.area_light("fill", (4.8, -3.2, 0.6), (0, 0, 0), 4.5, 4.5, 110, S.LILAC)
    S.area_light("rim_l", (-3.2, 3.0, 1.4), (0, 0, 0), 0.4, 5.0, 140, S.WHITE)
    S.area_light("rim_r", (3.2, 3.0, 1.4), (0, 0, 0), 0.4, 5.0, 140, S.LILAC)

    def frame(d, degrees, name):
        for k, obj in objs.items():
            obj.hide_render = k != d
        pivot.rotation_euler = (0, 0, math.radians(degrees))
        if blur:  # 13 frames look smooth only with real motion blur
            pivot.animation_data_clear()
            for at in (0, 2):
                pivot.rotation_euler.z = math.radians(degrees + 15 * (at - 1))
                pivot.keyframe_insert("rotation_euler", frame=at)
            for curve in pivot.animation_data.action.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation = "LINEAR"
            scene.render.use_motion_blur, scene.render.motion_blur_shutter = True, blur
            scene.frame_set(1)
        shoot(scene, name)
    return frame


def dial(samples):
    scene = fresh(1200, 1200, samples)
    S.set_world(scene, "#ece6f8", 0.55)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.2
    cam.location = (0, 0, 5)
    scene.collection.objects.link(cam)
    scene.camera = cam
    S.area_light("key", (-3.2, 3.2, 2.9), (0, 0, 0), 1.3, 1.3, 330, S.WHITE)
    S.area_light("fill", (2.5, -2.5, 4.0), (0, 0, 0), 4, 4, 60, S.LILAC)
    base = [S.box("slab", (2.0, 2.0, 0.25), (0, 0, -0.25), S.lacquer(S.WHITE), 0.05)]
    for hour in range(12):
        a = math.radians(90 - 30 * hour)
        x, y = math.cos(a), math.sin(a)
        r = 0.80 / max(abs(x), abs(y))
        x, y = x * r, y * r
        main, side = hour % 3 == 0, abs(x) > abs(y)
        length, width = (0.36, 0.17) if main else (0.17, 0.12)
        if main:  # the long ones grow towards the centre
            x, y = x * (0.88 - length / 2) / 0.80, y * (0.88 - length / 2) / 0.80
        size = (length, width, 0.2) if side else (width, length, 0.2)
        base.append(S.box(f"h{hour}", size, (x, y, 0), S.lacquer(S.VIOLET), 0.015))
    shoot(scene, "dial")
    for obj in base:
        obj.hide_render = True
    hands = {"hour": (0.19, -0.17, 0.44, DEEP), "minute": (0.12, -0.17, 0.74, DEEP), "second": (0.045, -0.26, 0.80, DEEP)}
    for name, (width, lo, hi, color) in hands.items():
        parts = [S.box(name, (width, hi - lo, 0.09), (0, (hi + lo) / 2, 0.3), S.lacquer(color), min(0.02, width / 4))]
        if name == "second":
            parts.append(S.cylinder("cap", 0.085, 0.12, (0, 0, 0.3), S.lacquer(color)))
        shoot(scene, name)
        for obj in parts:
            obj.hide_render = True


def ball(samples):
    scene = fresh(192, 192, samples)
    S.set_world(scene, "#ece6f8", 0.7)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.08
    cam.location = (0, 0, 5)
    scene.collection.objects.link(cam)
    scene.camera = cam
    S.area_light("key", (-3, 3.4, 3.4), (0, 0, 0), 2.2, 2.2, 420, S.WHITE)
    S.area_light("rim", (2.6, -3, 0.6), (0, 0, 0), 2, 2, 90, S.LILAC)
    for name, color in (("white", S.WHITE), ("lilac", S.LILAC), ("violet", S.VIOLET), ("deep", DEEP)):
        obj = S.sphere(name, 1.0, (0, 0, 0), S.lacquer(color), 160, 80)
        shoot(scene, f"ball-{name}")
        if name in ("white", "lilac"):
            scene.render.resolution_x = scene.render.resolution_y = 640
            shoot(scene, "sun" if name == "white" else "moon")
            scene.render.resolution_x = scene.render.resolution_y = 192
        obj.hide_render = True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["all", "digits", "rest", "front", "dial", "ball"])
    ap.add_argument("--samples", type=int, default=96)
    args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
    OUT.mkdir(parents=True, exist_ok=True)
    on = lambda m: args.mode in ("all", m)
    if on("ball"):
        ball(args.samples)
    if on("dial"):
        dial(args.samples)
    if on("rest"):
        frame = digits(600, 800, args.samples)
        for d in "0123456789":
            frame(d, 20, f"rest-{d}")
    if on("front"):
        frame = digits(480, 640, args.samples, (S.VIOLET, S.VIOLET_DEEP, S.LILAC))
        for d in "0123456789":
            frame(d, 0, f"front-{d}")
    if on("digits"):
        frame = digits(240, 320, args.samples, blur=0.6)
        for d in "0123456789":
            for k in range(13):
                frame(d, -90 + 15 * k, f"spin-{d}-{k:02d}")


if __name__ == "__main__":
    main()
