"""Build an authentic Hong Kong MTR Urban Lines Metro-Cammell EMU (M-Train) car in Blender 4.0.2.

Target asset:
    public/models/mongkok/mtr-train-car.glb

Real-world Hong Kong MTR M-Train (Tsuen Wan Line / Kwun Tong Line, 1979-present) dimensions:
- Overall modular car length (over gangway bellows): 22.50 m  (body shell 22.00 m + 0.25 m bellows each end)
- Overall body width at waist:                       3.116 m  (curved Metro-Cammell tumblehome upper profile)
- Overall height above rail (to HVAC crest):         3.700 m  (roof crown 3.63 m, HVAC top 3.70 m above rail)
- Floor height above rail (level boarding):          1.050 m  (aligned cleanly to Mong Kok rails at y = -1.05 m)
- Doors per side:                                    5 double-leaf pocket sliding doors at 4.50 m centers
  (1.40 m wide x 1.95 m tall clear opening; longitudinal centers at -9.00, -4.50, 0.00, +4.50, +9.00 m)
- Track gauge / wheel spacing:                       1.44 m centers (wheels at X = +/-0.72 m, D = 0.85 m over flange)
- Bogies:                                            2 twin-axle Bo-Bo bogies at +/-7.60 m pivot, 2.50 m wheelbase

Coordinate & Origin Convention (exported glTF 2.0 Y-up / Three.js):
- X: Transverse width  [-1.558 m, +1.558 m]  (origin X = 0 on car longitudinal centerline)
- Y: Vertical height   [-1.050 m, +2.650 m]  (origin Y = 0 flush with cabin & Mong Kok platform floor;
                                               wheels rest cleanly on track rails at Y = -1.050 m)
- Z: Longitudinal track axis [-11.250 m, +11.250 m] (origin Z = 0 at car midpoint; tiles seamlessly every 22.50 m)

Materials (7 merged meshes — minimal draw calls, named for resources.js PMREM + emissive binding):
- MTR_TrainBody      Brushed stainless silver-grey aluminum exterior
- MTR_TrainStripe    Iconic MTR crimson-red waist stripe (#b81d18), red grab-pole sleeves & hand-strap loops
- MTR_TrainWindow    Tinted semi-transparent dark passenger & door glazing
- MTR_TrainInterior  Warm-lit cream/silver cabin lining, curved ceiling cove, floor & end bulkheads
- MTR_TrainLight     Bright white glowing linear interior cabin ceiling light diffusers
- MTR_TrainSteel     Polished stainless vertical grab poles, overhead handrails, bench seats & sills
- MTR_TrainDark      Bogies, wheels, roof HVAC pods, dark grey window band, rubber door seals & gangway bellows

Usage:
    blender --background --python scripts/blender/build_mtr_train.py
    blender --background --python scripts/blender/build_mtr_train.py -- --out public/models/mongkok/mtr-train-car.glb
"""
import argparse
import json
import math
import struct
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

TAU = math.tau

# --------------------------------------------------------------------- Core Real-World Dimensions (meters)
CAR_PITCH_LEN = 22.50       # Total length over gangway bellows (glTF Z / Blender Y: -11.25 .. +11.25)
BODY_LEN = 22.00            # Aluminum body shell length (-11.00 .. +11.00)
HALF_BODY = BODY_LEN * 0.5  # 11.00 m
HALF_PITCH = CAR_PITCH_LEN * 0.5  # 11.25 m

MAX_HALF_W = 1.558          # 3.116 m overall width at waist belly
WALL_THICK = 0.095          # Structural side wall thickness (outer skin to interior lining)

RAIL_Z = -1.050             # Wheel lowest contact (glTF Y = -1.05 m)
FLOOR_Z = 0.000             # Cabin floor level, flush with Mong Kok platform floor (glTF Y = 0.00 m)
SKIRT_Z = -0.220            # Bottom edge of curved aluminum body skirt
STRIPE_Z0 = 0.760           # Bottom of iconic MTR crimson-red waist stripe
STRIPE_Z1 = 0.890           # Top of iconic MTR crimson-red waist stripe
WBAND_Z0 = 0.945            # Bottom of dark-grey window band
WBAND_Z1 = 1.885            # Top of dark-grey window band
WIN_Z0 = 0.975              # Clear rounded window bottom
WIN_Z1 = 1.855              # Clear rounded window top
DOOR_Z1 = 1.950             # Clear doorway height (1.95 m)
CANTRAIL_Z = 2.140          # Top of tumblehome side wall / roof shoulder start
ROOF_CREST_Z = 2.580        # Arched roof crown
HVAC_TOP_Z = 2.650          # Flush/low-profile HVAC pod top (total height 3.700 m above rail)

DOOR_CENTERS = (-9.00, -4.50, 0.00, 4.50, 9.00)  # 5 doors per side at exact 4.50 m centers
DOOR_W = 1.40               # Clear doorway width (1.40 m)
DOOR_HALF_W = DOOR_W * 0.5  # 0.70 m

BOGIE_CENTERS = (-7.60, 7.60)
BOGIE_WHEELBASE = 2.50
WHEEL_TREAD_R = 0.405       # 810 mm tread diameter (within M-Train 775-850 mm spec)
WHEEL_FLANGE_R = 0.425      # 850 mm flange diameter -> bottom sits cleanly at exact Z = -1.050 m
WHEEL_GAUGE_HALF = 0.720    # 1.44 m rail center spacing (matches Mong Kok chunk.js track rails)


