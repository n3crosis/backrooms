"""Build Hong Kong MTR Mong Kok Station platform micro-details & hardware 3D assets in headless Blender 4.

Owned assets exported to public/models/mongkok/:
1. mtr-platform-fan.glb    - Oscillating industrial ceiling-mounted platform fan (~0.52m cage, 4 curved blades, -18 deg pitch)
2. mtr-fire-cabinet.glb    - Sleek flush-recessed brushed-stainless HK MTR Fire Hose Reel cabinet (0.78 x 1.38 x 0.075m)
3. mtr-station-kiosk.glb   - Ultra-sleek curved brushed-stainless & dark-glass MTR Digital Totem (0.76 x 1.88 x 0.32m)
4. mtr-lift-panel.glb      - Brushed-stainless Lift portal trim, smoked-glass amber L3↑ LED display, Braille call box & sign
5. mtr-cctv-aisle.glb      - Compact hanging matte-black platform aisle CCTV camera/dome housing (<400 tris, p_18/p_32/p_33)

Coordinate contract (Blender Z-up -> glTF/Three.js Y-up via export_yup=True):
  gltf_x =  blender_x
  gltf_y =  blender_z  (up)
  gltf_z = -blender_y  (front is -Y in Blender, +Z in glTF)

Usage:
    blender --background --python scripts/blender/build_platform_microprops.py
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

# Pure UV-mapped signage/screen materials whose outward face winding is explicitly authored
EXPLICIT_UV_MATS = {
    "MTR_FirePlate",
    "MTR_GuideScreen",
    "MTR_LiftSign",
}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", nargs="?", default="public/models/mongkok")
    parser.add_argument("--blend-out", default="")
    parser.add_argument("--only", nargs="+", default=None, help="Optional list of GLB filenames to build/export")
    return parser.parse_args(argv)


# --------------------------------------------------------------------- Materials
# Principled BSDF materials calibrated to build_mongkok_assets.py & resources.js.
MAT_SPECS = {
    # name: (base_rgb, metallic, roughness, alpha, emit_rgb, emit_strength)
    "MTR_Steel": ((0.76, 0.78, 0.81), 0.88, 0.22, 1.0, None, 0.0),
    "MTR_SteelDark": ((0.18, 0.195, 0.22), 0.82, 0.28, 1.0, None, 0.0),
    "MTR_DarkAlum": ((0.12, 0.135, 0.155), 0.84, 0.26, 1.0, None, 0.0),
    "MTR_AnodizedBlack": ((0.055, 0.060, 0.068), 0.48, 0.34, 1.0, None, 0.0),
    "MTR_DarkGlassFace": ((0.025, 0.030, 0.038), 0.14, 0.08, 1.0, None, 0.0),
    "MTR_CCTVDome": ((0.028, 0.032, 0.040), 0.18, 0.05, 0.84, None, 0.0),
    "MTR_RubberBlack": ((0.024, 0.025, 0.028), 0.0, 0.78, 1.0, None, 0.0),
    "MTR_FasciaWhite": ((0.92, 0.92, 0.90), 0.04, 0.22, 1.0, None, 0.0),
    "MTR_Crimson": ((0.64, 0.052, 0.045), 0.04, 0.18, 1.0, None, 0.0),
    "MTR_HoseReelRed": ((0.46, 0.032, 0.028), 0.36, 0.26, 1.0, None, 0.0),
    "MTR_Brass": ((0.84, 0.66, 0.22), 0.90, 0.20, 1.0, None, 0.0),
    "MTR_CoveLight": ((1.0, 0.98, 0.92), 0.0, 0.18, 1.0, (1.0, 0.96, 0.88), 3.4),
    "MTR_PSDGlass": ((0.035, 0.050, 0.062), 0.10, 0.05, 0.34, None, 0.0),
    "MTR_LEDGreen": ((0.04, 0.88, 0.30), 0.0, 0.22, 1.0, (0.08, 1.0, 0.38), 3.6),
    "MTR_LEDRed": ((0.96, 0.08, 0.06), 0.0, 0.22, 1.0, (1.0, 0.12, 0.08), 3.8),
    "MTR_OctopusBlue": ((0.06, 0.28, 0.62), 0.08, 0.24, 1.0, (0.10, 0.42, 0.86), 0.85),
    # Dedicated UV-mapped signage & display materials bound in src/levels/mongkok/resources.js
    "MTR_FirePlate": ((0.76, 0.08, 0.07), 0.05, 0.24, 1.0, (0.42, 0.05, 0.04), 0.18),
    "MTR_GuideScreen": ((0.10, 0.30, 0.58), 0.0, 0.14, 1.0, (0.28, 0.58, 0.94), 1.45),
    "MTR_LiftLED": ((1.0, 0.72, 0.18), 0.0, 0.18, 1.0, (1.0, 0.72, 0.18), 3.6),
    "MTR_LiftSign": ((0.14, 0.17, 0.20), 0.0, 0.24, 1.0, (0.86, 0.90, 0.92), 1.05),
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


def add_cylinder(bm, a, b, r1, r2=None, segs=16, cap=True):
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


def add_beveled_cylinder(bm, a, b, r, segs=18, bevel=0.004, bevel_segs=2):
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


def add_loft(bm, ring_pts, closed_u=True, cap_start=True, cap_end=True, closed_v=False):
    """Loft a smooth surface through a sequence of 3D point rings."""
    if len(ring_pts) < 2:
        return []
    rings = [[bm.verts.new(p) for p in ring] for ring in ring_pts]
    n_r = len(rings)
    n_p = len(rings[0])
    v_count = n_r if closed_v else (n_r - 1)
    u_count = n_p if closed_u else (n_p - 1)
    for ir in range(v_count):
        r0 = rings[ir]
        r1 = rings[(ir + 1) % n_r]
        for ip in range(u_count):
            jp = (ip + 1) % n_p
            try:
                bm.faces.new([r0[ip], r0[jp], r1[jp], r1[ip]])
            except ValueError:
                pass
    if not closed_v:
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


def add_lathe_transformed(bm, profile_rz, xform, segs=20, cap_bottom=True, cap_top=True):
    """Revolve (radius, local_z) around local Z and transform by 4x4 matrix xform."""
    ring_pts = []
    for r, lz in profile_rz:
        rr = max(r, 1e-4)
        ring = []
        for s in range(segs):
            ang = (s / segs) * TAU
            p_local = Vector((math.cos(ang) * rr, math.sin(ang) * rr, lz))
            ring.append(xform @ p_local)
        ring_pts.append(ring)
    return add_loft(bm, ring_pts, closed_u=True, cap_start=cap_bottom, cap_end=cap_top)


def add_torus_transformed(bm, major_r, minor_r, xform, major_segs=22, minor_segs=5, z_offset=0.0):
    """Create a clean circular wire/hose ring in the local XY plane at z=z_offset, transformed by xform."""
    ring_pts = []
    for i in range(major_segs):
        phi = (i / major_segs) * TAU
        c_phi, s_phi = math.cos(phi), math.sin(phi)
        ring = []
        for j in range(minor_segs):
            th = (j / minor_segs) * TAU
            rc = major_r + math.cos(th) * minor_r
            zc = z_offset + math.sin(th) * minor_r
            p_local = Vector((c_phi * rc, s_phi * rc, zc))
            ring.append(xform @ p_local)
        ring_pts.append(ring)
    return add_loft(bm, ring_pts, closed_u=True, cap_start=False, cap_end=False, closed_v=True)


def add_curved_tube(bm, pts, radii, segs=6, cap_start=True, cap_end=True):
    """Sweep a circular tube smoothly along a 3D polyline using parallel transport."""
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
            ring.append(vecs[i] + normal * (math.cos(ang) * r) + binormal * (math.sin(ang) * r))
        ring_pts.append(ring)

    add_loft(bm, ring_pts, closed_u=True, cap_start=cap_start, cap_end=cap_end)


def add_extruded_profile(bm, poly_2d, depth, axis="X", center=(0.0, 0.0, 0.0), bevel=0.0, bevel_segs=1):
    cx, cy, cz = center
    hd = depth * 0.5
    front_pts = []
    back_pts = []
    for u, v in poly_2d:
        if axis == "X":
            front_pts.append((cx - hd, cy + u, cz + v))
            back_pts.append((cx + hd, cy + u, cz + v))
        elif axis == "Y":
            front_pts.append((cx + u, cy - hd, cz + v))
            back_pts.append((cx + u, cy + hd, cz + v))
        else:
            front_pts.append((cx + u, cy + v, cz - hd))
            back_pts.append((cx + u, cy + v, cz + hd))
    rings = add_loft(bm, [front_pts, back_pts], closed_u=True, cap_start=True, cap_end=True)
    all_verts = [v for r in rings for v in r]
    if bevel > 1e-5:
        edges = list({e for v in all_verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=bevel_segs, affect="EDGES", clamp_overlap=True)
    return all_verts


def add_mitered_frame_y(bm, outer_w, outer_h, border_w, depth, y_back, z_center, chamfer=0.005):
    """Build a crisp 45-degree mitered architectural picture-frame flange protruding from y_back toward -Y."""
    hw_o, hh_o = outer_w * 0.5, outer_h * 0.5
    hw_i, hh_i = hw_o - border_w, hh_o - border_w
    y0 = y_back
    y1 = y_back - depth + chamfer
    y2 = y_back - depth
    c = chamfer

    # 4 corner rings: outer back, outer front-prechamfer, outer front-chamfered, inner front, inner back
    r_ob = [(-hw_o, y0, z_center - hh_o), (hw_o, y0, z_center - hh_o), (hw_o, y0, z_center + hh_o), (-hw_o, y0, z_center + hh_o)]
    r_of = [(-hw_o, y1, z_center - hh_o), (hw_o, y1, z_center - hh_o), (hw_o, y1, z_center + hh_o), (-hw_o, y1, z_center + hh_o)]
    r_oc = [(-hw_o + c, y2, z_center - hh_o + c), (hw_o - c, y2, z_center - hh_o + c), (hw_o - c, y2, z_center + hh_o - c), (-hw_o + c, y2, z_center + hh_o - c)]
    r_if = [(-hw_i, y2, z_center - hh_i), (hw_i, y2, z_center - hh_i), (hw_i, y2, z_center + hh_i), (-hw_i, y2, z_center + hh_i)]
    r_ib = [(-hw_i, y0, z_center - hh_i), (hw_i, y0, z_center - hh_i), (hw_i, y0, z_center + hh_i), (-hw_i, y0, z_center + hh_i)]

    add_loft(bm, [r_ob, r_of, r_oc, r_if, r_ib], closed_u=True, cap_start=False, cap_end=False, closed_v=True)


def add_uv_quad(bm, v0, v1, v2, v3):
    """Create a single UV-mapped quad with UV (0,0)-(1,1) for signage/screens."""
    uv_layer = bm.loops.layers.uv.verify()
    verts = [bm.verts.new(v) for v in (v0, v1, v2, v3)]
    face = bm.faces.new(verts)
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    return face


def apply_box_uvs(bm, scale=1.0):
    """Ensure every mesh has a clean box-projected UV0 layer where none was authored."""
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


# --------------------------------------------------------------------- 1. MTR Platform Fan
# Oscillating Industrial Ceiling-Mounted Platform Fan:
# - ~0.52 m wire safety cage diameter, ~0.48 m drop from ceiling canopy plate at (0, 0, 0)
# - 4 curved dark-aluminium fan blades, brushed motor housing, thin concentric metallic wire rings
# - Fan face pointing downward-forward (+Z glTF = -Y Blender, tilted -18 deg pitch)
def build_platform_fan():
    ab = AssetBuilder("MTR_Platform_Fan", smooth_angle_deg=44.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    dark_alum = ab.bm("MTR_DarkAlum")
    black = ab.bm("MTR_AnodizedBlack")
    crimson = ab.bm("MTR_Crimson")

    # 1. Ceiling canopy mounting plate at origin (0, 0, 0) extending downward (-Z Blender = -Y glTF)
    add_beveled_cylinder(steel, (0.0, 0.0, 0.0), (0.0, 0.0, -0.014), 0.080, segs=18, bevel=0.003, bevel_segs=1)
    add_beveled_cylinder(dark_steel, (0.0, 0.0, -0.014), (0.0, 0.0, -0.036), 0.032, segs=14, bevel=0.003, bevel_segs=1)
    for k in range(4):
        ang = (k + 0.5) * (TAU / 4.0)
        bx, by = math.cos(ang) * 0.058, math.sin(ang) * 0.058
        add_cylinder(dark_steel, (bx, by, -0.013), (bx, by, -0.022), 0.0065, segs=6)

    # 2. Dark industrial steel tubular mounting pole & tilt/oscillation yoke knuckle
    pivot = Vector((0.0, 0.0, -0.208))
    add_cylinder(dark_steel, (0.0, 0.0, -0.032), (0.0, 0.0, -0.180), 0.016, segs=12)
    add_beveled_cylinder(steel, (0.0, 0.0, -0.170), (0.0, 0.0, -0.188), 0.023, segs=12, bevel=0.002, bevel_segs=1)
    for sx in (-1, 1):
        add_beveled_box(dark_steel, (sx * 0.023, 0.0, -0.204), (0.009, 0.030, 0.046), bevel=0.002, segments=1)
    add_box(dark_steel, (0.0, 0.0, -0.183), (0.055, 0.030, 0.011))
    # Transverse brushed-steel pitch locking bolt & knurled clamping knob
    add_cylinder(steel, (-0.038, 0.0, pivot.z), (0.038, 0.0, pivot.z), 0.0065, segs=10)
    add_beveled_cylinder(black, (0.035, 0.0, pivot.z), (0.054, 0.0, pivot.z), 0.014, segs=10, bevel=0.003, bevel_segs=1)

    # Local fan-head coordinate frame tilted -18 deg downward pitch toward +Z glTF (-Y Blender)
    pitch = math.radians(18.0)
    fwd = Vector((0.0, -math.cos(pitch), -math.sin(pitch)))
    right = Vector((1.0, 0.0, 0.0))
    up = fwd.cross(right).normalized()

    hub_center = pivot + fwd * 0.130
    head_rot = Matrix((
        (right.x, up.x, fwd.x, 0.0),
        (right.y, up.y, fwd.y, 0.0),
        (right.z, up.z, fwd.z, 0.0),
        (0.0, 0.0, 0.0, 1.0),
    ))
    head_xf = Matrix.Translation(hub_center) @ head_rot

    # 3. Brushed stainless & dark-steel sculpted bullet motor housing (local z = -0.194 .. -0.030)
    motor_barrel = [
        (0.068, -0.155),
        (0.074, -0.120),
        (0.072, -0.065),
        (0.054, -0.040),
        (0.032, -0.032),
    ]
    add_lathe_transformed(steel, motor_barrel, head_xf, segs=16, cap_bottom=True, cap_top=True)
    # Dark industrial ventilated rear motor cap & recessed cooling band
    rear_cap = [
        (0.004, -0.194),
        (0.040, -0.188),
        (0.064, -0.165),
        (0.069, -0.153),
    ]
    add_lathe_transformed(dark_steel, rear_cap, head_xf, segs=16, cap_bottom=True, cap_top=True)
    add_lathe_transformed(
        black,
        [(0.0748, -0.125), (0.0748, -0.108)],
        head_xf,
        segs=16,
        cap_bottom=False,
        cap_top=False,
    )
    add_cylinder(steel, head_xf @ Vector((0.0, 0.0, -0.036)), head_xf @ Vector((0.0, 0.0, 0.022)), 0.011, segs=10)
    # Yoke attachment lug beneath motor casing
    add_box(dark_steel, (head_xf @ Vector((0.0, -0.024, -0.130))), (0.030, 0.050, 0.038), rot=head_rot.to_3x3())
    # Top oscillation clutch pull-knob
    osc_base = head_xf @ Vector((0.0, 0.062, -0.152))
    osc_top = head_xf @ Vector((0.0, 0.092, -0.152))
    add_cylinder(steel, osc_base, osc_top, 0.006, segs=8)
    add_beveled_cylinder(black, osc_top - up * 0.002, osc_top + up * 0.014, 0.012, segs=10, bevel=0.003, bevel_segs=1)

    # 4. Brushed spinner hub + 4 curved dark-aluminium aerodynamic fan blades
    hub_profile = [
        (0.046, -0.016),
        (0.046, 0.008),
        (0.036, 0.026),
        (0.015, 0.036),
        (0.003, 0.040),
    ]
    add_lathe_transformed(dark_alum, hub_profile, head_xf, segs=16, cap_bottom=True, cap_top=True)
    add_lathe_transformed(
        steel,
        [(0.035, 0.024), (0.015, 0.036), (0.003, 0.040)],
        head_xf,
        segs=16,
        cap_bottom=False,
        cap_top=True,
    )

    blade_stations = [
        # (radius, half_chord, thickness, twist_deg, sweep_deg, camber)
        (0.042, 0.018, 0.0055, 32.0, 0.0, 0.002),
        (0.095, 0.046, 0.0045, 26.0, 7.0, 0.006),
        (0.155, 0.066, 0.0038, 21.0, 15.0, 0.008),
        (0.202, 0.062, 0.0032, 18.0, 21.0, 0.006),
        (0.226, 0.036, 0.0026, 16.0, 25.0, 0.003),
    ]
    for b_idx in range(4):
        base_ang = b_idx * (TAU / 4.0) + math.radians(15.0)
        blade_rings = []
        for rad, hc, th, twist_deg, sweep_deg, camber in blade_stations:
            ang = base_ang + math.radians(sweep_deg)
            tw = math.radians(twist_deg)
            r_dir = Vector((math.cos(ang), math.sin(ang), 0.0))
            t_dir = Vector((-math.sin(ang), math.cos(ang), 0.0))
            z_dir = Vector((0.0, 0.0, 1.0))
            chord_dir = t_dir * math.cos(tw) + z_dir * math.sin(tw)
            norm_dir = -t_dir * math.sin(tw) + z_dir * math.cos(tw)
            c_pt = r_dir * rad + z_dir * 0.004
            p0 = c_pt - chord_dir * hc
            p1 = c_pt + norm_dir * (th * 0.75 + camber)
            p2 = c_pt + chord_dir * hc
            p3 = c_pt - norm_dir * (th * 0.55 - camber * 0.4)
            blade_rings.append([head_xf @ p0, head_xf @ p1, head_xf @ p2, head_xf @ p3])
        add_loft(dark_alum, blade_rings, closed_u=True, cap_start=True, cap_end=True)

    # 5. Realistic Safety Wire Cage: thin concentric metallic rings (~0.52 m outer diameter)
    cage_r = 0.254
    # Outer rolled perimeter rim ring
    add_torus_transformed(dark_steel, cage_r, 0.0042, head_xf, major_segs=18, minor_segs=4, z_offset=0.002)
    # 4 brushed-steel perimeter clasp clips
    for k in range(4):
        ang = k * (TAU / 4.0) + math.radians(45.0)
        clip_local = Vector((math.cos(ang) * cage_r, math.sin(ang) * cage_r, 0.002))
        clip_rot = head_rot.to_3x3() @ Matrix.Rotation(ang, 3, "Z")
        add_box(steel, head_xf @ clip_local, (0.014, 0.022, 0.024), rot=clip_rot)

    # 4 crisp concentric domed front metallic wire rings
    front_rings = [
        (0.220, 0.022, 16),
        (0.168, 0.040, 14),
        (0.116, 0.053, 12),
        (0.068, 0.059, 10),
    ]
    for rr, zz, msegs in front_rings:
        add_torus_transformed(dark_steel, rr, 0.0020, head_xf, major_segs=msegs, minor_segs=4, z_offset=zz)

    # 2 crisp concentric rear metallic wire rings tapering back to motor housing
    rear_rings = [
        (0.210, -0.020, 14),
        (0.130, -0.038, 12),
    ]
    for rr, zz, msegs in rear_rings:
        add_torus_transformed(dark_steel, rr, 0.0020, head_xf, major_segs=msegs, minor_segs=4, z_offset=zz)

    # 8 arched radial wire guard ribs spanning rear motor collar -> outer rim -> front center medallion
    rib_profile = [
        (0.056, -0.046),
        (0.155, -0.036),
        (cage_r, 0.002),
        (0.218, 0.024),
        (0.140, 0.049),
        (0.050, 0.061),
    ]
    for k in range(8):
        ang = (k / 8.0) * TAU
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [head_xf @ Vector((ca * rr, sa * rr, zz)) for rr, zz in rib_profile]
        add_curved_tube(dark_steel, pts, 0.0020, segs=4, cap_start=True, cap_end=True)

    # 6. Front center hub medallion (brushed-stainless ring + dark anodized disc + crimson MTR emblem)
    badge_z0 = 0.057
    badge_z1 = 0.069
    add_lathe_transformed(
        steel,
        [(0.053, badge_z0), (0.055, badge_z0 + 0.006), (0.049, badge_z1), (0.044, badge_z1)],
        head_xf,
        segs=16,
        cap_bottom=True,
        cap_top=False,
    )
    add_cylinder(
        black,
        head_xf @ Vector((0.0, 0.0, badge_z0 + 0.002)),
        head_xf @ Vector((0.0, 0.0, badge_z1 + 0.002)),
        0.045,
        segs=16,
    )
    add_cylinder(
        crimson,
        head_xf @ Vector((0.0, 0.0, badge_z1 + 0.002)),
        head_xf @ Vector((0.0, 0.0, badge_z1 + 0.005)),
        0.015,
        segs=12,
    )

    return ab


# --------------------------------------------------------------------- 2. MTR Fire Hose Reel Cabinet
# SLEEK FLUSH-RECESSED BRUSHED STAINLESS STEEL HK MTR FIRE HOSE REEL CABINET:
# - Exact 0.78 m W (X) x 1.38 m H (Z = 0.16..1.54, cleanly above 0.15m granite wall plinth!) x 0.075 m shallow projection
# - Origin bottom-center-back (0, 0, 0), protruding +Z glTF (-Y Blender)
def build_fire_cabinet():
    ab = AssetBuilder("MTR_Fire_Cabinet", smooth_angle_deg=34.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    crimson = ab.bm("MTR_Crimson")
    reel_red = ab.bm("MTR_HoseReelRed")
    brass = ab.bm("MTR_Brass")
    led_red = ab.bm("MTR_LEDRed")
    rubber = ab.bm("MTR_RubberBlack")
    glass = ab.bm("MTR_PSDGlass")
    white = ab.bm("MTR_FasciaWhite")
    fire_plate = ab.bm("MTR_FirePlate")

    # Vertical span: Z = 0.16 .. 1.54 (exact 1.38 m tall, z_mid = 0.85 m, clears 0.15 m black floor plinth!)
    z_bot = 0.16
    z_top = 1.54
    z_mid = (z_bot + z_top) * 0.5  # 0.85

    # 1. Chamfered Brushed-Stainless Mitered Outer Wall Flange (exact 0.78m W x 1.38m H, shallow 0.032m wall collar)
    add_mitered_frame_y(steel, outer_w=0.78, outer_h=1.38, border_w=0.044, depth=0.032, y_back=0.0, z_center=z_mid, chamfer=0.006)
    # Dark architectural shadow-gap reveal collar framing the flush recessed cabinet body (0.70m x 1.30m)
    add_box(black, (0.0, -0.006, z_mid), (0.696, 0.012, 1.296))
    # Shallow brushed-stainless cabinet housing perimeter (0.71m W x 1.31m H, y = -0.014 .. -0.064)
    add_mitered_frame_y(steel, outer_w=0.716, outer_h=1.316, border_w=0.026, depth=0.052, y_back=-0.012, z_center=z_mid, chamfer=0.004)

    # 2. UPPER COMPARTMENT (Z = 1.12 .. 1.49): Red Enamel Plate + Break-Glass Call-Point + Glowing Red Jewel
    # Solid brushed-stainless upper compartment faceplate (y = -0.052 .. -0.066)
    add_beveled_box(steel, (0.0, -0.059, 1.305), (0.668, 0.014, 0.366), bevel=0.003, segments=1)
    # Crisp dark-steel horizontal shadow seam separating upper transom & lower glass door
    add_box(black, (0.0, -0.060, 1.116), (0.672, 0.014, 0.014))

    # Crisp red enamel "消防喉轆 / FIRE HOSE REEL" plate (MTR_FirePlate, 0.33m W x 0.27m H -> clean 1.22:1!)
    add_beveled_box(dark_steel, (-0.125, -0.066, 1.305), (0.346, 0.008, 0.286), bevel=0.002, segments=1)
    y_plate = -0.072
    add_uv_quad(
        fire_plate,
        (-0.290, y_plate, 1.170),
        (0.040, y_plate, 1.170),
        (0.040, y_plate, 1.440),
        (-0.290, y_plate, 1.440),
    )

    # Recessed stainless-framed crimson break-glass fire alarm call-point (x = +0.165, z = 1.305)
    add_beveled_box(steel, (0.165, -0.066, 1.305), (0.122, 0.010, 0.122), bevel=0.003, segments=1)
    add_beveled_box(crimson, (0.165, -0.069, 1.305), (0.104, 0.010, 0.104), bevel=0.003, segments=1)
    add_box(black, (0.165, -0.072, 1.305), (0.074, 0.004, 0.074))
    add_box(white, (0.165, -0.0736, 1.305), (0.062, 0.002, 0.062))
    add_box(black, (0.165, -0.0744, 1.305), (0.026, 0.001, 0.004))
    add_box(black, (0.165, -0.0744, 1.305), (0.004, 0.001, 0.026))
    add_box(glass, (0.165, -0.0750, 1.305), (0.066, 0.001, 0.066))

    # Small glowing red indicator jewel in machined brushed-steel bezel (x = +0.280, z = 1.365)
    add_beveled_cylinder(steel, (0.280, -0.064, 1.365), (0.280, -0.070, 1.365), 0.017, segs=14, bevel=0.002, bevel_segs=1)
    add_beveled_cylinder(led_red, (0.280, -0.069, 1.365), (0.280, -0.075, 1.365), 0.011, segs=14, bevel=0.003, bevel_segs=1)

    # Compact brushed-steel recessed alarm sounder micro-grille beneath red jewel (x = +0.280, z = 1.245)
    add_box(dark_steel, (0.280, -0.066, 1.245), (0.074, 0.004, 0.088))
    for gi in range(5):
        add_box(black, (0.280, -0.0685, 1.275 - gi * 0.015), (0.056, 0.003, 0.006))

    # 3. LOWER COMPARTMENT (Z = 0.21 .. 1.11): Slim Brushed-Stainless Framed Dark-Tinted Glass Door
    z_d0, z_d1 = 0.21, 1.11
    z_dm = (z_d0 + z_d1) * 0.5  # 0.66
    # Slim brushed-stainless perimeter glass-door frame (border 0.054m wide, clear window 0.556m W x 0.788m H)
    add_mitered_frame_y(steel, outer_w=0.664, outer_h=0.896, border_w=0.054, depth=0.016, y_back=-0.052, z_center=z_dm, chamfer=0.003)
    # Dark rubber perimeter glazing gasket around the viewing pane
    add_mitered_frame_y(rubber, outer_w=0.560, outer_h=0.792, border_w=0.010, depth=0.014, y_back=-0.052, z_center=z_dm, chamfer=0.001)
    # Dark-tinted safety glass viewing door pane (seated cleanly at y = -0.060)
    add_box(glass, (0.0, -0.060, z_dm), (0.542, 0.004, 0.774))

    # 4. FINELY DETAILED RECESSED INTERIOR: Dark-Red Metal Hose Drum, Coiled Hose Rings & Brass/Chrome Jet Nozzle
    # Dark matte interior cabinet side/top/bottom walls inside cavity (y = -0.010 .. -0.054)
    add_box(dark_steel, (0.0, -0.032, z_d1 - 0.014), (0.640, 0.044, 0.014))
    add_box(dark_steel, (0.0, -0.032, z_d0 + 0.014), (0.640, 0.044, 0.014))

    reel_cx, reel_cz = -0.055, 0.680
    # Transform orienting local +Z along -Y (outward toward glass door) for lathe/torus hose reel
    reel_xf = Matrix.Translation((reel_cx, -0.034, reel_cz)) @ Matrix.Rotation(math.radians(90), 4, "X")

    # Rear & front dark-red enameled metal hose drum cheek plates (diameter 0.37m) with concentric stamped ribs
    add_cylinder(reel_red, (reel_cx, -0.016, reel_cz), (reel_cx, -0.021, reel_cz), 0.185, segs=24)
    # Sculpted ribbed front hose drum disc (stepped industrial rings — zero flat cartoon disc!)
    add_cylinder(reel_red, (reel_cx, -0.046, reel_cz), (reel_cx, -0.051, reel_cz), 0.185, segs=24)
    add_torus_transformed(reel_red, 0.178, 0.0055, reel_xf, major_segs=24, minor_segs=6, z_offset=0.017)
    add_torus_transformed(dark_steel, 0.132, 0.0032, reel_xf, major_segs=20, minor_segs=5, z_offset=0.018)
    add_torus_transformed(reel_red, 0.088, 0.0045, reel_xf, major_segs=18, minor_segs=5, z_offset=0.018)
    # 6 radial structural stiffening ribs on the front drum plate
    for k in range(6):
        ang = (k / 6.0) * TAU
        r0 = Vector((reel_cx + math.cos(ang) * 0.046, -0.051, reel_cz + math.sin(ang) * 0.046))
        r1 = Vector((reel_cx + math.cos(ang) * 0.168, -0.051, reel_cz + math.sin(ang) * 0.168))
        add_cylinder(dark_steel, r0, r1, 0.0045, segs=6)
    # Central brushed-stainless axial swivel union & brass rotary nut
    add_beveled_cylinder(steel, (reel_cx, -0.014, reel_cz), (reel_cx, -0.054, reel_cz), 0.038, segs=16, bevel=0.003, bevel_segs=1)
    add_beveled_cylinder(brass, (reel_cx, -0.051, reel_cz), (reel_cx, -0.056, reel_cz), 0.020, segs=8, bevel=0.002, bevel_segs=1)

    # 4 neatly coiled dark rubber hose rings nested tightly inside the hose reel drum
    for hose_r in (0.106, 0.126, 0.146, 0.166):
        add_torus_transformed(rubber, hose_r, 0.0105, reel_xf, major_segs=24, minor_segs=6, z_offset=0.000)

    # Smooth hose tail sweeping from bottom of drum across to the brass/chrome jet nozzle on the right!
    hose_tail = [
        (reel_cx + 0.02, -0.034, reel_cz - 0.166),
        (reel_cx + 0.12, -0.036, 0.485),
        (0.14, -0.038, 0.455),
        (0.205, -0.038, 0.505),
        (0.205, -0.038, 0.575),
    ]
    add_curved_tube(rubber, hose_tail, 0.011, segs=8, cap_start=True, cap_end=True)

    # Gleaming Brass & Chrome Jet Nozzle clipped vertically on right interior (x = +0.205, z = 0.57..0.77)
    add_cylinder(brass, (0.205, -0.038, 0.572), (0.205, -0.038, 0.625), 0.016, segs=12)
    add_cylinder(steel, (0.205, -0.038, 0.625), (0.205, -0.038, 0.715), 0.014, 0.010, segs=12)
    add_beveled_cylinder(brass, (0.205, -0.038, 0.715), (0.205, -0.038, 0.768), 0.015, segs=12, bevel=0.003, bevel_segs=1)
    # Stainless nozzle wall clip bracket & brass inlet riser pipe + red gate valve handwheel at lower left
    add_box(steel, (0.205, -0.024, 0.655), (0.044, 0.028, 0.022))
    add_cylinder(steel, (-0.215, -0.028, 0.24), (-0.215, -0.028, 0.48), 0.012, segs=10)
    add_cylinder(brass, (-0.215, -0.028, 0.35), (-0.215, -0.048, 0.35), 0.010, segs=8)
    valve_xf = Matrix.Translation((-0.215, -0.048, 0.35)) @ Matrix.Rotation(math.radians(90), 4, "X")
    add_torus_transformed(crimson, 0.034, 0.0055, valve_xf, major_segs=14, minor_segs=5, z_offset=0.0)
    for vk in range(3):
        va = (vk / 3.0) * TAU
        add_cylinder(crimson, (-0.215, -0.048, 0.35), (-0.215 + math.cos(va) * 0.034, -0.048, 0.35 + math.sin(va) * 0.034), 0.004, segs=6)

    # 5. Sleek Recessed Brushed-Stainless Flush Handle, Key Lock & Slim Hinge Barrels
    add_box(dark_steel, (0.305, -0.066, 0.660), (0.036, 0.008, 0.132))
    add_beveled_box(steel, (0.305, -0.072, 0.665), (0.016, 0.006, 0.088), bevel=0.002, segments=1)
    add_cylinder(dark_steel, (0.305, -0.066, 0.562), (0.305, -0.071, 0.562), 0.010, segs=10)
    for hz in (0.34, 0.66, 0.98):
        add_cylinder(steel, (-0.334, -0.064, hz - 0.028), (-0.334, -0.064, hz + 0.028), 0.0055, segs=8)

    return ab


# --------------------------------------------------------------------- 3. MTR Station Guide Kiosk
# Ultra-Sleek Modern HK MTR Curved Brushed-Stainless & Dark-Glass Freestanding Interactive Digital Totem:
# - Exact 0.76 m W (X) x 1.88 m H (Y glTF / Z Blender) x 0.32 m D (Z glTF / Y Blender)
# - Origin bottom-center (0, 0, 0), front +Z glTF (-Y Blender)
def build_station_kiosk():
    ab = AssetBuilder("MTR_Station_Kiosk", smooth_angle_deg=36.0)
    black = ab.bm("MTR_AnodizedBlack")
    dark_glass = ab.bm("MTR_DarkGlassFace")
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    rubber = ab.bm("MTR_RubberBlack")
    crimson = ab.bm("MTR_Crimson")
    led_red = ab.bm("MTR_LEDRed")
    led_green = ab.bm("MTR_LEDGreen")
    oct_blue = ab.bm("MTR_OctopusBlue")
    screen = ab.bm("MTR_GuideScreen")

    # 1. Sculpted chamfered dark-steel weighted floor plinth (exact 0.76 W x 0.32 D, z = 0.0 .. 0.095)
    add_box(rubber, (0.0, 0.0, 0.008), (0.74, 0.30, 0.016))
    add_beveled_box(dark_steel, (0.0, 0.0, 0.048), (0.76, 0.32, 0.068), bevel=0.012, segments=2)
    add_beveled_box(steel, (0.0, 0.0, 0.090), (0.71, 0.22, 0.018), bevel=0.006, segments=2)

    # 2. Curved Brushed-Stainless Architectural Side-Cheeks & Glossy Dark-Glass Monolith Core (z = 0.095 .. 1.815)
    # Build smooth curved-profile stainless cheek shells (capsule cross-section along X edges!)
    add_beveled_box(dark_glass, (0.0, 0.0, 0.955), (0.640, 0.168, 1.720), bevel=0.010, segments=2)
    for sx in (-1, 1):
        # Smoothly rounded outer brushed-stainless architectural vertical fin wrapping each flank
        cheek_pts = []
        segs = 8
        for k in range(segs + 1):
            ang = -math.pi * 0.5 + (k / segs) * math.pi
            cx = sx * (0.312 + math.cos(ang) * 0.056)
            cy = math.sin(ang) * 0.094
            cheek_pts.append((cx, cy))
        # Close back against glass core
        if sx > 0:
            cheek_pts.extend([(0.308, 0.084), (0.308, -0.084)])
        else:
            cheek_pts = list(reversed(cheek_pts))
            cheek_pts.extend([(-0.308, -0.084), (-0.308, 0.084)])
        r0 = [(u, v, 0.095) for u, v in cheek_pts]
        r1 = [(u, v, 1.815) for u, v in cheek_pts]
        add_loft(steel, [r0, r1], closed_u=True, cap_start=True, cap_end=True)
        # Recessed thin luminous crimson upper edge-light accent slot along outer shoulder
        add_box(led_red, (sx * 0.369, 0.0, 1.660), (0.005, 0.012, 0.280))

    # Lower brushed-steel kick panels & minimalist cooling vent slots on front & back
    for sy in (-1, 1):
        add_beveled_box(dark_steel, (0.0, sy * 0.085, 0.335), (0.58, 0.008, 0.390), bevel=0.002, segments=1)
        for g in range(5):
            add_box(black, (0.0, sy * 0.090, 0.215 + g * 0.022), (0.44, 0.004, 0.007))

    # 3. Thin Luminous Crimson Top Edge-Light Crown Cap (z = 1.815 .. 1.880, exact top 1.88m)
    add_beveled_box(steel, (0.0, 0.0, 1.825), (0.740, 0.190, 0.022), bevel=0.006, segments=2)
    add_beveled_box(crimson, (0.0, 0.0, 1.856), (0.728, 0.184, 0.044), bevel=0.012, segments=2)
    # Razor-crisp glowing crimson LED top edge-light halo wrapping front, back & top spine!
    for sy in (-1, 1):
        add_box(led_red, (0.0, sy * 0.093, 1.854), (0.650, 0.006, 0.014))
    add_box(led_red, (0.0, 0.0, 1.879), (0.660, 0.022, 0.004))

    # 4. Flush Dark-Glass Display Surround & Bright Glowing MTR Station Map Display (Front & Back)
    for sy in (-1, 1):
        by = sy * 0.088
        # Razor-slim brushed-stainless bezel border framing the glowing map screen
        add_beveled_box(steel, (0.0, by, 1.748), (0.588, 0.012, 0.020), bevel=0.003, segments=1)
        add_beveled_box(steel, (0.0, by, 0.662), (0.588, 0.012, 0.020), bevel=0.003, segments=1)
        for sx in (-1, 1):
            add_beveled_box(steel, (sx * 0.284, by, 1.205), (0.020, 0.012, 1.096), bevel=0.003, segments=1)
        # Subtle glowing status LED & camera eye centered in upper dark-glass bezel
        add_cylinder(led_green, (0.215, sy * 0.086, 1.778), (0.215, sy * 0.092, 1.778), 0.0045, segs=8)
        add_cylinder(black, (0.0, sy * 0.086, 1.778), (0.0, sy * 0.092, 1.778), 0.007, segs=8)

    # Clean 0..1 UV quads assigned MTR_GuideScreen on front (-Y Bl -> +Z glTF) and back (+Y Bl -> -Z glTF)
    y_scr = 0.088
    add_uv_quad(
        screen,
        (-0.270, -y_scr, 0.676),
        (0.270, -y_scr, 0.676),
        (0.270, -y_scr, 1.734),
        (-0.270, -y_scr, 1.734),
    )
    add_uv_quad(
        screen,
        (0.270, y_scr, 0.676),
        (-0.270, y_scr, 0.676),
        (-0.270, y_scr, 1.734),
        (0.270, y_scr, 1.734),
    )

    # 5. Curved Chamfered Brushed-Stainless Tactile Shelf Ledge (+Z glTF / -Y Blender, max y = -0.158)
    add_beveled_box(steel, (0.0, -0.120, 0.620), (0.620, 0.076, 0.028), bevel=0.008, segments=2)
    gusset_yz = [(-0.082, 0.550), (-0.146, 0.608), (-0.082, 0.610)]
    for sx in (-1, 1):
        add_extruded_profile(dark_steel, gusset_yz, depth=0.014, axis="X", center=(sx * 0.245, 0.0, 0.0))
    # Braille audio control buttons + glowing blue NFC/Octopus sensor pad
    add_beveled_box(black, (-0.105, -0.124, 0.636), (0.205, 0.044, 0.008), bevel=0.002, segments=1)
    for bx in (-0.170, -0.105, -0.040):
        add_beveled_cylinder(steel, (bx, -0.124, 0.639), (bx, -0.124, 0.646), 0.011, segs=12, bevel=0.002, bevel_segs=1)
    add_beveled_box(dark_steel, (0.160, -0.124, 0.636), (0.116, 0.048, 0.008), bevel=0.002, segments=1)
    add_box(oct_blue, (0.160, -0.124, 0.642), (0.084, 0.032, 0.004))

    return ab


# --------------------------------------------------------------------- 4. MTR Lift Portal Trim & Panel
# Sleek Brushed-Stainless Elevator Transom & Jamb Header + Smoked-Glass Amber Dot-Matrix L3↑ Display +
# Luminous Backlit 升降機 LIFT Header Plaque + Chamfered Stainless Braille Hall-Call Button Plate:
# - Portal frame 1.68 m W (-0.84..+0.84) x 2.86 m H x 0.14 m D, framing 1.44 m x 2.16 m lift doors cleanly
def add_dot_matrix_glyph(bm, glyph_rows, x_center, y_face, z_center, pitch=0.0105, dot_size=0.0072, depth=0.003):
    """Build crisp 3D glowing LED dot-matrix pixels from a 5x7 ASCII bitmap."""
    n_rows = len(glyph_rows)
    n_cols = len(glyph_rows[0])
    x0 = x_center - (n_cols - 1) * 0.5 * pitch
    z0 = z_center + (n_rows - 1) * 0.5 * pitch
    for r, row in enumerate(glyph_rows):
        for c, ch in enumerate(row):
            if ch == "1":
                add_box(bm, (x0 + c * pitch, y_face, z0 - r * pitch), (dot_size, depth, dot_size))


def build_lift_panel():
    ab = AssetBuilder("MTR_Lift_Panel", smooth_angle_deg=34.0)
    steel = ab.bm("MTR_Steel")
    dark_steel = ab.bm("MTR_SteelDark")
    black = ab.bm("MTR_AnodizedBlack")
    glass = ab.bm("MTR_PSDGlass")
    cove = ab.bm("MTR_CoveLight")
    lift_led = ab.bm("MTR_LiftLED")
    lift_sign = ab.bm("MTR_LiftSign")

    # 1. Wide Gleaming Brushed-Stainless Elevator Portal Jambs (matching ref_mongkok_lift.jpg: 0.22m wide jambs, x = +-0.72..+-0.94)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 0.830, -0.056, 1.090), (0.220, 0.112, 2.180), bevel=0.009, segments=2)
        add_box(dark_steel, (sx * 0.722, -0.024, 1.085), (0.016, 0.048, 2.170))
        add_box(dark_steel, (sx * 0.938, -0.056, 1.090), (0.008, 0.100, 2.160))
        # Subtle horizontal brushed-steel cladding seam grooves along tall elevator jambs
        for jz in (0.72, 1.44):
            add_box(dark_steel, (sx * 0.830, -0.112, jz), (0.204, 0.005, 0.008))

    # Brushed-stainless floor threshold sill lip (z = 0.0 .. 0.012, clear of doors)
    add_beveled_box(steel, (0.0, -0.058, 0.006), (1.880, 0.116, 0.012), bevel=0.003, segments=1)
    add_box(dark_steel, (0.0, -0.022, 0.011), (1.440, 0.018, 0.004))

    # 2. Sleek Chamfered Brushed-Stainless Elevator Transom Header (x = -0.940..+0.940, z = 2.18..2.41 m)
    add_beveled_box(steel, (0.0, -0.060, 2.295), (1.880, 0.120, 0.230), bevel=0.009, segments=2)
    add_box(dark_steel, (0.0, -0.060, 2.178), (1.860, 0.112, 0.008))
    add_box(dark_steel, (0.0, -0.060, 2.412), (1.860, 0.112, 0.008))
    # Subtle recessed chime speaker slots on right side of transom
    for g in range(4):
        add_box(black, (0.680, -0.120, 2.316 - g * 0.014), (0.096, 0.004, 0.0055))

    # Glowing Amber Dot-Matrix LED Floor Display (`L3 ↑`) Recessed Behind Dark Smoked Glass
    # Chamfered brushed-steel & black housing bezel centered in transom
    add_beveled_box(black, (0.0, -0.116, 2.295), (0.480, 0.026, 0.146), bevel=0.005, segments=1)
    add_mitered_frame_y(steel, outer_w=0.492, outer_h=0.158, border_w=0.014, depth=0.018, y_back=-0.114, z_center=2.295, chamfer=0.003)
    # Matte black recessed LED matrix backplate (y = -0.121)
    add_box(black, (0.0, -0.121, 2.295), (0.440, 0.004, 0.118))

    # Crisp 5x7 dot-matrix glowing amber LED glyphs (`L`, `3`, `↑`) in MTR_LiftLED (y = -0.124)
    glyph_L = [
        "10000",
        "10000",
        "10000",
        "10000",
        "10000",
        "10000",
        "11111",
    ]
    glyph_3 = [
        "01110",
        "10001",
        "00001",
        "00110",
        "00001",
        "10001",
        "01110",
    ]
    glyph_up = [
        "00100",
        "01110",
        "10101",
        "00100",
        "00100",
        "00100",
        "00100",
    ]
    add_dot_matrix_glyph(lift_led, glyph_L, -0.115, -0.1245, 2.295, pitch=0.0115, dot_size=0.0080)
    add_dot_matrix_glyph(lift_led, glyph_3, -0.025, -0.1245, 2.295, pitch=0.0115, dot_size=0.0080)
    add_dot_matrix_glyph(lift_led, glyph_up, 0.105, -0.1245, 2.295, pitch=0.0115, dot_size=0.0080)
    # Dark smoked glass pane seated cleanly 4mm in front of the glowing amber dot-matrix LEDs!
    add_box(glass, (0.0, -0.130, 2.295), (0.456, 0.004, 0.126))

    # 3. Luminous Backlit Overhead `升降機 LIFT` Header Plaque (z = 2.43..2.86 m, clear of 3.00m ceiling!)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 0.240, -0.010, 2.650), (0.072, 0.020, 0.340), bevel=0.003, segments=1)
        add_box(dark_steel, (sx * 0.240, -0.036, 2.650), (0.034, 0.052, 0.240))

    add_beveled_box(black, (0.0, -0.094, 2.650), (0.560, 0.078, 0.420), bevel=0.007, segments=2)
    add_mitered_frame_y(steel, outer_w=0.584, outer_h=0.444, border_w=0.024, depth=0.084, y_back=-0.054, z_center=2.650, chamfer=0.005)
    for sx in (-1, 1):
        add_beveled_box(steel, (sx * 0.560, -0.076, 2.650), (0.540, 0.040, 0.064), bevel=0.005, segments=1)
        add_box(dark_steel, (sx * 0.560, -0.097, 2.650), (0.500, 0.005, 0.014))
    add_box(cove, (0.0, -0.096, 2.426), (0.480, 0.026, 0.006))

    y_sign = -0.139
    add_uv_quad(
        lift_sign,
        (-0.262, y_sign, 2.462),
        (0.262, y_sign, 2.462),
        (0.262, y_sign, 2.838),
        (-0.262, y_sign, 2.838),
    )

    # 4. Chamfered Brushed-Stainless Braille Hall-Call Button Plate Seated Flush on LEFT Stainless Jamb (ref_mongkok_lift.jpg!)
    px, py, pz = -0.830, -0.112, 1.060
    add_box(dark_steel, (px, py - 0.003, pz), (0.144, 0.006, 0.360))
    add_beveled_box(steel, (px, py - 0.012, pz), (0.138, 0.020, 0.352), bevel=0.005, segments=2)
    for dx in (-0.052, 0.052):
        for dz in (-0.158, 0.158):
            add_cylinder(dark_steel, (px + dx, py - 0.021, pz + dz), (px + dx, py - 0.025, pz + dz), 0.0038, segs=8)

    # Top intercom speaker micro-grille (4 horizontal recessed slots)
    add_box(dark_steel, (px, py - 0.022, pz + 0.120), (0.090, 0.004, 0.052))
    for g in range(4):
        add_box(black, (px, py - 0.0245, pz + 0.136 - g * 0.011), (0.072, 0.003, 0.0045))

    # Chamfered brushed-stainless hall-call buttons with GLOWING AMBER CALL RINGS & raised Braille
    for bz, flip_z in ((pz + 0.038, 1.0), (pz - 0.038, -1.0)):
        add_beveled_cylinder(steel, (px + 0.012, py - 0.020, bz), (px + 0.012, py - 0.030, bz), 0.024, segs=18, bevel=0.003, bevel_segs=1)
        add_cylinder(lift_led, (px + 0.012, py - 0.029, bz), (px + 0.012, py - 0.035, bz), 0.020, segs=18)
        add_beveled_cylinder(steel, (px + 0.012, py - 0.034, bz), (px + 0.012, py - 0.040, bz), 0.015, segs=16, bevel=0.002, bevel_segs=1)
        tri_xz = [
            (0.0, flip_z * 0.009),
            (-0.008, -flip_z * 0.006),
            (0.008, -flip_z * 0.006),
        ]
        add_extruded_profile(lift_led, tri_xz, depth=0.003, axis="Y", center=(px + 0.012, py - 0.041, bz))

        add_beveled_box(dark_steel, (px - 0.038, py - 0.023, bz), (0.034, 0.005, 0.034), bevel=0.001, segments=1)
        for col in (-0.007, 0.007):
            for row in (-0.008, 0.0, 0.008):
                add_box(steel, (px - 0.038 + col, py - 0.026, bz + row), (0.0034, 0.003, 0.0034))

    # Lower staff priority key-switch cylinder & glowing status indicator
    add_box(dark_steel, (px, py - 0.022, pz - 0.112), (0.086, 0.005, 0.042))
    add_beveled_cylinder(steel, (px - 0.020, py - 0.023, pz - 0.112), (px - 0.020, py - 0.030, pz - 0.112), 0.010, segs=12, bevel=0.002, bevel_segs=1)
    add_box(black, (px - 0.020, py - 0.030, pz - 0.112), (0.003, 0.004, 0.010))
    add_box(lift_led, (px + 0.020, py - 0.025, pz - 0.112), (0.024, 0.003, 0.014))

    # 5. Sleek Dark-Smoked Arrival Direction Lantern Seated Flush on RIGHT Stainless Jamb (ref_mongkok_lift.jpg!)
    lx, lz = 0.830, 1.560
    add_beveled_box(dark_steel, (lx, py - 0.006, lz), (0.098, 0.012, 0.250), bevel=0.003, segments=1)
    add_box(black, (lx, py - 0.013, lz), (0.082, 0.005, 0.232))
    down_tri = [(0.0, -0.024), (-0.020, 0.016), (0.020, 0.016)]
    add_extruded_profile(lift_led, down_tri, depth=0.0035, axis="Y", center=(lx, py - 0.017, lz - 0.036))
    add_box(glass, (lx, py - 0.020, lz), (0.084, 0.004, 0.234))

    return ab


# --------------------------------------------------------------------- 5. Hanging Platform Aisle CCTV Assembly
# Grounded 1:1 in 1080p Mong Kok platform frames (p_18, p_32, p_33):
# - Origin (0, 0, 0) at ceiling soffit attachment plane (Z = 0.000 m), hanging downward to Z = -0.345 m
# - Circular ceiling mounting collar + vertical suspension drop rod + lower coupling collar
# - Sleek chamfered matte-black camera housing (~0.156m W x 0.146m D x 0.114m H) with recessed front bezel
# - Glossy smoked translucent dark glass dome / optical lens assembly (MTR_CCTVDome)
# - Strictly < 400 triangles for ultra-lean platform aisle instancing
def build_cctv_aisle():
    ab = AssetBuilder("MTR_CCTV_Aisle", smooth_angle_deg=48.0)
    black = ab.bm("MTR_AnodizedBlack")
    dark_steel = ab.bm("MTR_SteelDark")
    dome = ab.bm("MTR_CCTVDome")

    # 1. Ceiling mounting flange plate & locking collar at Z = 0.000..-0.030 m
    add_cylinder(black, (0.0, 0.0, -0.014), (0.0, 0.0, 0.000), 0.048, 0.050, segs=12)
    add_cylinder(dark_steel, (0.0, 0.0, -0.030), (0.0, 0.0, -0.014), 0.020, 0.022, segs=10)

    # 2. Vertical ceiling suspension rod & lower camera-body swivel mounting collar (Z = -0.016..-0.194 m)
    add_cylinder(dark_steel, (0.0, 0.0, -0.190), (0.0, 0.0, -0.016), 0.012, 0.012, segs=8)
    add_cylinder(black, (0.0, 0.0, -0.196), (0.0, 0.0, -0.178), 0.023, 0.021, segs=10)

    # 3. Sleek chamfered matte-black hanging camera housing (Z = -0.196..-0.310 m, matching p_18/p_32/p_33)
    add_beveled_box(black, (0.0, 0.0, -0.253), (0.156, 0.146, 0.114), bevel=0.010, segments=1)
    # Recessed dark-steel front optical bezel plate & sleek side mounting bosses
    add_box(dark_steel, (0.0, -0.072, -0.255), (0.116, 0.008, 0.078))
    for sx in (-1, 1):
        add_cylinder(dark_steel, (sx * 0.076, 0.0, -0.248), (sx * 0.084, 0.0, -0.248), 0.011, segs=6)

    # 4. Smoked glass optical dome lens protruding smoothly beneath housing + recessed front aisle lens aperture
    add_cylinder(dark_steel, (0.0, -0.074, -0.255), (0.0, -0.083, -0.255), 0.025, 0.022, segs=10)
    add_cylinder(dome, (0.0, -0.081, -0.255), (0.0, -0.086, -0.255), 0.019, 0.017, segs=10)
    bmesh.ops.create_uvsphere(
        dome,
        u_segments=10,
        v_segments=5,
        radius=0.048,
        matrix=Matrix.Translation((0.0, -0.008, -0.298)),
    )

    return ab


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

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

    specs = [
        ("mtr-platform-fan.glb", build_platform_fan, (0.0, 0.0, 2.0)),
        ("mtr-fire-cabinet.glb", build_fire_cabinet, (2.0, 0.0, 0.0)),
        ("mtr-station-kiosk.glb", build_station_kiosk, (4.0, 0.0, 0.0)),
        ("mtr-lift-panel.glb", build_lift_panel, (6.5, 0.0, 0.0)),
        ("mtr-cctv-aisle.glb", build_cctv_aisle, (9.0, 0.0, 2.0)),
    ]

    if args.only:
        only_set = set(args.only)
        specs = [s for s in specs if s[0] in only_set]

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

    if args.blend_out:
        blend_out = Path(args.blend_out).resolve()
        blend_out.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_out), compress=True)
        report["blend"] = str(blend_out)

    report["total_tris"] = total_tris
    report["total_bytes"] = total_bytes
    report["total_kb"] = round(total_bytes / 1024.0, 2)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
