"""Path-traced spanani logo turntable and isometric architectural world.

blender -b -P blender/scenes.py -- logo|day|night [--samples N] [--size N] [--start N] [--end N]
"""
import argparse
import json
import math
import random
import re
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Matrix, Quaternion, Vector

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
TAU = math.tau

VIOLET = "#8f3cf0"
VIOLET_DEEP = "#6322bd"
LILAC = "#c9b0f2"
PALE = "#ece6f8"
WHITE = "#fbfaff"
AUBERGINE = "#432470"
NIGHT_BLOCK = "#5b3796"
AUBERGINE_PLINTH = "#6f46b4"
WARM_LIGHT = "#ffd9a0"

_MATS = {}


# ---- copied helpers from render3d.py ----------------------------------------

def lin(hex_color):
    rgb = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb], 1.0)


def node(tree, kind, inputs=(), **props):
    n = tree.nodes.new(kind)
    for key, value in props.items():
        setattr(n, key, value)
    for key, value in inputs.items() if isinstance(inputs, dict) else enumerate(inputs):
        if isinstance(value, bpy.types.NodeSocket):
            tree.links.new(value, n.inputs[key])
        else:
            n.inputs[key].default_value = value
    return n


def new_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    return mat, mat.node_tree


def finish(tree, shader):
    node(tree, "ShaderNodeOutputMaterial", {"Surface": shader})


def logo_splines():
    d = re.search(r'\bd="([^"]+)"', (BASE / "mark.svg").read_text()).group(1)
    subpaths, pts = [], []
    for cmd, args in re.findall(r"([MLC])([^MLC]*)", d):
        nums = [float(v) for v in re.findall(r"-?\d*\.?\d+", args)]
        if cmd == "M":
            pts = [tuple(nums[:2])]
            subpaths.append(pts)
        elif cmd == "L":
            pts.append(tuple(nums[:2]))
        else:
            p0 = np.array(pts[-1])
            p1, p2, p3 = (np.array(nums[i:i + 2]) for i in (0, 2, 4))
            for t in np.linspace(0, 1, 17)[1:]:
                pts.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3))
    flat = np.array([p for sp in subpaths for p in sp])
    lo, hi = flat.min(0), flat.max(0)
    scale, centre = 2.0 / (hi[0] - lo[0]), (lo + hi) / 2
    out = []
    for sp in subpaths:
        if np.allclose(sp[0], sp[-1]):
            sp = sp[:-1]
        # The path has tiny rounding segments in its corners; the bevel turns them into spikes, so drop them.
        kept = []
        for p in sp:
            if not kept or math.dist(p, kept[-1]) > 2.5:
                kept.append(p)
        if math.dist(kept[0], kept[-1]) <= 2.5:
            kept.pop()
        out.append([((x - centre[0]) * scale, (centre[1] - y) * scale) for x, y in kept])
    return out


def logo_curve():
    curve = bpy.data.curves.new("logo", "CURVE")
    curve.dimensions = "2D"
    for sp in logo_splines():
        spline = curve.splines.new("POLY")
        spline.points.add(len(sp) - 1)
        for point, (x, y) in zip(spline.points, sp):
            point.co = (x, y, 0.0, 1.0)
        spline.use_cyclic_u = True
    return curve


def to_mesh(curve, extrude=0.0, bevel=0.0):
    curve.fill_mode = "BOTH"
    curve.extrude = extrude
    curve.bevel_depth = bevel
    curve.bevel_resolution = 3
    curve.offset = -bevel
    temp = bpy.data.objects.new("temp", curve)
    bpy.context.scene.collection.objects.link(temp)
    mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp)
    return mesh


def solid(name, curve, extrude, bevel, slots, split_x=None):
    """Extruded curve as a mesh. Slots: FACE, WALL, EDGE and optionally FACE2 for faces right of split_x."""
    mesh = to_mesh(curve, extrude, bevel)
    for mat in slots:
        mesh.materials.append(mat)
    for poly in mesh.polygons:
        nz = abs(poly.normal.z)
        poly.material_index = 0 if nz > 0.98 else 1 if nz < 0.05 else 2
        if poly.material_index == 0 and split_x is not None and poly.center.x > split_x:
            poly.material_index = 3
        poly.use_smooth = poly.material_index == 2
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def area_light(name, loc, target, size, size_y, energy, color, parent=None, roll=0.0):
    light_data = bpy.data.lights.new(name, "AREA")
    light_data.shape, light_data.size, light_data.size_y = "RECTANGLE", size, size_y
    light_data.energy, light_data.color = energy, lin(color)[:3]
    obj = bpy.data.objects.new(name, light_data)
    obj.location = loc
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), roll)
    obj.visible_camera = False
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


# ---- materials --------------------------------------------------------------