# --------------------------------------------------------------------- Materials
# Linear RGB values tuned for Blender AgX + Three.js ACESFilmic + PMREM envMap binding.
MAT_SPECS = {
    # name: (base_rgb_linear, metallic, roughness, alpha, emit_rgb, emit_strength)
    "MTR_TrainBody": ((0.80, 0.82, 0.84), 0.84, 0.25, 1.0, None, 0.0),
    # Iconic MTR crimson red (#b81d18) in linear RGB
    "MTR_TrainStripe": ((0.50, 0.016, 0.011), 0.05, 0.22, 1.0, None, 0.0),
    "MTR_TrainWindow": ((0.055, 0.078, 0.095), 0.14, 0.06, 0.34, None, 0.0),
    "MTR_TrainInterior": ((0.91, 0.895, 0.855), 0.04, 0.30, 1.0, (0.96, 0.94, 0.88), 0.42),
    "MTR_TrainLight": ((1.0, 0.99, 0.96), 0.0, 0.14, 1.0, (1.0, 0.98, 0.93), 3.6),
    "MTR_TrainSteel": ((0.84, 0.85, 0.86), 0.94, 0.18, 1.0, None, 0.0),
    "MTR_TrainDark": ((0.088, 0.094, 0.104), 0.34, 0.44, 1.0, None, 0.0),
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


# --------------------------------------------------------------------- Smooth Tumblehome & Roof Profile
def body_hw(z):
    """Exact C1-smooth Metro-Cammell half-width x(z) for z in [SKIRT_Z, CANTRAIL_Z]."""
    if z <= FLOOR_Z:
        t = max(0.0, min(1.0, (FLOOR_Z - z) / (FLOOR_Z - SKIRT_Z)))
        return 1.552 - 0.112 * (t ** 1.8)
    if z <= 0.42:
        t = z / 0.42
        return 1.552 + 0.006 * math.sin(t * math.pi * 0.5)
    t = max(0.0, min(1.0, (z - 0.42) / (CANTRAIL_Z - 0.42)))
    return MAX_HALF_W - 0.168 * (t ** 1.75)


def roof_profile_pts(segs=7):
    """Return smooth cubic-Bezier roof arch points (x >= 0, z) from cantrail to roof crest."""
    p0 = (body_hw(CANTRAIL_Z), CANTRAIL_Z)   # (1.390, 2.140)
    p1 = (1.330, 2.465)                      # Smoothly continues inward tumblehome into roof shoulder
    p2 = (0.680, ROOF_CREST_Z)               # Broad curved metro roof crown
    p3 = (0.000, ROOF_CREST_Z)               # Roof centerline crest
    pts = []
    for i in range(segs + 1):
        u = i / segs
        om = 1.0 - u
        x = (om ** 3) * p0[0] + 3 * (om ** 2) * u * p1[0] + 3 * om * (u ** 2) * p2[0] + (u ** 3) * p3[0]
        z = (om ** 3) * p0[1] + 3 * (om ** 2) * u * p1[1] + 3 * om * (u ** 2) * p2[1] + (u ** 3) * p3[1]
        pts.append((x, z))
    return pts


def roof_z_at_x(x_abs):
    """Interpolate outer roof height z for a given |x| <= 1.39 m."""
    pts = roof_profile_pts(24)
    if x_abs >= pts[0][0]:
        return pts[0][1]
    if x_abs <= 0.0:
        return pts[-1][1]
    for i in range(len(pts) - 1):
        x0, z0 = pts[i]
        x1, z1 = pts[i + 1]
        if x0 >= x_abs >= x1:
            t = (x0 - x_abs) / max(x0 - x1, 1e-6)
            return z0 + t * (z1 - z0)
    return ROOF_CREST_Z


# --------------------------------------------------------------------- Geometry Helpers
def add_poly_oriented(bm, pts, outward_hint):
    """Create a triangle or quad face whose normal aligns positively with `outward_hint`."""
    vecs = [Vector(p) for p in pts]
    n = (vecs[1] - vecs[0]).cross(vecs[-1] - vecs[0])
    if n.length < 1e-10:
        return None
    ordered = pts if n.dot(Vector(outward_hint)) >= 0.0 else list(reversed(pts))
    verts = [bm.verts.new(p) for p in ordered]
    try:
        return bm.faces.new(verts)
    except ValueError:
        return None


def add_quad_oriented(bm, p0, p1, p2, p3, outward_hint):
    return add_poly_oriented(bm, [p0, p1, p2, p3], outward_hint)


def add_tri_oriented(bm, p0, p1, p2, outward_hint):
    return add_poly_oriented(bm, [p0, p1, p2], outward_hint)


def add_box(bm, center, size, rot=None):
    rot_m = Matrix.Identity(4) if rot is None else rot.to_4x4()
    m = Matrix.Translation(center) @ rot_m @ Matrix.Diagonal((size[0] * 0.5, size[1] * 0.5, size[2] * 0.5, 1.0))
    res = bmesh.ops.create_cube(bm, size=2.0, matrix=m)
    return res["verts"]


def add_beveled_box(bm, center, size, bevel=0.012, segments=1, rot=None):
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


def add_loft(bm, ring_pts, closed_u=True, cap_start=True, cap_end=True, outward_center=None):
    """Loft a smooth surface through a sequence of 3D point rings."""
    if len(ring_pts) < 2:
        return []
    rings = [[bm.verts.new(p) for p in ring] for ring in ring_pts]
    n_p = len(rings[0])
    created_faces = []
    for ir in range(len(rings) - 1):
        r0, r1 = rings[ir], rings[ir + 1]
        u_count = n_p if closed_u else (n_p - 1)
        for ip in range(u_count):
            jp = (ip + 1) % n_p
            try:
                f = bm.faces.new([r0[ip], r0[jp], r1[jp], r1[ip]])
                created_faces.append(f)
            except ValueError:
                pass
    if cap_start and closed_u and n_p >= 3:
        try:
            created_faces.append(bm.faces.new(list(reversed(rings[0]))))
        except ValueError:
            pass
    if cap_end and closed_u and n_p >= 3:
        try:
            created_faces.append(bm.faces.new(rings[-1]))
        except ValueError:
            pass
    if outward_center is not None and created_faces:
        c = Vector(outward_center)
        flip = []
        for f in created_faces:
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - c) < 0.0:
                flip.append(f)
        if flip:
            bmesh.ops.reverse_faces(bm, faces=flip)
    return rings


def add_curved_tube(bm, pts, radius, segs=6, cap_start=True, cap_end=True):
    """Sweep a circular handrail tube smoothly along a 3D polyline using parallel transport."""
    n = len(pts)
    if n < 2:
        return
    vecs = [Vector(p) for p in pts]
    tangents = []
    for i in range(n):
        t = (vecs[1] - vecs[0]) if i == 0 else ((vecs[-1] - vecs[-2]) if i == n - 1 else (vecs[i + 1] - vecs[i - 1]))
        tangents.append(t.normalized() if t.length > 1e-7 else Vector((0.0, 0.0, 1.0)))

    up = Vector((0.0, 0.0, 1.0)) if abs(tangents[0].z) < 0.92 else Vector((1.0, 0.0, 0.0))
    normal = tangents[0].cross(up).normalized()
    binormal = tangents[0].cross(normal).normalized()

    ring_pts = []
    for i in range(n):
        if i > 0:
            prev_t, curr_t = tangents[i - 1], tangents[i]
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
            ring.append(vecs[i] + normal * (math.cos(ang) * radius) + binormal * (math.sin(ang) * radius))
        ring_pts.append(ring)

    rings = add_loft(bm, ring_pts, closed_u=True, cap_start=cap_start, cap_end=cap_end)
    faces = list({f for r in rings for v in r for f in v.link_faces})
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def add_curved_side_strip(bm, side, y0, y1, z_levels, inset=0.0, inward=False):
    """Build a smoothly curved vertical panel along Y=[y0, y1] following `body_hw(z) - inset`."""
    out_x = -side if inward else side
    out_hint = (out_x, 0.0, 0.0)
    for i in range(len(z_levels) - 1):
        za, zb = z_levels[i], z_levels[i + 1]
        xa = side * (body_hw(za) - inset)
        xb = side * (body_hw(zb) - inset)
        add_quad_oriented(
            bm,
            (xa, y0, za),
            (xa, y1, za),
            (xb, y1, zb),
            (xb, y0, zb),
            out_hint,
        )


