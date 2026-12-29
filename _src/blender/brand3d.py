"""Path-traced spanani.de avatar and banner.

blender -b -P render3d.py -- avatar|banner [--start N] [--end N] [--samples N]
"""
import argparse
import math
import re
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector

BASE = Path(__file__).resolve().parent
TAU = math.tau
BRAND, ACCENT, INK, GUNMETAL, FOG = "#9955e7", "#b892f2", "#ece8f3", "#241a38", "#1c1130"
DRIVERS = {}


# ---- shader helpers ---------------------------------------------------------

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


def op(tree, operation, *args):
    return node(tree, "ShaderNodeMath", args, operation=operation).outputs[0]


def mix(tree, fac, a, b):
    return node(tree, "ShaderNodeMixRGB", (fac, a, b)).outputs[0]


def emission(tree, color, strength):
    return node(tree, "ShaderNodeEmission", (color, strength)).outputs[0]


def add_shader(tree, a, b):
    return node(tree, "ShaderNodeAddShader", (a, b)).outputs[0]


def driver(tree, name):
    n = tree.nodes.new("ShaderNodeValue")
    DRIVERS.setdefault(name, []).append(n)
    return n.outputs[0]


def drive(name, value):
    for n in DRIVERS.get(name, ()):
        n.outputs[0].default_value = value


def new_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    return mat, mat.node_tree


def finish(tree, shader):
    node(tree, "ShaderNodeOutputMaterial", {"Surface": shader})


def metal_bsdf(tree, color, rough, coat=0.0):
    return node(tree, "ShaderNodeBsdfPrincipled", {
        "Base Color": color, "Metallic": 1.0, "Roughness": rough,
        "Coat Weight": coat, "Coat Roughness": 0.08,
    }).outputs[0]


def sharp_wave(tree, coord_object, freq, sharp):
    """Light pulse running diagonally over the object: (0.5 + 0.5 sin(tau (phase + (x + y) f))) ** sharp."""
    co = node(tree, "ShaderNodeTexCoord", object=coord_object).outputs["Object"]
    xyz = node(tree, "ShaderNodeSeparateXYZ", (co,)).outputs
    arg = op(tree, "ADD", driver(tree, "pulse"), op(tree, "MULTIPLY", op(tree, "ADD", xyz[0], xyz[1]), freq))
    sine = op(tree, "SINE", op(tree, "MULTIPLY", arg, TAU))
    return op(tree, "POWER", op(tree, "MULTIPLY_ADD", sine, 0.5, 0.5), sharp)


def face_material(name, color, floor, coord_object=None, rough=0.2):
    """Polished metal with an always-on colour floor; on the banner a diagonal shine band crosses it once per loop."""
    mat, t = new_material(name)
    shader = metal_bsdf(t, lin(color), rough, coat=0.6)
    strength = floor
    if coord_object:
        co = node(t, "ShaderNodeTexCoord", object=coord_object).outputs["Object"]
        xyz = node(t, "ShaderNodeSeparateXYZ", (co,)).outputs
        d = op(t, "DIVIDE", op(t, "SUBTRACT", op(t, "ADD", xyz[0], op(t, "MULTIPLY", xyz[1], 0.45)), driver(t, "shine")), 0.13)
        band = op(t, "EXPONENT", op(t, "MULTIPLY", op(t, "MULTIPLY", d, d), -1.0))
        strength = op(t, "ADD", floor, op(t, "MULTIPLY", band, 3.0))
    finish(t, add_shader(t, shader, emission(t, lin(color), strength)))
    return mat


def wall_material(name):
    mat, t = new_material(name)
    finish(t, metal_bsdf(t, lin(GUNMETAL), 0.3))
    return mat


def edge_material(name, coord_object, base, boost, freq=0.45, sharp=10.0):
    """Bright polished chamfer that catches the lights; emissive only where the pulse passes."""
    mat, t = new_material(name)
    wave = sharp_wave(t, coord_object, freq, sharp)
    strength = op(t, "ADD", base, op(t, "MULTIPLY", wave, op(t, "MULTIPLY", boost, driver(t, "boost"))))
    color = mix(t, wave, lin(BRAND), lin("#efe6ff"))
    finish(t, add_shader(t, metal_bsdf(t, lin(ACCENT), 0.14), emission(t, color, strength)))
    return mat