def ceramic(color):
    key = ("ceramic", color)
    if key in _MATS:
        return _MATS[key]
    mat, t = new_material(f"ceramic_{color}")
    bsdf = node(t, "ShaderNodeBsdfPrincipled", {
        "Base Color": lin(color),
        "Metallic": 0.0,
        "Roughness": 0.55,
        "Coat Weight": 0.15,
    }).outputs[0]
    finish(t, bsdf)
    _MATS[key] = mat
    return mat


def lacquer(color):
    key = ("lacquer", color)
    if key in _MATS:
        return _MATS[key]
    mat, t = new_material(f"lacquer_{color}")
    bsdf = node(t, "ShaderNodeBsdfPrincipled", {
        "Base Color": lin(color),
        "Metallic": 0.0,
        "Roughness": 0.22,
        "Coat Weight": 0.8,
        "Coat Roughness": 0.05,
    }).outputs[0]
    finish(t, bsdf)
    _MATS[key] = mat
    return mat


def light(color, strength):
    key = ("light", color, strength)
    if key in _MATS:
        return _MATS[key]
    mat, t = new_material(f"light_{color}_{strength}")
    em = node(t, "ShaderNodeEmission", {"Color": lin(color), "Strength": strength}).outputs[0]
    finish(t, em)
    _MATS[key] = mat
    return mat


def slot_light(color, strength, is_night, day_color=LILAC):
    return light(color, strength) if is_night else lacquer(day_color)


# ---- geometry helpers -------------------------------------------------------

def _link_mesh(name, bm, material, location, smooth=True, weighted=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if material is not None:
        mesh.materials.append(material)
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    if smooth and weighted:
        obj.modifiers.new("wn", "WEIGHTED_NORMAL")
    return obj


def box(name, size, location, material, bevel=0.035):
    """Bevelled box whose origin `location` is the centre of its bottom face."""
    sx, sy, sz = (size, size, size) if isinstance(size, (int, float)) else size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz / 2.0), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(
            bm, geom=bm.edges[:], offset=bevel, segments=3,
            profile=0.5, affect="EDGES", clamp_overlap=True,
        )
    return _link_mesh(name, bm, material, location, smooth=bevel > 0, weighted=bevel > 0)


