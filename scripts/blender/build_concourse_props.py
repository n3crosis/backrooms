"""Build bespoke Hong Kong MTR Mong Kok Station L1 Concourse props in headless Blender 4.0.2.

Produces 4 game-ready, architectural-grade GLB assets directly in public/models/mongkok/:
  1. mtr-customer-service.glb  (3.60m W x 2.65m H x 2.10m D, origin bottom-center, front +Z)
  2. mtr-shopfront-bank.glb    (4.40m W x 2.70m H x 0.68m D, origin bottom-center-back, protruding +Z)
  3. mtr-octopus-enquiry.glb   (0.55m W x 0.95m H x 0.24m D, origin center-back, protruding +Z)
  4. mtr-exit-portal.glb       (3.40m W x 2.85m H x 0.55m D, origin bottom-center-back, protruding +Z)

Coordinate convention:
  Blender Z-up -> glTF Y-up (export_yup=True):
    Blender +X -> glTF +X (Width)
    Blender +Z -> glTF +Y (Height)
    Blender -Y -> glTF +Z (Front / Protruding outward)

Usage:
    blender --background --python scripts/blender/build_concourse_props.py
"""
import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

TAU = math.tau

# Pure UV-mapped signage/fascia materials whose outward face winding is explicitly authored
EXPLICIT_UV_MATS = {
    "MTR_CSCFascia",
    "MTR_ShopFascia",
    "MTR_ATMFascia",
    "MTR_OctopusFace",
    "MTR_ExitHeader",
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", nargs="?", default="public/models/mongkok")
    return parser.parse_args(argv)


# --------------------------------------------------------------------- Materials
# Principled BSDF materials matching build_mongkok_assets.py & resources.js conventions.
MAT_SPECS = {
    # name: (base_rgb, metallic, roughness, alpha, emit_rgb, emit_strength)
    "MTR_Steel": ((0.76, 0.78, 0.81), 0.88, 0.22, 1.0, None, 0.0),
    "MTR_SteelDark": ((0.18, 0.195, 0.22), 0.82, 0.28, 1.0, None, 0.0),
    "MTR_AnodizedBlack": ((0.055, 0.060, 0.068), 0.48, 0.34, 1.0, None, 0.0),
    "MTR_Granite": ((0.14, 0.15, 0.165), 0.10, 0.30, 1.0, None, 0.0),
    "MTR_FasciaWhite": ((0.92, 0.92, 0.90), 0.04, 0.22, 1.0, None, 0.0),
    "MTR_Crimson": ((0.64, 0.052, 0.045), 0.04, 0.18, 1.0, None, 0.0),
    "MTR_NavyCrown": ((0.032, 0.095, 0.215), 0.16, 0.24, 1.0, None, 0.0),
    "MTR_WarmOak": ((0.70, 0.53, 0.34), 0.02, 0.34, 1.0, (0.34, 0.24, 0.14), 0.22),
    "MTR_BakeryGold": ((0.86, 0.56, 0.20), 0.04, 0.32, 1.0, (0.48, 0.30, 0.08), 0.28),
    "MTR_CoveLight": ((1.0, 0.98, 0.92), 0.0, 0.18, 1.0, (1.0, 0.96, 0.88), 3.2),
    "MTR_InteriorGlow": ((1.0, 0.95, 0.84), 0.0, 0.18, 1.0, (1.0, 0.93, 0.78), 3.6),
    "MTR_BalustradeGlass": ((0.07, 0.11, 0.13), 0.06, 0.05, 0.25, None, 0.0),
    "MTR_GateScreen": ((0.70, 0.88, 1.0), 0.0, 0.16, 1.0, (0.62, 0.86, 1.0), 2.1),
    "MTR_EmeraldScreen": ((0.18, 0.80, 0.56), 0.0, 0.14, 1.0, (0.22, 0.92, 0.64), 2.4),
    "MTR_BlueLED": ((0.12, 0.54, 1.0), 0.0, 0.18, 1.0, (0.16, 0.66, 1.0), 2.8),
    "MTR_GreenLED": ((0.10, 0.86, 0.42), 0.0, 0.18, 1.0, (0.14, 0.96, 0.48), 2.8),
    "MTR_OctopusYellow": ((0.96, 0.76, 0.06), 0.0, 0.28, 1.0, (0.98, 0.78, 0.10), 0.18),
    "MTR_CSCGold": ((0.96, 0.66, 0.02), 0.06, 0.22, 1.0, (0.98, 0.68, 0.06), 0.68),
    "MTR_OctopusBlue": ((0.05, 0.16, 0.38), 0.14, 0.26, 1.0, None, 0.0),
    "MTR_AEDGreen": ((0.06, 0.52, 0.24), 0.06, 0.24, 1.0, None, 0.0),
    "MTR_CoolerGrey": ((0.64, 0.66, 0.68), 0.16, 0.36, 1.0, None, 0.0),
    "MTR_ShopInterior": ((0.96, 0.89, 0.76), 0.04, 0.38, 1.0, (1.0, 0.91, 0.74), 0.65),
    # 5 dedicated 0..1 UV-mapped signage / fascia slots bound in src/levels/mongkok/resources.js
    "MTR_CSCFascia": ((0.92, 0.92, 0.90), 0.04, 0.24, 1.0, (0.92, 0.94, 0.96), 0.75),
    "MTR_ShopFascia": ((0.95, 0.92, 0.86), 0.04, 0.24, 1.0, (0.98, 0.93, 0.84), 0.80),
    "MTR_ATMFascia": ((0.06, 0.42, 0.26), 0.04, 0.24, 1.0, (0.12, 0.65, 0.42), 0.75),
    "MTR_OctopusFace": ((0.08, 0.54, 0.28), 0.04, 0.26, 1.0, (0.16, 0.62, 0.36), 0.35),
    "MTR_ExitHeader": ((0.04, 0.48, 0.22), 0.04, 0.22, 1.0, (0.14, 0.74, 0.36), 0.95),
}


def get_material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    base, metal, rough, alpha, emit, strength = MAT_SPECS[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat["managed"] = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = "NONE"
    if emit and strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


# --------------------------------------------------------------------- Geometry Helpers
def add_box(bm, center, size, rot=None):
    rot_m = Matrix.Identity(4) if rot is None else rot.to_4x4()
    m = Matrix.Translation(center) @ rot_m @ Matrix.Diagonal((size[0] * 0.5, size[1] * 0.5, size[2] * 0.5, 1.0))
    res = bmesh.ops.create_cube(bm, size=2.0, matrix=m)
    return res["verts"]


def add_beveled_box(bm, center, size, bevel=0.010, segments=2, rot=None):
    verts = add_box(bm, center, size, rot=rot)
    edges = list({e for v in verts for e in v.link_edges})
    bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=segments, affect="EDGES", clamp_overlap=True)
    return verts


def add_cylinder(bm, a, b, r1, r2=None, segs=14, cap=True):
    if r2 is None:
        r2 = r1
    va, vb = Vector(a), Vector(b)
    axis = vb - va
    length = axis.length
    if length < 1e-6:
        return []
    rot = axis.to_track_quat("Z", "Y").to_matrix().to_4x4()
    m = Matrix.Translation((va + vb) * 0.5) @ rot
    res = bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=length, matrix=m
    )
    return res["verts"]


def add_beveled_cylinder(bm, a, b, r, segs=16, bevel=0.004, bevel_segs=1):
    verts = add_cylinder(bm, a, b, r, r, segs=segs, cap=True)
    if not verts:
        return verts
    va, vb = Vector(a), Vector(b)
    axis = (vb - va).normalized()
    edges = []
    for e in {e for v in verts for e in v.link_edges}:
        ev = (e.verts[1].co - e.verts[0].co).normalized()
        if abs(ev.dot(axis)) < 0.25:
            edges.append(e)
    if edges:
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
    return verts


def add_loft(bm, ring_pts, closed_u=True, cap_start=True, cap_end=True):
    if len(ring_pts) < 2:
        return []
    rings = [[bm.verts.new(p) for p in ring] for ring in ring_pts]
    n_p = len(rings[0])
    for ir in range(len(rings) - 1):
        r0, r1 = rings[ir], rings[ir + 1]
        u_count = n_p if closed_u else (n_p - 1)
        for ip in range(u_count):
            jp = (ip + 1) % n_p
            try:
                bm.faces.new([r0[ip], r0[jp], r1[jp], r1[ip]])
            except ValueError:
                pass
    if cap_start and closed_u and n_p >= 3:
        try:
            bm.faces.new(list(reversed(rings[0])))
        except ValueError:
            pass
    if cap_end and closed_u and n_p >= 3:
        try:
            bm.faces.new(rings[-1])
        except ValueError:
            pass
    return rings


def add_chamfered_extrude_z(bm, poly_2d, depth, center=(0.0, 0.0, 0.0), chamfer=0.0):
    """Extrude a 2D closed polygon along Z with clean top/bottom chamfer rings."""
    cx, cy, cz = center
    hd = depth * 0.5
    if chamfer <= 1e-5 or chamfer * 2.2 >= depth:
        r0 = [(cx + u, cy + v, cz - hd) for u, v in poly_2d]
        r1 = [(cx + u, cy + v, cz + hd) for u, v in poly_2d]
        return add_loft(bm, [r0, r1], closed_u=True, cap_start=True, cap_end=True)

    max_r = max(math.hypot(u, v) for u, v in poly_2d) or 1.0
    scale_in = max(0.85, 1.0 - chamfer / max_r)
    r_bot_in = [(cx + u * scale_in, cy + v * scale_in, cz - hd) for u, v in poly_2d]
    r_bot = [(cx + u, cy + v, cz - hd + chamfer) for u, v in poly_2d]
    r_top = [(cx + u, cy + v, cz + hd - chamfer) for u, v in poly_2d]
    r_top_in = [(cx + u * scale_in, cy + v * scale_in, cz + hd) for u, v in poly_2d]
    return add_loft(bm, [r_bot_in, r_bot, r_top, r_top_in], closed_u=True, cap_start=True, cap_end=True)