# ---- geometry ---------------------------------------------------------------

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
        out.append([((x - centre[0]) * scale, (centre[1] - y) * scale) for x, y in sp])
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


def text_curve(body, size):
    curve = bpy.data.curves.new(body, "FONT")
    curve.body = body
    curve.font = bpy.data.fonts.load(str(BASE / "bricolage-bold.ttf"), check_existing=True)
    curve.size = size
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


def vertices(mesh):
    co = np.zeros(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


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
    light = bpy.data.lights.new(name, "AREA")
    light.shape, light.size, light.size_y = "RECTANGLE", size, size_y
    light.energy, light.color = energy, lin(color)[:3]
    obj = bpy.data.objects.new(name, light)
    obj.location = loc
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), roll)
    obj.visible_camera = False
    obj.visible_volume_scatter = False  # only the core light may show in the fog
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def point_light(name, energy, color, parent=None):
    light = bpy.data.lights.new(name, "POINT")
    light.energy, light.color, light.shadow_soft_size = energy, lin(color)[:3], 0.03
    obj = bpy.data.objects.new(name, light)
    obj.visible_camera = False
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def spot_light(name, energy, color, parent):
    light = bpy.data.lights.new(name, "SPOT")
    light.energy, light.color, light.shadow_soft_size = energy, lin(color)[:3], 0.02
    light.spot_size, light.spot_blend = math.radians(5.0), 0.5
    obj = bpy.data.objects.new(name, light)
    obj.rotation_mode = "QUATERNION"
    obj.visible_camera = False
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def fog_box(loc, size, density, parent=None):
    """Homogeneous scattering volume: this is what makes the light shafts through the logo visible."""
    mesh = bpy.data.meshes.new("fog")
    x, y, z = size[0] / 2, size[1] / 2, size[2] / 2
    verts = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    mesh.from_pydata(verts, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    mat, t = new_material("fog")
    node(t, "ShaderNodeOutputMaterial", {"Volume": node(t, "ShaderNodeVolumeScatter", {"Density": density, "Anisotropy": 0.45}).outputs[0]})
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("fog", mesh)
    obj.location = loc
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)


# ---- scene setup ------------------------------------------------------------

def setup_render(scene, width, height, samples):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
    c = scene.cycles
    c.device, c.samples, c.use_denoising, c.denoiser = "GPU", samples, True, "OPTIX"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.seed, c.use_animated_seed = 0, False
    c.max_bounces, c.volume_bounces, c.caustics_reflective, c.caustics_refractive = 6, 1, False, False
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.use_persistent_data = True
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = "PNG", "RGB", "8"
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.view_settings.look = "None"

    scene.use_nodes = True
    t = scene.node_tree
    t.nodes.clear()
    layer = t.nodes.new("CompositorNodeRLayers")
    glare = node(t, "CompositorNodeGlare", {"Threshold": 1.2, "Smoothness": 0.3, "Strength": 0.55, "Saturation": 1.2, "Size": 0.55}, glare_type="FOG_GLOW", quality="HIGH")
    t.links.new(layer.outputs["Image"], glare.inputs["Image"])
    t.links.new(glare.outputs["Image"], t.nodes.new("CompositorNodeComposite").inputs["Image"])


def new_camera(scene, lens):
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = lens
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def world_nodes(scene, camera_color, reflection_color):
    """Reflection rays and camera rays see different worlds. Both colours come from callbacks that get the view height."""
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    t = world.node_tree
    t.nodes.clear()
    z = node(t, "ShaderNodeSeparateXYZ", (node(t, "ShaderNodeTexCoord").outputs["Generated"],)).outputs[2]
    cam_bg = node(t, "ShaderNodeBackground", (camera_color(t, z), 1.0)).outputs[0]
    ref_bg = node(t, "ShaderNodeBackground", (reflection_color(t, z), 1.0)).outputs[0]
    is_cam = node(t, "ShaderNodeLightPath").outputs["Is Camera Ray"]
    node(t, "ShaderNodeOutputWorld", {"Surface": node(t, "ShaderNodeMixShader", (is_cam, ref_bg, cam_bg)).outputs[0]})