def add_watertight_rounded_surround(bm, side, y_out0, y_out1, z_out0, z_out1, corner_arcs, inset, inward=False):
    """Fill the exact 100%-watertight region between outer rectangle and 4 rounded corner arcs.

    Uses exact outer rectangle corners so ZERO corner slits can ever appear!
    `corner_arcs` is a list of 4 arcs [BR, TR, TL, BL], each a list of (y, z) points in CCW order.
    """
    out_hint = (-side if inward else side, 0.0, 0.0)
    rect_corners = [
        (y_out1, z_out0),  # BR
        (y_out1, z_out1),  # TR
        (y_out0, z_out1),  # TL
        (y_out0, z_out0),  # BL
    ]

    def pt3(y, z):
        return (side * (body_hw(z) - inset), y, z)

    for c_idx in range(4):
        rc = rect_corners[c_idx]
        rc_next = rect_corners[(c_idx + 1) % 4]
        arc = corner_arcs[c_idx]
        arc_next = corner_arcs[(c_idx + 1) % 4]

        # Corner fan triangles from exact outer rectangle corner to each arc segment
        for k in range(len(arc) - 1):
            add_tri_oriented(bm, pt3(*rc), pt3(*arc[k]), pt3(*arc[k + 1]), out_hint)

        # Straight edge quad bridging from end of this corner arc to start of next corner arc
        add_quad_oriented(bm, pt3(*rc), pt3(*rc_next), pt3(*arc_next[0]), pt3(*arc[-1]), out_hint)


def build_corner_arcs_yz(y0, y1, z0, z1, r, corner_segs=2):
    """Return 4 CCW corner arcs [BR, TR, TL, BL] of (y, z) points for a rounded rectangle."""
    r = min(r, (y1 - y0) * 0.45, (z1 - z0) * 0.45)
    specs = [
        (y1 - r, z0 + r, -math.pi * 0.5, 0.0),          # BR
        (y1 - r, z1 - r, 0.0, math.pi * 0.5),           # TR
        (y0 + r, z1 - r, math.pi * 0.5, math.pi),       # TL
        (y0 + r, z0 + r, math.pi, math.pi * 1.5),       # BL
    ]
    arcs = []
    for cy, cz, a0, a1 in specs:
        arc = []
        for k in range(corner_segs + 1):
            a = a0 + (k / corner_segs) * (a1 - a0)
            arc.append((cy + math.cos(a) * r, cz + math.sin(a) * r))
        arcs.append(arc)
    return arcs


def add_rounded_window_aperture(
    bm_surround,
    bm_frame,
    bm_glass,
    side,
    y_outer0,
    y_outer1,
    z_outer0,
    z_outer1,
    y_win0,
    y_win1,
    z_win0,
    z_win1,
    corner_r,
    outer_inset,
    inner_inset,
    bm_inner_surround=None,
    corner_segs=2,
):
    """Build a 100%-watertight curved panel with a rounded-corner window cutout, dark reveal, and tinted glass."""
    corner_arcs = build_corner_arcs_yz(y_win0, y_win1, z_win0, z_win1, corner_r, corner_segs=corner_segs)
    inner_loop = [pt for arc in corner_arcs for pt in arc]
    n = len(inner_loop)
    cy_mid = 0.5 * (y_win0 + y_win1)
    cz_mid = 0.5 * (z_win0 + z_win1)

    # 1. Outer watertight surround (facing outward)
    add_watertight_rounded_surround(
        bm_surround, side, y_outer0, y_outer1, z_outer0, z_outer1, corner_arcs, outer_inset, inward=False
    )

    # 2. Optional interior lining watertight surround (facing inward toward cabin)
    if bm_inner_surround is not None:
        add_watertight_rounded_surround(
            bm_inner_surround, side, y_outer0, y_outer1, z_outer0, z_outer1, corner_arcs, inner_inset, inward=True
        )

    # 3. Clean recessed dark rubber glazing reveal bridging outer_inset -> inner_inset (single continuous ring!)
    out_hint = (side, 0.0, 0.0)
    for i in range(n):
        j = (i + 1) % n
        iy0, iz0 = inner_loop[i]
        iy1, iz1 = inner_loop[j]
        to_center = (0.0, cy_mid - 0.5 * (iy0 + iy1), cz_mid - 0.5 * (iz0 + iz1))
        add_quad_oriented(
            bm_frame,
            (side * (body_hw(iz0) - outer_inset), iy0, iz0),
            (side * (body_hw(iz1) - outer_inset), iy1, iz1),
            (side * (body_hw(iz1) - inner_inset), iy1, iz1),
            (side * (body_hw(iz0) - inner_inset), iy0, iz0),
            to_center,
        )

    # 4. Thin curved tinted glass pane cleanly inset inside aperture (ZERO z-fighting!)
    glass_mid = 0.5 * (outer_inset + inner_inset)
    g_y0, g_y1 = y_win0 + 0.004, y_win1 - 0.004
    g_z0, g_z1 = z_win0 + 0.004, z_win1 - 0.004
    z_bands = [g_z0, 0.5 * (g_z0 + g_z1), g_z1]
    add_curved_side_strip(bm_glass, side, g_y0, g_y1, z_bands, inset=glass_mid - 0.004, inward=False)
    add_curved_side_strip(bm_glass, side, g_y0, g_y1, z_bands, inset=glass_mid + 0.004, inward=True)


# --------------------------------------------------------------------- Asset Builder
def apply_continuous_uvs(bm, scale=0.35):
    """Assign smooth seam-free per-vertex UV0 coordinates (zero UV-seam vertex splitting in glTF)."""
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            # Continuous wrap along car length (Y) and girth (Z + |X|) -> smooth across tumblehome, roof & tubes
            loop[uv_layer].uv = (co.y * scale, (co.z + abs(co.x)) * scale)


class TrainBuilder:
    def __init__(self, name="MTR_MTrain_Car", smooth_angle_deg=52.0):
        self.name = name
        self.smooth_angle_deg = smooth_angle_deg
        self.parts = {}

    def bm(self, mat_name):
        if mat_name not in self.parts:
            self.parts[mat_name] = bmesh.new()
        return self.parts[mat_name]

    def build(self):
        root = bpy.data.objects.new(self.name, None)
        root["managed"] = True
        bpy.context.scene.collection.objects.link(root)

        total_tris = 0
        per_mat = {}
        for mat_name, bm in self.parts.items():
            # Weld coincident vertices across adjacent curved strips -> silky smooth tumblehome normals & compact GLB!
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0004)
            apply_continuous_uvs(bm)
            mesh = bpy.data.meshes.new(f"{self.name}_{mat_name}")
            bm.to_mesh(mesh)
            bm.free()
            for poly in mesh.polygons:
                poly.use_smooth = True
            mesh.use_auto_smooth = True
            ang = 62.0 if mat_name in ("MTR_TrainSteel", "MTR_TrainStripe") else self.smooth_angle_deg
            mesh.auto_smooth_angle = math.radians(ang)
            mesh.materials.append(get_material(mat_name))
            obj = bpy.data.objects.new(f"{self.name}_{mat_name}", mesh)
            obj["managed"] = True
            bpy.context.scene.collection.objects.link(obj)
            obj.parent = root
            mesh.calc_loop_triangles()
            tris = len(mesh.loop_triangles)
            per_mat[mat_name] = tris
            total_tris += tris
        return root, per_mat, total_tris