def add_hollow_ring_z(bm, outer_poly, inner_poly, z0, z1):
    """Create a closed hollow ring band (e.g., curved panoramic glass or glazing U-channel) between outer and inner 2D loops."""
    n = len(outer_poly)
    assert len(inner_poly) == n
    ob = [bm.verts.new((u, v, z0)) for u, v in outer_poly]
    ot = [bm.verts.new((u, v, z1)) for u, v in outer_poly]
    ib = [bm.verts.new((u, v, z0)) for u, v in inner_poly]
    it = [bm.verts.new((u, v, z1)) for u, v in inner_poly]
    for i in range(n):
        j = (i + 1) % n
        for quad in (
            [ob[i], ob[j], ot[j], ot[i]],  # outer wall
            [ib[j], ib[i], it[i], it[j]],  # inner wall
            [ot[i], ot[j], it[j], it[i]],  # top cap
            [ib[i], ib[j], ob[j], ob[i]],  # bottom cap
        ):
            try:
                bm.faces.new(quad)
            except ValueError:
                pass


def add_curved_tube(bm, pts, radii, segs=10, cap_start=True, cap_end=True, ellipse_ratio=1.0):
    n = len(pts)
    if n < 2:
        return
    vecs = [Vector(p) for p in pts]
    rad_list = [float(radii)] * n if isinstance(radii, (int, float)) else list(radii)

    tangents = []
    for i in range(n):
        if i == 0:
            t = vecs[1] - vecs[0]
        elif i == n - 1:
            t = vecs[-1] - vecs[-2]
        else:
            t = vecs[i + 1] - vecs[i - 1]
        t = Vector((0.0, 0.0, 1.0)) if t.length < 1e-7 else t.normalized()
        tangents.append(t)

    up = Vector((0.0, 0.0, 1.0)) if abs(tangents[0].z) < 0.92 else Vector((1.0, 0.0, 0.0))
    normal = tangents[0].cross(up).normalized()
    binormal = tangents[0].cross(normal).normalized()

    ring_pts = []
    for i in range(n):
        if i > 0:
            prev_t = tangents[i - 1]
            curr_t = tangents[i]
            dot = max(-1.0, min(1.0, prev_t.dot(curr_t)))
            if dot < 0.9999:
                axis = prev_t.cross(curr_t)
                if axis.length > 1e-7:
                    rot = Matrix.Rotation(math.acos(dot), 3, axis.normalized())
                    normal = (rot @ normal).normalized()
                    binormal = curr_t.cross(normal).normalized()
        r = rad_list[i]
        ring = []
        for s in range(segs):
            ang = (s / segs) * TAU
            offset = normal * (math.cos(ang) * r) + binormal * (math.sin(ang) * r * ellipse_ratio)
            ring.append(vecs[i] + offset)
        ring_pts.append(ring)

    add_loft(bm, ring_pts, closed_u=True, cap_start=cap_start, cap_end=cap_end)


def rounded_rect_2d(w, d, r_front, r_back=None, segs_corner=5):
    if r_back is None:
        r_back = r_front
    hw, hd = w * 0.5, d * 0.5
    rf = min(r_front, hw - 1e-4, hd - 1e-4)
    rb = min(r_back, hw - 1e-4, hd - 1e-4)
    corners = [
        (hw - rf, -hd + rf, rf, -math.pi * 0.5, 0.0),
        (hw - rb, hd - rb, rb, 0.0, math.pi * 0.5),
        (-hw + rb, hd - rb, rb, math.pi * 0.5, math.pi),
        (-hw + rf, -hd + rf, rf, math.pi, math.pi * 1.5),
    ]
    pts = []
    for cx, cy, rad, a0, a1 in corners:
        for k in range(segs_corner + 1):
            a = a0 + (k / segs_corner) * (a1 - a0)
            pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    return pts