def ramp(tree, value, lo, hi):
    return node(tree, "ShaderNodeMapRange", {"Value": value, "From Min": lo, "From Max": hi}, interpolation_type="SMOOTHSTEP").outputs[0]


def key_all(obj, frames, pose):
    """pose(p) -> dict of data_path: value. Keys at frames 1..N+1 so motion blur has data past the last frame."""
    for f in frames:
        for path, value in pose((f - 1) / (len(frames) - 1)).items():
            setattr(obj, path, value)
            obj.keyframe_insert(path, frame=f)


# ---- avatar -----------------------------------------------------------------

AVATAR_N = 90
SPIN = (0.34, 0.72)


def ease(q):
    q = min(1.0, max(0.0, q))
    return 4 * q ** 3 if q < 0.5 else 1 - (-2 * q + 2) ** 3 / 2


def spin_q(p):
    return (p - SPIN[0]) / (SPIN[1] - SPIN[0])


def logo_pose(p):
    t = max(0.0, (p - SPIN[1]) / (1 - SPIN[1]))
    settle = math.radians(14) * math.exp(-6 * t) * math.sin(3 * math.pi * t)
    yaw = math.radians(-17 + 5 * math.sin(TAU * p)) + TAU * ease(spin_q(p)) + settle
    pitch = math.radians(7 + 3 * math.sin(TAU * p + 1))
    return {"rotation_euler": (pitch, yaw, 0.0), "location": (0.0, 0.05 * math.sin(TAU * p), -4.0)}


def build_avatar(scene):
    new_camera(scene, 45.0)
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.35
    frames = range(1, AVATAR_N + 2)

    world_nodes(
        scene,
        lambda t, z: lin("#07050c"),
        lambda t, z: mix(t, ramp(t, z, -0.4, 0.9), lin("#05040a"), lin("#2c2146")),
    )

    group = bpy.data.objects.new("logo_group", None)
    scene.collection.objects.link(group)
    key_all(group, frames, logo_pose)

    slots = [face_material("face", BRAND, 0.16), wall_material("wall"), edge_material("edge", group, 0.5, 16.0)]
    logo = solid("logo", logo_curve(), 0.23, 0.028, slots)
    logo.parent = group

    # Strip softboxes: a flat metal face mirrors one direction, so these read as highlight bands sweeping over it.
    area_light("key", (-2.7, -1.0, 0.8), (0, 0, -4), 1.0, 9.0, 170, "#f3ecff", roll=0.55)
    area_light("fill", (3.2, -1.8, -0.6), (0, 0, -4), 0.9, 6.0, 45, ACCENT)
    area_light("rim_l", (-4.0, 0.5, -6.0), (0, 0, -4), 0.4, 6.0, 160, ACCENT)
    area_light("rim_r", (4.0, -0.5, -6.0), (0, 0, -4), 0.4, 6.0, 160, BRAND)

    # The shafts: small bright light right behind the logo, in fog, drifting so they move even at rest.
    core = point_light("core", 620, "#b48cf5")
    key_all(core, frames, lambda p: {"location": (0.35 * math.cos(TAU * p), 0.3 * math.sin(TAU * p), -5.5)})
    fog_box((0, 0, -4.5), (13, 13, 8), 0.045)

    # Ring around the logo with three light arcs running along it.
    bpy.ops.mesh.primitive_torus_add(major_radius=1.4, minor_radius=0.011, major_segments=192, minor_segments=8)
    ring = bpy.context.object
    ring.location = (0, 0, -4)
    ring.rotation_euler = (math.radians(68), 0.0, math.radians(-20))
    mat, t = new_material("ring")
    co = node(t, "ShaderNodeSeparateXYZ", (node(t, "ShaderNodeTexCoord").outputs["Object"],)).outputs
    angle = node(t, "ShaderNodeMath", (co[1], co[0]), operation="ARCTAN2").outputs[0]
    arcs = op(t, "POWER", op(t, "MULTIPLY_ADD", op(t, "SINE", op(t, "ADD", op(t, "MULTIPLY", angle, 3.0), driver(t, "ring"))), 0.5, 0.5), 6.0)
    finish(t, add_shader(t, metal_bsdf(t, lin(ACCENT), 0.2), emission(t, lin(ACCENT), op(t, "MULTIPLY", arcs, 7.0))))
    ring.data.materials.append(mat)
    for poly in ring.data.polygons:
        poly.use_smooth = True

    # Dust motes orbiting in the shafts; they whirl with the spin.
    rng = np.random.default_rng(7)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0)
    template = bpy.context.object
    mat, t = new_material("mote")
    finish(t, emission(t, lin("#e6d8ff"), 7.0))
    template.data.materials.append(mat)
    for _ in range(38):
        mote = bpy.data.objects.new("mote", template.data)
        scene.collection.objects.link(mote)
        mote.scale = [float(rng.uniform(0.005, 0.012))] * 3
        radius, tilt, theta, n, wob = rng.uniform(1.12, 1.42), rng.uniform(-0.9, 0.9), rng.uniform(0, TAU), rng.integers(1, 3), rng.uniform(0, TAU)

        def orbit(p, radius=radius, tilt=tilt, theta=theta, n=int(n), wob=wob):
            a = theta + TAU * (n * p + ease(spin_q(p)))
            x, z = radius * math.cos(a), radius * math.sin(a)
            return {"location": (x, z * math.sin(tilt) + 0.08 * math.sin(TAU * p + wob), -4 + z * math.cos(tilt))}

        key_all(mote, frames, orbit)
    bpy.data.objects.remove(template)

    def update(p):
        q = min(1.0, max(0.0, spin_q(p)))
        drive("pulse", -2 * p)
        drive("boost", 1.0 + 1.5 * math.sin(math.pi * q) ** 2)
        drive("ring", -TAU * (2 * p + ease(spin_q(p))))
    return AVATAR_N, update


