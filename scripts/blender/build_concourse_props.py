"""Build bespoke Hong Kong MTR Mong Kok Station L1 Concourse props & recessed shopfronts in headless Blender 4.0.2.

Produces 11 game-ready, architectural-grade GLB assets directly in public/models/mongkok/:
  1. mtr-customer-service.glb  (Elliptical curved glass-and-steel CSC w/ bright yellow fascia & drum soffit, <= 2,600 tris)
  2. mtr-shop-711.glb          (4.80m W deep open-front 7-Eleven recessed shopfront, <= 1,800 tris)
  3. mtr-shop-maxims.glb       (4.40m W Maxim's Cakes warm bakery recessed shopfront, <= 1,800 tris)
  4. mtr-shop-herbal.glb       (4.20m W versatile HK MTR herbal/retail bay: Hung Fook Tong / Tong Ren Tang / Pop Pop, <= 1,800 tris)
  5. mtr-bank-hangseng.glb     (5.20m W 4-bay emerald-green Hang Seng Bank ATM centre, <= 1,800 tris)
  6. mtr-atm-boc.glb           (2.40m W compact flush white BOC / Jetco ATM enclosure, <= 1,800 tris)
  7. mtr-hydrant-curved.glb    (0.82m W x 0.40m D x 1.42m H curved brushed-stainless fire hydrant cabinet, <= 900 tris)
  8. mtr-info-totem.glb        (0.64m W x 0.20m D x 2.05m H freestanding white Passenger Information QR totem, <= 700 tris)
  9. mtr-exit-portal.glb       (3.40m W x 0.55m D x 2.85m H upgraded dark-navy lintel & vermilion piers exit portal, <= 1,200 tris)
 10. mtr-shopfront-bank.glb    (Legacy compatibility export preserved for pre-Wave-B2 resources.js, <= 1,800 tris)
 11. mtr-octopus-enquiry.glb   (Legacy compatibility wall-mounted Octopus Enquiry + AED cabinet, <= 1,400 tris)

Coordinate convention (Blender Z-up -> glTF/Three.js Y-up via export_yup=True):
  Blender +X -> Three.js +X (Width)
  Blender +Z -> Three.js +Y (Height)
  Blender -Y -> Three.js +Z (Front / Protruding outward)

Usage:
    blender --background --factory-startup --python scripts/blender/build_concourse_props.py -- public/models/mongkok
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
    "MTR_ShopBlade",
    "MTR_BOCGraphic",
    "MTR_HydrantPlate",
    "MTR_TotemFace",
    "MTR_ExitHeader",
    "MTR_ATMFascia",
    "MTR_OctopusFace",
}

TRI_BUDGETS = {
    "mtr-customer-service.glb": 2600,
    "mtr-shop-711.glb": 1800,
    "mtr-shop-maxims.glb": 1800,
    "mtr-shop-herbal.glb": 1800,
    "mtr-bank-hangseng.glb": 1800,
    "mtr-atm-boc.glb": 1800,
    "mtr-hydrant-curved.glb": 900,
    "mtr-info-totem.glb": 700,
    "mtr-exit-portal.glb": 1200,
    "mtr-shopfront-bank.glb": 1800,
    "mtr-octopus-enquiry.glb": 1400,
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", nargs="?", default="public/models/mongkok")
    parser.add_argument("--blend-out", default="")
    return parser.parse_args(argv)


# --------------------------------------------------------------------- Materials
# Principled BSDF materials calibrated to build_mongkok_assets.py & resources.js.
MAT_SPECS = {
    # name: (base_rgb, metallic, roughness, alpha, emit_rgb, emit_strength)
    "MTR_Steel": ((0.76, 0.78, 0.81), 0.88, 0.22, 1.0, None, 0.0),
    "MTR_SteelDark": ((0.18, 0.195, 0.22), 0.82, 0.28, 1.0, None, 0.0),
    "MTR_AnodizedBlack": ((0.055, 0.060, 0.068), 0.48, 0.34, 1.0, None, 0.0),
    "MTR_Granite": ((0.13, 0.14, 0.155), 0.10, 0.30, 1.0, None, 0.0),
    "MTR_FasciaWhite": ((0.93, 0.93, 0.91), 0.04, 0.20, 1.0, None, 0.0),
    "MTR_WhiteSilver": ((0.86, 0.87, 0.89), 0.46, 0.22, 1.0, None, 0.0),
    "MTR_ChampagneSilver": ((0.80, 0.795, 0.775), 0.58, 0.24, 1.0, None, 0.0),
    "MTR_Crimson": ((0.68, 0.045, 0.028), 0.04, 0.16, 1.0, None, 0.0),
    "MTR_NavyCrown": ((0.032, 0.095, 0.215), 0.16, 0.24, 1.0, None, 0.0),
    "MTR_WarmOak": ((0.68, 0.50, 0.31), 0.02, 0.34, 1.0, (0.30, 0.20, 0.11), 0.18),
    "MTR_DarkWood": ((0.28, 0.16, 0.095), 0.02, 0.36, 1.0, None, 0.0),
    "MTR_BakeryGold": ((0.88, 0.58, 0.20), 0.04, 0.30, 1.0, (0.50, 0.32, 0.09), 0.28),
    "MTR_CoveLight": ((1.0, 0.98, 0.92), 0.0, 0.16, 1.0, (1.0, 0.96, 0.88), 3.2),
    "MTR_InteriorGlow": ((1.0, 0.95, 0.84), 0.0, 0.18, 1.0, (1.0, 0.94, 0.80), 3.4),
    "MTR_CSCGlass": ((0.76, 0.88, 0.90), 0.06, 0.05, 0.22, None, 0.0),
    "MTR_BalustradeGlass": ((0.08, 0.13, 0.15), 0.06, 0.05, 0.24, None, 0.0),
    "MTR_GateScreen": ((0.70, 0.88, 1.0), 0.0, 0.16, 1.0, (0.62, 0.86, 1.0), 2.1),
    "MTR_EmeraldScreen": ((0.14, 0.82, 0.54), 0.0, 0.14, 1.0, (0.18, 0.94, 0.62), 2.6),
    "MTR_BlueLED": ((0.12, 0.54, 1.0), 0.0, 0.18, 1.0, (0.16, 0.66, 1.0), 2.6),
    "MTR_GreenLED": ((0.08, 0.88, 0.42), 0.0, 0.18, 1.0, (0.12, 0.96, 0.48), 2.8),
    "MTR_OctopusYellow": ((0.96, 0.76, 0.06), 0.0, 0.28, 1.0, (0.98, 0.78, 0.10), 0.18),
    "MTR_CSCYellow": ((0.96, 0.74, 0.02), 0.04, 0.22, 1.0, (0.96, 0.74, 0.02), 0.24),
    "MTR_AEDGreen": ((0.05, 0.52, 0.24), 0.06, 0.24, 1.0, None, 0.0),
    "MTR_CoolerGrey": ((0.64, 0.66, 0.68), 0.16, 0.34, 1.0, None, 0.0),
    "MTR_ShopInterior": ((0.96, 0.91, 0.82), 0.04, 0.36, 1.0, (1.0, 0.94, 0.84), 0.55),
    # Dedicated 0..1 UV-mapped signage / fascia slots bound in Wave B2 resources.js
    "MTR_CSCFascia": ((0.96, 0.75, 0.02), 0.04, 0.22, 1.0, (0.96, 0.76, 0.04), 0.42),
    "MTR_ShopFascia": ((0.84, 0.84, 0.82), 0.18, 0.24, 1.0, (0.92, 0.92, 0.88), 0.45),
    "MTR_ShopBlade": ((0.95, 0.94, 0.90), 0.04, 0.22, 1.0, (0.96, 0.95, 0.90), 0.75),
    "MTR_BOCGraphic": ((0.94, 0.94, 0.94), 0.04, 0.24, 1.0, (0.94, 0.94, 0.94), 0.16),
    "MTR_HydrantPlate": ((0.70, 0.72, 0.75), 0.84, 0.24, 1.0, None, 0.0),
    "MTR_TotemFace": ((0.94, 0.96, 0.98), 0.04, 0.22, 1.0, (0.92, 0.96, 1.0), 0.25),
    "MTR_ExitHeader": ((0.038, 0.11, 0.24), 0.08, 0.22, 1.0, (0.06, 0.18, 0.38), 0.55),
    "MTR_ATMFascia": ((0.06, 0.44, 0.26), 0.04, 0.24, 1.0, (0.12, 0.65, 0.42), 0.75),
    "MTR_OctopusFace": ((0.08, 0.54, 0.28), 0.04, 0.26, 1.0, (0.16, 0.62, 0.36), 0.35),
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


def add_beveled_box(bm, center, size, bevel=0.010, segments=1, rot=None):
    verts = add_box(bm, center, size, rot=rot)
    edges = list({e for v in verts for e in v.link_edges})
    bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=segments, affect="EDGES", clamp_overlap=True)
    return verts


def add_cylinder(bm, a, b, r1, r2=None, segs=10, cap=True):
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


def add_extrude_z(bm, poly_2d, z0, z1, cap_bot=True, cap_top=True, center_xy=(0.0, 0.0)):
    cx, cy = center_xy
    r0 = [(cx + u, cy + v, z0) for u, v in poly_2d]
    r1 = [(cx + u, cy + v, z1) for u, v in poly_2d]
    return add_loft(bm, [r0, r1], closed_u=True, cap_start=cap_bot, cap_end=cap_top)


def add_extrude_x(bm, profile_yz, x0, x1, cap_start=True, cap_end=True):
    """Extrude a 2D closed profile in (Y, Z) along the X axis from x0 to x1."""
    r0 = [(x0, y, z) for y, z in profile_yz]
    r1 = [(x1, y, z) for y, z in profile_yz]
    return add_loft(bm, [r0, r1], closed_u=True, cap_start=cap_start, cap_end=cap_end)


def add_hollow_ring_z(bm, outer_poly, inner_poly, z0, z1, cap_top=True, cap_bot=True):
    n = len(outer_poly)
    assert len(inner_poly) == n
    ob = [bm.verts.new((u, v, z0)) for u, v in outer_poly]
    ot = [bm.verts.new((u, v, z1)) for u, v in outer_poly]
    ib = [bm.verts.new((u, v, z0)) for u, v in inner_poly]
    it = [bm.verts.new((u, v, z1)) for u, v in inner_poly]
    for i in range(n):
        j = (i + 1) % n
        quads = [
            [ob[i], ob[j], ot[j], ot[i]],  # outer wall
            [ib[j], ib[i], it[i], it[j]],  # inner wall
        ]
        if cap_top:
            quads.append([ot[i], ot[j], it[j], it[i]])
        if cap_bot:
            quads.append([ib[i], ib[j], ob[j], ob[i]])
        for quad in quads:
            try:
                bm.faces.new(quad)
            except ValueError:
                pass


def add_curved_tube(bm, pts, radius, segs=8, cap_start=True, cap_end=True):
    n = len(pts)
    if n < 2:
        return
    vecs = [Vector(p) for p in pts]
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
        ring = []
        for s in range(segs):
            ang = (s / segs) * TAU
            offset = normal * (math.cos(ang) * radius) + binormal * (math.sin(ang) * radius)
            ring.append(vecs[i] + offset)
        ring_pts.append(ring)

    add_loft(bm, ring_pts, closed_u=True, cap_start=cap_start, cap_end=cap_end)


def ellipse_2d(w, d, segs=28):
    """CCW ellipse in XY plane starting at (-w/2, 0) moving through front (0, -d/2)."""
    a, b = w * 0.5, d * 0.5
    return [
        (a * math.cos(-math.pi + (i / segs) * TAU), b * math.sin(-math.pi + (i / segs) * TAU))
        for i in range(segs)
    ]


def superellipse_front_2d(w, d, p=2.6, segs=16):
    """CCW bow-front contour from (-w/2, 0) through (0, -d) to (+w/2, 0), closed flat along Y=0."""
    a, b = w * 0.5, d
    pts = []
    for k in range(segs + 1):
        t = math.pi + (k / segs) * math.pi
        ct = math.cos(t)
        st = math.sin(t)
        x = math.copysign(abs(ct) ** (2.0 / p), ct) * a
        y = -((abs(st)) ** (2.0 / p)) * b
        pts.append((x, y))
    return pts


def add_uv_quad(bm, v0, v1, v2, v3, uv_rect=(0.0, 0.0, 1.0, 1.0)):
    """Create a single UV-mapped quad with exact UV (u0,v0)-(u1,v1) and explicit outward winding."""
    uv_layer = bm.loops.layers.uv.verify()
    verts = [bm.verts.new(v) for v in (v0, v1, v2, v3)]
    face = bm.faces.new(verts)
    u0, v_min, u1, v_max = uv_rect
    uvs = [(u0, v_min), (u1, v_min), (u1, v_max), (u0, v_max)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    return face


def add_curved_uv_strip(bm, pts_2d, z0, z1, u0=0.0, u1=1.0, v0=0.0, v1=1.0):
    """Create an arc-length-parameterized vertical curved UV strip.

    pts_2d must be traversed CCW around the object interior (left-to-right when viewed from outside)
    so every quad has strictly outward normal (p[i+1]-p[i]) x (+Z) and left-to-right u0..u1.
    """
    uv_layer = bm.loops.layers.uv.verify()
    n = len(pts_2d)
    if n < 2:
        return []
    cum = [0.0]
    for i in range(n - 1):
        dx = pts_2d[i + 1][0] - pts_2d[i][0]
        dy = pts_2d[i + 1][1] - pts_2d[i][1]
        cum.append(cum[-1] + math.hypot(dx, dy))
    total = cum[-1] or 1.0

    vb = [bm.verts.new((x, y, z0)) for x, y in pts_2d]
    vt = [bm.verts.new((x, y, z1)) for x, y in pts_2d]
    faces = []
    for i in range(n - 1):
        ua = u0 + (cum[i] / total) * (u1 - u0)
        ub = u0 + (cum[i + 1] / total) * (u1 - u0)
        face = bm.faces.new([vb[i], vb[i + 1], vt[i + 1], vt[i]])
        for loop, uv in zip(face.loops, [(ua, v0), (ub, v0), (ub, v1), (ua, v1)]):
            loop[uv_layer].uv = uv
        faces.append(face)
    return faces


def add_uv_disc_x(bm, center, radius, facing_sign, segs=12):
    """Create a UV-mapped circular sign face perpendicular to X with normal (facing_sign, 0, 0).

    u increases viewer-left -> viewer-right; v increases bottom -> top on BOTH sides.
    """
    uv_layer = bm.loops.layers.uv.verify()
    cx, cy, cz = center
    e_u = Vector((0.0, 1.0 if facing_sign > 0 else -1.0, 0.0))
    e_v = Vector((0.0, 0.0, 1.0))
    c_vec = Vector((cx, cy, cz))

    verts = []
    uvs = []
    for k in range(segs):
        ang = (k / segs) * TAU
        du = math.cos(ang)
        dv = math.sin(ang)
        verts.append(bm.verts.new(c_vec + e_u * (du * radius) + e_v * (dv * radius)))
        uvs.append((0.5 + 0.5 * du, 0.5 + 0.5 * dv))
    face = bm.faces.new(verts)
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
        uv_mats = []
        for mat_name, bm in self.parts.items():
            if mat_name not in EXPLICIT_UV_MATS:
                bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            else:
                uv_mats.append(mat_name)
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
        return root, len(self.parts), tri_count, sorted(uv_mats)


# --------------------------------------------------------------------- Shared Shopfront Architecture Helpers
def add_downlight(bm_ring, bm_glow, x, y, z, r_outer=0.056, r_inner=0.042, segs=8):
    """Recessed circular ceiling downlight (lean 8-sided ring + glowing disc)."""
    add_cylinder(bm_ring, (x, y, z + 0.004), (x, y, z - 0.005), r_outer, segs=segs, cap=True)
    add_cylinder(bm_glow, (x, y, z - 0.002), (x, y, z - 0.008), r_inner, segs=segs, cap=True)


def add_shopfront_shell(
    ab,
    width,
    y_back=0.60,
    y_fascia=-0.30,
    overhang=0.45,
    n_lights=3,
    with_blade=True,
    mid_mullion_x=None,
    interior_mat="MTR_ShopInterior",
    floor_mat="MTR_CoolerGrey",
):
    """Build Mong Kok L1 unified recessed shopfront shell (ref_mok_shop_711.jpg, ref_mok_shop_maxims.jpg, c40, c48).

    Consistent origin:
      X: [-width/2, +width/2]
      Y: back wall at +y_back (+0.60 default, +1.10 for deep 7-11), front fascia at -0.30, bullnose canopy nose at -0.75
      Z: 0.00 .. 3.00 m
    """
    white_silver = ab.bm("MTR_WhiteSilver")
    champagne = ab.bm("MTR_ChampagneSilver")
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    yellow = ab.bm("MTR_OctopusYellow")
    cove = ab.bm("MTR_CoveLight")
    shop_int = ab.bm(interior_mat)
    floor_bm = ab.bm(floor_mat)
    fascia = ab.bm("MTR_ShopFascia")

    hw = width * 0.5
    y_nose = y_fascia - overhang  # -0.75

    # 1. Curved White-Silver Bullnose Metallic Overhead Canopy (Z = 2.64 .. 3.00, overhanging 0.45m forward)
    z_cb, z_ct = 2.64, 2.95
    r_nose = (z_ct - z_cb) * 0.5  # 0.155m semicircular bullnose nose
    y_arc_c = y_nose + r_nose     # -0.595
    z_arc_c = (z_cb + z_ct) * 0.5 # 2.795
    canopy_prof = [(-0.26, z_cb)]
    for k in range(7):
        ang = -math.pi * 0.5 - (k / 6.0) * math.pi  # hits exact -180 deg apex at Y = -0.750
        canopy_prof.append((y_arc_c + math.cos(ang) * r_nose, z_arc_c + math.sin(ang) * r_nose))
    canopy_prof.append((0.08, z_ct))
    canopy_prof.append((0.08, z_cb + 0.02))
    add_extrude_x(white_silver, canopy_prof, -hw, hw, cap_start=True, cap_end=True)

    # Recessed dark shadow-gap ceiling collar above bullnose (Z = 2.95 .. 3.00)
    add_box(black, (0.0, -0.26, 2.975), (width - 0.02, 0.70, 0.050))
    # Two thin dark metallic expansion-seam ribs wrapping the bullnose (ref_mok_shop_711.jpg)
    for rx in (-width * 0.22, width * 0.22):
        rib_prof = [(y - 0.002, z) for y, z in canopy_prof[1:8]]
        rib_inner = [(y + 0.008, z) for y, z in reversed(canopy_prof[1:8])]
        add_extrude_x(dark_steel, rib_prof + rib_inner, rx - 0.005, rx + 0.005, cap_start=True, cap_end=True)

    # Recessed circular warm-white downlights along underside of overhanging canopy soffit
    y_light = y_fascia - overhang * 0.48
    for i in range(n_lights):
        lx = -hw * 0.72 + (i / max(1, n_lights - 1)) * (width * 0.72) if n_lights > 1 else 0.0
        add_downlight(dark_steel, cove, lx, y_light, z_cb, r_outer=0.058, r_inner=0.044, segs=8)

    # 2. Brushed Champagne-Silver Fascia Beam (Z = 2.22 .. 2.62, front face at Y = -0.30) + Roller Shutter Pocket
    add_box(champagne, (0.0, y_fascia + 0.14, 2.42), (width - 0.14, 0.28, 0.40))
    add_box(black, (0.0, y_fascia + 0.08, 2.63), (width - 0.14, 0.16, 0.020))  # crisp shadow reveal under canopy
    add_box(dark_steel, (0.0, y_fascia + 0.12, 2.205), (width - 0.14, 0.22, 0.030))  # shutter slot soffit
    # Clean 0..1 UV-mapped MTR_ShopFascia front quad (3mm proud of fascia plane at Y = -0.303)
    fx0, fx1 = -(hw - 0.15), (hw - 0.15)
    add_uv_quad(
        fascia,
        (fx0, y_fascia - 0.003, 2.235),
        (fx1, y_fascia - 0.003, 2.235),
        (fx1, y_fascia - 0.003, 2.605),
        (fx0, y_fascia - 0.003, 2.605),
    )

    # 3. Rounded White-Silver Vertical Structural Mullions (flanking left & right edges, plus optional divider)
    mullion_xs = [-hw + 0.08, hw - 0.08]
    if mid_mullion_x is not None:
        mullion_xs.append(mid_mullion_x)
    m_poly = []
    # Smooth D-section facing -Y: 6-point rounded front + flat back
    for k in range(6):
        ang = math.pi + (k / 5.0) * math.pi
        m_poly.append((math.cos(ang) * 0.078, math.sin(ang) * 0.118 - 0.015))
    m_poly.extend([(0.078, 0.095), (-0.078, 0.095)])
    for mx in mullion_xs:
        add_extrude_z(black, m_poly, 0.00, 0.12, cap_bot=True, cap_top=False, center_xy=(mx, y_fascia + 0.01))
        add_extrude_z(white_silver, m_poly, 0.12, 2.64, cap_bot=False, cap_top=True, center_xy=(mx, y_fascia + 0.01))
        # Crisp mid-height horizontal collar groove (flush within +-hw)
        add_box(dark_steel, (mx, y_fascia - 0.04, 1.05), (0.158, 0.148, 0.010))

    # 4. Dark Slate Threshold Floor Band + Thin Bright Yellow Safety Line (ref_mok_shop_711.jpg & maxims)
    add_box(granite, (0.0, y_fascia - 0.14, 0.006), (width, 0.34, 0.012))
    add_box(yellow, (0.0, y_fascia - 0.275, 0.013), (width - 0.16, 0.032, 0.004))

    # 5. Recessed Architectural Interior Enclosure (floor, back wall exact at +y_back, side cheeks, interior soffit)
    int_d = y_back - y_fascia
    int_ym = (y_back + y_fascia) * 0.5
    add_box(floor_bm, (0.0, int_ym, 0.006), (width - 0.08, int_d, 0.012))
    add_box(shop_int, (0.0, y_back - 0.025, 1.50), (width, 0.050, 3.00))       # full-height back wall flush at Y = +y_back
    add_box(shop_int, (-hw + 0.025, int_ym, 1.50), (0.050, int_d, 3.00))      # left cheek wall
    add_box(shop_int, (hw - 0.025, int_ym, 1.50), (0.050, int_d, 3.00))       # right cheek wall
    add_box(shop_int, (0.0, int_ym, 2.25), (width - 0.08, int_d, 0.04))       # interior ceiling soffit
    # Roof top cap sealing recess at Z = 2.98
    add_box(black, (0.0, int_ym, 2.98), (width, int_d, 0.04))

    # 6. Projecting Circular Blade Sign (MTR_ShopBlade, hanging perpendicular under canopy overhang!)
    if with_blade:
        blade = ab.bm("MTR_ShopBlade")
        bx = hw - 0.16
        by = y_fascia - overhang * 0.50  # -0.525
        bz = 2.41
        br = 0.165
        # Twin slim stainless hanger stems
        add_cylinder(steel, (bx, by - 0.05, bz + br - 0.01), (bx, by - 0.05, z_cb + 0.01), 0.010, segs=6)
        add_cylinder(steel, (bx, by + 0.05, bz + br - 0.01), (bx, by + 0.05, z_cb + 0.01), 0.010, segs=6)
        # Circular brushed-stainless rim drum along X axis
        add_cylinder(steel, (bx - 0.028, by, bz), (bx + 0.028, by, bz), br + 0.012, segs=12, cap=True)
        # Clean 0..1 UV-mapped circular faces on BOTH +X and -X sides!
        add_uv_disc_x(blade, (bx + 0.031, by, bz), br, +1, segs=12)
        add_uv_disc_x(blade, (bx - 0.031, by, bz), br, -1, segs=12)


# --------------------------------------------------------------------- 1. Customer Service Centre (客務中心)
# Authentic Mong Kok circular/elliptical curved glass-and-steel CSC (c45, c46, extra_02m28.0s_csc.png)
# Footprint: 3.80m W x 2.30m D body, 4.10m W x 2.60m D overhanging drum soffit, 3.00m H to ceiling.
def build_customer_service():
    ab = AssetBuilder("MTR_Customer_Service", smooth_angle_deg=42.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    white = ab.bm("MTR_FasciaWhite")
    white_silver = ab.bm("MTR_WhiteSilver")
    csc_glass = ab.bm("MTR_CSCGlass")
    csc_yellow = ab.bm("MTR_CSCYellow")
    fascia = ab.bm("MTR_CSCFascia")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    oak = ab.bm("MTR_WarmOak")
    screen = ab.bm("MTR_GateScreen")
    yellow = ab.bm("MTR_OctopusYellow")

    N = 28  # 12.8 deg/seg: silky smooth elliptical silhouette under 2,600 tris!

    # 1. Curved Dark-Slate Kickplate Plinth (Z = 0.00 .. 0.12, 3.64m x 2.14m)
    add_extrude_z(granite, ellipse_2d(3.64, 2.14, N), 0.00, 0.12, cap_bot=True, cap_top=False)

    # 2. Brushed-Stainless & Glossy White-Enamel Curved Counter Drum (Z = 0.12 .. 1.05, 3.80m x 2.30m)
    add_extrude_z(steel, ellipse_2d(3.80, 2.30, N), 0.12, 0.86, cap_bot=True, cap_top=False)
    add_extrude_z(dark_steel, ellipse_2d(3.81, 2.31, N), 0.86, 0.89, cap_bot=False, cap_top=False)
    add_extrude_z(white, ellipse_2d(3.80, 2.30, N), 0.89, 1.01, cap_bot=False, cap_top=False)
    # Overhanging brushed-stainless curved counter top ledge (Z = 1.01 .. 1.05, 3.86m x 2.36m)
    add_extrude_z(steel, ellipse_2d(3.86, 2.36, N), 1.01, 1.05, cap_bot=True, cap_top=True)

    # 2 Recessed Curved Service Desk Counters (front -Y and rear +Y) w/ scoop trays & angled Octopus pads
    for sy in (-1, 1):
        # Dark granite passenger writing counter inset
        add_beveled_box(granite, (0.0, sy * 1.06, 1.056), (1.42, 0.24, 0.014), bevel=0.004, segments=1)
        # Recessed brushed-stainless transaction tray dish & dark scoop well
        add_box(steel, (0.0, sy * 1.04, 1.066), (0.38, 0.20, 0.010))
        add_box(black, (0.0, sy * 1.04, 1.071), (0.30, 0.14, 0.005))
        # Angled Octopus tap reader pad beside service desk
        rot_pad = Matrix.Rotation(math.radians(-16 * sy), 3, "X")
        add_box(black, (0.42 * sy, sy * 1.07, 1.078), (0.12, 0.12, 0.024), rot=rot_pad)
        add_box(yellow, (0.42 * sy, sy * 1.072, 1.091), (0.095, 0.095, 0.008), rot=rot_pad)

    # 3. Curved Clear Safety Glass Upper Enclosure (Z = 1.05 .. 2.18, material MTR_CSCGlass)
    # Bottom & top brushed-stainless curved glazing U-channels
    add_hollow_ring_z(steel, ellipse_2d(3.70, 2.20, N), ellipse_2d(3.62, 2.12, N), 1.05, 1.09, cap_top=True, cap_bot=False)
    add_hollow_ring_z(steel, ellipse_2d(3.70, 2.20, N), ellipse_2d(3.62, 2.12, N), 2.14, 2.18, cap_top=False, cap_bot=True)
    # Curved safety glass shell (double-sided thin hollow shell, no hidden caps)
    add_hollow_ring_z(
        csc_glass,
        ellipse_2d(3.666, 2.166, N),
        ellipse_2d(3.654, 2.154, N),
        1.09,
        2.14,
        cap_top=False,
        cap_bot=False,
    )

    # 8 Sleek Vertical Stainless Mullions evenly placed around the ellipse perimeter
    for k in range(8):
        ang = (k + 0.5) / 8.0 * TAU
        mx = 1.83 * math.cos(ang)
        my = 1.08 * math.sin(ang)
        rot_m = Matrix.Rotation(ang, 3, "Z")
        add_box(steel, (mx, my, 1.615), (0.036, 0.036, 1.07), rot=rot_m)

    # Circular Machined Voice Speaker Grilles on Front (-Y) and Rear (+Y) Curved Glass (MTR_SteelDark)
    for sy in (-1, 1):
        gz = 1.54
        gy = sy * 1.082
        add_cylinder(steel, (0.0, gy - sy * 0.014, gz), (0.0, gy + sy * 0.016, gz), 0.088, segs=12, cap=True)
        add_cylinder(dark_steel, (0.0, gy - sy * 0.018, gz), (0.0, gy + sy * 0.020, gz), 0.068, segs=12, cap=True)
        add_cylinder(steel, (0.0, gy + sy * 0.018, gz), (0.0, gy + sy * 0.024, gz), 0.028, segs=10, cap=True)

    # Interior Visible Staff Desk, Dual Monitors & Warm Interior Ceiling Diffuser
    add_extrude_z(oak, ellipse_2d(3.10, 1.60, 20), 0.78, 0.82, cap_bot=False, cap_top=True)
    # Central interior console/equipment pillar
    add_box(white, (0.0, 0.0, 1.48), (0.62, 0.32, 1.32))
    add_box(dark_steel, (0.0, 0.0, 1.18), (0.64, 0.34, 0.04))
    # Two interior desk POS monitor silhouettes facing staff/windows
    rot_mon = Matrix.Rotation(math.radians(-12), 3, "X")
    for sx, sy in ((-0.62, -0.58), (0.62, 0.58)):
        add_cylinder(dark_steel, (sx, sy, 0.82), (sx, sy, 1.04), 0.016, segs=8)
        add_box(black, (sx, sy, 1.12), (0.44, 0.036, 0.28), rot=rot_mon)
        add_box(screen, (sx, sy - 0.020 * (1 if sy < 0 else -1), 1.12), (0.40, 0.008, 0.24), rot=rot_mon)
    # Warm glowing interior ceiling panel
    add_extrude_z(glow, ellipse_2d(3.26, 1.76, 20), 2.13, 2.15, cap_bot=True, cap_top=False)

    # 4. Dark Recessed Shadow Trim Collar directly below yellow band (c45, extra_02m28.0s_csc.png)
    add_extrude_z(black, ellipse_2d(3.70, 2.20, N), 2.14, 2.17, cap_bot=True, cap_top=False)

    # 5. Signature BRIGHT YELLOW Curved Wrap-Around Header Fascia Band (Z = 2.16 .. 2.52, MTR_CSCFascia)
    # Recessed inner yellow backing drum (safely 30mm inside outer fascia chord so zero facet/chord poke-through!)
    add_extrude_z(csc_yellow, ellipse_2d(3.68, 2.18, N), 2.16, 2.52, cap_bot=False, cap_top=False)
    # 2 Continuous 0..1 U-mapped curved fascia strips wrapping the Front (-pi..0) & Rear (0..+pi) halves seamlessly!
    # Matches concourse-fascia.svg ROW 0A (2048x256 w/ 3x '旺角 Mong Kok' + bottom navy service icon strip!)
    a_f, b_f = 1.885, 1.135
    half_segs = N // 2
    front_pts = [
        (a_f * math.cos(-math.pi + (k / half_segs) * math.pi), b_f * math.sin(-math.pi + (k / half_segs) * math.pi))
        for k in range(half_segs + 1)
    ]
    rear_pts = [
        (a_f * math.cos((k / half_segs) * math.pi), b_f * math.sin((k / half_segs) * math.pi))
        for k in range(half_segs + 1)
    ]
    add_curved_uv_strip(fascia, front_pts, 2.165, 2.518, u0=0.0, u1=1.0, v0=0.0, v1=1.0)
    add_curved_uv_strip(fascia, rear_pts, 2.165, 2.518, u0=0.0, u1=1.0, v0=0.0, v1=1.0)

    # 6. Overhanging Curved White-Silver Cylindrical Drum Soffit (Z = 2.52 .. 3.00, 4.10m x 2.60m)
    # Recessed black shadow reveal above yellow fascia
    add_extrude_z(black, ellipse_2d(3.74, 2.24, N), 2.52, 2.55, cap_bot=False, cap_top=False)
    # Smoothly profiled overhanging white-silver soffit drum (chamfered bullnose lower lip up to 2.94m, collar to 3.00m)
    r_soff_0 = [(x, y, 2.55) for x, y in ellipse_2d(3.98, 2.48, N)]
    r_soff_1 = [(x, y, 2.61) for x, y in ellipse_2d(4.10, 2.60, N)]
    r_soff_2 = [(x, y, 2.94) for x, y in ellipse_2d(4.10, 2.60, N)]
    r_soff_3 = [(x, y, 2.95) for x, y in ellipse_2d(3.96, 2.46, N)]
    r_soff_4 = [(x, y, 3.00) for x, y in ellipse_2d(3.96, 2.46, N)]
    add_loft(ab.bm("MTR_WhiteSilver"), [r_soff_0, r_soff_1, r_soff_2, r_soff_3, r_soff_4], closed_u=True, cap_start=True, cap_end=True)

    # 6 Recessed Circular Warm-White Downlights on underside of overhanging drum soffit (Z = 2.55)
    for k in range(6):
        ang = -math.pi * 0.5 + (k / 6.0) * TAU  # Front-center, front-right, rear-right, rear-center, rear-left, front-left
        lx = 1.94 * math.cos(ang)
        ly = 1.19 * math.sin(ang)
        add_downlight(dark_steel, cove, lx, ly, 2.55, r_outer=0.052, r_inner=0.038, segs=8)

    return ab


# --------------------------------------------------------------------- 2. 7-Eleven Convenience Store (4.80m W)
# Deep open-front Mong Kok 7-Eleven (ref_mok_shop_711.jpg): 1.40m recessed depth (Y = -0.30 .. +1.10)
def build_shop_711():
    ab = AssetBuilder("MTR_Shop_711", smooth_angle_deg=38.0)
    add_shopfront_shell(
        ab,
        width=4.80,
        y_back=1.10,
        y_fascia=-0.30,
        overhang=0.45,
        n_lights=4,
        with_blade=True,
        mid_mullion_x=-0.92,
        interior_mat="MTR_FasciaWhite",
        floor_mat="MTR_CoolerGrey",
    )
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    white = ab.bm("MTR_FasciaWhite")
    glass = ab.bm("MTR_BalustradeGlass")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    screen = ab.bm("MTR_GateScreen")
    crimson = ab.bm("MTR_Crimson")
    yellow = ab.bm("MTR_OctopusYellow")
    green = ab.bm("MTR_AEDGreen")
    bakery = ab.bm("MTR_BakeryGold")
    blue_led = ab.bm("MTR_BlueLED")
    cooler = ab.bm("MTR_CoolerGrey")

    # Bright white interior overhead fluorescent strips
    for ly in (0.12, 0.68):
        add_box(cove, (0.0, ly, 2.222), (4.44, 0.14, 0.016))

    # 1. Illuminated Rear Beverage Chiller Cabinets (left + center rear wall, Y = 0.76..1.06, X = -2.26..+0.68)
    add_box(white, (-0.79, 1.02, 1.06), (2.94, 0.08, 2.10))     # rear cabinet housing
    add_box(glow, (-0.79, 0.96, 1.24), (2.78, 0.016, 1.54))     # glowing chilled cabinet back liner (behind drinks!)
    add_box(cooler, (-0.79, 0.90, 0.26), (2.82, 0.26, 0.48))    # bottom chiller compressor plinth
    add_box(white, (-0.79, 0.90, 2.08), (2.86, 0.28, 0.12))     # top chiller cornice cap
    # 3 shelves of bright colorful drink packs inside rear chillers (Y = 0.86, in front of glow liner!)
    drink_mats = [crimson, green, yellow, blue_led, white]
    for si, sz in enumerate((0.68, 1.06, 1.44)):
        add_box(steel, (-0.79, 0.87, sz - 0.02), (2.78, 0.16, 0.016))
        for di in range(4):
            dx = -1.82 + di * 0.68
            add_box(drink_mats[(di + si) % len(drink_mats)], (dx, 0.86, sz + 0.11), (0.54, 0.11, 0.22))
    # Clear chiller glass front doors + 4 vertical stainless frames
    add_box(glass, (-0.79, 0.77, 1.24), (2.80, 0.012, 1.54))
    for fx in (-2.18, -1.25, -0.33, 0.60):
        add_box(steel, (fx, 0.765, 1.24), (0.032, 0.024, 1.56))

    # 2. Front Open Snack Gondola Shelves (Left bay X = -2.20..-1.06 & Center-Left bay X = -0.76..+0.44, ref_mok_shop_711.jpg!)
    snack_mats = [crimson, yellow, green, bakery, white, blue_led]
    for gx, gw in ((-1.64, 1.10), (-0.16, 1.18)):
        # Gondola dark backplate & base plinth
        add_box(dark_steel, (gx, 0.14, 0.84), (gw, 0.04, 1.64))
        add_box(black, (gx, 0.02, 0.10), (gw, 0.28, 0.18))
        # 3 taller loaded snack shelves + top cup-noodle crown row
        for ti, tz in enumerate((0.32, 0.78, 1.24)):
            add_box(dark_steel, (gx, 0.01, tz), (gw, 0.26, 0.018))
            add_box(glow, (gx, -0.10, tz - 0.012), (gw - 0.06, 0.018, 0.008))
            for bi in range(3):
                bx = gx - gw * 0.32 + bi * (gw * 0.32)
                add_box(snack_mats[(bi + ti * 2) % len(snack_mats)], (bx, 0.02, tz + 0.14), (gw * 0.27, 0.17, 0.25))

    # 3. Right-Side Cashier Counter, Hot-Food Case & POS Registers (X = +0.84..+2.24)
    # Main cashier counter desk (Y = 0.08..0.52, Z = 0.02..0.94)
    add_box(white, (1.54, 0.30, 0.47), (1.40, 0.44, 0.90))
    add_box(dark_steel, (1.54, 0.30, 0.94), (1.44, 0.48, 0.036))
    # Rear cashier wall cigarette/coffee shelf cabinet (Y = 0.88..1.05)
    add_box(cooler, (1.54, 0.96, 1.06), (1.38, 0.18, 2.08))
    add_box(glow, (1.54, 0.86, 1.56), (1.26, 0.02, 0.72))
    add_box(crimson, (1.54, 0.85, 1.98), (1.26, 0.02, 0.12))  # 7-Eleven red/green stripe accent inside rear wall
    add_box(green, (1.54, 0.85, 1.88), (1.26, 0.02, 0.08))
    # Dual POS register monitors + hot snack steamer showcase on counter
    rot_pos = Matrix.Rotation(math.radians(15), 3, "X")
    for px in (1.18, 1.66):
        add_box(dark_steel, (px, 0.26, 1.00), (0.14, 0.14, 0.08))
        add_box(black, (px, 0.26, 1.15), (0.28, 0.036, 0.22), rot=rot_pos)
        add_box(screen, (px, 0.240, 1.15), (0.24, 0.008, 0.18), rot=rot_pos)
    # Illuminated warm hot-snack case on far right of counter
    add_box(bakery, (2.04, 0.28, 1.08), (0.30, 0.26, 0.24))
    add_box(glass, (2.04, 0.145, 1.10), (0.32, 0.012, 0.28))

    return ab


# --------------------------------------------------------------------- 3. Maxim's Cakes Bakery (4.40m W)
# Warm-lit HK bakery (ref_mok_shop_maxims.jpg): curved glass cake showcase, cashier counter, warm wood bread racks
def build_shop_maxims():
    ab = AssetBuilder("MTR_Shop_Maxims", smooth_angle_deg=38.0)
    add_shopfront_shell(
        ab,
        width=4.40,
        y_back=0.60,
        y_fascia=-0.30,
        overhang=0.45,
        n_lights=3,
        with_blade=True,
        interior_mat="MTR_ShopInterior",
        floor_mat="MTR_Granite",
    )
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    white = ab.bm("MTR_FasciaWhite")
    oak = ab.bm("MTR_WarmOak")
    dark_wood = ab.bm("MTR_DarkWood")
    bakery = ab.bm("MTR_BakeryGold")
    glass = ab.bm("MTR_BalustradeGlass")
    glow = ab.bm("MTR_InteriorGlow")
    screen = ab.bm("MTR_GateScreen")
    crimson = ab.bm("MTR_Crimson")
    green = ab.bm("MTR_AEDGreen")

    # Warm overhead interior ceiling light strip + warm-oak rear accent wall (right half, ref_mok_shop_maxims.jpg)
    add_box(glow, (0.0, 0.14, 2.222), (4.06, 0.18, 0.016))
    add_box(oak, (1.02, 0.555, 1.12), (2.10, 0.036, 2.18))
    add_box(dark_wood, (-0.18, 0.545, 1.48), (0.82, 0.036, 0.72))  # rear Maxim's display backdrop

    # 1. Left: Curved-Glass Chilled Cake Display Showcase (X = -2.02..-0.66, Y = -0.22..+0.26, ref_mok_shop_maxims.jpg!)
    # Cream-white base plinth + rich brown recessed front panel
    add_beveled_box(white, (-1.34, 0.02, 0.26), (1.36, 0.46, 0.48), bevel=0.006, segments=1)
    add_box(dark_wood, (-1.34, -0.212, 0.25), (1.20, 0.014, 0.28))
    # Rear chilled stainless wall & bright showcase glow bar
    add_box(steel, (-1.34, 0.24, 0.88), (1.36, 0.036, 0.80))
    add_box(glow, (-1.34, 0.04, 1.255), (1.28, 0.10, 0.020))
    # 3 display shelves stocked with colorful cakes, Swiss rolls & golden tarts (MTR_BakeryGold!)
    cake_mats = [bakery, white, bakery, green, crimson, bakery]
    for si, (sz, sy_f) in enumerate(((0.52, -0.18), (0.76, -0.14), (1.00, -0.08))):
        add_box(glass, (-1.34, (sy_f + 0.22) * 0.5, sz), (1.30, 0.22 - sy_f, 0.010))
        add_box(steel, (-1.34, sy_f, sz), (1.30, 0.012, 0.012))
        for ci in range(5):
            cx = -1.84 + ci * 0.25
            add_box(cake_mats[(ci + si) % len(cake_mats)], (cx, (sy_f + 0.18) * 0.5, sz + 0.065), (0.18, 0.18, 0.11))
    # Curved glass front glazing profile (4-segment smooth arc from lower lip to top rail!)
    curve_yz = [(-0.22, 0.50), (-0.21, 0.72), (-0.17, 0.96), (-0.09, 1.18), (0.04, 1.28)]
    curve_in = [(y + 0.012, z - 0.008) for y, z in reversed(curve_yz)]
    add_extrude_x(glass, curve_yz + curve_in, -2.01, -0.67, cap_start=True, cap_end=True)
    # Brushed-stainless top & side frame bars on cake vitrine
    add_box(steel, (-1.34, 0.14, 1.28), (1.36, 0.22, 0.024))
    for sx in (-2.01, -0.67):
        add_box(steel, (sx, 0.02, 0.88), (0.022, 0.44, 0.78))

    # 2. Center: White & Rich-Brown Molded Cashier Counter (X = -0.64..+0.58, Y = -0.22..+0.26)
    add_beveled_box(white, (-0.03, 0.02, 0.50), (1.22, 0.46, 0.96), bevel=0.006, segments=1)
    add_box(dark_wood, (-0.03, -0.212, 0.30), (1.02, 0.014, 0.26))
    add_box(dark_wood, (-0.03, -0.212, 0.70), (1.02, 0.014, 0.26))
    add_box(white, (-0.03, -0.216, 0.50), (1.24, 0.020, 0.044))  # crisp horizontal waist molding
    # Warm marble/gold counter top slab
    add_beveled_box(bakery, (-0.03, 0.01, 1.00), (1.26, 0.50, 0.044), bevel=0.005, segments=1)
    # Glowing POS register & boxed pastry display on counter
    rot_pos = Matrix.Rotation(math.radians(14), 3, "X")
    add_box(black, (-0.28, 0.02, 1.16), (0.28, 0.036, 0.20), rot=rot_pos)
    add_box(screen, (-0.28, 0.00, 1.16), (0.24, 0.008, 0.16), rot=rot_pos)
    add_box(white, (0.30, -0.02, 1.10), (0.28, 0.22, 0.15))

    # 3. Right: Warm-Wood Illuminated Bread Display Shelves (X = +0.86..+2.02, Y = -0.14..+0.52)
    add_box(white, (1.44, 0.48, 0.96), (1.16, 0.06, 1.88))  # white bread rack frame
    for sx in (0.88, 2.00):
        add_box(oak, (sx, 0.18, 0.96), (0.044, 0.62, 1.88))
    # 4 tiered illuminated bread shelves packed with golden loaves & buns
    for ti, tz in enumerate((0.36, 0.74, 1.12, 1.50)):
        add_box(oak, (1.44, 0.18, tz), (1.12, 0.54, 0.024))
        add_box(glow, (1.44, 0.02, tz - 0.018), (1.06, 0.03, 0.012))
        for bi in range(4):
            bx = 1.04 + bi * 0.265
            add_box(bakery if (bi + ti) % 3 != 0 else white, (bx, 0.16, tz + 0.09), (0.20, 0.30, 0.14))

    return ab


# --------------------------------------------------------------------- 4. Versatile HK MTR Retail / Herbal Bay (4.20m W)
# Used for 鴻福堂 / 北京同仁堂 / POP POP RANGERS via MTR_ShopFascia & MTR_ShopBlade material swap (c40, c48, c49)
def build_shop_herbal():
    ab = AssetBuilder("MTR_Shop_Herbal", smooth_angle_deg=38.0)
    add_shopfront_shell(
        ab,
        width=4.20,
        y_back=0.60,
        y_fascia=-0.30,
        overhang=0.45,
        n_lights=3,
        with_blade=True,
        interior_mat="MTR_ShopInterior",
        floor_mat="MTR_CoolerGrey",
    )
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    white = ab.bm("MTR_FasciaWhite")
    granite = ab.bm("MTR_Granite")
    oak = ab.bm("MTR_WarmOak")
    bakery = ab.bm("MTR_BakeryGold")
    glass = ab.bm("MTR_BalustradeGlass")
    glow = ab.bm("MTR_InteriorGlow")
    cove = ab.bm("MTR_CoveLight")
    screen = ab.bm("MTR_GateScreen")
    crimson = ab.bm("MTR_Crimson")
    green = ab.bm("MTR_AEDGreen")
    yellow = ab.bm("MTR_OctopusYellow")

    # Bright luminous interior soffit panel
    add_box(cove, (0.0, 0.12, 2.222), (3.86, 0.22, 0.016))

    # 1. Left: Chilled Beverage / Tonic Display Cooler Alcove (X = -1.96..-1.04, Y = 0.12..0.56, matching c40-c41!)
    add_box(white, (-1.50, 0.52, 1.08), (0.90, 0.08, 2.12))     # rear cooler housing
    add_box(glow, (-1.50, 0.46, 1.32), (0.78, 0.016, 1.48))     # glowing back liner (behind drinks!)
    add_box(dark_steel, (-1.50, 0.34, 0.26), (0.86, 0.42, 0.48))  # bottom compressor plinth
    add_box(white, (-1.50, 0.34, 2.09), (0.90, 0.44, 0.10))     # top header cap
    for sx in (-1.93, -1.07):
        add_box(white, (sx, 0.34, 1.08), (0.04, 0.44, 2.12))    # left/right cooler cheeks
    for si, sz in enumerate((0.68, 1.04, 1.40, 1.76)):
        add_box(steel, (-1.50, 0.30, sz), (0.78, 0.24, 0.014))
        for bi in range(4):
            bx = -1.78 + bi * 0.185
            mat = green if (bi + si) % 2 == 0 else bakery
            add_box(mat, (bx, 0.28, sz + 0.095), (0.12, 0.12, 0.17))
    add_box(glass, (-1.50, 0.13, 1.32), (0.82, 0.012, 1.52))

    # 2. Center & Right: Illuminated Rear Product Shelving Wall (X = -0.96..+1.44, Y = 0.34..0.57)
    add_box(oak, (0.24, 0.46, 1.08), (2.38, 0.22, 2.12))
    add_box(white, (0.24, 0.36, 0.36), (2.34, 0.04, 0.68))  # lower storage cabinet doors
    # Vertical oak shelf dividers
    for sx in (-0.94, -0.16, 0.62, 1.42):
        add_box(oak, (sx, 0.40, 1.42), (0.04, 0.24, 1.42))
    # 4 brightly illuminated display shelves with wellness tins, herbal boxes & jars
    prod_mats = [bakery, crimson, white, green, yellow, bakery]
    for si, sz in enumerate((0.86, 1.18, 1.50, 1.82)):
        add_box(oak, (0.24, 0.41, sz), (2.34, 0.20, 0.020))
        add_box(glow, (0.24, 0.34, sz - 0.016), (2.26, 0.024, 0.010))
        for pi in range(7):
            px = -0.78 + pi * 0.34
            add_box(prod_mats[(pi + si) % len(prod_mats)], (px, 0.40, sz + 0.105), (0.22, 0.12, 0.19))

    # 3. Far-Right Vertical Warm Feature Display Panel (X = +1.52..+1.98, matching c48 golden side board!)
    add_box(bakery, (1.75, 0.18, 1.12), (0.44, 0.44, 2.14))
    add_box(oak, (1.75, -0.044, 1.12), (0.40, 0.012, 1.92))
    add_box(glow, (1.75, -0.052, 1.88), (0.34, 0.010, 0.28))

    # 4. Front Marble & Warm-Wood Service Counter (X = -0.92..+1.40, Y = -0.20..+0.12, Z = 0.02..0.98)
    add_box(granite, (0.24, -0.04, 0.06), (2.28, 0.30, 0.10))
    add_beveled_box(oak, (0.24, -0.04, 0.52), (2.30, 0.32, 0.84), bevel=0.006, segments=1)
    add_box(white, (0.24, -0.202, 0.52), (2.10, 0.012, 0.64))  # crisp front marble/cream panel inlay
    add_beveled_box(white, (0.24, -0.04, 0.96), (2.36, 0.38, 0.044), bevel=0.005, segments=1)  # marble counter top
    # Small countertop glass showcase on left + POS touchscreen on right
    add_box(glass, (-0.48, -0.06, 1.14), (0.64, 0.24, 0.32))
    add_box(bakery, (-0.48, -0.06, 1.04), (0.52, 0.16, 0.09))
    rot_pos = Matrix.Rotation(math.radians(15), 3, "X")
    add_box(black, (0.96, -0.02, 1.12), (0.28, 0.036, 0.20), rot=rot_pos)
    add_box(screen, (0.96, -0.04, 1.12), (0.24, 0.008, 0.16), rot=rot_pos)

    return ab


# --------------------------------------------------------------------- 5. Hang Seng Bank 4-Bay ATM Centre (5.20m W)
# Authentic Argyle East 4-bay emerald-green ATM centre (ref_mok_gates.jpg)
def build_bank_hangseng():
    ab = AssetBuilder("MTR_Bank_HangSeng", smooth_angle_deg=38.0)
    add_shopfront_shell(
        ab,
        width=5.20,
        y_back=0.60,
        y_fascia=-0.30,
        overhang=0.45,
        n_lights=4,
        with_blade=False,
        interior_mat="MTR_Steel",
        floor_mat="MTR_Granite",
    )
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    aed_green = ab.bm("MTR_AEDGreen")
    emerald = ab.bm("MTR_EmeraldScreen")
    green_led = ab.bm("MTR_GreenLED")
    screen = ab.bm("MTR_GateScreen")
    cove = ab.bm("MTR_CoveLight")

    # Overhead continuous linear cove strip illuminating the 4 recessed ATM bays
    add_box(cove, (0.0, -0.06, 2.222), (4.84, 0.10, 0.016))

    # 5 Vertical Brushed-Stainless Privacy Fins dividing the 4 ATM alcoves (bay pitch = 1.20m)
    for fx in (-2.40, -1.20, 0.00, 1.20, 2.40):
        add_box(steel, (fx, 0.14, 1.12), (0.044, 0.84, 2.20))
        add_box(dark_steel, (fx, -0.282, 1.12), (0.016, 0.008, 2.16))

    # 4 Deeply Recessed Glowing Emerald-Green ATM Alcoves (centers at X = -1.80, -0.60, +0.60, +1.80)
    rot_scr = Matrix.Rotation(math.radians(-12), 3, "X")
    rot_pad = Matrix.Rotation(math.radians(-24), 3, "X")
    for idx, bx in enumerate((-1.80, -0.60, 0.60, 1.80)):
        # Bright glowing emerald-green top header lightbox inside each alcove (ref_mok_gates.jpg!)
        add_box(aed_green, (bx, 0.46, 1.94), (1.12, 0.10, 0.46))
        add_box(emerald, (bx, 0.405, 1.94), (1.02, 0.014, 0.36))
        add_box(green_led, (bx, 0.398, 2.14), (1.04, 0.012, 0.022))

        # Recessed brushed-stainless ATM chassis & lower service panel (Z = 0.02..1.70)
        add_box(steel, (bx, 0.42, 0.86), (1.10, 0.30, 1.68))
        add_box(dark_steel, (bx, 0.266, 0.38), (0.82, 0.010, 0.48))

        # Recessed dark screen surround, top privacy visor & glowing CRT/LCD ATM screen (Z = 1.26..1.58)
        add_box(black, (bx, 0.255, 1.43), (0.56, 0.04, 0.36))
        add_box(black, (bx, 0.19, 1.62), (0.56, 0.15, 0.028))  # top glare visor
        add_box(black, (bx, 0.225, 1.43), (0.48, 0.032, 0.30), rot=rot_scr)
        scr_mat = emerald if idx % 2 == 0 else screen
        add_box(scr_mat, (bx, 0.204, 1.43), (0.40, 0.008, 0.24), rot=rot_scr)

        # Illuminated green card reader slot (right) & receipt slot (left) at Z = 1.15
        add_box(black, (bx + 0.18, 0.24, 1.15), (0.12, 0.06, 0.052))
        add_box(green_led, (bx + 0.18, 0.208, 1.15), (0.08, 0.008, 0.012))
        add_box(dark_steel, (bx - 0.18, 0.245, 1.15), (0.12, 0.04, 0.032))

        # Protruding sloped brushed-stainless keypad deck + dark PIN pad
        add_box(steel, (bx, 0.16, 0.96), (0.64, 0.24, 0.084))
        add_box(dark_steel, (bx - 0.02, 0.14, 1.015), (0.26, 0.16, 0.020), rot=rot_pad)
        add_box(steel, (bx - 0.04, 0.135, 1.028), (0.14, 0.11, 0.008), rot=rot_pad)

        # Recessed dark cash dispenser slot (Z = 0.75)
        add_box(black, (bx, 0.25, 0.75), (0.38, 0.05, 0.11))
        add_box(steel, (bx, 0.22, 0.695), (0.38, 0.05, 0.016))

    return ab


# --------------------------------------------------------------------- 6. BOC / Jetco Flush White ATM Enclosure (2.40m W)
# Authentic NE unpaid wall BOC / Jetco ATM (c30-c34): back wall Y = +0.60, front face Y = -0.30, height 0..3.00m
def build_atm_boc():
    ab = AssetBuilder("MTR_ATM_BOC", smooth_angle_deg=38.0)
    white = ab.bm("MTR_FasciaWhite")
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    cove = ab.bm("MTR_CoveLight")
    screen = ab.bm("MTR_GateScreen")
    green_led = ab.bm("MTR_GreenLED")
    yellow = ab.bm("MTR_OctopusYellow")
    boc_graphic = ab.bm("MTR_BOCGraphic")

    # 1. Flush White Architectural Enclosure (2.40m W x 0.90m D x 3.00m H, Y = -0.30..+0.60)
    # Dark-slate skirting plinth & ceiling shadow collar
    add_box(granite, (0.0, 0.15, 0.06), (2.40, 0.90, 0.12))
    add_box(black, (0.0, 0.15, 2.98), (2.40, 0.90, 0.04))
    # Full back wall (Y = +0.52..+0.60)
    add_box(white, (0.0, 0.56, 1.54), (2.40, 0.08, 2.84))
    # Left & right flush matte-white architectural piers flanking centered ATM alcove (X = +-0.60..+-1.20)
    for sx in (-1, 1):
        add_beveled_box(white, (sx * 0.90, 0.14, 0.98), (0.60, 0.88, 1.72), bevel=0.008, segments=1)
        add_box(dark_steel, (sx * 0.602, -0.302, 0.98), (0.012, 0.006, 1.70))
    # Upper flush matte-white architectural branding spandrel spanning full width (Z = 1.84..2.96)
    add_beveled_box(white, (0.0, 0.14, 2.40), (2.40, 0.88, 1.12), bevel=0.008, segments=1)

    # 2. Backlit Top Lightbox Strip along upper crown (Z = 2.89..2.95)
    add_box(steel, (0.0, -0.304, 2.92), (2.26, 0.018, 0.064))
    add_box(cove, (0.0, -0.312, 2.92), (2.20, 0.012, 0.046))

    # 3. Clean 0..1 UV-Mapped MTR_BOCGraphic Upper Branding Panel (2.16m W x 1.00m H = 2.16:1 matching 1024x512 BOC/Jetco!)
    add_box(dark_steel, (0.0, -0.301, 2.38), (2.20, 0.006, 1.03))
    add_uv_quad(
        boc_graphic,
        (-1.08, -0.305, 1.88),
        (1.08, -0.305, 1.88),
        (1.08, -0.305, 2.88),
        (-1.08, -0.305, 2.88),
    )

    # 4. Centered Recessed Stainless ATM Alcove (X = -0.60..+0.60, Y = -0.30..+0.52, Z = 0.00..1.84)
    ax = 0.0
    add_box(steel, (-0.59, 0.10, 0.92), (0.024, 0.78, 1.84))   # left stainless liner
    add_box(steel, (0.59, 0.10, 0.92), (0.024, 0.78, 1.84))    # right stainless liner
    add_box(steel, (ax, 0.10, 1.83), (1.20, 0.78, 0.024))      # alcove soffit
    add_box(cove, (ax, -0.06, 1.814), (1.02, 0.09, 0.012))     # bright alcove overhead down-strip
    # Dark threshold floor mat + yellow boundary line in front of ATM
    add_box(granite, (ax, -0.22, 0.006), (1.24, 0.36, 0.012))
    add_box(yellow, (ax, -0.38, 0.013), (1.20, 0.028, 0.004))

    # Brushed-stainless recessed ATM machine body & hardware
    rot_scr = Matrix.Rotation(math.radians(-13), 3, "X")
    rot_pad = Matrix.Rotation(math.radians(-25), 3, "X")
    add_beveled_box(steel, (ax, 0.36, 0.90), (0.94, 0.36, 1.76), bevel=0.008, segments=1)
    add_box(dark_steel, (ax, 0.175, 0.36), (0.72, 0.012, 0.46))  # lower service hatch
    # Recessed dark screen surround, top glare visor + glowing ATM LCD screen (Z = 1.24..1.60)
    add_box(black, (ax, 0.175, 1.42), (0.56, 0.04, 0.36))
    add_box(black, (ax, 0.11, 1.60), (0.56, 0.14, 0.028))  # top privacy glare visor
    add_box(black, (ax, 0.148, 1.42), (0.48, 0.030, 0.28), rot=rot_scr)
    add_box(screen, (ax, 0.128, 1.42), (0.40, 0.008, 0.22), rot=rot_scr)
    # Illuminated green card reader slot + receipt slot (Z = 1.14)
    add_box(black, (ax + 0.21, 0.15, 1.14), (0.12, 0.06, 0.052))
    add_box(green_led, (ax + 0.21, 0.118, 1.14), (0.08, 0.008, 0.012))
    add_box(dark_steel, (ax - 0.19, 0.16, 1.14), (0.12, 0.04, 0.032))
    add_box(white, (ax - 0.19, 0.138, 1.135), (0.06, 0.014, 0.004))
    # Protruding sloped brushed-stainless keypad deck + PIN privacy shroud (Z = 0.94)
    add_beveled_box(steel, (ax, 0.06, 0.94), (0.68, 0.26, 0.088), bevel=0.006, segments=1)
    add_box(dark_steel, (ax - 0.02, 0.04, 0.998), (0.28, 0.17, 0.020), rot=rot_pad)
    add_box(steel, (ax - 0.04, 0.035, 1.012), (0.15, 0.12, 0.008), rot=rot_pad)
    for sx in (-0.18, 0.13):
        add_box(steel, (ax + sx, 0.04, 1.035), (0.014, 0.18, 0.078))
    # Recessed dark cash dispenser slot (Z = 0.72)
    add_box(black, (ax, 0.16, 0.72), (0.38, 0.055, 0.11))
    add_box(steel, (ax, 0.13, 0.664), (0.38, 0.052, 0.016))

    return ab


# --------------------------------------------------------------------- 7. Curved Brushed-Stainless Fire Hydrant Cabinet
# Authentic Mong Kok concourse standalone hydrant/hose-reel cabinet (c44, extra_02m28.0s_csc.png)
# 0.82m W x 0.40m D x 1.42m H, back flush at Y = 0.00 facing -Y (+Z Three.js)
def build_hydrant_curved():
    ab = AssetBuilder("MTR_Hydrant_Curved", smooth_angle_deg=44.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    crimson = ab.bm("MTR_Crimson")
    white = ab.bm("MTR_FasciaWhite")
    green = ab.bm("MTR_AEDGreen")
    plate = ab.bm("MTR_HydrantPlate")

    N_ARC = 16

    # 1. Recessed Matte-Black Curved Toe-Kick Plinth (Z = 0.00 .. 0.13)
    kick_poly = superellipse_front_2d(0.796, 0.386, p=2.6, segs=N_ARC)
    add_extrude_z(black, kick_poly, 0.00, 0.13, cap_bot=True, cap_top=False)

    # 2. Main Semi-Cylindrical / Bow-Fronted Brushed-Stainless Shell (Z = 0.13 .. 1.375, 0.82m W x 0.40m D)
    body_poly = superellipse_front_2d(0.82, 0.40, p=2.6, segs=N_ARC)
    add_extrude_z(steel, body_poly, 0.13, 1.375, cap_bot=True, cap_top=False)

    # 3. Recessed Lid Seam & Curved Top Cap (Z = 1.375 .. 1.420)
    seam_poly = superellipse_front_2d(0.806, 0.392, p=2.6, segs=N_ARC)
    add_extrude_z(dark_steel, seam_poly, 1.375, 1.388, cap_bot=False, cap_top=False)
    cap_bot = [(x, y, 1.388) for x, y in body_poly]
    cap_mid = [(x, y, 1.412) for x, y in body_poly]
    cap_top = [(x * 0.975, y * 0.975, 1.420) for x, y in body_poly]
    add_loft(steel, [cap_bot, cap_mid, cap_top], closed_u=True, cap_start=True, cap_end=True)

    # 4. Vertical Door Seam Groove & Recessed Flush Latch Handle flanking the front etching plate
    sx, sy = body_poly[3]  # just left of plate_poly[4:13]
    stx = body_poly[4][0] - body_poly[2][0]
    sty = body_poly[4][1] - body_poly[2][1]
    rot_seam = Matrix.Rotation(math.atan2(sty, stx), 3, "Z")
    add_box(dark_steel, (sx, sy - 0.002, 0.755), (0.010, 0.008, 1.23), rot=rot_seam)
    # Subtle flush dark recessed door latch handle on right front curve (body_poly[13], just right of plate)
    hx, hy = body_poly[13]
    htx = body_poly[14][0] - body_poly[12][0]
    hty = body_poly[14][1] - body_poly[12][1]
    rot_h = Matrix.Rotation(math.atan2(hty, htx), 3, "Z")
    hn_len = math.hypot(htx, hty) or 1.0
    hnx, hny = hty / hn_len, -htx / hn_len
    add_box(dark_steel, (hx + hnx * 0.002, hy + hny * 0.002, 0.90), (0.036, 0.010, 0.11), rot=rot_h)
    add_box(black, (hx + hnx * 0.004, hy + hny * 0.004, 0.90), (0.022, 0.008, 0.082), rot=rot_h)

    # 5. Red Break-Glass Fire Alarm Call-Point Box & Green Safety Sticker on Left Shoulder (extra_02m28.0s_csc.png!)
    ax, ay = body_poly[2]  # left shoulder curve
    tx = body_poly[3][0] - body_poly[1][0]
    ty = body_poly[3][1] - body_poly[1][1]
    rot_alarm = Matrix.Rotation(math.atan2(ty, tx), 3, "Z")
    # Outward unit normal at shoulder
    n_len = math.hypot(tx, ty) or 1.0
    nx, ny = ty / n_len, -tx / n_len  # outward perpendicular to CCW tangent
    add_beveled_box(crimson, (ax + nx * 0.022, ay + ny * 0.022, 1.06), (0.088, 0.044, 0.092), bevel=0.005, segments=1, rot=rot_alarm)
    add_box(white, (ax + nx * 0.045, ay + ny * 0.045, 1.06), (0.046, 0.006, 0.046), rot=rot_alarm)
    # Green fire safety sticker right below red alarm box
    add_box(green, (ax + nx * 0.005, ay + ny * 0.005, 0.87), (0.072, 0.006, 0.120), rot=rot_alarm)

    # 6. Clean 0..1 UV-Mapped Curved Front Etching Plate (MTR_HydrantPlate, Z = 0.28 .. 1.24)
    # Conforms smoothly to front bow curve indices 4..12 (3mm proud -> zero z-fighting!)
    plate_poly = superellipse_front_2d(0.826, 0.404, p=2.6, segs=N_ARC)
    add_curved_uv_strip(plate, plate_poly[4:13], 0.28, 1.24, u0=0.0, u1=1.0, v0=0.0, v1=1.0)

    return ab


# --------------------------------------------------------------------- 8. White Freestanding Passenger Info Totem
# Authentic Mong Kok white 旅客資訊 standing QR/map totem (c45, extra_02m28.0s_csc.png)
# 0.64m W x 0.20m D x 2.05m H, origin bottom-center (0, 0, 0), front -Y & back +Y
def build_info_totem():
    ab = AssetBuilder("MTR_Info_Totem", smooth_angle_deg=36.0)
    white = ab.bm("MTR_FasciaWhite")
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    cove = ab.bm("MTR_CoveLight")
    totem_face = ab.bm("MTR_TotemFace")

    # 1. Dark-Stainless Weighted Base Plinth (Z = 0.00 .. 0.06, 0.64m W x 0.20m D)
    add_beveled_box(dark_steel, (0.0, 0.0, 0.028), (0.64, 0.20, 0.056), bevel=0.006, segments=1)
    add_box(black, (0.0, 0.0, 0.062), (0.60, 0.16, 0.012))

    # 2. Dark-Charcoal Structural Side Frame Chassis & Brushed-Stainless Accent Trim (Z = 0.068 .. 2.045)
    add_beveled_box(black, (0.0, 0.0, 1.055), (0.636, 0.132, 1.976), bevel=0.008, segments=1)
    for sx in (-0.319, 0.319):
        add_box(steel, (sx, 0.0, 1.055), (0.006, 0.040, 1.92))
    # Subtle top crown LED light strip
    add_box(cove, (0.0, 0.0, 2.046), (0.56, 0.048, 0.008))

    # 3. Crisp Glossy White Architectural Face Slabs (Front -Y & Back +Y)
    for sy in (-1, 1):
        add_beveled_box(white, (0.0, sy * 0.072, 1.056), (0.606, 0.032, 1.956), bevel=0.005, segments=1)

    # 4. Clean 0..1 UV-Mapped MTR_TotemFace Quads on BOTH Front (-Y) and Back (+Y)
    # Front (-Y_bl = +Z_gltf): X -0.295 -> +0.295 (outward normal -Y)
    add_uv_quad(
        totem_face,
        (-0.295, -0.091, 0.090),
        (0.295, -0.091, 0.090),
        (0.295, -0.091, 2.020),
        (-0.295, -0.091, 2.020),
    )
    # Back (+Y_bl = -Z_gltf): X +0.295 -> -0.295 (outward normal +Y, left-to-right from rear)
    add_uv_quad(
        totem_face,
        (0.295, 0.091, 0.090),
        (-0.295, 0.091, 0.090),
        (-0.295, 0.091, 2.020),
        (0.295, 0.091, 2.020),
    )

    return ab


# --------------------------------------------------------------------- 9. Upgraded Street Exit Portal (c02, c03)
# 3.40m W x 0.55m D x 2.85m H, dark-navy MTR lintel + glossy vermilion-crimson side piers + stainless frame reveal
def build_exit_portal():
    ab = AssetBuilder("MTR_Exit_Portal", smooth_angle_deg=34.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    crimson = ab.bm("MTR_Crimson")
    navy = ab.bm("MTR_NavyCrown")
    cove = ab.bm("MTR_CoveLight")
    glow = ab.bm("MTR_InteriorGlow")
    yellow = ab.bm("MTR_OctopusYellow")
    exit_header = ab.bm("MTR_ExitHeader")

    # 1. Glossy Vermilion-Crimson Side Portal Piers w/ Brushed-Stainless Frame Reveals (c02, c03!)
    for sx in (-1, 1):
        px = sx * 1.48
        # Dark granite architectural base plinth (Z = 0.00..0.14)
        add_box(granite, (px, -0.22, 0.07), (0.44, 0.44, 0.14))
        # Glossy vermilion-crimson pier column (Z = 0.14..2.30, X = ±1.26..±1.70)
        add_beveled_box(crimson, (px, -0.22, 1.22), (0.44, 0.44, 2.16), bevel=0.009, segments=1)
        # Crisp brushed-stainless vertical architectural frame reveals on outer edge & inner jamb (c03!)
        add_box(steel, (sx * 1.695, -0.23, 1.425), (0.022, 0.46, 2.85))
        add_box(steel, (sx * 1.262, -0.23, 1.15), (0.026, 0.46, 2.30))
        add_box(dark_steel, (sx * 1.246, -0.23, 1.15), (0.012, 0.44, 2.28))

    # Vermilion-crimson underside portal head beam + warm threshold soffit cove light (Z = 2.24..2.30)
    add_box(crimson, (0.0, -0.22, 2.27), (2.56, 0.44, 0.06))
    add_box(dark_steel, (0.0, -0.34, 2.238), (2.46, 0.12, 0.016))
    add_box(cove, (0.0, -0.34, 2.230), (2.38, 0.085, 0.010))
    # Compact white/black dome CCTV under right portal soffit (seen in c03!)
    add_cylinder(dark_steel, (1.06, -0.36, 2.24), (1.06, -0.36, 2.16), 0.042, segs=8)
    add_cylinder(black, (1.06, -0.36, 2.16), (1.06, -0.36, 2.12), 0.036, 0.022, segs=8)

    # 2. Crisp Dark-Navy MTR Street Portal Lintel Box w/ Brushed-Stainless Outer Frame Reveal (Z = 2.30..2.85, Y = -0.55..0)
    add_beveled_box(steel, (0.0, -0.275, 2.830), (3.40, 0.55, 0.040), bevel=0.005, segments=1)
    add_beveled_box(steel, (0.0, -0.275, 2.320), (3.40, 0.55, 0.040), bevel=0.005, segments=1)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 1.665, -0.275, 2.575), (0.070, 0.55, 0.470), bevel=0.005, segments=1)
    add_box(navy, (0.0, -0.270, 2.575), (3.26, 0.538, 0.470))
    # Subtle thin crimson underside accent line matching Exit B2 portal lip
    add_box(crimson, (0.0, -0.545, 2.306), (3.34, 0.010, 0.012))

    # Clean 0..1 UV-mapped MTR_ExitHeader front quad (Y = -0.552, outward normal -Y_bl = +Z_gltf)
    add_uv_quad(
        exit_header,
        (-1.62, -0.552, 2.352),
        (1.62, -0.552, 2.352),
        (1.62, -0.552, 2.798),
        (-1.62, -0.552, 2.798),
    )

    # 3. Recessed Ascending Stairwell Opening (X = -1.24..+1.24, Y = -0.38..0.00, Z = 0.00..2.24)
    add_box(black, (0.0, -0.010, 1.12), (2.50, 0.020, 2.24))
    add_box(glow, (0.0, -0.024, 1.98), (2.34, 0.012, 0.22))  # distant street daylight wash
    for sx in (-1, 1):
        add_box(crimson, (sx * 1.235, -0.19, 1.12), (0.024, 0.36, 2.24))  # mosaic/red cheek return

    # 6 Lean Granite Steps w/ Yellow Anti-Slip Nosings + Threshold Sill
    for si in range(6):
        z_top = (si + 1) * 0.185
        y_front = -0.37 + si * 0.056
        y_depth = -y_front - 0.014
        y_mid = -0.014 - y_depth * 0.5
        add_box(granite, (0.0, y_mid, z_top - 0.092), (2.44, y_depth, 0.185))
        add_box(yellow, (0.0, y_front + 0.014, z_top + 0.002), (2.40, 0.026, 0.006))
    add_box(granite, (0.0, -0.405, 0.007), (2.48, 0.08, 0.014))
    add_box(yellow, (0.0, -0.422, 0.015), (2.42, 0.036, 0.004))

    # Brushed-Stainless Center & Side Tubular Stair Handrails (lean 8-sided tubes)
    center_pts = [(0.0, -0.39, 0.78), (0.0, -0.35, 0.88), (0.0, -0.18, 1.38), (0.0, -0.03, 1.86)]
    add_curved_tube(steel, center_pts, 0.020, segs=8, cap_start=True, cap_end=True)
    for py, pz0, pz1 in ((-0.33, 0.185, 0.90), (-0.12, 0.88, 1.56)):
        add_cylinder(steel, (0.0, py, pz0), (0.0, py, pz1), 0.016, segs=8)
    for sx in (-1, 1):
        side_pts = [(sx * 1.16, -0.37, 0.84), (sx * 1.16, -0.18, 1.40), (sx * 1.16, -0.03, 1.88)]
        add_curved_tube(steel, side_pts, 0.016, segs=8, cap_start=True, cap_end=True)

    return ab


# --------------------------------------------------------------------- 10. Legacy Compat: Shopfront + ATM Bank
# Preserved so existing pre-Wave-B2 resources.js & chunk.js continue loading without error (<= 1,800 tris)
def build_shopfront_bank():
    ab = AssetBuilder("MTR_Shopfront_Bank", smooth_angle_deg=36.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    granite = ab.bm("MTR_Granite")
    glass = ab.bm("MTR_BalustradeGlass")
    screen = ab.bm("MTR_GateScreen")
    emerald = ab.bm("MTR_EmeraldScreen")
    glow = ab.bm("MTR_InteriorGlow")
    oak = ab.bm("MTR_WarmOak")
    bakery = ab.bm("MTR_BakeryGold")
    aed_green = ab.bm("MTR_AEDGreen")
    green_led = ab.bm("MTR_GreenLED")
    white = ab.bm("MTR_FasciaWhite")
    shop_int = ab.bm("MTR_ShopInterior")
    shop_fascia = ab.bm("MTR_ShopFascia")
    atm_fascia = ab.bm("MTR_ATMFascia")

    # Outer pilasters & top lintel (4.40m W x 2.70m H x 0.68m D, back at Y = 0.00, front at Y = -0.68)
    for px, pw in ((-2.135, 0.13), (0.565, 0.16), (2.135, 0.13)):
        add_box(granite, (px, -0.34, 0.065), (pw + 0.006, 0.68, 0.130))
        add_beveled_box(steel, (px, -0.34, 1.385), (pw, 0.68, 2.51), bevel=0.008, segments=1)
    add_beveled_box(steel, (0.0, -0.34, 2.665), (4.40, 0.68, 0.070), bevel=0.006, segments=1)

    # Left half: Bakery / Express Mart (X = -2.07..+0.485)
    add_box(granite, (-0.79, -0.33, 0.065), (2.56, 0.64, 0.130))
    add_box(steel, (-0.79, -0.54, 2.13), (2.56, 0.28, 0.18))
    add_box(black, (-0.79, -0.35, 2.425), (2.56, 0.62, 0.41))
    add_uv_quad(shop_fascia, (-2.05, -0.676, 2.242), (0.47, -0.676, 2.242), (0.47, -0.676, 2.608), (-2.05, -0.676, 2.608))
    add_box(shop_int, (-0.79, -0.022, 1.09), (2.56, 0.044, 1.92))
    add_box(shop_int, (-0.79, -0.31, 2.02), (2.56, 0.56, 0.036))
    add_box(glow, (-0.79, -0.26, 1.995), (2.36, 0.24, 0.018))
    add_box(oak, (-1.25, -0.27, 0.34), (1.50, 0.44, 0.36))
    for sz in (0.76, 1.14, 1.52):
        add_box(glass, (-1.25, -0.25, sz), (1.46, 0.36, 0.012))
        add_box(glow, (-1.25, -0.40, sz - 0.011), (1.40, 0.022, 0.008))
        for tx in (-1.62, -1.18, -0.74):
            add_box(bakery, (tx, -0.26, sz + 0.052), (0.28, 0.18, 0.08))
    add_box(oak, (0.04, -0.22, 0.52), (0.80, 0.36, 0.72))
    add_box(granite, (0.04, -0.23, 0.90), (0.84, 0.40, 0.036))
    add_box(black, (0.18, -0.22, 1.09), (0.28, 0.036, 0.20))
    add_box(screen, (0.18, -0.240, 1.092), (0.24, 0.008, 0.165))
    add_box(glass, (-1.25, -0.60, 1.08), (1.60, 0.012, 1.88))
    add_box(glass, (0.04, -0.59, 1.08), (0.84, 0.012, 1.86))
    for mx in (-2.05, -1.25, -0.44, 0.48):
        add_box(steel, (mx, -0.605, 1.09), (0.040, 0.052, 1.92))

    # Right half: Dual Hang Seng Bank ATM Alcove (X = +0.645..+2.07)
    add_box(aed_green, (1.36, -0.022, 1.11), (1.44, 0.044, 2.22))
    add_box(aed_green, (1.36, -0.33, 2.20), (1.44, 0.62, 0.048))
    add_box(emerald, (1.01, -0.056, 1.92), (0.62, 0.016, 0.42))
    add_box(emerald, (1.71, -0.056, 1.92), (0.62, 0.016, 0.42))
    add_box(granite, (1.36, -0.34, 0.060), (1.44, 0.64, 0.120))
    add_box(glow, (1.36, -0.44, 2.172), (1.26, 0.070, 0.014))
    add_box(black, (1.36, -0.35, 2.425), (1.44, 0.62, 0.41))
    add_uv_quad(atm_fascia, (0.66, -0.676, 2.242), (2.06, -0.676, 2.242), (2.06, -0.676, 2.608), (0.66, -0.676, 2.608))
    add_box(steel, (1.36, -0.40, 1.28), (0.026, 0.46, 0.98))

    rot_scr = Matrix.Rotation(math.radians(-14), 3, "X")
    rot_pad = Matrix.Rotation(math.radians(-26), 3, "X")
    for ax, scr_bm in ((1.01, emerald), (1.71, screen)):
        add_box(steel, (ax, -0.14, 1.09), (0.60, 0.16, 1.94))
        add_box(green_led, (ax, -0.222, 1.88), (0.46, 0.008, 0.014))
        add_box(black, (ax, -0.32, 1.66), (0.56, 0.24, 0.044))
        add_box(black, (ax, -0.23, 1.39), (0.45, 0.048, 0.33), rot=rot_scr)
        add_box(scr_bm, (ax, -0.256, 1.392), (0.35, 0.008, 0.25), rot=rot_scr)
        add_box(black, (ax + 0.14, -0.245, 1.14), (0.115, 0.055, 0.056))
        add_box(green_led, (ax + 0.14, -0.275, 1.14), (0.080, 0.008, 0.012))
        add_box(steel, (ax, -0.35, 0.96), (0.56, 0.30, 0.092))
        add_box(dark_steel, (ax - 0.03, -0.37, 1.024), (0.25, 0.175, 0.022), rot=rot_pad)
        add_box(black, (ax, -0.225, 0.74), (0.34, 0.065, 0.13))
        add_box(white, (ax - 0.13, -0.268, 1.132), (0.056, 0.016, 0.004))

    return ab


# --------------------------------------------------------------------- 11. Legacy Compat: Octopus Enquiry + AED Wall Unit
# Preserved for existing resources.js (0.55m W x 0.95m H x 0.24m D, origin center-back, protruding -Y)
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
    glass = ab.bm("MTR_BalustradeGlass")
    white = ab.bm("MTR_FasciaWhite")
    octo_face = ab.bm("MTR_OctopusFace")

    # Backplate (0.55m W x 0.95m H, flush at Y = 0.00)
    add_beveled_box(steel, (0.0, -0.012, 0.0), (0.55, 0.024, 0.95), bevel=0.005, segments=1)

    # Left: Octopus Value-Checker Terminal (X = -0.137)
    ox = -0.137
    add_box(blue_led, (ox, -0.028, 0.0), (0.250, 0.010, 0.896))
    add_beveled_box(steel, (ox, -0.072, 0.0), (0.244, 0.098, 0.886), bevel=0.008, segments=1)
    add_beveled_box(navy, (ox, -0.102, 0.010), (0.214, 0.068, 0.834), bevel=0.006, segments=1)
    add_uv_quad(
        octo_face,
        (ox - 0.096, -0.140, 0.294),
        (ox + 0.096, -0.140, 0.294),
        (ox + 0.096, -0.140, 0.396),
        (ox - 0.096, -0.140, 0.396),
        uv_rect=(0.01, 0.51, 0.99, 0.99),
    )
    add_box(black, (ox, -0.140, 0.165), (0.178, 0.014, 0.134))
    add_box(screen, (ox, -0.148, 0.165), (0.154, 0.006, 0.108))
    add_cylinder(green_led, (ox + 0.066, -0.136, 0.068), (ox + 0.066, -0.145, 0.068), 0.0065, segs=8)
    rot_tap = Matrix.Rotation(math.radians(-28), 3, "X")
    add_beveled_box(steel, (ox, -0.148, -0.105), (0.214, 0.108, 0.180), bevel=0.008, segments=1, rot=rot_tap)
    add_box(black, (ox, -0.184, -0.094), (0.172, 0.036, 0.148), rot=rot_tap)
    add_box(yellow, (ox, -0.200, -0.088), (0.146, 0.018, 0.128), rot=rot_tap)
    add_box(steel, (ox, -0.228, -0.158), (0.176, 0.022, 0.018), rot=rot_tap)
    add_box(dark_steel, (ox, -0.092, -0.325), (0.168, 0.074, 0.175))

    # Right: Glass-Fronted Green AED Wall Cabinet (X = +0.138)
    ax = 0.138
    add_cylinder(steel, (ax, -0.096, 0.342), (ax, -0.096, 0.365), 0.034, segs=10)
    add_cylinder(crimson, (ax, -0.096, 0.365), (ax, -0.096, 0.422), 0.026, segs=10)
    add_box(green_led, (ax, -0.028, -0.035), (0.250, 0.010, 0.756))
    add_beveled_box(steel, (ax, -0.096, -0.035), (0.246, 0.150, 0.748), bevel=0.008, segments=1)
    add_beveled_box(aed_green, (ax, -0.114, -0.035), (0.222, 0.154, 0.716), bevel=0.006, segments=1)
    add_box(black, (ax, -0.186, 0.110), (0.172, 0.020, 0.296))
    add_box(yellow, (ax, -0.172, 0.082), (0.128, 0.022, 0.165))
    add_box(white, (ax, -0.182, 0.095), (0.084, 0.008, 0.076))
    add_box(crimson, (ax, -0.186, 0.095), (0.034, 0.004, 0.034))
    add_box(glass, (ax, -0.198, 0.110), (0.174, 0.006, 0.298))
    add_uv_quad(
        octo_face,
        (ax - 0.092, -0.197, -0.261),
        (ax + 0.092, -0.197, -0.261),
        (ax + 0.092, -0.197, -0.149),
        (ax - 0.092, -0.197, -0.149),
        uv_rect=(0.01, 0.01, 0.99, 0.49),
    )
    add_cylinder(steel, (ax - 0.096, -0.224, -0.11), (ax - 0.096, -0.224, 0.03), 0.0075, segs=8)

    return ab


# --------------------------------------------------------------------- Bounds & Export Pipeline
def compute_threejs_bounds(root):
    """Compute local bounding box converted to Three.js Y-up coords: X_3 = X_bl, Y_3 = Z_bl, Z_3 = -Y_bl."""
    xs, ys, zs = [], [], []
    stack = [root]
    while stack:
        ob = stack.pop()
        stack.extend(ob.children)
        if ob.type == "MESH":
            for v in ob.data.vertices:
                xs.append(v.co.x)
                ys.append(v.co.z)
                zs.append(-v.co.y)
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z, max_z = min(zs), max(zs)
    return {
        "W_X": round(max_x - min_x, 3),
        "D_Z": round(max_z - min_z, 3),
        "H_Y": round(max_y - min_y, 3),
        "x_range": [round(min_x, 3), round(max_x, 3)],
        "y_range": [round(min_y, 3), round(max_y, 3)],
        "z_range": [round(min_z, 3), round(max_z, 3)],
    }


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
        ("mtr-shop-711.glb", build_shop_711, (7.0, 0.0, 0.0)),
        ("mtr-shop-maxims.glb", build_shop_maxims, (14.0, 0.0, 0.0)),
        ("mtr-shop-herbal.glb", build_shop_herbal, (21.0, 0.0, 0.0)),
        ("mtr-bank-hangseng.glb", build_bank_hangseng, (28.0, 0.0, 0.0)),
        ("mtr-atm-boc.glb", build_atm_boc, (35.0, 0.0, 0.0)),
        ("mtr-hydrant-curved.glb", build_hydrant_curved, (40.0, 0.0, 0.0)),
        ("mtr-info-totem.glb", build_info_totem, (44.0, 0.0, 0.0)),
        ("mtr-exit-portal.glb", build_exit_portal, (49.0, 0.0, 0.0)),
        ("mtr-shopfront-bank.glb", build_shopfront_bank, (56.0, 0.0, 0.0)),
        ("mtr-octopus-enquiry.glb", build_octopus_enquiry, (62.0, 0.0, 0.0)),
    ]

    report = {"assets": []}
    total_bytes = 0
    total_tris = 0
    over_budget = []

    for filename, fn, staging_loc in specs:
        ab = fn()
        root, mat_count, tris, uv_mats = ab.build(offset=staging_loc)
        bounds = compute_threejs_bounds(root)
        nodes, nbytes = export_hierarchy(root, out_dir / filename)
        budget = TRI_BUDGETS[filename]
        ok = tris <= budget
        if not ok:
            over_budget.append(f"{filename}: {tris} > {budget}")
        total_bytes += nbytes
        total_tris += tris
        report["assets"].append(
            {
                "file": filename,
                "root": root.name,
                "materials": mat_count,
                "uv_materials": uv_mats,
                "tris": tris,
                "budget": budget,
                "within_budget": ok,
                "bounds_threejs": bounds,
                "nodes": nodes,
                "bytes": nbytes,
            }
        )

    if args.blend_out:
        blend_path = Path(args.blend_out).resolve()
        blend_path.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    report["total_tris"] = total_tris
    report["total_bytes"] = total_bytes
    report["total_mb"] = round(total_bytes / (1024 * 1024), 3)
    print(json.dumps(report, indent=2))

    if over_budget:
        raise RuntimeError("Triangle budget exceeded: " + ", ".join(over_budget))


if __name__ == "__main__":
    main()