# --------------------------------------------------------------------- 1. Exterior Shell, Windows & Pocket Doors
def build_car_body_and_doors(tb):
    body = tb.bm("MTR_TrainBody")
    stripe = tb.bm("MTR_TrainStripe")
    dark = tb.bm("MTR_TrainDark")
    window = tb.bm("MTR_TrainWindow")
    interior = tb.bm("MTR_TrainInterior")
    steel = tb.bm("MTR_TrainSteel")

    # Longitudinal layout along Y = [-11.00, +11.00]:
    # 5 doorways centered at [-9.00, -4.50, 0.00, +4.50, +9.00], each 1.40 m wide -> [dc-0.70, dc+0.70]
    # Between adjacent doors: 3.10 m pier bay = 0.70 m pocket + 1.70 m panoramic window + 0.70 m pocket
    # At each car end (9.70 .. 11.00 = 1.30 m): 0.62 m pocket + 0.50 m end window + 0.18 m corner pier
    solid_segments = []
    window_bays = []

    solid_segments.append((-HALF_BODY, -10.82))
    window_bays.append((-10.82, -10.32, 0.075))
    solid_segments.append((-10.32, -9.70))

    for idx in range(len(DOOR_CENTERS) - 1):
        bay_y0 = DOOR_CENTERS[idx] + DOOR_HALF_W
        bay_y1 = DOOR_CENTERS[idx + 1] - DOOR_HALF_W
        w_y0 = bay_y0 + 0.70
        w_y1 = bay_y1 - 0.70
        solid_segments.append((bay_y0, w_y0))
        window_bays.append((w_y0, w_y1, 0.095))
        solid_segments.append((w_y1, bay_y1))

    solid_segments.append((9.70, 10.32))
    window_bays.append((10.32, 10.82, 0.075))
    solid_segments.append((10.82, HALF_BODY))

    z_lower_body = [SKIRT_Z, -0.11, FLOOR_Z, 0.42, STRIPE_Z0]
    z_stripe = [STRIPE_Z0, STRIPE_Z1]
    z_sill_silver = [STRIPE_Z1, WBAND_Z0]
    z_wband = [WBAND_Z0, 1.41, WBAND_Z1]
    z_upper_silver = [WBAND_Z1, DOOR_Z1, CANTRAIL_Z]

    z_int_lower = [FLOOR_Z, 0.42, WBAND_Z0]
    z_int_mid = [WBAND_Z0, 1.41, WBAND_Z1]
    z_int_upper = [WBAND_Z1, DOOR_Z1, CANTRAIL_Z]

    for side in (-1, 1):
        # A. Solid piers & door pockets
        for y0, y1 in solid_segments:
            add_curved_side_strip(body, side, y0, y1, z_lower_body, inset=0.0, inward=False)
            add_curved_side_strip(stripe, side, y0, y1, z_stripe, inset=0.0, inward=False)
            add_curved_side_strip(body, side, y0, y1, z_sill_silver, inset=0.0, inward=False)
            add_curved_side_strip(dark, side, y0, y1, z_wband, inset=0.0, inward=False)
            add_curved_side_strip(body, side, y0, y1, z_upper_silver, inset=0.0, inward=False)

            add_curved_side_strip(interior, side, y0, y1, z_int_lower, inset=WALL_THICK, inward=True)
            add_curved_side_strip(interior, side, y0, y1, z_int_mid, inset=WALL_THICK, inward=True)
            add_curved_side_strip(interior, side, y0, y1, z_int_upper, inset=WALL_THICK, inward=True)

        # B. Window bays with watertight rounded-corner cutouts
        for wy0, wy1, cr in window_bays:
            add_curved_side_strip(body, side, wy0, wy1, z_lower_body, inset=0.0, inward=False)
            add_curved_side_strip(stripe, side, wy0, wy1, z_stripe, inset=0.0, inward=False)
            add_curved_side_strip(body, side, wy0, wy1, z_sill_silver, inset=0.0, inward=False)
            add_curved_side_strip(body, side, wy0, wy1, z_upper_silver, inset=0.0, inward=False)

            add_curved_side_strip(interior, side, wy0, wy1, z_int_lower, inset=WALL_THICK, inward=True)
            add_curved_side_strip(interior, side, wy0, wy1, z_int_upper, inset=WALL_THICK, inward=True)

            add_rounded_window_aperture(
                bm_surround=dark,
                bm_frame=dark,
                bm_glass=window,
                side=side,
                y_outer0=wy0,
                y_outer1=wy1,
                z_outer0=WBAND_Z0,
                z_outer1=WBAND_Z1,
                y_win0=wy0 + 0.025,
                y_win1=wy1 - 0.025,
                z_win0=WIN_Z0,
                z_win1=WIN_Z1,
                corner_r=cr,
                outer_inset=0.0,
                inner_inset=WALL_THICK,
                bm_inner_surround=interior,
                corner_segs=2,
            )

        # C. 5 Double-Leaf Recessed Pocket Sliding Doorways per side
        for dc in DOOR_CENTERS:
            dy0, dy1 = dc - DOOR_HALF_W, dc + DOOR_HALF_W
            add_curved_side_strip(body, side, dy0, dy1, [SKIRT_Z, -0.11, FLOOR_Z], inset=0.0, inward=False)
            add_curved_side_strip(body, side, dy0, dy1, [DOOR_Z1, CANTRAIL_Z], inset=0.0, inward=False)
            add_curved_side_strip(interior, side, dy0, dy1, [DOOR_Z1, CANTRAIL_Z], inset=WALL_THICK, inward=True)

            # Doorway jambs bridging outer skin -> inner wall
            jamb_zs = [FLOOR_Z, 0.42, 0.89, 1.42, DOOR_Z1]
            for jside, jy in ((-1, dy0), (1, dy1)):
                inward_y_hint = (0.0, -jside, 0.0)
                for k in range(len(jamb_zs) - 1):
                    za, zb = jamb_zs[k], jamb_zs[k + 1]
                    add_quad_oriented(
                        dark,
                        (side * body_hw(za), jy, za),
                        (side * (body_hw(za) - WALL_THICK), jy, za),
                        (side * (body_hw(zb) - WALL_THICK), jy, zb),
                        (side * body_hw(zb), jy, zb),
                        inward_y_hint,
                    )
            # Top doorway header soffit & stainless threshold sill
            add_quad_oriented(
                dark,
                (side * body_hw(DOOR_Z1), dy0, DOOR_Z1),
                (side * body_hw(DOOR_Z1), dy1, DOOR_Z1),
                (side * (body_hw(DOOR_Z1) - WALL_THICK), dy1, DOOR_Z1),
                (side * (body_hw(DOOR_Z1) - WALL_THICK), dy0, DOOR_Z1),
                (0.0, 0.0, -1.0),
            )
            add_quad_oriented(
                steel,
                (side * body_hw(FLOOR_Z), dy0, FLOOR_Z),
                (side * body_hw(FLOOR_Z), dy1, FLOOR_Z),
                (side * (body_hw(FLOOR_Z) - WALL_THICK), dy1, FLOOR_Z),
                (side * (body_hw(FLOOR_Z) - WALL_THICK), dy0, FLOOR_Z),
                (0.0, 0.0, 1.0),
            )

            # Twin recessed pocket sliding door leaves (inset 38 mm from outer skin, 32 mm thick)
            leaf_out = 0.038
            leaf_in = 0.070
            seal_half = 0.017
            gasket_zs = [FLOOR_Z, 0.42, STRIPE_Z0, STRIPE_Z1, 1.42, DOOR_Z1]
            add_curved_side_strip(dark, side, dc - seal_half, dc + seal_half, gasket_zs, inset=leaf_out - 0.003, inward=False)
            add_curved_side_strip(dark, side, dc - seal_half, dc + seal_half, gasket_zs, inset=leaf_in + 0.003, inward=True)

            for lsign in (-1, 1):
                if lsign < 0:
                    ly0, ly1 = dy0, dc - seal_half
                else:
                    ly0, ly1 = dc + seal_half, dy1

                add_curved_side_strip(body, side, ly0, ly1, [FLOOR_Z, 0.42, STRIPE_Z0], inset=leaf_out, inward=False)
                add_curved_side_strip(stripe, side, ly0, ly1, [STRIPE_Z0, STRIPE_Z1], inset=leaf_out, inward=False)
                add_curved_side_strip(body, side, ly0, ly1, [STRIPE_Z1, WBAND_Z0], inset=leaf_out, inward=False)
                add_curved_side_strip(body, side, ly0, ly1, [WBAND_Z1, DOOR_Z1], inset=leaf_out, inward=False)

                add_curved_side_strip(steel, side, ly0, ly1, [FLOOR_Z, 0.42, WBAND_Z0], inset=leaf_in, inward=True)
                add_curved_side_strip(steel, side, ly0, ly1, [WBAND_Z1, DOOR_Z1], inset=leaf_in, inward=True)

                # Watertight tall rounded-corner door leaf window (0.43 m wide x 0.87 m tall)
                add_rounded_window_aperture(
                    bm_surround=body,
                    bm_frame=dark,
                    bm_glass=window,
                    side=side,
                    y_outer0=ly0,
                    y_outer1=ly1,
                    z_outer0=WBAND_Z0,
                    z_outer1=WBAND_Z1,
                    y_win0=ly0 + 0.115,
                    y_win1=ly1 - 0.115,
                    z_win0=WIN_Z0 + 0.01,
                    z_win1=WIN_Z1 + 0.015,
                    corner_r=0.068,
                    outer_inset=leaf_out,
                    inner_inset=leaf_in,
                    bm_inner_surround=steel,
                    corner_segs=1,
                )

        # D. Full-length cantrail aluminum rain-drip gutter rail along z = CANTRAIL_Z - 0.015
        gx = side * (body_hw(CANTRAIL_Z) + 0.012)
        add_box(body, (gx, 0.0, CANTRAIL_Z - 0.015), (0.026, BODY_LEN, 0.020))

    # E. Smooth Arched Outer Roof Shell spanning full 22.00 m length
    r_pts = roof_profile_pts(segs=6)
    full_roof_xz = [(-x, z) for (x, z) in r_pts] + [(x, z) for (x, z) in reversed(r_pts[:-1])]
    roof_y_cuts = [-HALF_BODY, -5.5, 0.0, 5.5, HALF_BODY]
    for iy in range(len(roof_y_cuts) - 1):
        ya, yb = roof_y_cuts[iy], roof_y_cuts[iy + 1]
        for k in range(len(full_roof_xz) - 1):
            x0, z0 = full_roof_xz[k]
            x1, z1 = full_roof_xz[k + 1]
            add_quad_oriented(
                body,
                (x0, ya, z0),
                (x1, ya, z1),
                (x1, yb, z1),
                (x0, yb, z0),
                (0.5 * (x0 + x1) * 0.4, 0.0, 0.5 * (z0 + z1) - 1.5),
            )

    # F. Underfloor chassis belly pan closing bottom cleanly at SKIRT_Z
    skirt_hw = body_hw(SKIRT_Z)
    add_quad_oriented(
        dark,
        (-skirt_hw, -HALF_BODY, SKIRT_Z),
        (skirt_hw, -HALF_BODY, SKIRT_Z),
        (skirt_hw, HALF_BODY, SKIRT_Z),
        (-skirt_hw, HALF_BODY, SKIRT_Z),
        (0.0, 0.0, -1.0),
    )