def add_uv_quad(bm, v0, v1, v2, v3, uv_rect=(0.0, 0.0, 1.0, 1.0)):
    """Create a single UV-mapped quad with exact UV (u0,v0)-(u1,v1) for signage/fascia."""
    uv_layer = bm.loops.layers.uv.verify()
    verts = [bm.verts.new(v) for v in (v0, v1, v2, v3)]
    face = bm.faces.new(verts)
    u0, v_min, u1, v_max = uv_rect
    uvs = [(u0, v_min), (u1, v_min), (u1, v_max), (u0, v_max)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    return face


def apply_box_uvs(bm, scale=1.0):
    """Box-project UV0 on all faces that do not already have explicit UVs."""
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        existing = [loop[uv_layer].uv.length for loop in face.loops]
        if any(val > 1e-5 for val in existing):
            continue
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if ax >= ay and ax >= az:
                loop[uv_layer].uv = (co.y * scale, co.z * scale)
            elif ay >= ax and ay >= az:
                loop[uv_layer].uv = (co.x * scale, co.z * scale)
            else:
                loop[uv_layer].uv = (co.x * scale, co.y * scale)


class AssetBuilder:
    """Collects one bmesh per material under a single named root Empty."""

    def __init__(self, name, smooth_angle_deg=38.0):
        self.name = name
        self.parts = {}
        self.smooth_angle_deg = smooth_angle_deg
        self.mat_smooth_angles = {}

    def bm(self, mat_name):
        if mat_name not in self.parts:
            bm = bmesh.new()
            bm.loops.layers.uv.verify()
            self.parts[mat_name] = bm
        return self.parts[mat_name]

    def set_mat_smooth_angle(self, mat_name, angle_deg):
        self.mat_smooth_angles[mat_name] = angle_deg

    def build(self, offset=(0.0, 0.0, 0.0)):
        root = bpy.data.objects.new(self.name, None)
        root.location = offset
        root["managed"] = True
        bpy.context.scene.collection.objects.link(root)

        tri_count = 0
        for mat_name, bm in self.parts.items():
            if mat_name not in EXPLICIT_UV_MATS:
                bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            apply_box_uvs(bm)
            mesh = bpy.data.meshes.new(f"{self.name}_{mat_name}")
            bm.to_mesh(mesh)
            bm.free()
            for poly in mesh.polygons:
                poly.use_smooth = True
            mesh.use_auto_smooth = True
            ang = self.mat_smooth_angles.get(mat_name, self.smooth_angle_deg)
            mesh.auto_smooth_angle = math.radians(ang)
            mesh.materials.append(get_material(mat_name))
            obj = bpy.data.objects.new(f"{self.name}_{mat_name}", mesh)
            obj["managed"] = True
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = root
            mesh.calc_loop_triangles()
            tri_count += len(mesh.loop_triangles)
        return root, len(self.parts), tri_count


# --------------------------------------------------------------------- 1. Customer Service Centre (客務中心)
# 3.60m W (X) x 2.65m H (Y_gltf / Z_bl) x 2.10m D (Z_gltf / -Y_bl), origin bottom-center (0, 0, 0), front +Z_gltf (-Y_bl)
def build_customer_service():
    ab = AssetBuilder("MTR_Customer_Service", smooth_angle_deg=36.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    glass = ab.bm("MTR_BalustradeGlass")
    screen = ab.bm("MTR_GateScreen")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    oak = ab.bm("MTR_WarmOak")
    navy = ab.bm("MTR_NavyCrown")
    yellow = ab.bm("MTR_OctopusYellow")
    crimson = ab.bm("MTR_Crimson")
    white = ab.bm("MTR_FasciaWhite")
    green_led = ab.bm("MTR_GreenLED")
    blue_led = ab.bm("MTR_BlueLED")
    fascia = ab.bm("MTR_CSCFascia")

    # 1. Recessed dark granite floor kickplate plinth (Z = 0.00 .. 0.12) + subtle warm under-skirt floor glow
    plinth_poly = rounded_rect_2d(3.34, 1.84, 0.36, segs_corner=6)
    add_chamfered_extrude_z(granite, plinth_poly, depth=0.12, center=(0.0, 0.0, 0.060), chamfer=0.004)
    # Recessed brushed-stainless floor trim collar & warm plinth shadow-gap accent
    kick_glow_poly = rounded_rect_2d(3.38, 1.88, 0.37, segs_corner=6)
    add_chamfered_extrude_z(black, kick_glow_poly, depth=0.018, center=(0.0, 0.0, 0.118))

    # 2. Gleaming brushed-stainless chamfered lower counter pavilion body (Z = 0.12 .. 0.95)
    skirt_poly = rounded_rect_2d(3.52, 2.02, 0.42, segs_corner=6)
    add_chamfered_extrude_z(steel, skirt_poly, depth=0.83, center=(0.0, 0.0, 0.535), chamfer=0.010)

    # Three crisp horizontal brushed-dark-steel architectural trim reveal bands wrapping smoothly around the body
    reveal_poly = rounded_rect_2d(3.54, 2.04, 0.425, segs_corner=6)
    for rz in (0.30, 0.56, 0.80):
        add_chamfered_extrude_z(dark_steel, reveal_poly, depth=0.016, center=(0.0, 0.0, rz))

    # Brushed-stainless tubular luggage bumper rail hugging front & sides at Z = 0.43
    for ry_sign in (-1, 1):
        add_cylinder(steel, (-1.28, ry_sign * 1.035, 0.43), (1.28, ry_sign * 1.035, 0.43), 0.013, segs=10)
        for bx in (-1.10, 0.0, 1.10):
            add_cylinder(dark_steel, (bx, ry_sign * 1.005, 0.43), (bx, ry_sign * 1.035, 0.43), 0.009, segs=8)

    # Vertical stainless cladding panel seam grooves on front & rear skirts
    for sx in (-1.20, -0.40, 0.40, 1.20):
        add_box(dark_steel, (sx, -1.012, 0.535), (0.010, 0.006, 0.81))
        add_box(dark_steel, (sx, 1.012, 0.535), (0.010, 0.006, 0.81))

    # 3. Overhanging brushed-stainless bullnose counter deck (exact 3.60m W x 2.10m D, Z = 0.95 .. 1.02)
    top_poly = rounded_rect_2d(3.60, 2.10, 0.44, segs_corner=6)
    add_chamfered_extrude_z(steel, top_poly, depth=0.070, center=(0.0, 0.0, 0.985), chamfer=0.010)

    # Dark granite public writing ledge inset along the front passenger counter
    add_beveled_box(granite, (0.0, -0.925, 1.022), (2.68, 0.22, 0.010), bevel=0.003, segments=1)

    # 4. Twin recessed stainless pass-through transaction trays + angled Octopus tap pads + leaflet stand
    for wx in (-0.70, 0.70):
        # Chamfered brushed-stainless outer scoop rim
        add_beveled_box(steel, (wx, -0.895, 1.028), (0.38, 0.25, 0.014), bevel=0.004, segments=1)
        # Stepped recessed dark brushed stainless scoop dish
        add_box(dark_steel, (wx, -0.895, 1.032), (0.30, 0.18, 0.008))
        add_box(black, (wx, -0.895, 1.035), (0.24, 0.13, 0.005))
        # Machined brushed-stainless pass-through arch throat under front glass
        add_beveled_box(steel, (wx, -0.845, 1.084), (0.38, 0.044, 0.022), bevel=0.004, segments=1)
        for side_s in (-1, 1):
            add_box(steel, (wx + side_s * 0.182, -0.845, 1.054), (0.018, 0.044, 0.064))

        # Counter-mounted angled Octopus tap pad beside each service window
        ox = wx + 0.36
        rot_pad = Matrix.Rotation(math.radians(-18), 3, "X")
        add_beveled_box(black, (ox, -0.945, 1.045), (0.135, 0.135, 0.030), bevel=0.005, segments=1, rot=rot_pad)
        add_beveled_box(yellow, (ox, -0.948, 1.059), (0.108, 0.108, 0.010), bevel=0.003, segments=1, rot=rot_pad)
        add_cylinder(dark_steel, (ox, -0.952, 1.064), (ox, -0.955, 1.067), 0.024, segs=12)

    # Sleek stainless MTR passenger leaflet holder on far-left counter edge
    add_beveled_box(steel, (-1.30, -0.93, 1.085), (0.14, 0.08, 0.13), bevel=0.003, segments=1)
    add_box(white, (-1.30, -0.925, 1.115), (0.11, 0.04, 0.14))

    # 5. Panoramic Curved CLEAR GLASS Glazing Enclosure (Z = 1.02 .. 2.12)
    z_g0, z_g1 = 1.02, 2.12
    z_gm = (z_g0 + z_g1) * 0.5
    gh = z_g1 - z_g0
    gw, gd, gr = 3.28, 1.72, 0.36

    # Smooth curved brushed-stainless top & bottom glazing U-channels wrapping the entire rounded perimeter
    ch_out = rounded_rect_2d(gw + 0.026, gd + 0.026, gr + 0.013, segs_corner=6)
    ch_in = rounded_rect_2d(gw - 0.026, gd - 0.026, gr - 0.013, segs_corner=6)
    add_hollow_ring_z(steel, ch_out, ch_in, z_g0, z_g0 + 0.036)
    add_hollow_ring_z(steel, ch_out, ch_in, z_g1 - 0.038, z_g1)
    # Dark rubber gasket line inside stainless channels
    gk_out = rounded_rect_2d(gw + 0.016, gd + 0.016, gr + 0.008, segs_corner=6)
    gk_in = rounded_rect_2d(gw - 0.016, gd - 0.016, gr - 0.008, segs_corner=6)
    add_hollow_ring_z(black, gk_out, gk_in, z_g0 + 0.036, z_g0 + 0.048)
    add_hollow_ring_z(black, gk_out, gk_in, z_g1 - 0.050, z_g1 - 0.038)

    # Continuous panoramic curved clear safety glass shell wrapping front, sides & curved corners!
    gl_out = rounded_rect_2d(gw + 0.006, gd + 0.006, gr + 0.003, segs_corner=6)
    gl_in = rounded_rect_2d(gw - 0.006, gd - 0.006, gr - 0.003, segs_corner=6)
    add_hollow_ring_z(glass, gl_out, gl_in, z_g0 + 0.046, z_g1 - 0.048)

    # Slim brushed-stainless architectural vertical mullions at tangent corners & service-bay divisions
    mullion_xy = [
        (-1.28, -0.86), (-0.18, -0.86), (0.18, -0.86), (1.28, -0.86),
        (-1.28, 0.86), (-0.22, 0.86), (0.48, 0.86), (1.28, 0.86),
        (-1.64, -0.50), (-1.64, 0.50), (1.64, -0.50), (1.64, 0.50),
    ]
    for mx, my in mullion_xy:
        add_beveled_box(steel, (mx, my, z_gm), (0.040, 0.044, gh), bevel=0.005, segments=1)

    # Subtle brushed-stainless horizontal transom handrail bar across mid-height of side curved glazing
    for sx in (-1, 1):
        add_cylinder(steel, (sx * 1.66, -0.48, 1.38), (sx * 1.66, 0.48, 1.38), 0.011, segs=10)

    # Rear staff entry door frame & stainless tubular push-bar handle (back +Y face, x = +0.52 .. +1.24)
    add_beveled_box(steel, (0.52, 0.875, 1.06), (0.042, 0.048, 2.08), bevel=0.004, segments=1)
    add_beveled_box(steel, (1.24, 0.875, 1.06), (0.042, 0.048, 2.08), bevel=0.004, segments=1)
    add_cylinder(steel, (0.62, 0.905, 1.02), (0.62, 0.955, 1.02), 0.011, segs=8)
    add_cylinder(steel, (0.61, 0.955, 1.02), (0.76, 0.955, 1.02), 0.010, segs=8)

    # Twin circular machined brushed-stainless acoustic speech-intercom grilles on front glazing
    for wx in (-0.70, 0.70):
        gz = 1.50
        add_beveled_cylinder(steel, (wx, -0.844, gz), (wx, -0.880, gz), 0.092, segs=18, bevel=0.004, bevel_segs=1)
        add_cylinder(black, (wx, -0.842, gz), (wx, -0.882, gz), 0.074, segs=16)
        add_cylinder(steel, (wx, -0.876, gz), (wx, -0.887, gz), 0.052, segs=16)
        add_cylinder(black, (wx, -0.882, gz), (wx, -0.889, gz), 0.036, segs=14)
        add_cylinder(steel, (wx, -0.884, gz), (wx, -0.892, gz), 0.018, segs=12)

    # 6. WARMLY ILLUMINATED VISIBLE INTERIOR BEHIND THE GLASS
    # Curved warm light-oak interior staff service desk counter (Z = 0.79, richly visible through glass!)
    desk_poly = rounded_rect_2d(2.86, 0.66, 0.18, segs_corner=4)
    add_chamfered_extrude_z(oak, desk_poly, depth=0.044, center=(0.0, -0.44, 0.79), chamfer=0.004)
    # Brushed-stainless front edge trim & modesty apron under the oak desk
    add_box(steel, (0.0, -0.76, 0.79), (2.52, 0.016, 0.046))
    add_box(dark_steel, (0.0, -0.60, 0.45), (2.68, 0.028, 0.64))
    # Under-desk workstation drawer pedestals
    for px in (-1.18, 0.0, 1.18):
        add_beveled_box(dark_steel, (px, -0.44, 0.45), (0.36, 0.52, 0.64), bevel=0.005, segments=1)
        for dz in (0.30, 0.48, 0.64):
            add_box(steel, (px, -0.175, dz), (0.14, 0.012, 0.012))

    # Interior back-wall equipment & CCTV server cabinet (x = -1.26 .. +0.34, y = +0.58, z = 0.14 .. 1.76)
    add_beveled_box(dark_steel, (-0.46, 0.58, 0.94), (1.58, 0.38, 1.62), bevel=0.008, segments=1)
    add_box(steel, (-0.46, 0.386, 0.94), (1.48, 0.012, 1.50))
    # Horizontal rack-mounted equipment bays & glowing green/blue telemetry status LEDs inside cabinet
    for rz in (0.48, 0.78, 1.08, 1.38):
        add_box(black, (-0.46, 0.376, rz), (1.38, 0.014, 0.18))
        add_box(green_led, (-1.08, 0.368, rz + 0.04), (0.028, 0.008, 0.012))
        add_box(blue_led, (-1.02, 0.368, rz + 0.04), (0.028, 0.008, 0.012))
        add_box(screen, (0.02, 0.368, rz), (0.28, 0.008, 0.08))
    # Warm oak interior back-wall accent wainscot & upper warm wall-wash glow strip
    add_box(oak, (-0.46, 0.382, 1.88), (1.54, 0.024, 0.26))
    add_box(glow, (-0.46, 0.368, 2.02), (1.46, 0.032, 0.028))

    # Two glowing angled computer monitors + keyboards + ticket printers + passenger fare displays + ergonomic clerk chairs
    rot_mon = Matrix.Rotation(math.radians(-14), 3, "X")
    rot_fare = Matrix.Rotation(math.radians(14), 3, "X")
    for wx in (-0.68, 0.68):
        # Articulated stainless monitor base & glowing dual-sided-visible POS display (angled toward clerk + slight yaw)
        yaw = Matrix.Rotation(math.radians(10 if wx < 0 else -10), 3, "Z")
        rot_m = yaw @ rot_mon
        add_beveled_box(dark_steel, (wx, -0.52, 0.822), (0.22, 0.16, 0.018), bevel=0.003, segments=1)
        add_cylinder(steel, (wx, -0.54, 0.825), (wx, -0.56, 1.05), 0.016, segs=10)
        add_beveled_box(black, (wx, -0.53, 1.11), (0.50, 0.038, 0.32), bevel=0.006, segments=1, rot=rot_m)
        # Bright glowing cyan-blue computer monitor display
        add_box(screen, (wx, -0.508, 1.112), (0.46, 0.008, 0.28), rot=rot_m)
        # Slim keyboard & mouse pad on the warm-oak desk
        add_beveled_box(black, (wx, -0.34, 0.820), (0.36, 0.13, 0.016), bevel=0.003, segments=1)
        add_box(dark_steel, (wx, -0.34, 0.830), (0.33, 0.10, 0.006))
        add_box(black, (wx + 0.24, -0.34, 0.818), (0.06, 0.095, 0.014))
        # Compact thermal ticket/receipt printer beside monitor
        add_beveled_box(dark_steel, (wx + 0.34, -0.54, 0.88), (0.14, 0.18, 0.14), bevel=0.005, segments=1)
        add_box(white, (wx + 0.34, -0.60, 0.955), (0.07, 0.010, 0.04))

        # Passenger-facing glowing mini fare-display pole right behind the front glass (facing -Y!)
        fx = wx - 0.30
        add_cylinder(steel, (fx, -0.68, 0.81), (fx, -0.68, 1.06), 0.014, segs=8)
        add_beveled_box(black, (fx, -0.68, 1.11), (0.22, 0.032, 0.13), bevel=0.004, segments=1, rot=rot_fare)
        add_box(screen, (fx, -0.698, 1.112), (0.19, 0.006, 0.10), rot=rot_fare)

        # Ergonomic dark clerk swivel chair behind desk (y = +0.12)
        cy = 0.12
        add_cylinder(steel, (wx, cy, 0.10), (wx, cy, 0.46), 0.022, segs=10)
        for k in range(5):
            ang = (k / 5.0) * TAU
            add_cylinder(black, (wx, cy, 0.10), (wx + math.cos(ang) * 0.26, cy + math.sin(ang) * 0.26, 0.055), 0.013, segs=6)
        add_beveled_box(black, (wx, cy, 0.49), (0.45, 0.43, 0.072), bevel=0.016, segments=2)
        rot_back = Matrix.Rotation(math.radians(-10), 3, "X")
        add_beveled_box(black, (wx, cy + 0.21, 0.82), (0.42, 0.064, 0.48), bevel=0.016, segments=2, rot=rot_back)
        for sx in (-0.23, 0.23):
            add_beveled_box(dark_steel, (wx + sx, cy + 0.02, 0.66), (0.042, 0.28, 0.030), bevel=0.006, segments=1)
            add_cylinder(steel, (wx + sx, cy + 0.04, 0.50), (wx + sx, cy + 0.04, 0.65), 0.013, segs=8)

    # WARM GLOWING INTERIOR CEILING LIGHT PANEL (so the entire glass pavilion radiates inviting warmth!)
    ceil_poly = rounded_rect_2d(3.22, 1.66, 0.34, segs_corner=6)
    add_chamfered_extrude_z(white, ceil_poly, depth=0.036, center=(0.0, 0.0, 2.118))
    # Twin large recessed warm-glowing luminous ceiling diffuser panels + stainless cross-mullions
    for lx in (-0.70, 0.70):
        add_beveled_box(steel, (lx, -0.04, 2.100), (1.22, 0.96, 0.018), bevel=0.003, segments=1)
        add_box(glow, (lx, -0.04, 2.092), (1.14, 0.88, 0.014))
    # Subtle warm interior light bar right above the front transaction glass
    add_box(glow, (0.0, -0.74, 2.094), (2.48, 0.09, 0.012))

    # 7. Bold Overhanging Architectural Crown Canopy (Z = 2.12 .. 2.65, exact 3.60m W x 2.10m D)
    # Lower stepped brushed-stainless cornice soffit overhang (Z = 2.12 .. 2.17) + recessed downlight spots
    csc_gold = ab.bm("MTR_CSCGold")
    f_bot_poly = rounded_rect_2d(3.58, 2.08, 0.42, segs_corner=6)
    add_chamfered_extrude_z(steel, f_bot_poly, depth=0.050, center=(0.0, 0.0, 2.145), chamfer=0.007)

    # Recessed circular canopy soffit downlights & warm perimeter glow strips (ref_csc_counter.jpg)
    for sy in (-1, 1):
        add_box(glow, (0.0, sy * 0.945, 2.119), (2.56, 0.075, 0.010))
        for dx in (-1.10, -0.36, 0.36, 1.10):
            add_cylinder(dark_steel, (dx, sy * 0.955, 2.121), (dx, sy * 0.955, 2.114), 0.044, segs=12)
            add_cylinder(glow, (dx, sy * 0.955, 2.117), (dx, sy * 0.955, 2.111), 0.032, segs=12)
    for sx in (-1, 1):
        add_box(glow, (sx * 1.715, 0.0, 2.119), (0.065, 1.06, 0.010))

    # Deep MTR corporate navy-blue wrap-around architectural fascia drum (Z = 2.17 .. 2.535)
    f_navy_poly = rounded_rect_2d(3.54, 2.04, 0.40, segs_corner=6)
    add_chamfered_extrude_z(navy, f_navy_poly, depth=0.365, center=(0.0, 0.0, 2.3525), chamfer=0.004)

    # Iconic Mong Kok / Nathan Rd Luminous GOLDEN-AMBER Overhead Halo Ring Band (Z = 2.535 .. 2.612, ref_csc_counter.jpg!)
    f_gold_poly = rounded_rect_2d(3.59, 2.09, 0.418, segs_corner=6)
    add_chamfered_extrude_z(csc_gold, f_gold_poly, depth=0.077, center=(0.0, 0.0, 2.5735), chamfer=0.005)

    # Gleaming chamfered brushed-stainless overhanging top crown cap (Z = 2.612 .. 2.650, exact top 2.65m)
    f_top_poly = rounded_rect_2d(3.60, 2.10, 0.43, segs_corner=6)
    add_chamfered_extrude_z(steel, f_top_poly, depth=0.038, center=(0.0, 0.0, 2.631), chamfer=0.006)

    # Sleek horizontal brushed-stainless architectural pinstripes on the curved canopy wings
    wing_trim = rounded_rect_2d(3.555, 2.055, 0.405, segs_corner=6)
    for tz in (2.205, 2.528):
        add_chamfered_extrude_z(steel, wing_trim, depth=0.010, center=(0.0, 0.0, tz))

    # Brushed-stainless slim frames surrounding the 4 backlit MTR_CSCFascia quads (zero stretching, seamless navy match!)
    fz0, fz1 = 2.195, 2.555
    fzm = (fz0 + fz1) * 0.5
    fh = fz1 - fz0  # 0.360 m tall
    # Front & Back backlit sign frames (1.68 m W x 0.36 m H, centered cleanly on the 3.54 m navy canopy!)
    for sy in (-1, 1):
        add_beveled_box(steel, (0.0, sy * 1.022, fzm), (1.72, 0.018, fh + 0.024), bevel=0.004, segments=1)
    # Left & Right backlit sign frames (0.86 m W x 0.36 m H -> near exact 2.4:1 matching 2:1 fascia artwork!)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 1.772, 0.0, fzm), (0.018, 0.90, fh + 0.024), bevel=0.004, segments=1)

    # 4 Clean 0..1 UV outward-facing fascia quads assigned MTR_CSCFascia (zero z-fighting, 4mm proud of frame)
    # Front (-Y_bl = +Z_gltf)
    add_uv_quad(fascia, (-0.84, -1.035, fz0), (0.84, -1.035, fz0), (0.84, -1.035, fz1), (-0.84, -1.035, fz1))
    # Back (+Y_bl = -Z_gltf)
    add_uv_quad(fascia, (0.84, 1.035, fz0), (-0.84, 1.035, fz0), (-0.84, 1.035, fz1), (0.84, 1.035, fz1))
    # Right (+X)
    add_uv_quad(fascia, (1.785, -0.43, fz0), (1.785, 0.43, fz0), (1.785, 0.43, fz1), (1.785, -0.43, fz1))
    # Left (-X)
    add_uv_quad(fascia, (-1.785, 0.43, fz0), (-1.785, -0.43, fz0), (-1.785, -0.43, fz1), (-1.785, 0.43, fz1))

    return ab


# --------------------------------------------------------------------- 2. Retail Shopfront & Bank ATM Module
# 4.40m W (X) x 2.70m H (Y_gltf / Z_bl) x 0.68m D (Z_gltf / -Y_bl), origin bottom-center-back (0, 0, 0), protruding +Z_gltf (-Y_bl)
def build_shopfront_bank():
    ab = AssetBuilder("MTR_Shopfront_Bank", smooth_angle_deg=34.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    glass = ab.bm("MTR_BalustradeGlass")
    screen = ab.bm("MTR_GateScreen")
    emerald = ab.bm("MTR_EmeraldScreen")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    oak = ab.bm("MTR_WarmOak")
    bakery = ab.bm("MTR_BakeryGold")
    yellow = ab.bm("MTR_OctopusYellow")
    crimson = ab.bm("MTR_Crimson")
    aed_green = ab.bm("MTR_AEDGreen")
    green_led = ab.bm("MTR_GreenLED")
    white = ab.bm("MTR_FasciaWhite")
    shop_int = ab.bm("MTR_ShopInterior")
    shop_fascia = ab.bm("MTR_ShopFascia")
    atm_fascia = ab.bm("MTR_ATMFascia")

    # Outer architectural brushed-stainless pilaster frame (exact X: -2.20..+2.20, Y: -0.68..0.00, Z: 0.00..2.70)
    for px, pw in ((-2.135, 0.13), (0.565, 0.16), (2.135, 0.13)):
        # Dark granite architectural base kickplate under each stainless pilaster
        add_beveled_box(granite, (px, -0.34, 0.065), (pw + 0.006, 0.68, 0.130), bevel=0.004, segments=1)
        # Chamfered gleaming brushed-stainless pilaster shaft
        add_beveled_box(steel, (px, -0.34, 1.385), (pw, 0.68, 2.51), bevel=0.009, segments=2)
        # Vertical dark-steel shadow reveal groove down pilaster front
        add_box(dark_steel, (px, -0.681, 1.385), (0.014, 0.006, 2.44))

    # Continuous chamfered brushed-stainless top architectural crown lintel (Z = 2.63..2.70)
    add_beveled_box(steel, (0.0, -0.34, 2.665), (4.40, 0.68, 0.070), bevel=0.006, segments=1)
    # Subtle rear crimson wall-tie reveal where module meets concourse enamel wall
    add_box(crimson, (0.0, -0.015, 2.684), (4.36, 0.026, 0.020))
    for rx in (-2.19, 2.19):
        add_box(crimson, (rx, -0.015, 1.35), (0.018, 0.026, 2.64))

    # ==================== LEFT HALF (X = -2.07..+0.485): Bakery / Express Mart ====================
    # Dark granite threshold & base kickplate
    add_beveled_box(granite, (-0.79, -0.33, 0.065), (2.56, 0.64, 0.130), bevel=0.004, segments=1)
    add_box(steel, (-0.79, -0.652, 0.130), (2.56, 0.014, 0.018))

    # Rolled shutter soffit pelmet box (Z = 2.04..2.22) + recessed warm showcase downlight emitters
    add_beveled_box(steel, (-0.79, -0.54, 2.13), (2.56, 0.28, 0.18), bevel=0.006, segments=1)
    add_box(black, (-0.79, -0.59, 2.042), (2.50, 0.065, 0.014))
    add_beveled_box(dark_steel, (-0.79, -0.59, 2.054), (2.46, 0.028, 0.018), bevel=0.003, segments=1)
    # 4 recessed warm downlight spots illuminating the bakery window from above
    for lx in (-1.78, -1.24, -0.70, 0.04):
        add_cylinder(dark_steel, (lx, -0.44, 2.044), (lx, -0.44, 2.032), 0.042, segs=12)
        add_cylinder(glow, (lx, -0.44, 2.036), (lx, -0.44, 2.026), 0.032, segs=12)

    # Top illuminated shopfront fascia lightbox (Z = 2.22..2.63)
    add_box(black, (-0.79, -0.35, 2.425), (2.56, 0.62, 0.41))
    add_beveled_box(steel, (-0.79, -0.665, 2.230), (2.56, 0.032, 0.022), bevel=0.003, segments=1)
    add_beveled_box(steel, (-0.79, -0.665, 2.620), (2.56, 0.032, 0.022), bevel=0.003, segments=1)
    # Clean 0..1 UV front quad assigned MTR_ShopFascia (at Y = -0.676)
    add_uv_quad(shop_fascia, (-2.05, -0.676, 2.242), (0.47, -0.676, 2.242), (0.47, -0.676, 2.608), (-2.05, -0.676, 2.608))

    # Deeply recessed bright-lit golden showcase interior (Y = -0.02..-0.60)
    add_box(shop_int, (-0.79, -0.022, 1.09), (2.56, 0.044, 1.92))   # warm lit back wall
    add_box(shop_int, (-2.05, -0.31, 1.09), (0.036, 0.56, 1.92))    # left cheek
    add_box(shop_int, (0.47, -0.31, 1.09), (0.036, 0.56, 1.92))     # right cheek
    add_box(shop_int, (-0.79, -0.31, 2.02), (2.56, 0.56, 0.036))    # interior ceiling
    add_box(oak, (-0.79, -0.31, 0.145), (2.54, 0.56, 0.030))        # warm oak showcase floor
    # Vertical architectural warm-oak back-wall slat accent behind bakery shelves
    for sx in (-1.92, -1.72, -1.52, -1.32, -1.12, -0.92, -0.72, -0.52):
        add_box(oak, (sx, -0.052, 1.09), (0.055, 0.020, 1.84))
    # Bright continuous golden showcase overhead light panel
    add_box(glow, (-0.79, -0.26, 1.995), (2.36, 0.24, 0.018))

    # Illuminated Glass Pastry Display Shelves & Bakery Vitrine (X = -2.02..-0.48)
    # Warm-oak lower bakery display cabinet base (Z = 0.16..0.52)
    add_beveled_box(oak, (-1.25, -0.27, 0.34), (1.50, 0.44, 0.36), bevel=0.005, segments=1)
    add_box(steel, (-1.25, -0.492, 0.51), (1.50, 0.016, 0.022))
    # 3 clear glass pastry shelves with brushed-stainless brackets & glowing golden LED front strips!
    for sz in (0.76, 1.14, 1.52):
        add_box(glass, (-1.25, -0.25, sz), (1.46, 0.36, 0.012))
        add_box(steel, (-1.25, -0.432, sz), (1.46, 0.010, 0.014))
        add_box(glow, (-1.25, -0.40, sz - 0.011), (1.40, 0.022, 0.008))
        for bx in (-1.90, -1.25, -0.60):
            add_box(steel, (bx, -0.22, sz - 0.020), (0.022, 0.32, 0.018))
    # Stainless vertical shelf standards
    for sx in (-1.90, -1.25, -0.60):
        add_box(steel, (sx, -0.068, 1.24), (0.024, 0.028, 1.46))

    # Golden bakery pastry trays, croissants/buns, cakes & convenience beverage bottles on shelves
    for tier_idx, sz in enumerate((0.528, 0.770, 1.150, 1.530)):
        # Brushed-stainless bakery trays on lower 3 tiers
        if tier_idx < 3:
            for tx in (-1.62, -1.18, -0.74):
                add_beveled_box(steel, (tx, -0.26, sz + 0.008), (0.36, 0.28, 0.014), bevel=0.002, segments=1)
                for pi in (-0.10, 0.0, 0.10):
                    p_mat = bakery if (tier_idx + int((pi + 0.2) * 10)) % 3 != 0 else white
                    add_beveled_box(p_mat, (tx + pi, -0.26, sz + 0.052), (0.082, 0.14, 0.072), bevel=0.016, segments=2)
        else:
            # Top tier: neat convenience store boxed teas, coffee cups & crimson/green snack packs
            top_mats = [crimson, aed_green, yellow, white, crimson, aed_green]
            for mi in range(6):
                mx = -1.84 + mi * 0.235
                add_beveled_box(top_mats[mi], (mx, -0.24, sz + 0.105), (0.13, 0.14, 0.20), bevel=0.005, segments=1)

    # Interior Bakery Counter, Espresso Machine & Glowing Register Monitor (X = -0.38..+0.44)
    add_beveled_box(oak, (0.04, -0.22, 0.52), (0.80, 0.36, 0.72), bevel=0.006, segments=1)
    add_beveled_box(granite, (0.04, -0.23, 0.90), (0.84, 0.40, 0.036), bevel=0.004, segments=1)
    # Brushed-stainless espresso machine silhouette on left side of counter
    add_beveled_box(steel, (-0.20, -0.20, 1.08), (0.24, 0.24, 0.32), bevel=0.008, segments=1)
    add_box(black, (-0.20, -0.322, 1.04), (0.20, 0.014, 0.18))
    # Glowing POS register monitor on right side of counter
    rot_pos = Matrix.Rotation(math.radians(14), 3, "X")
    add_cylinder(dark_steel, (0.18, -0.22, 0.92), (0.18, -0.22, 1.01), 0.015, segs=8)
    add_beveled_box(black, (0.18, -0.22, 1.09), (0.28, 0.036, 0.20), bevel=0.004, segments=1, rot=rot_pos)
    add_box(screen, (0.18, -0.240, 1.092), (0.24, 0.008, 0.165), rot=rot_pos)

    # Sleek Dark-Framed Glass Display Window & Glass Entrance Door (at Y = -0.60)
    add_box(glass, (-1.25, -0.60, 1.08), (1.60, 0.012, 1.88))   # main bakery display glazing
    add_box(glass, (0.04, -0.59, 1.08), (0.84, 0.012, 1.86))    # sleek dark-framed glass door
    # Slim dark anodized entrance door perimeter frame
    add_beveled_box(black, (0.04, -0.595, 2.01), (0.88, 0.044, 0.042), bevel=0.003, segments=1)
    add_beveled_box(black, (0.04, -0.595, 0.16), (0.88, 0.044, 0.068), bevel=0.003, segments=1)
    for dx in (-0.39, 0.46):
        add_beveled_box(black, (dx, -0.595, 1.085), (0.040, 0.044, 1.88), bevel=0.003, segments=1)
    # Brushed-stainless vertical display mullions
    for mx in (-2.05, -1.25, -0.44, 0.48):
        add_beveled_box(steel, (mx, -0.605, 1.09), (0.040, 0.052, 1.92), bevel=0.004, segments=1)
    # Horizontal brushed-stainless mid-window safety bar
    add_cylinder(steel, (-2.04, -0.635, 0.96), (-0.45, -0.635, 0.96), 0.014, segs=10)
    # Sleek brushed-stainless tubular vertical door pull handle
    add_cylinder(steel, (-0.30, -0.665, 0.74), (-0.30, -0.665, 1.48), 0.014, segs=10)
    for hz in (0.80, 1.42):
        add_cylinder(steel, (-0.30, -0.595, hz), (-0.30, -0.665, hz), 0.011, segs=8)

    # ==================== RIGHT HALF (X = +0.645..+2.07): Hang Seng Bank Dual ATM Alcove (ref_mok_shop_hsb.jpg!) ====================
    # Bright luminous Hang Seng emerald-green architectural ATM alcove surround + granite/stainless floor plinth
    add_box(aed_green, (1.36, -0.022, 1.11), (1.44, 0.044, 2.22))
    add_box(aed_green, (0.66, -0.33, 1.11), (0.036, 0.62, 2.22))
    add_box(aed_green, (2.06, -0.33, 1.11), (0.036, 0.62, 2.22))
    add_box(aed_green, (1.36, -0.33, 2.20), (1.44, 0.62, 0.048))
    # Luminous bright emerald backlit top canopy panel above each ATM screen (signature Mong Kok ATM glow!)
    add_box(emerald, (1.01, -0.056, 1.92), (0.62, 0.016, 0.42))
    add_box(emerald, (1.71, -0.056, 1.92), (0.62, 0.016, 0.42))
    add_beveled_box(granite, (1.36, -0.34, 0.060), (1.44, 0.64, 0.120), bevel=0.004, segments=1)
    add_box(steel, (1.36, -0.658, 0.120), (1.44, 0.016, 0.016))

    # Recessed warm ATM alcove spot-light emitters + continuous soffit wash strip
    add_box(glow, (1.36, -0.44, 2.172), (1.26, 0.070, 0.014))
    for ax in (1.01, 1.71):
        add_cylinder(steel, (ax, -0.28, 2.176), (ax, -0.28, 2.164), 0.044, segs=12)
        add_cylinder(glow, (ax, -0.28, 2.168), (ax, -0.28, 2.158), 0.034, segs=12)

    # Top illuminated ATM header lightbox (Z = 2.22..2.63)
    add_box(black, (1.36, -0.35, 2.425), (1.44, 0.62, 0.41))
    add_beveled_box(steel, (1.36, -0.665, 2.230), (1.44, 0.032, 0.022), bevel=0.003, segments=1)
    add_beveled_box(steel, (1.36, -0.665, 2.620), (1.44, 0.032, 0.022), bevel=0.003, segments=1)
    # Clean 0..1 UV front quad assigned MTR_ATMFascia (at Y = -0.676)
    add_uv_quad(atm_fascia, (0.66, -0.676, 2.242), (2.06, -0.676, 2.242), (2.06, -0.676, 2.608), (0.66, -0.676, 2.608))

    # Sleek central frosted-glass & brushed-stainless privacy divider wing between the 2 ATMs
    add_beveled_box(steel, (1.36, -0.40, 1.28), (0.026, 0.46, 0.98), bevel=0.004, segments=1)
    add_box(glass, (1.36, -0.46, 1.28), (0.012, 0.38, 0.90))

    # 2 Deeply Recessed Stainless ATM Bays (Left = emerald CRT glow, Right = blue CRT glow)
    rot_atm_scr = Matrix.Rotation(math.radians(-14), 3, "X")
    rot_keypad = Matrix.Rotation(math.radians(-26), 3, "X")
    for ax, scr_bm, accent_bm in ((1.01, emerald, green_led), (1.71, screen, green_led)):
        # Chamfered brushed-stainless ATM recessed fascia wall plate (Z = 0.12..2.06)
        add_beveled_box(steel, (ax, -0.14, 1.09), (0.60, 0.16, 1.94), bevel=0.008, segments=2)
        # Subtle glowing vertical status edge strip along top of ATM bay
        add_box(accent_bm, (ax, -0.222, 1.88), (0.46, 0.008, 0.014))

        # Sculpted dark privacy hood canopy & cheeks framing CRT screen
        add_beveled_box(black, (ax, -0.34, 1.66), (0.56, 0.28, 0.044), bevel=0.005, segments=1)
        for sx in (-0.268, 0.268):
            add_beveled_box(black, (ax + sx, -0.32, 1.38), (0.032, 0.24, 0.56), bevel=0.004, segments=1)

        # Recessed dark CRT bezel & glowing emerald/blue CRT screen
        add_beveled_box(black, (ax, -0.23, 1.39), (0.45, 0.048, 0.33), bevel=0.005, segments=1, rot=rot_atm_scr)
        add_box(scr_bm, (ax, -0.256, 1.392), (0.35, 0.008, 0.25), rot=rot_atm_scr)
        # 4+4 brushed-stainless tactile selection keys flanking the CRT display
        for sx in (-0.200, 0.200):
            for ki in range(4):
                kz = 1.305 + ki * 0.056
                add_box(steel, (ax + sx, -0.258, kz), (0.022, 0.014, 0.022), rot=rot_atm_scr)

        # Illuminated card reader slot (right) + receipt printer slot with paper lip (left) at Z = 1.14
        add_beveled_box(black, (ax + 0.14, -0.245, 1.14), (0.115, 0.055, 0.056), bevel=0.004, segments=1)
        add_box(accent_bm, (ax + 0.14, -0.275, 1.14), (0.080, 0.008, 0.012))
        add_beveled_box(dark_steel, (ax - 0.13, -0.240, 1.14), (0.115, 0.042, 0.036), bevel=0.003, segments=1)
        add_box(black, (ax - 0.13, -0.262, 1.14), (0.082, 0.008, 0.008))
        add_box(white, (ax - 0.13, -0.268, 1.132), (0.056, 0.016, 0.004))  # crisp receipt lip

        # Protruding chamfered stainless angled keypad shelf + PIN privacy shroud + numeric keypad
        add_beveled_box(steel, (ax, -0.35, 0.96), (0.56, 0.30, 0.092), bevel=0.008, segments=2)
        add_box(dark_steel, (ax - 0.03, -0.37, 1.024), (0.25, 0.175, 0.022), rot=rot_keypad)
        add_box(steel, (ax - 0.06, -0.375, 1.036), (0.14, 0.13, 0.008), rot=rot_keypad)
        add_box(crimson, (ax + 0.055, -0.340, 1.050), (0.042, 0.026, 0.010), rot=rot_keypad)
        add_box(yellow, (ax + 0.055, -0.375, 1.034), (0.042, 0.026, 0.010), rot=rot_keypad)
        add_box(green_led, (ax + 0.055, -0.410, 1.018), (0.042, 0.026, 0.010), rot=rot_keypad)
        # Sculpted brushed-stainless PIN privacy shield cheeks flanking keypad
        for sx in (-0.168, 0.112):
            add_beveled_box(steel, (ax + sx, -0.37, 1.06), (0.014, 0.19, 0.086), bevel=0.002, segments=1)

        # Recessed cash dispenser shutter bay (Z = 0.66..0.82)
        add_box(black, (ax, -0.225, 0.74), (0.34, 0.065, 0.13))
        add_box(dark_steel, (ax, -0.250, 0.74), (0.28, 0.022, 0.070))
        add_beveled_box(steel, (ax, -0.262, 0.678), (0.33, 0.058, 0.018), bevel=0.003, segments=1)

        # Lower flush stainless service hatch seam
        add_box(dark_steel, (ax, -0.222, 0.38), (0.48, 0.008, 0.42))
        add_beveled_box(steel, (ax, -0.226, 0.38), (0.45, 0.008, 0.39), bevel=0.002, segments=1)

    return ab


# --------------------------------------------------------------------- 3. Octopus Enquiry + AED Wall Unit
# 0.55m W (X) x 0.95m H (Y_gltf / Z_bl) x 0.24m D (Z_gltf / -Y_bl), origin center-back (0, 0, 0), protruding +Z_gltf (-Y_bl)
def build_octopus_enquiry():
    ab = AssetBuilder("MTR_Octopus_Enquiry", smooth_angle_deg=36.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    navy = ab.bm("MTR_NavyCrown")
    yellow = ab.bm("MTR_OctopusYellow")
    screen = ab.bm("MTR_GateScreen")
    crimson = ab.bm("MTR_Crimson")
    aed_green = ab.bm("MTR_AEDGreen")
    blue_led = ab.bm("MTR_BlueLED")
    green_led = ab.bm("MTR_GreenLED")
    cove = ab.bm("MTR_CoveLight")
    glass = ab.bm("MTR_BalustradeGlass")
    white = ab.bm("MTR_FasciaWhite")
    octo_face = ab.bm("MTR_OctopusFace")

    # 1. Gleaming chamfered brushed-stainless wall mounting backplate (exact 0.55m W x 0.95m H, flush at Y = 0.00)
    add_box(dark_steel, (0.0, -0.004, 0.0), (0.554, 0.008, 0.954))
    add_beveled_box(steel, (0.0, -0.014, 0.0), (0.55, 0.022, 0.95), bevel=0.006, segments=2)
    for bx in (-0.246, 0.246):
        for bz in (-0.446, 0.446):
            add_cylinder(dark_steel, (bx, -0.024, bz), (bx, -0.031, bz), 0.007, segs=8)

    # ==================== LEFT UNIT: Octopus Value-Checker Terminal (X = -0.262..-0.012) ====================
    ox = -0.137
    # Subtle backlit blue LED perimeter accent edge tucked behind brushed-stainless outer frame
    add_box(blue_led, (ox, -0.030, 0.0), (0.252, 0.012, 0.898))
    # Chamfered gleaming brushed-stainless outer housing + deep MTR navy face
    add_beveled_box(steel, (ox, -0.072, 0.0), (0.244, 0.098, 0.886), bevel=0.010, segments=2)
    add_beveled_box(navy, (ox, -0.102, 0.010), (0.214, 0.068, 0.834), bevel=0.008, segments=2)

    # Top UV-mapped blue `八達通查閱機 Octopus Enquiry` header plaque (TOP HALF of MTR_OctopusFace: v_bl 0.51..0.99!)
    add_beveled_box(steel, (ox, -0.135, 0.345), (0.204, 0.012, 0.114), bevel=0.002, segments=1)
    add_uv_quad(
        octo_face,
        (ox - 0.096, -0.143, 0.294),
        (ox + 0.096, -0.143, 0.294),
        (ox + 0.096, -0.143, 0.396),
        (ox - 0.096, -0.143, 0.396),
        uv_rect=(0.01, 0.51, 0.99, 0.99),
    )

    # Recessed high-contrast glowing LCD value-checker screen + slim stainless surround + status LED
    add_beveled_box(steel, (ox, -0.136, 0.165), (0.194, 0.016, 0.150), bevel=0.004, segments=1)
    add_beveled_box(black, (ox, -0.142, 0.165), (0.178, 0.014, 0.134), bevel=0.003, segments=1)
    add_box(screen, (ox, -0.150, 0.165), (0.154, 0.006, 0.108))
    # Subtle glowing green ready LED & horizontal speaker slots below screen
    add_cylinder(green_led, (ox + 0.066, -0.136, 0.068), (ox + 0.066, -0.146, 0.068), 0.0065, segs=10)
    for gi in range(4):
        add_box(dark_steel, (ox - 0.032, -0.137, 0.078 - gi * 0.011), (0.078, 0.006, 0.0045))

    # Cantilevered angled Octopus card cradle & glowing-bordered yellow tap pad (protruding cleanly to Y = -0.240)
    rot_tap = Matrix.Rotation(math.radians(-28), 3, "X")
    add_beveled_box(steel, (ox, -0.148, -0.105), (0.214, 0.108, 0.180), bevel=0.010, segments=2, rot=rot_tap)
    add_beveled_box(black, (ox, -0.184, -0.094), (0.172, 0.036, 0.148), bevel=0.006, segments=1, rot=rot_tap)
    add_beveled_box(yellow, (ox, -0.200, -0.088), (0.146, 0.018, 0.128), bevel=0.005, segments=2, rot=rot_tap)
    # Concentric embossed Octopus target ring on pad
    ring_n = Vector((0.0, -math.cos(math.radians(28)), math.sin(math.radians(28))))
    pad_c = Vector((ox, -0.205, -0.086))
    add_beveled_cylinder(yellow, pad_c, pad_c + ring_n * 0.008, 0.044, segs=18, bevel=0.002, bevel_segs=1)
    add_cylinder(navy, pad_c + ring_n * 0.006, pad_c + ring_n * 0.010, 0.024, segs=14)
    # Realistic physical card-rest cradle lip at lower edge of angled Octopus pad
    add_beveled_box(steel, (ox, -0.228, -0.158), (0.176, 0.022, 0.018), bevel=0.004, segments=1, rot=rot_tap)

    # Lower brushed-stainless under-cowling & wall conduit collar
    add_beveled_box(dark_steel, (ox, -0.092, -0.325), (0.168, 0.074, 0.175), bevel=0.006, segments=1)
    add_cylinder(steel, (ox, -0.056, -0.445), (ox, -0.056, -0.408), 0.016, segs=10)

    # ==================== RIGHT UNIT: Crisp Glass-Fronted Green AED Wall Cabinet (X = +0.014..+0.262) ====================
    ax = 0.138
    # Top emergency red alarm strobe beacon on machined brushed-stainless collar
    add_beveled_cylinder(steel, (ax, -0.096, 0.342), (ax, -0.096, 0.365), 0.036, segs=14, bevel=0.003, bevel_segs=1)
    add_beveled_cylinder(crimson, (ax, -0.096, 0.365), (ax, -0.096, 0.422), 0.027, segs=14, bevel=0.008, bevel_segs=2)
    add_cylinder(cove, (ax, -0.096, 0.384), (ax, -0.096, 0.406), 0.0285, segs=14)

    # Subtle backlit emerald green LED perimeter accent edge behind AED cabinet
    add_box(green_led, (ax, -0.030, -0.035), (0.252, 0.012, 0.758))

    # Gleaming chamfered brushed-stainless outer AED cabinet surround + crisp green enamel inner cabinet
    add_beveled_box(steel, (ax, -0.096, -0.035), (0.246, 0.150, 0.748), bevel=0.010, segments=2)
    add_beveled_box(aed_green, (ax, -0.114, -0.035), (0.222, 0.154, 0.716), bevel=0.008, segments=2)
    # Thin crimson emergency perimeter accent line around AED door bezel
    add_box(crimson, (ax, -0.188, 0.312), (0.214, 0.010, 0.014))
    add_box(crimson, (ax, -0.188, -0.382), (0.214, 0.010, 0.014))

    # Upper crisp glass-fronted inspection window revealing interior AED defibrillator unit!
    add_beveled_box(steel, (ax, -0.190, 0.110), (0.194, 0.016, 0.320), bevel=0.003, segments=1)
    add_box(black, (ax, -0.186, 0.110), (0.170, 0.020, 0.296))
    # Detailed visible interior AED defibrillator case + carry handle + green ready LED + white pad pack
    add_beveled_box(yellow, (ax, -0.172, 0.082), (0.128, 0.022, 0.165), bevel=0.008, segments=2)
    add_box(white, (ax, -0.182, 0.095), (0.084, 0.008, 0.076))
    add_box(crimson, (ax, -0.186, 0.095), (0.034, 0.004, 0.034))
    add_cylinder(green_led, (ax + 0.042, -0.182, 0.145), (ax + 0.042, -0.188, 0.145), 0.006, segs=10)
    add_beveled_box(dark_steel, (ax, -0.172, 0.188), (0.080, 0.016, 0.036), bevel=0.004, segments=1)  # carry handle
    # Crisp clear inspection glass pane over AED interior
    add_box(glass, (ax, -0.199, 0.110), (0.174, 0.006, 0.298))

    # Lower UV-mapped green `AED 心臟除顫器` door plaque (BOTTOM HALF of MTR_OctopusFace: v_bl 0.01..0.49!)
    add_beveled_box(steel, (ax, -0.191, -0.205), (0.196, 0.012, 0.124), bevel=0.002, segments=1)
    add_uv_quad(
        octo_face,
        (ax - 0.092, -0.199, -0.261),
        (ax + 0.092, -0.199, -0.261),
        (ax + 0.092, -0.199, -0.149),
        (ax - 0.092, -0.199, -0.149),
        uv_rect=(0.01, 0.01, 0.99, 0.49),
    )

    # Brushed-stainless hinge barrels (right edge) & sleek tubular pull latch handle (left edge)
    for hz in (-0.28, -0.04, 0.20):
        add_cylinder(steel, (ax + 0.114, -0.192, hz - 0.024), (ax + 0.114, -0.192, hz + 0.024), 0.007, segs=8)
    add_cylinder(steel, (ax - 0.096, -0.228, -0.11), (ax - 0.096, -0.228, 0.03), 0.0075, segs=10)
    for hz in (-0.10, 0.02):
        add_cylinder(steel, (ax - 0.096, -0.194, hz), (ax - 0.096, -0.228, hz), 0.0065, segs=8)

    return ab


# --------------------------------------------------------------------- 4. Mong Kok Street Exit Portal Archway
# 3.40m W (X) x 2.85m H (Y_gltf / Z_bl) x 0.55m D (Z_gltf / -Y_bl), origin bottom-center-back (0, 0, 0), protruding +Z_gltf (-Y_bl)
def build_exit_portal():
    ab = AssetBuilder("MTR_Exit_Portal", smooth_angle_deg=34.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    green_led = ab.bm("MTR_GreenLED")
    yellow = ab.bm("MTR_OctopusYellow")
    crimson = ab.bm("MTR_Crimson")
    grey = ab.bm("MTR_CoolerGrey")
    exit_header = ab.bm("MTR_ExitHeader")

    # 1. Gleaming chamfered brushed-stainless architectural portal piers (exact X: -1.70..+1.70, opening -1.25..+1.25)
    for sx in (-1, 1):
        px = sx * 1.475
        # Dark granite architectural base plinth (Z = 0.00..0.14)
        add_beveled_box(granite, (px, -0.215, 0.070), (0.45, 0.43, 0.140), bevel=0.005, segments=1)
        # Main chamfered brushed-stainless pier column (Z = 0.14..2.30, Y = -0.42..0.00)
        add_beveled_box(steel, (px, -0.21, 1.22), (0.45, 0.42, 2.16), bevel=0.011, segments=2)
        # Crisp horizontal stainless cladding seam grooves on pier face
        for sz in (0.72, 1.32, 1.92):
            add_box(dark_steel, (px, -0.422, sz), (0.43, 0.006, 0.012))
        # Vertical architectural shadow-gap reveal groove on front pier face
        add_box(dark_steel, (px, -0.422, 1.22), (0.018, 0.008, 2.12))
        # Inner beveled portal jamb trim frame + subtle backlit green LED wayfinding accent strip!
        add_beveled_box(dark_steel, (sx * 1.255, -0.22, 1.15), (0.042, 0.43, 2.28), bevel=0.004, segments=1)
        add_box(green_led, (sx * 1.248, -0.426, 1.32), (0.010, 0.008, 1.62))
        # Rear crimson wall-tie edge strip where portal meets concourse enamel wall
        add_box(crimson, (sx * 1.69, -0.015, 1.425), (0.020, 0.030, 2.83))

    # Gleaming brushed-stainless portal lintel soffit beam (Z = 2.24..2.30)
    add_beveled_box(steel, (0.0, -0.22, 2.27), (3.40, 0.44, 0.060), bevel=0.006, segments=1)

    # 2. Recessed ascending stairwell passage (X = -1.24..+1.24, Y = -0.36..0.00, Z = 0.00..2.24)
    # Deep shadow back wall + warm distant upper daylight wash suggesting street ascent
    add_box(black, (0.0, -0.008, 1.12), (2.50, 0.016, 2.24))
    add_box(glow, (0.0, -0.022, 1.98), (2.34, 0.012, 0.24))
    # Recessed brushed-steel & grey cheek linings + sloped upper stairwell soffit
    for sx in (-1, 1):
        add_box(dark_steel, (sx * 1.232, -0.185, 1.12), (0.028, 0.35, 2.24))
        add_box(steel, (sx * 1.216, -0.185, 0.62), (0.010, 0.34, 1.18))  # stainless stair stringer skirt
    rot_soffit = Matrix.Rotation(math.radians(-18), 3, "X")
    add_box(dark_steel, (0.0, -0.18, 2.18), (2.46, 0.36, 0.046), rot=rot_soffit)

    # 7 Detailed Granite Steps with Yellow Anti-Slip Nosings climbing from Y = -0.37, Z = 0.00 up to Y = -0.02, Z = 1.26
    n_steps = 7
    step_rise = 0.180
    step_run = 0.050
    for si in range(n_steps):
        z_top = (si + 1) * step_rise
        z_mid = z_top - step_rise * 0.5
        y_front = -0.37 + si * step_run
        y_depth = -y_front - 0.012
        y_mid = -0.012 - y_depth * 0.5
        # Recessed dark riser + chamfered speckled granite tread slab + bright yellow grooved anti-slip nosing
        add_box(black, (0.0, y_mid + 0.004, z_mid - 0.015), (2.42, y_depth, step_rise - 0.032))
        add_beveled_box(granite, (0.0, y_mid, z_top - 0.016), (2.42, y_depth + 0.008, 0.032), bevel=0.003, segments=1)
        add_beveled_box(grey, (0.0, y_mid + 0.006, z_top - 0.001), (2.38, max(0.018, y_depth - 0.020), 0.006), bevel=0.001, segments=1)
        add_beveled_box(yellow, (0.0, y_front + 0.012, z_top + 0.002), (2.40, 0.024, 0.006), bevel=0.001, segments=1)

    # Granite threshold landing sill + BFA 2008 yellow tactile warning strip at foot of stairs
    add_beveled_box(granite, (0.0, -0.405, 0.007), (2.48, 0.09, 0.014), bevel=0.002, segments=1)
    add_box(yellow, (0.0, -0.422, 0.015), (2.42, 0.042, 0.004))

    # 3. Gleaming Brushed-Stainless Tubular Handrails (Dual-height center rail + wall-mounted side rails)
    # Main upper center tubular handrail (r = 0.020) with smooth horizontal threshold return
    rail_pts = [
        (0.0, -0.39, 0.72),
        (0.0, -0.40, 0.80),
        (0.0, -0.38, 0.87),
        (0.0, -0.32, 0.98),
        (0.0, -0.18, 1.44),
        (0.0, -0.03, 1.96),
    ]
    add_curved_tube(steel, rail_pts, 0.020, segs=12, cap_start=True, cap_end=True)
    # Lower secondary child/accessibility tubular rail (r = 0.014) parallel beneath main rail
    low_rail_pts = [
        (0.0, -0.37, 0.66),
        (0.0, -0.31, 0.76),
        (0.0, -0.18, 1.20),
        (0.0, -0.03, 1.72),
    ]
    add_curved_tube(steel, low_rail_pts, 0.014, segs=10, cap_start=True, cap_end=True)
    # Two vertical brushed-stainless stanchions with circular base flanges & collars
    for py, pz_bot, pz_top in ((-0.34, 0.180, 0.92), (-0.12, 0.900, 1.64)):
        add_cylinder(steel, (0.0, py, pz_bot), (0.0, py, pz_top), 0.018, segs=12)
        add_beveled_cylinder(steel, (0.0, py, pz_bot), (0.0, py, pz_bot + 0.018), 0.046, segs=14, bevel=0.003, bevel_segs=1)
        add_beveled_cylinder(dark_steel, (0.0, py, pz_top - 0.026), (0.0, py, pz_top + 0.005), 0.024, segs=12, bevel=0.002, bevel_segs=1)

    # Matching brushed-stainless tubular side handrails along both cheek walls with wall standoffs
    for sx in (-1, 1):
        side_pts = [
            (sx * 1.16, -0.38, 0.84),
            (sx * 1.16, -0.35, 0.90),
            (sx * 1.16, -0.19, 1.44),
            (sx * 1.16, -0.03, 1.96),
        ]
        add_curved_tube(steel, side_pts, 0.017, segs=10, cap_start=True, cap_end=True)
        for py, pz in ((-0.32, 1.00), (-0.11, 1.68)):
            add_cylinder(steel, (sx * 1.22, py, pz), (sx * 1.16, py, pz), 0.011, segs=8)
            add_cylinder(dark_steel, (sx * 1.222, py, pz), (sx * 1.214, py, pz), 0.026, segs=10)

    # 4. Warm glowing threshold soffit cove light strip on underside of portal lintel
    add_beveled_box(dark_steel, (0.0, -0.34, 2.242), (2.46, 0.14, 0.018), bevel=0.003, segments=1)
    add_box(glow, (0.0, -0.34, 2.234), (2.40, 0.105, 0.012))

    # 5. Prominent Cantilevered Overhead Backlit EXIT D1-D3 Header Box (Z = 2.30..2.85, protruding to Y = -0.55)
    add_beveled_box(steel, (0.0, -0.274, 2.3225), (3.40, 0.548, 0.045), bevel=0.006, segments=2)
    add_beveled_box(steel, (0.0, -0.274, 2.8275), (3.40, 0.548, 0.045), bevel=0.006, segments=2)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 1.665, -0.274, 2.575), (0.070, 0.548, 0.460), bevel=0.006, segments=2)
    add_box(black, (0.0, -0.271, 2.575), (3.26, 0.542, 0.460))
    # Subtle crimson MTR architectural pinstripe along bottom cornice lip + underside downlight accent
    add_box(crimson, (0.0, -0.546, 2.308), (3.36, 0.008, 0.012))
    add_box(cove, (0.0, -0.490, 2.298), (3.04, 0.042, 0.008))

    # Clean 0..1 UV front face quad assigned MTR_ExitHeader (at exact Y = -0.550, outward normal -Y_bl = +Z_gltf)
    add_uv_quad(
        exit_header,
        (-1.62, -0.550, 2.350),
        (1.62, -0.550, 2.350),
        (1.62, -0.550, 2.800),
        (-1.62, -0.550, 2.800),
    )

    return ab


# --------------------------------------------------------------------- Export Pipeline
def export_hierarchy(root, filepath):
    bpy.ops.object.select_all(action="DESELECT")
    stack = [root]
    nodes = 0
    while stack:
        ob = stack.pop()
        stack.extend(ob.children)
        ob.hide_set(False)
        ob.select_set(True)
        nodes += 1
    bpy.context.view_layer.objects.active = root

    saved_loc = root.location.copy()
    root.location = (0.0, 0.0, 0.0)
    filepath.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(filepath),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
        export_image_format="AUTO",
        export_draco_mesh_compression_enable=False,
    )
    root.location = saved_loc
    return nodes, filepath.stat().st_size


def main():
    args = parse_args()
    out_dir = Path(args.out_dir).resolve()

    # Clear startup scene
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

    specs = [
        ("mtr-customer-service.glb", build_customer_service, (0.0, 0.0, 0.0)),
        ("mtr-shopfront-bank.glb", build_shopfront_bank, (6.0, 0.0, 0.0)),
        ("mtr-octopus-enquiry.glb", build_octopus_enquiry, (12.0, 0.0, 0.0)),
        ("mtr-exit-portal.glb", build_exit_portal, (16.0, 0.0, 0.0)),
    ]

    report = {"assets": []}
    total_bytes = 0
    total_tris = 0
    for filename, fn, staging_loc in specs:
        ab = fn()
        root, mat_count, tris = ab.build(offset=staging_loc)
        nodes, nbytes = export_hierarchy(root, out_dir / filename)
        total_bytes += nbytes
        total_tris += tris
        report["assets"].append(
            {
                "file": filename,
                "root": root.name,
                "materials": mat_count,
                "tris": tris,
                "nodes": nodes,
                "bytes": nbytes,
            }
        )

    report["total_tris"] = total_tris
    report["total_bytes"] = total_bytes
    report["total_mb"] = round(total_bytes / (1024 * 1024), 3)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