def cylinder(name, radius, height, location, material, segments=48, bevel=0.015):
    """Bevelled cylinder whose origin `location` is the centre of its bottom face."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segments,
        radius1=radius, radius2=radius, depth=height,
    )
    bmesh.ops.translate(bm, vec=(0.0, 0.0, height / 2.0), verts=bm.verts)
    if bevel > 0:
        cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        bmesh.ops.bevel(
            bm, geom=cap_edges, offset=bevel, segments=2,
            profile=0.5, affect="EDGES", clamp_overlap=True,
        )
    return _link_mesh(name, bm, material, location, smooth=True, weighted=True)


def sphere(name, radius, location, material, segments=32, rings=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    return _link_mesh(name, bm, material, location, smooth=True, weighted=False)


def wedge(name, width, depth, h_back, h_front, location, material, bevel=0.035):
    """Wedge box sloping down toward -Y, origin at centre of bottom face."""
    bm = bmesh.new()
    hw, hd = width / 2.0, depth / 2.0
    v = [
        bm.verts.new((-hw, -hd, 0.0)),
        bm.verts.new((hw, -hd, 0.0)),
        bm.verts.new((hw, hd, 0.0)),
        bm.verts.new((-hw, hd, 0.0)),
        bm.verts.new((-hw, -hd, h_front)),
        bm.verts.new((hw, -hd, h_front)),
        bm.verts.new((hw, hd, h_back)),
        bm.verts.new((-hw, hd, h_back)),
    ]
    bm.faces.new((v[0], v[3], v[2], v[1]))
    bm.faces.new((v[4], v[5], v[6], v[7]))
    bm.faces.new((v[0], v[1], v[5], v[4]))
    bm.faces.new((v[1], v[2], v[6], v[5]))
    bm.faces.new((v[2], v[3], v[7], v[6]))
    bm.faces.new((v[3], v[0], v[4], v[7]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel > 0:
        bmesh.ops.bevel(
            bm, geom=bm.edges[:], offset=bevel, segments=3,
            profile=0.5, affect="EDGES", clamp_overlap=True,
        )
    return _link_mesh(name, bm, material, location, smooth=True, weighted=True)


# ---- render & world setup ---------------------------------------------------

def setup_render(scene, width, height, samples):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
    c = scene.cycles
    c.device, c.samples = "GPU", samples
    c.use_denoising, c.denoiser = True, "OPTIX"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.seed, c.use_animated_seed = 0, False
    c.max_bounces, c.caustics_reflective, c.caustics_refractive = 8, False, False

    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.film_transparent = True
    r.use_motion_blur = False
    r.use_persistent_data = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"

    scene.use_nodes = False
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    try:
        scene.view_settings.look = "None"
    except TypeError:
        scene.view_settings.look = "None"


def set_world(scene, color, strength):
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    t = world.node_tree
    t.nodes.clear()
    bg = node(t, "ShaderNodeBackground", {"Color": lin(color), "Strength": strength}).outputs[0]
    node(t, "ShaderNodeOutputWorld", {"Surface": bg})


def sun_light(name, direction_from, energy, color, angle_deg=6.0):
    light_data = bpy.data.lights.new(name, "SUN")
    light_data.energy = energy
    light_data.color = lin(color)[:3]
    light_data.angle = math.radians(angle_deg)
    obj = bpy.data.objects.new(name, light_data)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = (-Vector(direction_from)).to_track_quat("-Z", "Y")
    bpy.context.scene.collection.objects.link(obj)
    return obj


# ---- scene: logo ------------------------------------------------------------

def build_logo(scene, white=False):
    set_world(scene, "#ece6f8" if white else "#d4cce6", 0.8 if white else 0.35)

    pivot = bpy.data.objects.new("logo_pivot", None)
    scene.collection.objects.link(pivot)

    slots = [lacquer(c) for c in ((WHITE, LILAC, WHITE) if white else (VIOLET, VIOLET_DEEP, LILAC))]
    logo = solid("logo", logo_curve(), 0.26, 0.03, slots)
    logo.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
    logo.parent = pivot

    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 70.0
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    pitch = math.radians(8.0)
    cam_dir = Vector((0.0, -math.cos(pitch), math.sin(pitch))).normalized()

    def set_cam_dist(d):
        cam.location = cam_dir * d
        cam.rotation_mode = "QUATERNION"
        cam.rotation_quaternion = (-cam_dir).to_track_quat("-Z", "Y")
        bpy.context.view_layer.update()

    # Solve camera distance so the logo fills 86% of the frame at its widest rotation.
    dist = 8.0
    for _ in range(4):
        set_cam_dist(dist)
        max_span = 0.0
        for step in range(96):
            pivot.rotation_euler = (0.0, 0.0, TAU * step / 96.0)
            bpy.context.view_layer.update()
            pts = [world_to_camera_view(scene, cam, logo.matrix_world @ Vector(c)) for c in logo.bound_box]
            xs = [q.x for q in pts]
            ys = [q.y for q in pts]
            max_span = max(max_span, max(xs) - min(xs), max(ys) - min(ys))
        dist *= max_span / 0.86
    set_cam_dist(dist)
    pivot.rotation_euler = (0.0, 0.0, 0.0)

    area_light("key", (-4.2, -4.5, 4.0), (0, 0, 0), 4.5, 4.5, 560 if white else 340, WHITE)
    area_light("fill", (4.8, -3.2, 0.6), (0, 0, 0), 4.5, 4.5, 110, LILAC)
    area_light("rim_l", (-3.2, 3.0, 1.4), (0, 0, 0), 0.4, 5.0, 140, WHITE)
    area_light("rim_r", (3.2, 3.0, 1.4), (0, 0, 0), 0.4, 5.0, 140, LILAC)

    def update(frame_idx, total):
        pivot.rotation_euler = (0.0, 0.0, TAU * (frame_idx - 1) / total)

    return 48, update


# ---- scene: world -----------------------------------------------------------

STATION_CENTERS = {
    "clock": (-3.2, 3.2),
    "flags": (-3.2, -3.2),
    "bot": (3.2, 3.2),
    "games": (0.0, -3.2),
    "party": (3.2, 0.0),
    "school": (-3.2, 0.0),
    "logo": (0.0, 0.0),
}


def build_ground(is_night):
    rng = random.Random(7)
    path_coords = {(3.5, -3.5), (2.5, -2.5), (1.5, -1.5)}
    step_coords = {(4.5, -4.5): -0.6, (3.5, -4.5): -0.3, (4.5, -3.5): -0.3}

    if is_night:
        top_mats = (ceramic(NIGHT_BLOCK),)
        under_mat = ceramic(AUBERGINE)
    else:
        top_mats = (ceramic(PALE), ceramic(WHITE))
        under_mat = ceramic(LILAC)
    path_mat = lacquer(LILAC)

    for ix in range(10):
        for iy in range(10):
            x, y = ix - 4.5, iy - 4.5
            near_station = any(abs(x - sx) <= 2.3 and abs(y - sy) <= 2.3 for sx, sy in STATION_CENTERS.values())
            in_front_corner = (x >= 1.5 and y <= -1.5)

            if (x, y) in step_coords:
                top_z = step_coords[(x, y)]
                mat_top = path_mat if (x, y) == (4.5, -4.5) else rng.choice(top_mats)
            elif (x, y) in path_coords:
                top_z = 0.08
                mat_top = path_mat
            elif near_station or in_front_corner:
                top_z = 0.0
                mat_top = rng.choice(top_mats)
            else:
                r = rng.random()
                top_z = 0.18 if r < 0.18 else (-0.12 if r < 0.30 else 0.0)
                mat_top = rng.choice(top_mats)

            radial = max(0.0, 1.0 - math.hypot(x, y) / 6.36)
            depth = 0.8 + 2.4 * (radial ** 1.3) + rng.uniform(-0.22, 0.32)
            if (x, y) in step_coords:
                depth = 0.8 - top_z
            depth = max(0.75, min(3.4, depth))

            cap_h = 0.36
            cap_bottom = top_z - cap_h
            box(f"ground_cap_{ix}_{iy}", (0.96, 0.96, cap_h), (x, y, cap_bottom), mat_top)
            under_h = max(0.35, cap_bottom + depth)
            box(f"ground_under_{ix}_{iy}", (0.96, 0.96, under_h), (x, y, cap_bottom - under_h), under_mat)


def station_plinth(sid, is_night):
    x, y = STATION_CENTERS[sid]
    mat = ceramic(AUBERGINE_PLINTH if is_night else WHITE)
    return box(f"plinth_{sid}", (2.6, 2.6, 0.22), (x, y, 0.0), mat)


def build_clock(is_night):
    sx, sy = STATION_CENTERS["clock"]
    z0 = 0.22
    objs = []
    tower_mat = ceramic(AUBERGINE_PLINTH if is_night else WHITE)
    objs.append(box("clock_tower", (1.7, 1.7, 5.4), (sx, sy, z0), tower_mat))
    objs.append(box("clock_cap_1", (1.88, 1.88, 0.26), (sx, sy, z0 + 5.4), lacquer(VIOLET)))
    objs.append(box("clock_cap_2", (1.16, 1.16, 0.32), (sx, sy, z0 + 5.66), lacquer(VIOLET_DEEP)))

    dial_mat = slot_light(WARM_LIGHT, 1.6, is_night, day_color=PALE)
    hand_mat = lacquer(VIOLET_DEEP if is_night else VIOLET)
    tick_mat = lacquer(VIOLET_DEEP)
    dial_z = z0 + 4.42

    for side in ("+x", "-y"):
        dial = cylinder(f"clock_dial_{side}", 0.72, 0.05, (0, 0, 0), dial_mat, segments=48, bevel=0.015)
        if side == "+x":
            dial.location = (sx + 0.85 - 0.01, sy, dial_z)
            dial.rotation_euler = (0.0, math.pi / 2.0, 0.0)
        else:
            dial.location = (sx, sy - 0.85 + 0.01, dial_z)
            dial.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
        objs.append(dial)

        for i in range(12):
            ang = TAU * i / 12.0
            r = 0.57
            t_len = 0.11 if i % 3 == 0 else 0.07
            tick = box(f"clock_tick_{side}_{i}", (0.04, 0.04, t_len), (0, 0, 0), tick_mat, bevel=0.008)
            if side == "+x":
                tick.location = (sx + 0.895, sy + r * math.sin(ang), dial_z + r * math.cos(ang))
                tick.rotation_euler = (-ang, 0.0, 0.0)
            else:
                tick.location = (sx + r * math.sin(ang), sy - 0.895, dial_z + r * math.cos(ang))
                tick.rotation_euler = (0.0, ang, 0.0)
            objs.append(tick)

        # 10:09 hands: hour at 304.5 deg CW (-55.5 deg), minute at 54 deg CW
        for h_name, length, width, cw_deg in (("hour", 0.36, 0.075, -55.5), ("min", 0.52, 0.055, 54.0)):
            rad = math.radians(cw_deg)
            hand = box(f"clock_{h_name}_{side}", (width, width, length), (0, 0, 0), hand_mat, bevel=0.01)
            if side == "+x":
                hand.location = (sx + 0.905, sy, dial_z)
                hand.rotation_euler = (-rad, 0.0, 0.0)
            else:
                hand.location = (sx, sy - 0.905, dial_z)
                hand.rotation_euler = (0.0, rad, 0.0)
            objs.append(hand)

        pin = sphere(f"clock_pin_{side}", 0.06, (
            (sx + 0.92, sy, dial_z) if side == "+x" else (sx, sy - 0.92, dial_z)
        ), lacquer(LILAC))
        objs.append(pin)

    return objs


def _flag_mesh(name, pole_top, angle_z, pattern):
    """Build a sine-waved rectangular flag (1.25 x 0.8), solidified 0.03, with crisp material regions."""
    w, h = 1.25, 0.80
    nx, ny = 36, 24
    bm = bmesh.new()
    grid = []
    for j in range(ny + 1):
        v = j / ny
        row = []
        for i in range(nx + 1):
            u = i / nx
            wave = 0.08 * u * math.sin(2.4 * math.pi * u)
            vert = bm.verts.new((u * w, wave, (v - 1.0) * h))
            row.append(vert)
        grid.append(row)

    for j in range(ny):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))

    bm.faces.ensure_lookup_table()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    if pattern == "stripes":
        mats = [lacquer(VIOLET), lacquer(WHITE), lacquer(LILAC)]
    elif pattern == "split":
        mats = [lacquer(VIOLET), lacquer(LILAC)]
    else:
        mats = [lacquer(WHITE), lacquer(VIOLET)]

    for m in mats:
        mesh.materials.append(m)

    for poly in mesh.polygons:
        u = poly.center.x / w
        v = (poly.center.z + h) / h
        if pattern == "stripes":
            poly.material_index = 0 if u < 1.0 / 3.0 else (1 if u < 2.0 / 3.0 else 2)
        elif pattern == "split":
            poly.material_index = 0 if v >= 0.5 else 1
        else:
            dx, dz = (u - 0.5) * w, (v - 0.5) * h
            poly.material_index = 1 if (dx * dx + dz * dz) <= 0.23 ** 2 else 0
        poly.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    obj.location = (pole_top[0], pole_top[1], pole_top[2] - 0.05)
    obj.rotation_euler = (0.0, 0.0, angle_z)
    bpy.context.scene.collection.objects.link(obj)

    sol = obj.modifiers.new("solidify", "SOLIDIFY")
    sol.thickness = 0.03
    sol.offset = 0.0
    baked = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    for poly in baked.polygons:
        poly.use_smooth = True
    baked_obj = bpy.data.objects.new(name, baked)
    baked_obj.location = (pole_top[0], pole_top[1], pole_top[2] - 0.05)
    baked_obj.rotation_euler = (0.0, 0.0, angle_z)
    bpy.context.scene.collection.objects.link(baked_obj)
    return baked_obj


def build_flags(is_night):
    sx, sy = STATION_CENTERS["flags"]
    z0 = 0.22
    objs = []
    pole_mat = lacquer(LILAC if is_night else WHITE)
    finial_mat = lacquer(VIOLET)
    flag_dir = math.pi / 4.0  # (1, 1, 0) screen-right so flag faces camera (1, -1, 0)

    specs = (
        ("tall", (-0.82, 0.72), 3.6, "stripes"),
        ("mid", (-0.12, 0.02), 2.9, "split"),
        ("short", (-0.65, -0.72), 2.3, "disc"),
    )
    for tag, (ox, oy), height, pattern in specs:
        px, py = sx + ox, sy + oy
        objs.append(cylinder(f"flag_pole_{tag}", 0.055, height, (px, py, z0), pole_mat, segments=24, bevel=0.01))
        objs.append(sphere(f"flag_finial_{tag}", 0.09, (px, py, z0 + height + 0.04), finial_mat))
        objs.append(_flag_mesh(f"flag_cloth_{tag}", (px, py, z0 + height), flag_dir, pattern))
    return objs


def build_bot(is_night):
    sx, sy = STATION_CENTERS["bot"]
    z0 = 0.22
    pivot = bpy.data.objects.new("bot_pivot", None)
    pivot.location = (sx, sy, z0)
    pivot.rotation_euler = (0.0, 0.0, math.pi / 4.0)  # rotate -Y face straight toward camera (1, -1, 0)
    bpy.context.scene.collection.objects.link(pivot)

    objs = []

    def attach(obj):
        obj.parent = pivot
        objs.append(obj)
        return obj

    attach(cylinder("bot_neck", 0.42, 0.36, (0.0, 0.0, 0.0), lacquer(VIOLET_DEEP), segments=32, bevel=0.03))
    head_z = 0.30
    attach(box("bot_head", (1.9, 1.9, 1.6), (0.0, 0.0, head_z), lacquer(VIOLET), bevel=0.25))

    # Darker inset face plate on -Y side
    face_z = head_z + 0.32
    attach(box("bot_visor", (1.36, 0.12, 0.94), (0.0, -0.92, face_z), lacquer(AUBERGINE), bevel=0.06))

    eye_mat = slot_light(WHITE, 2.4, is_night, day_color=WHITE)
    for side, ex in (("l", -0.35), ("r", 0.35)):
        eye = cylinder(f"bot_eye_{side}", 0.17, 0.06, (ex, -0.98, face_z + 0.50), eye_mat, segments=32, bevel=0.015)
        eye.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
        attach(eye)

    for side, ex in (("l", -0.96), ("r", 0.96)):
        ear = cylinder(f"bot_ear_{side}", 0.30, 0.14, (ex, 0.0, head_z + 0.80), lacquer(LILAC), segments=32, bevel=0.03)
        ear.rotation_euler = (0.0, math.pi / 2.0 if ex > 0 else -math.pi / 2.0, 0.0)
        attach(ear)

    ant_z = head_z + 1.56
    attach(cylinder("bot_ant_stem", 0.05, 0.46, (0.0, 0.0, ant_z), lacquer(LILAC), segments=24, bevel=0.01))
    attach(sphere("bot_ant_ball", 0.15, (0.0, 0.0, ant_z + 0.50), lacquer(WHITE if not is_night else LILAC)))
    return objs


def build_games(is_night):
    sx, sy = STATION_CENTERS["games"]
    z0 = 0.22
    objs = []

    tile_colors = (VIOLET, LILAC, WHITE, VIOLET, VIOLET)
    tile_dz = (0.0, 0.13, 0.04, 0.17, 0.05)
    tile_tilt = (0.0, 7.0, -4.0, 9.0, 3.0)
    right = Vector((1.0, 1.0, 0.0)).normalized()
    back = Vector((-1.0, 1.0, 0.0)).normalized()

    for i, (col, dz, tilt) in enumerate(zip(tile_colors, tile_dz, tile_tilt)):
        offset = (i - 2) * 0.50
        pos = Vector((sx, sy, z0 + dz)) + right * offset + back * 0.68
        tile = box(f"games_tile_{i}", (0.46, 0.20, 0.62), pos, lacquer(col), bevel=0.03)
        tile.rotation_euler = (math.radians(tilt), 0.0, math.pi / 4.0)
        objs.append(tile)

    die_center = Vector((sx, sy, z0)) - back * 0.64 + right * 0.36
    die = box("games_die", (0.80, 0.80, 0.80), die_center, lacquer(WHITE), bevel=0.10)
    objs.append(die)

    pip_mat = lacquer(VIOLET_DEEP)
    # Pips on visible faces: +Z (5), +X (3), -Y (1)
    for k, (px, py) in enumerate(((-0.2, -0.2), (0.2, -0.2), (0.0, 0.0), (-0.2, 0.2), (0.2, 0.2))):
        p = cylinder(f"die_pip_top_{k}", 0.065, 0.02, die_center + Vector((px, py, 0.79)), pip_mat, segments=24, bevel=0.006)
        objs.append(p)
    for k, (py, pz) in enumerate(((-0.2, 0.2), (0.0, 0.4), (0.2, 0.6))):
        p = cylinder(f"die_pip_px_{k}", 0.065, 0.02, die_center + Vector((0.39, py, pz)), pip_mat, segments=24, bevel=0.006)
        p.rotation_euler = (0.0, math.pi / 2.0, 0.0)
        objs.append(p)
    p = cylinder("die_pip_ny", 0.08, 0.02, die_center + Vector((0.0, -0.39, 0.40)), pip_mat, segments=24, bevel=0.006)
    p.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
    objs.append(p)

    return objs


def build_party(is_night):
    sx, sy = STATION_CENTERS["party"]
    z0 = 0.22
    pivot = bpy.data.objects.new("party_pivot", None)
    pivot.location = (sx, sy, z0)
    pivot.rotation_euler = (0.0, 0.0, math.pi / 4.0)
    bpy.context.scene.collection.objects.link(pivot)

    objs = []

    def attach(obj):
        obj.parent = pivot
        objs.append(obj)
        return obj

    w, d, h_back, h_front = 2.15, 1.60, 0.92, 0.36
    attach(wedge("party_wedge", w, d, h_back, h_front, (0.0, 0.0, 0.0), lacquer(VIOLET_DEEP), bevel=0.05))

    slope_angle = math.atan2(h_back - h_front, d)

    def on_slope(lx, ly, extra_z=0.0):
        z_surf = h_front + (h_back - h_front) * (ly + d / 2.0) / d
        normal = Vector((0.0, -math.sin(slope_angle), math.cos(slope_angle))).normalized()
        return Vector((lx, ly, z_surf)) + normal * extra_z

    # Joystick on left
    joy_base_pos = on_slope(-0.56, 0.02, -0.02)
    jb = cylinder("party_joy_base", 0.26, 0.09, joy_base_pos, lacquer(AUBERGINE), segments=32, bevel=0.02)
    jb.rotation_euler = (slope_angle, 0.0, 0.0)
    attach(jb)

    js = cylinder("party_joy_shaft", 0.06, 0.56, on_slope(-0.56, 0.02, 0.05), lacquer(WHITE), segments=24, bevel=0.01)
    js.rotation_euler = (slope_angle, 0.0, 0.0)
    attach(js)

    attach(sphere("party_joy_ball", 0.23, on_slope(-0.56, 0.02, 0.65), lacquer(LILAC)))

    # Two very big round push buttons (radius 0.42, one violet, one white)
    btn_specs = (
        ("violet", 0.44, 0.20, VIOLET),
        ("white", 0.32, -0.34, WHITE),
    )
    for tag, bx, by, col in btn_specs:
        rim = cylinder(f"party_rim_{tag}", 0.47, 0.07, on_slope(bx, by, -0.02), lacquer(AUBERGINE), segments=48, bevel=0.015)
        rim.rotation_euler = (slope_angle, 0.0, 0.0)
        attach(rim)
        btn = cylinder(f"party_btn_{tag}", 0.42, 0.17, on_slope(bx, by, 0.03), lacquer(col), segments=48, bevel=0.035)
        btn.rotation_euler = (slope_angle, 0.0, 0.0)
        attach(btn)

    return objs


def build_school(is_night):
    sx, sy = STATION_CENTERS["school"]
    z0 = 0.22
    pivot = bpy.data.objects.new("school_pivot", None)
    pivot.location = (sx, sy, z0)
    pivot.rotation_euler = (0.0, 0.0, math.pi / 4.0)
    bpy.context.scene.collection.objects.link(pivot)

    objs = []

    def attach(obj):
        obj.parent = pivot
        objs.append(obj)
        return obj

    leg_mat = lacquer(AUBERGINE)
    frame_mat = lacquer(VIOLET_DEEP)
    for side, lx in (("l", -0.72), ("r", 0.72)):
        attach(box(f"school_leg_{side}", (0.20, 0.22, 0.44), (lx, 0.0, 0.0), leg_mat, bevel=0.025))

    frame_z = 0.40
    attach(box("school_frame", (2.20, 0.20, 1.90), (0.0, 0.0, frame_z), frame_mat, bevel=0.035))

    # 5 x 4 grid of raised cells on -Y face
    cols, rows = 5, 4
    cw, ch, gap = 0.32, 0.32, 0.06
    total_w = cols * cw + (cols - 1) * gap
    total_h = rows * ch + (rows - 1) * gap
    x_start = -total_w / 2.0 + cw / 2.0
    z_start = frame_z + (1.90 - total_h) / 2.0 + ch / 2.0

    for c in range(cols):
        for r in range(rows):
            is_active = (c == 3 and r == 2)
            depth = 0.28 if is_active else 0.08
            mat = lacquer(VIOLET) if is_active else lacquer(PALE if (c + r) % 2 == 0 else LILAC)
            cx = x_start + c * (cw + gap)
            cz = z_start + r * (ch + gap) - ch / 2.0
            cell = box(f"school_cell_{c}_{r}", (cw, depth, ch), (cx, -0.09 - depth / 2.0, cz), mat, bevel=0.02)
            attach(cell)

    return objs


def build_logo_monument():
    sx, sy = STATION_CENTERS["logo"]
    slots = [lacquer(VIOLET), lacquer(VIOLET_DEEP), lacquer(LILAC)]
    unit_pts = np.array([p for sp in logo_splines() for p in sp])
    unit_h = float(unit_pts[:, 1].max() - unit_pts[:, 1].min())
    scale = 2.7 / unit_h
    extrude = 0.2 / scale
    bevel = 0.03 / scale

    logo = solid("world_logo", logo_curve(), extrude, bevel, slots)
    logo.scale = (scale, scale, scale)
    logo.rotation_euler = (math.pi / 2.0, 0.0, math.pi / 4.0)
    bpy.context.view_layer.update()
    zs = [(logo.matrix_world @ Vector(c)).z for c in logo.bound_box]
    logo.location = (sx, sy, 0.60 - min(zs))
    return [logo]


def build_logo_plinth(is_night):
    sx, sy = STATION_CENTERS["logo"]
    mat = ceramic(AUBERGINE_PLINTH if is_night else WHITE)
    for i, width in enumerate((3.0, 2.4, 1.8)):
        box(f"logo_plinth_{i}", (width, width, 0.20), (sx, sy, i * 0.20), mat)


def frame_isometric_camera(scene, all_objs):
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.clip_start = 0.1
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    target = Vector((0.0, 0.0, 0.9))
    cam_dir = Vector((1.0, -1.0, 0.8165)).normalized()
    cam.location = target + cam_dir * 40.0
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (-cam_dir).to_track_quat("-Z", "Y")
    cam_data.ortho_scale = 20.0
    bpy.context.view_layer.update()

    for _ in range(3):
        pts = [world_to_camera_view(scene, cam, o.matrix_world @ Vector(c)) for o in all_objs for c in o.bound_box]
        xs = [q.x for q in pts]
        ys = [q.y for q in pts]
        cx = (min(xs) + max(xs)) / 2.0
        cy = (min(ys) + max(ys)) / 2.0
        span = max(max(xs) - min(xs), max(ys) - min(ys))

        right = cam.matrix_world.to_3x3() @ Vector((1.0, 0.0, 0.0))
        up = cam.matrix_world.to_3x3() @ Vector((0.0, 1.0, 0.0))
        cam.location += right * ((cx - 0.5) * cam_data.ortho_scale) + up * ((cy - 0.5) * cam_data.ortho_scale)
        cam_data.ortho_scale *= span / 0.92
        bpy.context.view_layer.update()

    return cam


def write_world_json(scene, cam, station_objs):
    bpy.context.view_layer.update()
    data = {}
    for sid, objs in station_objs.items():
        pts = [world_to_camera_view(scene, cam, o.matrix_world @ Vector(c)) for o in objs for c in o.bound_box]
        xs = [q.x * 100.0 for q in pts]
        ys = [(1.0 - q.y) * 100.0 for q in pts]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        data[sid] = {
            "x": round((min_x + max_x) / 2.0, 1),
            "y": round((min_y + max_y) / 2.0, 1),
            "w": round(max_x - min_x, 1),
            "h": round(max_y - min_y, 1),
        }
    out_dir = ROOT / "frames"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "world.json").write_text(json.dumps(data, indent=2) + "\n")


def build_world(scene, is_night):
    build_ground(is_night)
    for sid in ("clock", "flags", "bot", "games", "party", "school"):
        station_plinth(sid, is_night)
    build_logo_plinth(is_night)

    station_objs = {
        "clock": build_clock(is_night),
        "flags": build_flags(is_night),
        "bot": build_bot(is_night),
        "games": build_games(is_night),
        "party": build_party(is_night),
        "school": build_school(is_night),
        "logo": build_logo_monument(),
    }

    if is_night:
        set_world(scene, "#37255c", 1.05)
        sun_light("moon", (-1.5, -3.5, 4.0), 1.5, "#e2d6fb", angle_deg=10.0)
        area_light("night_fill_r", (6.0, -3.0, 9.0), (0, 0, 1), 14.0, 14.0, 270, "#e2d6fb")
        area_light("night_fill_l", (-8.0, -5.0, 5.0), (0, 0, 0), 14.0, 14.0, 160, "#e2d6fb")
        area_light("night_bounce", (1.0, -1.0, -6.0), (0, 0, 0), 12.0, 12.0, 180, VIOLET)
        # Small warm lights at clock dials, bot eyes, arcade buttons, logo plinth
        area_light("warm_clock_x", (-1.3, 3.2, 4.65), (-2.35, 3.2, 4.65), 0.9, 0.9, 10, WARM_LIGHT)
        area_light("warm_clock_y", (-3.2, 1.3, 4.65), (-3.2, 2.35, 4.65), 0.9, 0.9, 10, WARM_LIGHT)
        area_light("warm_bot", (4.5, 1.9, 1.5), (3.5, 2.9, 1.2), 1.0, 1.0, 10, WARM_LIGHT)
        area_light("warm_party", (4.0, -0.8, 1.9), (3.2, 0.0, 0.7), 1.4, 1.4, 16, WARM_LIGHT)
        area_light("warm_logo", (1.3, -1.3, 1.7), (0.0, 0.0, 0.8), 1.8, 1.4, 18, WARM_LIGHT)
        # Soft cool fills so flags, games, school read cleanly at night
        area_light("fill_flags", (-1.8, -4.6, 3.0), (-3.2, -3.2, 1.8), 2.0, 2.0, 18, LILAC)
        area_light("fill_games", (1.2, -4.6, 2.2), (0.0, -3.2, 0.6), 1.8, 1.8, 14, LILAC)
        area_light("fill_school", (-1.6, -1.6, 2.4), (-3.2, 0.0, 1.2), 2.0, 2.0, 16, LILAC)
    else:
        set_world(scene, "#e6dff5", 0.55)
        sun_light("sun", (-1.5, -3.5, 4.0), 2.45, "#fff6eb", angle_deg=6.0)
        area_light("sky_fill", (6.0, -3.0, 9.0), (0, 0, 1), 14.0, 14.0, 250, "#f2ecff")
        area_light("violet_bounce", (1.0, -1.0, -6.0), (0, 0, 0), 12.0, 12.0, 200, LILAC)

    mesh_objs = [o for o in scene.objects if o.type == "MESH"]
    cam = frame_isometric_camera(scene, mesh_objs)
    if not is_night:
        write_world_json(scene, cam, station_objs)


# ---- main -------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("logo", "logo-white", "day", "night"))
    parser.add_argument("--samples", type=int)
    parser.add_argument("--size", type=int)
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    _MATS.clear()

    if args.mode.startswith("logo"):
        size = args.size or 420
        samples = args.samples or 96
        setup_render(scene, size, size, samples)
        total, update = build_logo(scene, args.mode == "logo-white")
        out = ROOT / "frames" / args.mode
        out.mkdir(parents=True, exist_ok=True)
        for f in range(args.start, (args.end or total) + 1):
            t0 = time.time()
            update(f, total)
            scene.render.filepath = str(out / f"{f:04d}.png")
            bpy.ops.render.render(write_still=True)
            print(f"FRAME {f}/{total} {time.time() - t0:.1f}s", flush=True)
    else:
        size = args.size or 1600
        samples = args.samples or 256
        setup_render(scene, size, size, samples)
        build_world(scene, is_night=(args.mode == "night"))
        out = ROOT / "frames"
        out.mkdir(parents=True, exist_ok=True)
        t0 = time.time()
        scene.render.filepath = str(out / f"{args.mode}.png")
        bpy.ops.render.render(write_still=True)
        print(f"RENDER {args.mode} {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