# --------------------------------------------------------------------- 2. Car-End Bulkheads & Gangway Bellows
def build_end_bulkheads_and_gangways(tb):
    body = tb.bm("MTR_TrainBody")
    interior = tb.bm("MTR_TrainInterior")
    steel = tb.bm("MTR_TrainSteel")
    dark = tb.bm("MTR_TrainDark")

    gw_half = 0.68
    gw_top = 2.02
    r_pts = roof_profile_pts(segs=6)

    for end_sign in (-1, 1):
        y_ext = end_sign * HALF_BODY
        y_int = end_sign * (HALF_BODY - 0.10)
        ext_hint = (0.0, end_sign, 0.0)
        int_hint = (0.0, -end_sign, 0.0)

        z_wall_cuts = [SKIRT_Z, FLOOR_Z, 0.42, STRIPE_Z0, STRIPE_Z1, 1.45, gw_top, CANTRAIL_Z]
        for side in (-1, 1):
            for k in range(len(z_wall_cuts) - 1):
                za, zb = z_wall_cuts[k], z_wall_cuts[k + 1]
                add_quad_oriented(
                    body,
                    (side * gw_half, y_ext, za),
                    (side * body_hw(za), y_ext, za),
                    (side * body_hw(zb), y_ext, zb),
                    (side * gw_half, y_ext, zb),
                    ext_hint,
                )
                if za >= FLOOR_Z:
                    add_quad_oriented(
                        interior,
                        (side * gw_half, y_int, za),
                        (side * (body_hw(za) - WALL_THICK), y_int, za),
                        (side * (body_hw(zb) - WALL_THICK), y_int, zb),
                        (side * gw_half, y_int, zb),
                        int_hint,
                    )

        # Lower skirt plate beneath gangway threshold
        add_quad_oriented(
            dark,
            (-gw_half, y_ext, SKIRT_Z),
            (gw_half, y_ext, SKIRT_Z),
            (gw_half, y_ext, FLOOR_Z),
            (-gw_half, y_ext, FLOOR_Z),
            ext_hint,
        )

        # Header panel above gangway opening
        add_quad_oriented(
            body,
            (-gw_half, y_ext, gw_top),
            (gw_half, y_ext, gw_top),
            (gw_half, y_ext, CANTRAIL_Z),
            (-gw_half, y_ext, CANTRAIL_Z),
            ext_hint,
        )
        add_quad_oriented(
            interior,
            (-gw_half, y_int, gw_top),
            (gw_half, y_int, gw_top),
            (gw_half, y_int, CANTRAIL_Z),
            (-gw_half, y_int, CANTRAIL_Z),
            int_hint,
        )

        # Clean non-degenerate roof gable cap closing the domed roof end
        for side in (-1, 1):
            for k in range(len(r_pts) - 1):
                x0, z0 = r_pts[k]
                x1, z1 = r_pts[k + 1]
                if k == 0:
                    add_tri_oriented(
                        body,
                        (side * x0, y_ext, CANTRAIL_Z),
                        (side * x1, y_ext, CANTRAIL_Z),
                        (side * x1, y_ext, z1),
                        ext_hint,
                    )
                else:
                    add_quad_oriented(
                        body,
                        (side * x0, y_ext, CANTRAIL_Z),
                        (side * x1, y_ext, CANTRAIL_Z),
                        (side * x1, y_ext, z1),
                        (side * x0, y_ext, z0),
                        ext_hint,
                    )

        # Stainless-steel interior gangway arch frame & floor bridge plate
        add_box(steel, (-gw_half - 0.025, 0.5 * (y_ext + y_int), gw_top * 0.5), (0.05, 0.12, gw_top))
        add_box(steel, (gw_half + 0.025, 0.5 * (y_ext + y_int), gw_top * 0.5), (0.05, 0.12, gw_top))
        add_box(steel, (0.0, 0.5 * (y_ext + y_int), gw_top + 0.025), (gw_half * 2 + 0.10, 0.12, 0.05))
        add_box(steel, (0.0, end_sign * (HALF_BODY + 0.125), FLOOR_Z - 0.015), (gw_half * 2.0, 0.25, 0.03))

        # Articulated 2-pleat accordion dark rubber exterior gangway bellows extending cleanly to +/-11.25 m
        y_bellow_mid = end_sign * (HALF_BODY + 0.125)
        y_tip = end_sign * HALF_PITCH
        for irib in range(2):
            y_c = y_ext + end_sign * ((irib + 0.5) / 2.0) * (HALF_PITCH - HALF_BODY)
            rib_len = (HALF_PITCH - HALF_BODY) / 2.0 - 0.012
            add_box(dark, (-gw_half - 0.055, y_c, gw_top * 0.5 + 0.03), (0.11, rib_len, gw_top + 0.10))
            add_box(dark, (gw_half + 0.055, y_c, gw_top * 0.5 + 0.03), (0.11, rib_len, gw_top + 0.10))
            add_box(dark, (0.0, y_c, gw_top + 0.075), (gw_half * 2 + 0.22, rib_len, 0.10))

        # Underfloor Scharfenberg-style inter-car coupler bar & head at z = -0.46 m
        add_cylinder(dark, (0.0, y_ext - end_sign * 0.25, -0.46), (0.0, y_tip - end_sign * 0.06, -0.46), 0.065, segs=6)
        add_box(dark, (0.0, y_tip - end_sign * 0.055, -0.46), (0.28, 0.11, 0.22))
        for side in (-1, 1):
            add_box(dark, (side * 1.10, y_bellow_mid - end_sign * 0.04, -0.10), (0.26, 0.14, 0.14))