# ---- banner -----------------------------------------------------------------

BANNER_N = 72
BEAMS = 3
HERO_LOGO = 0.95
HERO_POS = (1.5, 0.15, -5.0)
BLOCK_WIDTH = 4.1
BLOCK_POS = (0.875, 0.2, -5.0)


def pillars(nx, ny, pitch, x0, y0, side_mat, neon_mat, top_mat):
    half, inset, n = pitch * 0.46, 0.035, nx * ny
    gx, gy = np.meshgrid(x0 + pitch * np.arange(nx), y0 + pitch * np.arange(ny), indexing="ij")
    cx, cy = gx.ravel(), gy.ravel()
    corners = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)])
    co = np.zeros((n, 12, 3), dtype=np.float32)
    for ring, r in enumerate((half, half, half - inset)):
        co[:, ring * 4:ring * 4 + 4, 0] = cx[:, None] + corners[:, 0] * r
        co[:, ring * 4:ring * 4 + 4, 1] = cy[:, None] + corners[:, 1] * r
    co[:, 0:4, 2] = -2.0
    faces = []
    for i in range(n):
        b = 12 * i
        for k in range(4):
            j = (k + 1) % 4
            faces.append((b + k, b + j, b + 4 + j, b + 4 + k))
            faces.append((b + 4 + k, b + 4 + j, b + 8 + j, b + 8 + k))
        faces.append((b + 8, b + 9, b + 10, b + 11))
    mesh = bpy.data.meshes.new("pillars")
    mesh.from_pydata(co.reshape(-1, 3).tolist(), [], faces)
    mesh.materials.append(side_mat)
    mesh.materials.append(neon_mat)
    mesh.materials.append(top_mat)
    slots = np.zeros(len(faces), dtype=np.int32)
    slots[1::9], slots[3::9], slots[5::9], slots[7::9], slots[8::9] = 1, 1, 1, 1, 2
    mesh.polygons.foreach_set("material_index", slots)
    attr = mesh.color_attributes.new("wave", "FLOAT_COLOR", "POINT")
    obj = bpy.data.objects.new("pillars", mesh)
    bpy.context.scene.collection.objects.link(obj)

    def update(p):
        h = (0.95 + 0.62 * np.sin(TAU * (cx / 9 + cy / 11 - p)) + 0.26 * np.sin(TAU * (cx / 5 - cy / 7 - 2 * p)))
        h = np.maximum(h, 0.05)
        co[:, 4:8, 2] = (h - inset)[:, None]
        co[:, 8:12, 2] = h[:, None]
        mesh.vertices.foreach_set("co", co.ravel())
        w = np.clip((h - 0.1) / 1.7, 0, 1)
        rgba = np.ones((n, 12, 4), dtype=np.float32)
        rgba[:, 4:, :3] = w[:, None, None]  # bottom ring stays 0: the side walls fade from lit to dark
        rgba[:, :4, :3] = 0.0
        attr.data.foreach_set("color", rgba.ravel())
        mesh.update()
    return update


