"""Render an orthographic/perspective verification contact sheet of all 13 Mong Kok Blender assets.

Uses Blender 4.0.2 Cycles CPU (fast 24 samples + denoising) so it runs reliably headless
without requiring an X11 display or GPU.
"""
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
out_dir = Path(argv[0] if argv else "scratch/blender_renders").resolve()
out_dir.mkdir(parents=True, exist_ok=True)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.render.resolution_x = 480
scene.render.resolution_y = 360
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"

# Neutral studio world
world = bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.09, 0.095, 0.11, 1.0)
bg.inputs["Strength"].default_value = 0.8

# Key + Fill lights
for name, energy, loc, rot in [
    ("Key", 4.0, (0, 0, 10), (math.radians(38), math.radians(15), math.radians(-30))),
    ("Fill", 1.8, (0, 0, 10), (math.radians(-45), math.radians(-20), math.radians(130))),
]:
    ld = bpy.data.lights.new(name, type="SUN")
    ld.energy = energy
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = rot
    scene.collection.objects.link(lo)

cam_data = bpy.data.cameras.new("VerifyCam")
cam_data.lens = 42
cam_obj = bpy.data.objects.new("VerifyCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj


def world_bounds(root):
    pts = []
    stack = [root]
    while stack:
        ob = stack.pop()
        stack.extend(ob.children)
        if ob.type == "MESH":
            for corner in ob.bound_box:
                pts.append(ob.matrix_world @ Vector(corner))
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (lo + hi) * 0.5, (hi - lo)


roots = [o for o in bpy.data.objects if o.type == "EMPTY" and o.get("managed")]
roots.sort(key=lambda o: o.location.x)

# Hide all roots initially, show one at a time for crisp studio verification
for r in roots:
    for c in r.children_recursive:
        c.hide_render = True

rendered = []
for r in roots:
    for c in r.children_recursive:
        c.hide_render = False
    center, size = world_bounds(r)
    dist = max(size.length * 1.45, 0.45)
    cam_pos = center + Vector((dist * 0.42, -dist * 0.92, dist * 0.34))
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()

    out_png = out_dir / f"{r.name}.png"
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)
    rendered.append((r.name, out_png))

    for c in r.children_recursive:
        c.hide_render = True

# Assemble 4x4 contact sheet using Pillow
cols = 4
rows = math.ceil(len(rendered) / cols)
tw, th = 480, 360
sheet = Image.new("RGB", (cols * tw, rows * th), (18, 20, 24))
draw = ImageDraw.Draw(sheet)
for idx, (name, path) in enumerate(rendered):
    im = Image.open(path).convert("RGB")
    x = (idx % cols) * tw
    y = (idx // cols) * th
    sheet.paste(im, (x, y))
    draw.rectangle([x, y, x + tw, y + 26], fill=(12, 14, 18))
    draw.text((x + 10, y + 6), name, fill=(240, 240, 240))

sheet_path = out_dir / "mongkok_assets_contact_sheet.png"
sheet.save(sheet_path)
print(f"Saved contact sheet: {sheet_path} ({len(rendered)} assets)")