# --------------------------------------------------------------------- 3. Roof HVAC Pods & Roof Conduits
def build_roof_equipment(tb):
    body = tb.bm("MTR_TrainBody")
    dark = tb.bm("MTR_TrainDark")

    # Twin low-profile Metro-Cammell roof HVAC pods; top strictly at HVAC_TOP_Z = 2.650 m
    for hy in (-4.50, 4.50):
        pod_len = 3.80
        pod_w = 1.84
        pod_z0 = roof_z_at_x(pod_w * 0.5) - 0.04
        pod_h = HVAC_TOP_Z - pod_z0
        pod_zc = pod_z0 + pod_h * 0.5

        add_beveled_box(body, (0.0, hy, pod_zc), (pod_w, pod_len, pod_h), bevel=0.025, segments=1)
        for side in (-1, 1):
            add_box(dark, (side * (pod_w * 0.5 + 0.004), hy, pod_zc - 0.005), (0.016, pod_len - 0.44, pod_h * 0.52))
            for s_idx in range(-2, 3):
                add_box(body, (side * (pod_w * 0.5 + 0.012), hy + s_idx * 0.65, pod_zc - 0.005), (0.008, 0.024, pod_h * 0.50))
        # Twin condenser fan grilles flush with HVAC_TOP_Z = 2.650 m
        for fy in (hy - 0.92, hy + 0.92):
            add_cylinder(dark, (0.0, fy, HVAC_TOP_Z - 0.024), (0.0, fy, HVAC_TOP_Z), 0.50, segs=10)
            add_box(body, (0.0, fy, HVAC_TOP_Z - 0.004), (0.94, 0.04, 0.008))

    # Longitudinal rooftop high-voltage busbar conduit trays
    for side in (-1, 1):
        cx = side * 0.62
        cz = roof_z_at_x(0.62) + 0.018
        add_box(dark, (cx, 0.0, cz), (0.075, BODY_LEN - 0.60, 0.036))

    # Central low-profile roof air-exhaust vent box at Y = 0.00
    v_z0 = roof_z_at_x(0.60) - 0.02
    v_h = (HVAC_TOP_Z - 0.02) - v_z0
    add_box(dark, (0.0, 0.0, v_z0 + v_h * 0.5), (1.16, 1.35, v_h))


# --------------------------------------------------------------------- 4. Bogies, Wheels & Underframe Equipment
def build_undercarriage(tb):
    dark = tb.bm("MTR_TrainDark")
    steel = tb.bm("MTR_TrainSteel")

    # Exact axle height so lowest point of flanged wheel rests cleanly at RAIL_Z = -1.050 m!
    axle_z = RAIL_Z + WHEEL_FLANGE_R  # -1.050 + 0.425 = -0.625 m

    for by in BOGIE_CENTERS:
        for ay_off in (-BOGIE_WHEELBASE * 0.5, BOGIE_WHEELBASE * 0.5):
            ay = by + ay_off
            add_cylinder(dark, (-0.98, ay, axle_z), (0.98, ay, axle_z), 0.072, segs=6, cap=False)

            for side in (-1, 1):
                wx = side * WHEEL_GAUGE_HALF
                # Brushed-steel wheel tread (810 mm dia) + inner rail flange (850 mm dia, bottom exact -1.050 m)
                add_cylinder(steel, (wx - 0.060, ay, axle_z), (wx + 0.060, ay, axle_z), WHEEL_TREAD_R, segs=12, cap=True)
                flange_x = wx - side * 0.056
                add_cylinder(dark, (flange_x - 0.015, ay, axle_z), (flange_x + 0.015, ay, axle_z), WHEEL_FLANGE_R, segs=12, cap=False)

                # Primary axlebox & chevron suspension block
                ax_x = side * 0.98
                add_box(dark, (ax_x, ay, axle_z + 0.06), (0.18, 0.30, 0.40))

        # Bogie side beams, secondary air-springs, bolster & traction motors
        for side in (-1, 1):
            sx = side * 0.98
            add_box(dark, (sx, by, axle_z + 0.16), (0.15, BOGIE_WHEELBASE + 0.62, 0.22))
            add_cylinder(dark, (sx, by, axle_z + 0.27), (sx, by, SKIRT_Z + 0.02), 0.21, segs=8, cap=False)
        add_box(dark, (0.0, by, axle_z + 0.20), (2.10, 0.56, 0.24))
        for tm_off in (-0.58, 0.58):
            add_cylinder(dark, (-0.50, by + tm_off, axle_z), (0.50, by + tm_off, axle_z), 0.23, segs=6, cap=True)

    # Underfloor GTO chopper traction / auxiliary / battery / brake equipment enclosures
    equip_specs = [
        (-0.84, -3.45, 0.78, 2.30, 0.54),
        (-0.84, -0.55, 0.78, 2.65, 0.56),
        (-0.84,  2.55, 0.76, 2.40, 0.50),
        ( 0.84, -3.35, 0.78, 2.50, 0.54),
        ( 0.84, -0.25, 0.76, 2.20, 0.52),
        ( 0.84,  2.70, 0.74, 2.25, 0.48),
        ( 0.00,  0.00, 0.76, 8.80, 0.36),
    ]
    for ex, ey, ew, el, eh in equip_specs:
        add_box(dark, (ex, ey, SKIRT_Z - eh * 0.5 + 0.01), (ew, el, eh))

    for ry in (-4.85, 4.45):
        add_cylinder(dark, (-0.55, ry, -0.62), (0.55, ry, -0.62), 0.16, segs=8, cap=True)