def fogged(tree, shader, start, end):
    dist = node(tree, "ShaderNodeCameraData").outputs["View Distance"]
    return node(tree, "ShaderNodeMixShader", (ramp(tree, dist, start, end), shader, emission(tree, lin(FOG), 1.0))).outputs[0]


def build_wordmark(cam, logo_only=False):
    group = bpy.data.objects.new("wordmark", None)
    bpy.context.scene.collection.objects.link(group)
    group.parent = cam
    group.location = BLOCK_POS

    wall, edge = wall_material("wall"), edge_material("edge", group, 0.6, 10.0, freq=0.3)
    logo_face = face_material("logo_face", BRAND, 0.45, group)
    text_face = face_material("text_face", INK, 0.8, group, rough=0.26)
    tld_face = face_material("tld_face", ACCENT, 0.85, group, rough=0.26)

    width_unit = vertices(to_mesh(text_curve("spanani.de", 1.0)))[:, 0].max()
    name_unit = vertices(to_mesh(text_curve("spanani", 1.0)))[:, 0].max()
    x_height = vertices(to_mesh(text_curve("n", 1.0)))[:, 1].max()
    logo_ratio, gap_ratio = 0.92, 0.26  # of the font size
    size = BLOCK_WIDTH / (logo_ratio * 1.03 + gap_ratio + width_unit)
    logo_scale = logo_ratio * size / 1.95
    left = -BLOCK_WIDTH / 2

    if logo_only:  # hero: just the extruded logo, big, the headline goes next to it
        logo_scale = HERO_LOGO
        logo = solid("logo", logo_curve(), 0.09 / logo_scale, 0.02 / logo_scale, [logo_face, wall, edge])
        logo.scale = [logo_scale] * 3
        logo.parent = group
        return group, [logo]
    logo = solid("logo", logo_curve(), 0.045 / logo_scale, 0.01 / logo_scale, [logo_face, wall, edge])
    logo.scale = [logo_scale] * 3
    logo.location = (left + logo_scale, 0, 0)
    logo.parent = group

    text = solid("text", text_curve("spanani.de", size), 0.045, 0.01, [text_face, wall, edge, tld_face], split_x=name_unit * size + 0.01)
    text.location = (left + 2 * logo_scale + gap_ratio * size, -x_height * size / 2, 0)
    text.parent = group
    return group, [logo, text]


def assert_block_on_screen(scene, cam, group, parts, pose):
    w, h = scene.render.resolution_x, scene.render.resolution_y
    for k in range(0, BANNER_N, 6):
        group.rotation_euler = pose(k / BANNER_N)[0]
        group.location = pose(k / BANNER_N)[1]
        bpy.context.view_layer.update()
        pts = [world_to_camera_view(scene, cam, o.matrix_world @ Vector(c)) for o in parts for c in o.bound_box]
        xs, ys = [q.x * w for q in pts], [(1 - q.y) * h for q in pts]
        assert min(xs) >= 470 and max(xs) <= 1270 and min(ys) >= 30 and max(ys) <= 450, (k, min(xs), max(xs), min(ys), max(ys))
    print(f"block on screen: x {min(xs):.0f}..{max(xs):.0f}, y {min(ys):.0f}..{max(ys):.0f}")


