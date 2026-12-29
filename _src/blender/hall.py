"""The block hall behind the clock, wide and tall, without the logo. brand3d.py is the script of the brand banner.

blender -b -P blender/hall.py -- wide|tall [--frame N | --all] [--samples N]
"""
import argparse
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector

import brand3d as B

OUT = Path(__file__).resolve().parent.parent / "frames" / "hall"
SIZE = {"wide": (1920, 1080), "tall": (1000, 1800)}
LOOP = {"wide": (1280, 720), "tall": (720, 1296)}
FRAMES = 240  # 10 seconds at 24 pictures a second

ap = argparse.ArgumentParser()
ap.add_argument("shape", choices=SIZE)
ap.add_argument("--frame", type=int, default=1)
ap.add_argument("--all", action="store_true")
ap.add_argument("--samples", type=int, default=128)
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])


def no_logo(cam, _=False):
    group = bpy.data.objects.new("empty", None)
    bpy.context.scene.collection.objects.link(group)
    group.parent = cam
    return group, []


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
scene = bpy.context.scene
B.setup_render(scene, *(LOOP if args.all else SIZE)[args.shape], args.samples)
B.build_wordmark = no_logo
_, update = B.build_banner(scene, hero=True)
bpy.data.objects["core"].data.energy = 0  # it lit the logo
cam = scene.camera
if args.shape == "tall":
    cam.data.lens = 30
    cam.rotation_euler.x = math.radians(98)
else:
    cam.rotation_euler.x = math.radians(95)
OUT = OUT / (f"{args.shape}-loop" if args.all else args.shape)
for f in range(1, FRAMES + 1) if args.all else [args.frame]:
    path = OUT / f"{f:04d}.png"
    if args.all and path.exists():
        continue
    update((f - 1) / FRAMES)
    if args.shape == "tall":  # lamps just above the taller, narrower picture, aimed the same way
        for i in range(3):
            beam = bpy.data.objects[f"beam{i}"]
            beam.location = (-3.9 + 3.9 * i, 10.9, -17)
            sway = 1.6 * math.sin(math.tau * ((f - 1) / FRAMES + i / 3))
            aim = Vector((-3.4 + 3.4 * i + sway, -3, -5))
            beam.rotation_quaternion = (aim - beam.location).to_track_quat("-Z", "Y")
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
