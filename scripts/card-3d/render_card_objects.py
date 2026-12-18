"""
3D objects for the background of the digital business card (/card), modelled and rendered in
Blender with transparent backgrounds. Each one stands for part of what Novaro does:

  code    </> symbol             web & app engineering
  chip    AI processor chip      AI & machine learning
  chart   rising bar chart       digital marketing
  phone   smartphone with an app mobile products
  cloud   cloud with an up arrow cloud & DevOps

Render (headless, Cycles on the GPU; about a minute on an M-series Mac):

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \\
    -P scripts/card-3d/render_card_objects.py -- <png-dir> [code chip ...]

Then crop and convert the PNGs for the site:

  python3 scripts/card-3d/to_webp.py <png-dir> frontend/public/images/card
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "card-3d-renders")
ONLY = set(argv[1:])
SIZE = int(os.environ.get("CARD3D_SIZE", "900"))
SAMPLES = int(os.environ.get("CARD3D_SAMPLES", "128"))
FONT_FILE = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"

# Brand palette (sRGB hex, as on the site).
NAVY = "#0f1d3a"
INK = "#0a1428"
BLUE = "#2f7bff"
BLUE_DEEP = "#1e54d6"
CYAN = "#45c8f5"
CYAN_SOFT = "#8fe4ff"
MIST = "#e8edf6"


def lin(hex_color, alpha=1.0):
    """sRGB hex to Blender's linear RGBA."""
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, alpha)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(lin(a), lin(b)))


# ── Scene ────────────────────────────────────────────────────────────────────

scene = bpy.context.scene
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

try:
    scene.render.engine = "CYCLES"
except TypeError as error:
    print("Cycles not available:", error)

prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
except TypeError:
    scene.cycles.device = "CPU"

scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Khronos PBR Neutral"  # keeps brand colours true
scene.view_settings.look = "None"

world = bpy.data.worlds.new("CardWorld")
scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
background.inputs[0].default_value = lin("#0b1838")
background.inputs[1].default_value = 0.8


# ── Materials ────────────────────────────────────────────────────────────────


def set_input(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


def material(name, color, rough=0.3, metal=0.0, coat=0.0, emit=None, emit_strength=0.0, sss=0.0):
    mat = bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except AttributeError:
        pass
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    set_input(bsdf, "Base Color", lin(color) if isinstance(color, str) else color)
    set_input(bsdf, "Roughness", rough)
    set_input(bsdf, "Metallic", metal)
    set_input(bsdf, "Coat Weight", coat)
    set_input(bsdf, "Coat Roughness", 0.08)
    set_input(bsdf, "Subsurface Weight", sss)
    if emit:
        set_input(bsdf, "Emission Color", lin(emit) if isinstance(emit, str) else emit)
        set_input(bsdf, "Emission Strength", emit_strength)
    return mat


def gradient_material(name, start, end, axis="X", span=(-1.0, 1.0), rough=0.22, coat=1.0, emit_strength=0.0):
    """Base colour (and optional glow) blending start → end along an object-space axis."""
    mat = material(name, start, rough=rough, coat=coat)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coords = nt.nodes.new("ShaderNodeTexCoord")
    split = nt.nodes.new("ShaderNodeSeparateXYZ")
    remap = nt.nodes.new("ShaderNodeMapRange")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    remap.inputs["From Min"].default_value = span[0]
    remap.inputs["From Max"].default_value = span[1]
    ramp.color_ramp.elements[0].color = lin(start)
    ramp.color_ramp.elements[1].color = lin(end)
    nt.links.new(coords.outputs["Object"], split.inputs[0])
    nt.links.new(split.outputs[axis], remap.inputs["Value"])
    nt.links.new(remap.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    if emit_strength:
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
        set_input(bsdf, "Emission Strength", emit_strength)
    return mat


M_NAVY = material("navy-gloss", NAVY, rough=0.22, coat=1.0)
M_INK = material("ink", INK, rough=0.35)
M_BLUE = material("blue-gloss", BLUE, rough=0.24, metal=0.15, coat=1.0)
M_BLUE_METAL = material("blue-metal", "#3d74d9", rough=0.28, metal=1.0)
M_CHROME = material("chrome", "#d7e3f7", rough=0.16, metal=1.0)
M_GLOW_CYAN = material("glow-cyan", CYAN, rough=0.3, emit=CYAN, emit_strength=3.0)
M_GLOW_WHITE = material("glow-white", "#ffffff", rough=0.3, emit="#d8f6ff", emit_strength=2.2)
M_UI = material("ui-white", "#ffffff", rough=0.3, emit="#ffffff", emit_strength=0.9)
M_UI_SOFT = material("ui-soft", "#cfe9ff", rough=0.3, emit="#cfe9ff", emit_strength=0.35)
M_CLOUD = gradient_material("cloud", "#9fc2ff", "#ffffff", axis="Z", span=(-0.55, 0.75), rough=0.4, coat=0.3)


# ── Mesh helpers ─────────────────────────────────────────────────────────────


def link(obj, collection, parent=None, mat=None):
    collection.objects.link(obj)
    if parent:
        obj.parent = parent
    if mat and obj.type == "MESH":
        obj.data.materials.append(mat)
    return obj


def smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def bevel(obj, width, segments=4, angle=30):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle)
    mod.harden_normals = True
    return mod


def rounded_box(name, size, collection, parent, mat, radius=0.04, location=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me), collection, parent, mat)
    obj.location = location
    smooth(obj)
    bevel(obj, min(radius, min(size) / 2 - 1e-4), segments=5)
    return obj