# --------------------------------------------------------------------- 5. Warm-Lit Interior Cabin
def build_interior_cabin(tb):
    interior = tb.bm("MTR_TrainInterior")
    light = tb.bm("MTR_TrainLight")
    steel = tb.bm("MTR_TrainSteel")
    stripe = tb.bm("MTR_TrainStripe")
    dark = tb.bm("MTR_TrainDark")

    int_floor_hw = body_hw(FLOOR_Z) - WALL_THICK
    y_int_0 = -HALF_BODY + 0.10
    y_int_1 = HALF_BODY - 0.10

    # A. Interior Saloon Floor (exact Y = 0.000 m flush with Mong Kok platform floor)
    add_quad_oriented(
        interior,
        (-int_floor_hw, y_int_0, FLOOR_Z),
        (int_floor_hw, y_int_0, FLOOR_Z),
        (int_floor_hw, y_int_1, FLOOR_Z),
        (-int_floor_hw, y_int_1, FLOOR_Z),
        (0.0, 0.0, 1.0),
    )

    # Subtle dark non-slip threshold mat strips inside each doorway (3 mm proud, clean single quad!)
    for dc in DOOR_CENTERS:
        mh = DOOR_HALF_W - 0.06
        mw = int_floor_hw * 0.98
        add_quad_oriented(
            dark,
            (-mw, dc - mh, FLOOR_Z + 0.003),
            (mw, dc - mh, FLOOR_Z + 0.003),
            (mw, dc + mh, FLOOR_Z + 0.003),
            (-mw, dc + mh, FLOOR_Z + 0.003),
            (0.0, 0.0, 1.0),
        )

    # B. Smooth Curved Interior Ceiling Cove + Twin Linear Glowing Light Diffusers + Central AC Duct
    cove_pts = [
        (body_hw(CANTRAIL_Z) - WALL_THICK, CANTRAIL_Z),
        (1.06, 2.22),
        (0.68, 2.275),
    ]
    ceil_y_cuts = [y_int_0, 0.0, y_int_1]

    for iy in range(len(ceil_y_cuts) - 1):
        ya, yb = ceil_y_cuts[iy], ceil_y_cuts[iy + 1]
        for side in (-1, 1):
            for k in range(len(cove_pts) - 1):
                x0, z0 = cove_pts[k]
                x1, z1 = cove_pts[k + 1]
                add_quad_oriented(
                    interior,
                    (side * x0, ya, z0),
                    (side * x1, ya, z1),
                    (side * x1, yb, z1),
                    (side * x0, yb, z0),
                    (-side * 0.25, 0.0, -1.0),
                )
            # Linear glowing cabin ceiling light strip
            add_quad_oriented(
                light,
                (side * 0.68, ya, 2.275),
                (side * 0.45, ya, 2.310),
                (side * 0.45, yb, 2.310),
                (side * 0.68, yb, 2.275),
                (-side * 0.15, 0.0, -1.0),
            )
            add_quad_oriented(
                interior,
                (side * 0.45, ya, 2.310),
                (side * 0.16, ya, 2.335),
                (side * 0.16, yb, 2.335),
                (side * 0.45, yb, 2.310),
                (0.0, 0.0, -1.0),
            )
        add_quad_oriented(
            dark,
            (-0.16, ya, 2.335),
            (0.16, ya, 2.335),
            (0.16, yb, 2.335),
            (-0.16, yb, 2.335),
            (0.0, 0.0, -1.0),
        )

    # Illuminated interior MTR route-map panels above every doorway
    for side in (-1, 1):
        map_x = side * (body_hw(2.04) - WALL_THICK - 0.018)
        fx = map_x - side * 0.012
        for dc in DOOR_CENTERS:
            add_box(dark, (map_x, dc, 2.045), (0.020, 1.32, 0.14))
            add_quad_oriented(
                light,
                (fx, dc - 0.62, 1.998),
                (fx, dc + 0.62, 1.998),
                (fx, dc + 0.62, 2.092),
                (fx, dc - 0.62, 2.092),
                (-side, 0.0, 0.0),
            )

    # C. Smooth Curved Longitudinal Stainless-Steel MTR Bench Seats
    bench_spans = [
        (-HALF_BODY + 0.16, -9.76),
        (-8.22, -5.28),
        (-3.72, -0.78),
        ( 0.78,  3.72),
        ( 5.28,  8.22),
        ( 9.76,  HALF_BODY - 0.16),
    ]
    seat_profile = [
        (0.465, 0.415),
        (0.240, 0.432),
        (0.075, 0.460),
        (0.028, 0.680),
        (0.000, 0.900),
        (0.000, 0.385),
    ]

    for side in (-1, 1):
        wall_x = body_hw(0.45) - WALL_THICK
        for by0, by1 in bench_spans:
            blen = by1 - by0
            bmid = 0.5 * (by0 + by1)
            add_box(dark, (side * (wall_x - 0.19), bmid, 0.205), (0.36, blen - 0.04, 0.41))

            r0 = [(side * (wall_x - dx), by0, z) for (dx, z) in seat_profile]
            r1 = [(side * (wall_x - dx), by1, z) for (dx, z) in seat_profile]
            add_loft(
                steel,
                [r0, r1],
                closed_u=True,
                cap_start=True,
                cap_end=True,
                outward_center=(side * (wall_x - 0.14), bmid, 0.52),
            )

            # Doorway-side curved grab pole + modesty partition armrest
            for end_y in (by0, by1):
                if abs(end_y) > 10.6:
                    continue
                pole_pts = [
                    (side * (wall_x - 0.44), end_y, 0.44),
                    (side * (wall_x - 0.46), end_y, 1.38),
                    (side * 0.76, end_y, 1.98),
                ]
                add_curved_tube(steel, pole_pts, radius=0.017, segs=6, cap_start=False, cap_end=False)
                add_box(steel, (side * (wall_x - 0.22), end_y, 0.68), (0.42, 0.022, 0.52))

    # D. Iconic Center Aisle Vertical Grab Poles (with MTR Crimson-Red Middle Grip Band)
    for dc in DOOR_CENTERS:
        add_cylinder(steel, (0.0, dc, FLOOR_Z), (0.0, dc, 1.02), 0.020, segs=8, cap=False)
        add_cylinder(dark, (0.0, dc, FLOOR_Z), (0.0, dc, 0.032), 0.044, segs=6, cap=True)
        add_cylinder(stripe, (0.0, dc, 1.02), (0.0, dc, 1.48), 0.022, segs=8, cap=True)
        add_cylinder(steel, (0.0, dc, 1.48), (0.0, dc, 2.335), 0.020, segs=8, cap=False)

    # E. Twin Full-Length Overhead Horizontal Stainless Handrails + Crimson Hanging Hand-Strap Loops
    rail_z = 1.98
    for side in (-1, 1):
        rx = side * 0.76
        add_cylinder(steel, (rx, y_int_0 + 0.30, rail_z), (rx, y_int_1 - 0.30, rail_z), 0.016, segs=6, cap=True)
        for sy in (-9.0, -4.5, 0.0, 4.5, 9.0):
            add_cylinder(steel, (rx, sy, rail_z), (side * 0.82, sy, 2.265), 0.012, segs=5, cap=False)

        # Iconic MTR crimson hanging hand-strap grips (3 per main bay, sleek low-poly triangular profile)
        strap_ys = []
        for idx in range(len(DOOR_CENTERS) - 1):
            bay_mid = 0.5 * (DOOR_CENTERS[idx] + DOOR_CENTERS[idx + 1])
            strap_ys.extend([bay_mid - 0.82, bay_mid, bay_mid + 0.82])
        for hy in strap_ys:
            add_quad_oriented(dark, (rx - 0.006, hy - 0.010, 1.87), (rx - 0.006, hy + 0.010, 1.87), (rx - 0.006, hy + 0.010, 1.98), (rx - 0.006, hy - 0.010, 1.98), (-1.0, 0.0, 0.0))
            add_quad_oriented(dark, (rx + 0.006, hy - 0.010, 1.87), (rx + 0.006, hy + 0.010, 1.87), (rx + 0.006, hy + 0.010, 1.98), (rx + 0.006, hy - 0.010, 1.98), (1.0, 0.0, 0.0))
            # Single clean extruded triangular MTR strap handle
            r_l = [(rx - 0.008, hy - 0.048, 1.77), (rx - 0.008, hy + 0.048, 1.77), (rx - 0.008, hy, 1.875)]
            r_r = [(rx + 0.008, hy - 0.048, 1.77), (rx + 0.008, hy + 0.048, 1.77), (rx + 0.008, hy, 1.875)]
            add_loft(stripe, [r_l, r_r], closed_u=True, cap_start=True, cap_end=True, outward_center=(rx, hy, 1.81))