def build_banner(scene, hero=False):
    cam = new_camera(scene, 24.0)
    cam.location = (0.0, 0.0, 2.9)
    cam.rotation_euler = (math.radians(93.0), 0.0, 0.0)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 5.0
    cam.data.dof.aperture_fstop = 1.1

    world_nodes(
        scene,
        lambda t, z: mix(t, ramp(t, z, 0.0, 0.32), lin(FOG), lin("#07050c")),
        lambda t, z: mix(t, ramp(t, z, 0.0, 0.7), lin("#7a55c8"), lin("#07050c")),
    )

    side, t = new_material("side")
    w = node(t, "ShaderNodeAttribute", attribute_name="wave").outputs["Fac"]
    bleed = op(t, "MULTIPLY", op(t, "POWER", w, 7.0), 1.3)
    finish(t, fogged(t, add_shader(t, metal_bsdf(t, lin("#1d1530"), 0.24), emission(t, lin(BRAND), bleed)), 10.0, 27.0))
    top, t = new_material("top")
    finish(t, fogged(t, metal_bsdf(t, lin("#1d1530"), 0.16), 10.0, 27.0))
    neon, t = new_material("neon")
    w = node(t, "ShaderNodeAttribute", attribute_name="wave").outputs["Fac"]
    color = mix(t, w, lin(BRAND), lin("#d9c5ff"))
    strength = op(t, "ADD", 0.15, op(t, "MULTIPLY", op(t, "POWER", w, 4.0), 6.0))
    finish(t, fogged(t, emission(t, color, strength), 10.0, 27.0))
    update_pillars = pillars(76, 48, 0.6, -22.5, 5.0, side, neon, top)

    group, parts = build_wordmark(cam, hero)
    if hero:
        group.location = HERO_POS

    def pose(p):
        rot = (math.radians(1.5 * math.sin(TAU * p + 1)), math.radians(-7 + 2.5 * math.sin(TAU * p)), 0.0)
        if hero:
            return rot, (HERO_POS[0], HERO_POS[1] + 0.035 * math.sin(TAU * p + 2), HERO_POS[2])
        return rot, (BLOCK_POS[0], BLOCK_POS[1] + 0.035 * math.sin(TAU * p + 2), BLOCK_POS[2])

    if not hero:
        assert_block_on_screen(scene, cam, group, parts, pose)

    # Wordmark softboxes in camera space, plus the shafts from behind it.
    for name, loc, size, energy, color in (
        ("key", (-3.2, 2.6, -1.0), (1.2, 8.0), 90, "#f3ecff"),
        ("fill", (3.8, -1.6, -1.2), (0.8, 7.0), 40, ACCENT),
        ("rim_l", (-3.0, 0.8, -7.2), (0.4, 6.0), 150, ACCENT),
        ("rim_r", (5.0, 0.2, -7.2), (0.4, 6.0), 150, BRAND),
    ):
        area_light(name, loc, BLOCK_POS, size[0], size[1], energy, color, parent=cam)
    core = point_light("core", 160, "#b48cf5", parent=cam)
    fog_box((1.0, 1.5, -10.0), (36, 18, 18), 0.009, parent=cam)
    beams = [spot_light(f"beam{i}", 60000, ACCENT, cam) for i in range(BEAMS)]

    def update(p):
        group.rotation_euler, group.location = pose(p)
        core.location = ((HERO_POS if hero else BLOCK_POS)[0] + 1.3 * math.cos(TAU * p), BLOCK_POS[1] + 0.1 * math.sin(TAU * p), -6.4)
        for i, beam in enumerate(beams):
            beam.location = (-9.0 + 8.5 * i, 7.5, -17.0)
            aim = Vector((-8.0 + 8.5 * i + 3.5 * math.sin(TAU * p + 2.1 * i), -3.0, -5.0))
            beam.rotation_quaternion = (aim - beam.location).to_track_quat("-Z", "Y")
        drive("pulse", -p)
        drive("boost", 1.0)
        drive("shine", -3.2 + 6.6 * p if p > 0.15 else -9.0)
        update_pillars(p)
    return BANNER_N, update


# ---- main -------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("avatar", "banner", "hero"))
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int)
    parser.add_argument("--samples", type=int)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    scene = bpy.context.scene
    if args.mode == "avatar":
        setup_render(scene, 512, 512, args.samples or 256)
        total, update = build_avatar(scene)
    elif args.mode == "hero":
        setup_render(scene, 1600, 900, args.samples or 192)
        total, update = build_banner(scene, hero=True)
    else:
        setup_render(scene, 1360, 480, args.samples or 192)
        total, update = build_banner(scene)
    scene.frame_start, scene.frame_end = 1, total + 1

    out = BASE / "frames" / args.mode
    out.mkdir(parents=True, exist_ok=True)
    for f in range(args.start, (args.end or total) + 1):
        t0 = time.time()
        scene.frame_set(f)
        update((f - 1) / total)
        scene.render.filepath = str(out / f"{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {f}/{total} {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