def rrect_points(w, h, r, segs=10):
    """Rounded rectangle outline in the XZ plane, counter-clockwise seen from -Y."""
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cz, start in corners:
        for i in range(segs + 1):
            a = math.radians(start + 90 * i / segs)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def rounded_slab(name, w, h, depth, r, collection, parent, mat, location=(0, 0, 0), edge=0.012):
    """A flat slab with rounded corners, facing -Y (the camera side): phone body, screen, UI."""
    bm = bmesh.new()
    pts = rrect_points(w, h, r)
    front = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me), collection, parent, mat)
    obj.location = location
    smooth(obj)
    if edge:
        bevel(obj, min(edge, depth / 2 - 1e-4), segments=3)
    return obj


def cylinder(name, radius, depth, collection, parent, mat, location=(0, 0, 0), rotation=(0, 0, 0), radius2=None, segments=48):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius if radius2 is None else radius2, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me), collection, parent, mat)
    obj.location = location
    obj.rotation_euler = rotation
    smooth(obj)
    bevel(obj, min(0.01, depth / 4), segments=3)
    return obj


def to_mesh(obj, name):
    """Bake a text, curve or metaball object into a mesh (modifiers and geometry evaluated)."""
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
    new = bpy.data.objects.new(name, me)
    for col in obj.users_collection:
        col.objects.link(new)
    new.parent = obj.parent
    new.matrix_world = obj.matrix_world.copy()
    bpy.data.objects.remove(obj, do_unlink=True)
    return new


def text_mesh(name, body, collection, parent, size=1.0, extrude=0.1, bevel_depth=0.02):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = body
    if os.path.exists(FONT_FILE):
        curve.font = bpy.data.fonts.load(FONT_FILE, check_existing=True)
    curve.size = size
    curve.extrude = extrude
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 4
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    obj = link(bpy.data.objects.new(name, curve), collection, parent)
    obj = to_mesh(obj, name)
    smooth(obj)
    return obj