# --------------------------------------------------------------------- Export & GLB Inspection
def inspect_glb(filepath):
    """Parse binary glTF 2.0 header + JSON chunk to verify bounds, meshes, materials & triangle count."""
    data = filepath.read_bytes()
    magic, version, total_len = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2, f"Invalid GLB header: {magic} v{version}"
    chunk_len, chunk_type = struct.unpack_from("<I4s", data, 12)
    assert chunk_type == b"JSON", f"Unexpected first chunk type: {chunk_type}"
    gltf = json.loads(data[20 : 20 + chunk_len].decode("utf-8"))

    accessors = gltf.get("accessors", [])
    pos_min = [float("inf")] * 3
    pos_max = [float("-inf")] * 3
    total_tris = 0
    total_verts = 0

    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            pos_idx = prim["attributes"].get("POSITION")
            if pos_idx is not None:
                acc = accessors[pos_idx]
                total_verts += acc["count"]
                if "min" in acc and "max" in acc:
                    for k in range(3):
                        pos_min[k] = min(pos_min[k], acc["min"][k])
                        pos_max[k] = max(pos_max[k], acc["max"][k])
            if "indices" in prim:
                total_tris += accessors[prim["indices"]]["count"] // 3
            elif pos_idx is not None:
                total_tris += accessors[pos_idx]["count"] // 3

    return {
        "file": str(filepath),
        "bytes": len(data),
        "kb": round(len(data) / 1024.0, 2),
        "gltf_version": version,
        "nodes": len(gltf.get("nodes", [])),
        "meshes": len(gltf.get("meshes", [])),
        "materials": [m["name"] for m in gltf.get("materials", [])],
        "verts": total_verts,
        "tris": total_tris,
        "bbox_min_gltf": [round(v, 4) for v in pos_min],
        "bbox_max_gltf": [round(v, 4) for v in pos_max],
        "dimensions_gltf_xyz": [round(pos_max[k] - pos_min[k], 4) for k in range(3)],
    }


def export_hierarchy(root, filepath):
    bpy.ops.object.select_all(action="DESELECT")
    stack = [root]
    while stack:
        ob = stack.pop()
        stack.extend(ob.children)
        ob.hide_set(False)
        ob.select_set(True)
    bpy.context.view_layer.objects.active = root

    filepath.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(filepath),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
        export_image_format="AUTO",
        export_draco_mesh_compression_enable=False,
    )


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="public/models/mongkok/mtr-train-car.glb")
    parser.add_argument("--render-dir", default="")
    return parser.parse_args(argv)


def render_verification_views(root, render_dir):
    """Optional Cycles CPU studio verification renders when --render-dir is supplied."""
    render_dir = Path(render_dir).resolve()
    render_dir.mkdir(parents=True, exist_ok=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 800
    scene.render.resolution_y = 450
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("TrainStudio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.14, 0.15, 0.17, 1.0)
    bg.inputs["Strength"].default_value = 0.95

    for name, energy, loc, rot in [
        ("KeySun", 3.8, (0, 0, 12), (math.radians(42), math.radians(12), math.radians(-38))),
        ("FillSun", 1.8, (0, 0, 12), (math.radians(-48), math.radians(-18), math.radians(140))),
    ]:
        ld = bpy.data.lights.new(name, type="SUN")
        ld.energy = energy
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        scene.collection.objects.link(lo)

    cam_data = bpy.data.cameras.new("TrainCam")
    cam_data.lens = 38
    cam_obj = bpy.data.objects.new("TrainCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("01_three_quarter", (14.5, -16.5, 4.2), (0.0, 0.0, 0.85)),
        ("02_platform_closeup", (4.8, -1.8, 1.35), (0.0, 1.6, 1.15)),
        ("03_end_tumblehome", (2.6, -15.5, 1.45), (0.0, -9.0, 0.90)),
    ]
    for label, pos, target in views:
        cam_obj.location = Vector(pos)
        cam_obj.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(render_dir / f"{label}.png")
        bpy.ops.render.render(write_still=True)


def main():
    args = parse_args()
    out_path = Path(args.out).resolve()

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

    tb = TrainBuilder("MTR_MTrain_Car", smooth_angle_deg=52.0)
    build_car_body_and_doors(tb)
    build_end_bulkheads_and_gangways(tb)
    build_roof_equipment(tb)
    build_undercarriage(tb)
    build_interior_cabin(tb)

    root, per_mat_tris, total_tris = tb.build()
    export_hierarchy(root, out_path)
    glb_stats = inspect_glb(out_path)
    glb_stats["per_material_tris"] = per_mat_tris
    glb_stats["blender_tris"] = total_tris
    print(json.dumps(glb_stats, indent=2))

    if args.render_dir:
        render_verification_views(root, args.render_dir)


if __name__ == "__main__":
    main()