def tube(name, points, radius, collection, parent, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 6
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for bp, co in zip(spline.bezier_points, points):
        bp.co = co
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    obj = link(bpy.data.objects.new(name, curve), collection, parent)
    obj = to_mesh(obj, name)
    obj.data.materials.append(mat)
    smooth(obj)
    return obj


def cone_along(name, base, direction, radius, length, collection, parent, mat):
    """A cone whose base sits at `base` and whose tip points along `direction`."""
    direction = Vector(direction).normalized()
    obj = cylinder(name, radius, length, collection, parent, mat, radius2=0.0)
    obj.location = Vector(base) + direction * (length / 2)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    return obj


def group(name, rotation=(0, 0, 0)):
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    root = bpy.data.objects.new(f"{name}-root", None)
    collection.objects.link(root)
    root.rotation_euler = tuple(math.radians(a) for a in rotation)
    return collection, root


# ── Objects ──────────────────────────────────────────────────────────────────

# Camera direction per object (from the object towards the eye), and the objects themselves.
GROUPS = {}


def build_code():
    col, root = group("code", rotation=(90, 0, 16))
    glyph = text_mesh("code-glyph", "</>", col, root, size=1.7, extrude=0.16, bevel_depth=0.035)
    face = gradient_material("code-face", CYAN_SOFT, BLUE, axis="X", span=(-1.2, 1.2), emit_strength=0.45)
    glyph.data.materials.append(M_BLUE)  # sides
    glyph.data.materials.append(face)  # front and back
    for poly in glyph.data.polygons:
        poly.material_index = 1 if abs(poly.normal.z) > 0.9 else 0
    GROUPS["code"] = (col, (0.45, -1.0, 0.35))


def build_chip():
    col, root = group("chip", rotation=(0, 0, 24))
    rounded_box("chip-body", (1.6, 1.6, 0.16), col, root, M_NAVY, radius=0.07, location=(0, 0, 0.08))
    rounded_box("chip-lid", (1.08, 1.08, 0.06), col, root, M_BLUE_METAL, radius=0.03, location=(0, 0, 0.19))
    rounded_box("chip-core", (0.62, 0.62, 0.04), col, root, M_GLOW_CYAN, radius=0.02, location=(0, 0, 0.24))
    label = text_mesh("chip-label", "AI", col, root, size=0.36, extrude=0.025, bevel_depth=0.006)
    label.location = (0, 0, 0.29)
    label.data.materials.append(M_INK)
    # Pins and the circuit traces that lead to them, seven per side.
    for side in range(4):
        angle = math.radians(90 * side)
        ca, sa = math.cos(angle), math.sin(angle)
        for i in range(7):
            t = -0.6 + i * 0.2
            px, py = 0.86, t
            pin = rounded_box(f"chip-pin-{side}-{i}", (0.2, 0.07, 0.05), col, root, M_CHROME, radius=0.018)
            pin.location = (px * ca - py * sa, px * sa + py * ca, 0.06)
            pin.rotation_euler = (0, 0, angle)
            tx = 0.66
            trace = rounded_box(f"chip-trace-{side}-{i}", (0.2, 0.022, 0.008), col, root, M_GLOW_CYAN, radius=0.003)
            trace.location = (tx * ca - py * sa, tx * sa + py * ca, 0.164)
            trace.rotation_euler = (0, 0, angle)
    GROUPS["chip"] = (col, (0.5, -0.9, 1.15))


def build_chart():
    col, root = group("chart", rotation=(0, 0, 18))
    rounded_box("chart-base", (2.1, 0.95, 0.08), col, root, M_NAVY, radius=0.04, location=(0, 0, 0.04))
    heights = [0.45, 0.78, 1.1, 1.5]
    xs = [-0.72, -0.24, 0.24, 0.72]
    for i, (x, h) in enumerate(zip(xs, heights)):
        bar_mat = material(f"chart-bar-{i}", mix(BLUE_DEEP, CYAN, i / 3), rough=0.22, coat=1.0)
        rounded_box(f"chart-bar-{i}", (0.32, 0.32, h), col, root, bar_mat, radius=0.06, location=(x, 0, 0.08 + h / 2))
    path = [(-0.98, -0.36, 0.62), (-0.48, -0.36, 0.86), (-0.02, -0.36, 1.02), (0.46, -0.36, 1.42), (0.86, -0.36, 1.78)]
    tube("chart-arrow", path, 0.045, col, root, M_GLOW_WHITE)
    end, before = Vector(path[-1]), Vector(path[-2])
    cone_along("chart-arrow-head", end, end - before, 0.12, 0.26, col, root, M_GLOW_WHITE)
    GROUPS["chart"] = (col, (0.45, -1.0, 0.42))


def build_phone():
    col, root = group("phone", rotation=(8, 0, -24))
    rounded_slab("phone-body", 0.96, 1.92, 0.09, 0.15, col, root, M_BLUE_METAL)
    screen = gradient_material("phone-screen", CYAN, BLUE_DEEP, axis="Z", span=(0.95, -0.95), rough=0.08, coat=1.0, emit_strength=0.9)
    rounded_slab("phone-screen", 0.88, 1.84, 0.012, 0.11, col, root, screen, location=(0, -0.046, 0), edge=0.004)
    y = -0.056
    rounded_slab("phone-island", 0.26, 0.07, 0.008, 0.035, col, root, M_INK, location=(0, y, 0.82), edge=0)
    rounded_slab("phone-title", 0.46, 0.06, 0.006, 0.03, col, root, M_UI, location=(-0.14, y, 0.62), edge=0)
    rounded_slab("phone-hero", 0.72, 0.5, 0.006, 0.06, col, root, M_UI_SOFT, location=(0, y, 0.24), edge=0)
    for i, (x, h) in enumerate(zip([-0.2, -0.06, 0.08, 0.22], [0.12, 0.2, 0.27, 0.36])):
        rounded_slab(f"phone-bar-{i}", 0.09, h, 0.006, 0.02, col, root, M_UI, location=(x, y - 0.002, 0.08 + h / 2), edge=0)
    for i in range(3):
        z = -0.22 - i * 0.2
        rounded_slab(f"phone-row-icon-{i}", 0.12, 0.12, 0.006, 0.03, col, root, M_UI, location=(-0.26, y, z), edge=0)
        rounded_slab(f"phone-row-line-{i}", 0.4, 0.05, 0.006, 0.025, col, root, M_UI_SOFT, location=(0.06, y, z), edge=0)
    rounded_slab("phone-button", 0.5, 0.1, 0.006, 0.05, col, root, M_UI, location=(0, y, -0.8), edge=0)
    GROUPS["phone"] = (col, (0.4, -1.0, 0.3))


def build_cloud():
    col, root = group("cloud", rotation=(0, 0, -10))
    mb = bpy.data.metaballs.new("cloud-shape")
    mb.resolution = 0.03
    mb.render_resolution = 0.02
    mb.threshold = 0.6
    for (x, y, z), r in [
        ((0.0, 0.0, 0.18), 0.62),
        ((-0.58, 0.0, -0.06), 0.46),
        ((0.62, 0.0, -0.04), 0.5),
        ((-0.26, 0.0, 0.42), 0.46),
        ((0.3, 0.0, 0.4), 0.5),
        ((-0.95, 0.0, -0.2), 0.3),
        ((0.98, 0.0, -0.18), 0.32),
        ((0.0, 0.0, -0.22), 0.5),
    ]:
        element = mb.elements.new()
        element.co = (x, y, z)
        element.radius = r
    obj = link(bpy.data.objects.new("cloud-shape", mb), col, root)
    obj.scale = (1.0, 0.62, 1.0)
    obj = to_mesh(obj, "cloud")
    obj.data.materials.append(M_CLOUD)
    smooth(obj)
    # Deploy arrow standing proud of the cloud's front surface.
    front = [obj.matrix_basis @ v.co for v in obj.data.vertices if abs(v.co.x) < 0.12 and abs(v.co.z) < 0.2]
    y = min(v.y for v in front) - 0.05
    cylinder("cloud-arrow-shaft", 0.075, 0.4, col, root, M_BLUE, location=(0, y, -0.1))
    cone_along("cloud-arrow-head", (0, y, 0.1), (0, 0, 1), 0.19, 0.28, col, root, M_BLUE)
    GROUPS["cloud"] = (col, (0.35, -1.0, 0.28))


for build in (build_code, build_chip, build_chart, build_phone, build_cloud):
    build()


# ── Lights and camera ────────────────────────────────────────────────────────


def area_light(name, location, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = lin(color)[:3]
    data.size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = (Vector((0, 0, 0)) - Vector(location)).to_track_quat("-Z", "Y")
    return obj


area_light("key", (-1.6, -3.2, 3.4), 420, "#ffffff", 2.6)
area_light("rim", (-2.8, 2.6, 1.8), 650, CYAN, 2.2)
area_light("fill", (3.4, -1.6, -0.4), 220, BLUE, 3.0)
area_light("top", (0.6, 0.4, 4.2), 160, "#dfe9ff", 4.0)

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 60
camera = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(camera)
scene.camera = camera


def frame(collection, direction):
    """Point the camera at the group's bounding sphere from `direction`, fitting it in view."""
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    corners = []
    for obj in collection.objects:
        if obj.type != "MESH":
            continue
        evaluated = obj.evaluated_get(depsgraph)
        corners += [evaluated.matrix_world @ Vector(c) for c in evaluated.bound_box]
    lo = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    hi = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    center = (lo + hi) / 2
    radius = (hi - lo).length / 2
    fov = cam_data.angle
    distance = radius / math.sin(fov / 2) * 1.04
    direction = Vector(direction).normalized()
    camera.location = center + direction * distance
    camera.rotation_mode = "QUATERNION"
    camera.rotation_quaternion = (-direction).to_track_quat("-Z", "Y")


os.makedirs(OUT, exist_ok=True)
for name, (collection, direction) in GROUPS.items():
    if ONLY and name not in ONLY:
        continue
    for other, _ in GROUPS.values():
        other.hide_render = other is not collection
    frame(collection, direction)
    scene.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {name} -> {scene.render.filepath}")
