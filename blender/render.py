"""Renders the exercise loops. Needs Blender 5.x + MPFB add-on and ffmpeg.
blender -b --python render.py            -> ../public/anim/<id>.webp
blender -b --python render.py -- test    -> test/<id>_<keyframe>.png (pose check)
Directions are world space: +x character's left, -y forward, +z up."""
import bpy, math, os, subprocess, sys, shutil, tempfile
from mathutils import Vector, Matrix, Quaternion
from mathutils.geometry import normal
from mathutils.kdtree import KDTree
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "anim")
TEST = "test" in sys.argv

# ---------- character ----------
# Body, skin, hair, eyes and sportswear from MPFB plus the CC0 "makehuman_system_assets" pack.
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
macro = TargetService.get_default_macro_info_dict()
macro.update(gender=0.0, age=0.5, muscle=0.62, weight=0.55, height=0.5, race={"asian": 0.0, "caucasian": 1.0, "african": 0.0})
body = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(body, "game_engine")
DATA = LocationService.get_user_data()


def add(path, kind, material_type="MAKESKIN"):
    return HumanService.add_mhclo_asset(os.path.join(DATA, path), body, asset_type=kind, material_type=material_type)


add("eyes/high-poly/high-poly.mhclo", "Eyes")
add("eyebrows/eyebrow001/eyebrow001.mhclo", "Eyebrows")
add("eyelashes/eyelashes01/eyelashes01.mhclo", "Eyelashes")
add("hair/ponytail01/ponytail01.mhclo", "Hair")
suit = add("clothes/female_sportsuit01/female_sportsuit01.mhclo", "Clothes")
shoes = add("clothes/shoes05/shoes05.mhclo", "Clothes")
HumanService.set_character_skin(os.path.join(DATA, "skins/young_caucasian_female/young_caucasian_female.mhmat"), body, skin_type="MAKESKIN")
bpy.context.view_layer.update()
lift = suit.modifiers.new("over_socks", "DISPLACE")  # push the cloth out so socks and skin do not poke through
lift.strength, lift.mid_level = 0.004, 0
CHARACTER = [o for o in bpy.data.objects if o.type == "MESH"]
CONTACT = [body, suit, shoes]  # the surfaces that can touch the floor


def material(name, rgb, rough=0.55, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    lin = [(c / 255) ** 2.2 for c in rgb]
    b.inputs["Base Color"].default_value = (*lin, 1)
    b.inputs["Roughness"].default_value = rough
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Scale"].default_value = 0.01
    return m


names = {g.index: g.name for g in body.vertex_groups}
vg = [{names[g.group] for g in v.groups if g.weight > 0.5} for v in body.data.vertices]
dom = []
bones = {b.name for b in rig.data.bones}
for v in body.data.vertices:
    w = [(g.weight, names[g.group]) for g in v.groups if names[g.group] in bones]
    dom.append(max(w)[1] if w else "")
keys = body.shape_key_add(name="probe", from_mix=True)
co = [k.co.copy() for k in keys.data]
body.shape_key_remove(keys)
body_z = [co[i].z for i in range(len(co)) if "body" in vg[i]]
floor, H = min(body_z), max(body_z) - min(body_z)

if not any(m.type == "SUBSURF" for m in body.modifiers):
    body.modifiers.new("smooth", "SUBSURF").levels = 1
SUBSURFS = [m for o in CHARACTER for m in o.modifiers if m.type == "SUBSURF"]
for m in SUBSURFS:
    m.render_levels = 1
    m.show_viewport = False  # smooth only when rendering; posing updates the mesh dozens of times per frame
for o in CHARACTER:
    for p in o.data.polygons:
        p.use_smooth = True

# ---------- muscle highlight ----------
# name: (bones, height from/to as a fraction of body height, which way the skin faces)
TORSO = ("pelvis", "spine_01", "spine_02")
front, behind, side = (lambda n: n.y < -0.5), (lambda n: n.y > 0.3), (lambda n: abs(n.x) > 0.6)
REGIONS = {
    "abs": (TORSO, 0.55, 0.69, front), "lower_abs": (TORSO, 0.53, 0.62, front), "obliques": (TORSO, 0.57, 0.69, side),
    "lower_back": (TORSO, 0.57, 0.69, behind), "glutes": (("pelvis", "thigh"), 0.47, 0.58, behind),
    "quads": (("thigh",), 0.28, 0.52, front), "hamstrings": (("thigh",), 0.28, 0.47, behind),
    "calves": (("calf",), 0.1, 0.3, behind), "chest": (("spine_02", "spine_03", "clavicle"), 0.70, 0.79, front),
    "shoulders": (("upperarm", "clavicle"), 0.755, 0.86, lambda n: abs(n.x) > 0.3 or n.z > 0.4),
    "triceps": (("upperarm",), 0.62, 0.755, behind),
}
MUSCLES = {
    "jacks": ["calves", "quads", "shoulders"], "march": ["quads", "lower_abs"], "squat": ["quads", "glutes"],
    "pushup": ["chest", "triceps"], "bridge": ["glutes", "hamstrings"], "deadbug": ["abs"], "revcrunch": ["lower_abs"],
    "plank": ["abs", "obliques", "shoulders"], "climber": ["abs", "quads", "shoulders"], "birddog": ["lower_back", "glutes"],
    "splitsquat": ["quads", "glutes"], "highknees": ["quads", "lower_abs", "calves"], "punches": ["shoulders", "triceps", "abs"],
    "kneeup": ["obliques", "abs"], "legout": ["glutes", "obliques"], "sumo": ["quads", "glutes"],
    "donkey": ["glutes", "hamstrings"], "flutter": ["lower_abs", "quads"],
}
# a per-vertex "glow" value, blurred so muscle edges are soft, tints and lights the skin and clothes
ORANGE = (1, 0.09, 0, 1)
GLOW = []  # emission strength inputs, one per tinted material
for o in CONTACT:
    o.data.attributes.new("glow", "FLOAT", "POINT")
for mat in {slot.material for o in (body, suit) for slot in o.material_slots}:
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    attr, tint, lit = tree.nodes.new("ShaderNodeAttribute"), tree.nodes.new("ShaderNodeMix"), tree.nodes.new("ShaderNodeMath")
    attr.attribute_name = "glow"
    tint.data_type, lit.operation = "RGBA", "MULTIPLY"
    base_in = bsdf.inputs["Base Color"]
    if base_in.is_linked:
        tree.links.new(base_in.links[0].from_socket, tint.inputs[6])
    else:
        tint.inputs[6].default_value = base_in.default_value
    tint.inputs[7].default_value = ORANGE
    soft = tree.nodes.new("ShaderNodeMath")
    soft.operation = "MULTIPLY"
    soft.inputs[1].default_value = 0.7
    tree.links.new(attr.outputs["Fac"], soft.inputs[0])
    tree.links.new(soft.outputs[0], tint.inputs[0])
    tree.links.new(tint.outputs[2], base_in)
    tree.links.new(attr.outputs["Fac"], lit.inputs[0])
    tree.links.new(lit.outputs[0], bsdf.inputs["Emission Strength"])
    bsdf.inputs["Emission Color"].default_value = ORANGE
    GLOW.append(lit.inputs[1])
EDGES = [tuple(e.vertices) for e in body.data.edges]
kd = KDTree(len(co))
for i, p_ in enumerate(co):
    if "body" in vg[i]:
        kd.insert(p_, i)
kd.balance()
NEAREST = [kd.find(v.co)[1] for v in suit.data.vertices]  # clothes vertex -> skin vertex under it


def highlight(names_):
    regions = [REGIONS[n] for n in names_]
    hits, total = [0] * len(co), [0] * len(co)
    for p in body.data.polygons:
        ids = list(p.vertices)
        pts = [co[i] for i in ids]
        z = (sum(v.z for v in pts) / len(pts) - floor) / H
        n = normal(pts)
        hit = any(dom[ids[0]].startswith(bones_) and lo < z < hi and faces(n) for bones_, lo, hi, faces in regions)
        for i in ids:
            hits[i] += hit
            total[i] += 1
    glow = [h / t if t else 0 for h, t in zip(hits, total)]
    assert any(glow), names_
    for _ in range(3):
        acc, cnt = glow[:], [1] * len(co)
        for a_, b_ in EDGES:
            acc[a_] += glow[b_]
            acc[b_] += glow[a_]
            cnt[a_] += 1
            cnt[b_] += 1
        glow = [x / c for x, c in zip(acc, cnt)]
    for o, values in ((body, glow), (suit, [glow[i] for i in NEAREST])):
        o.data.attributes["glow"].data.foreach_set("value", values)
        o.data.update()


# ---------- posing ----------
ORDER = ["spine_01", "spine_02", "spine_03", "neck_01", "head"] + [
    f"{b}_{s}" for s in "lr" for b in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball")]


def V(*a):
    return Vector(a).normalized()


STAND = dict(pitch=0, ua=(0.18, 0, -1), la=(0.1, -0.08, -1), th=(0.03, 0, -1), ca=(0, 0.02, -1), ft=tuple((rig.data.bones["foot_l"].tail_local - rig.data.bones["foot_l"].head_local).normalized()))
PART = {"ua": "upperarm", "la": "lowerarm", "th": "thigh", "ca": "calf", "ft": "foot"}


def pose(**kw):
    """ua/la/th/ca/ft apply to the left side and are mirrored; suffix _l/_r overrides one side (x as seen on that side)."""
    p = {**STAND, **kw}
    d = {}
    for short, bone in PART.items():
        for s in "lr":
            x, y, z = p.get(f"{short}_{s}", p[short])
            d[f"{bone}_{s}"] = V(x if s == "l" else -x, y, z)
    for s in "lr":
        hd = p.get(f"hd_{s}", p.get("hd"))  # a lifted arm passes hd_l/hd_r=None to follow the forearm
        d[f"hand_{s}"] = V(*hd) if hd else d[f"lowerarm_{s}"]
    if "spine" in p:
        for b in ("spine_01", "spine_02", "spine_03", "neck_01", "head"):
            d[b] = V(*p["spine"])
    return p["pitch"], d, p.get("hop", 0)


def mix(a, b, t):
    da, db = a[1], b[1]
    keys_ = set(da) | set(db)
    d = {k: (da.get(k, db.get(k)).lerp(db.get(k, da.get(k)), t)).normalized() for k in keys_}
    return a[0] + (b[0] - a[0]) * t, d, a[2] + (b[2] - a[2]) * t


def apply(p):
    pitch, dirs, _ = p
    rig.location = (0, 0, 0)
    for pb in rig.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    pel = rig.pose.bones["pelvis"]
    head = pel.head.copy()
    pel.matrix = Matrix.Translation(head) @ Matrix.Rotation(math.radians(pitch), 4, "X") @ Matrix.Translation(-head) @ pel.matrix
    bpy.context.view_layer.update()
    for name in ORDER:
        if name not in dirs:
            continue
        pb = rig.pose.bones[name]
        cur = (pb.tail - pb.head).normalized()
        m = (cur.rotation_difference(dirs[name]).to_matrix() @ pb.matrix.to_3x3()).to_4x4()
        m.translation = pb.head
        pb.matrix = m
        bpy.context.view_layer.update()


def evaluated_points():
    dg = bpy.context.evaluated_depsgraph_get()
    points = []
    for o in CONTACT:
        ev = o.evaluated_get(dg)
        points += [ev.matrix_world @ v.co for v in ev.data.vertices]
    return points


def place(p, anchor):
    """Pose, drop onto the floor and keep the anchor bones from sliding."""
    apply(p)
    for m in SUBSURFS:  # ground on the smoothed surface that gets rendered, it sits slightly inside the base mesh
        m.show_viewport = True
    bpy.context.view_layer.update()
    zmin = min(v.z for v in evaluated_points()) + 0.004  # sink 4 mm so contacts do not read as hovering
    for m in SUBSURFS:
        m.show_viewport = False
    bpy.context.view_layer.update()
    # thigh heads are the hip joints; their tails are the knees, which move and would drag the body along the floor
    pts = [rig.pose.bones[n].head if n.startswith("thigh") else rig.pose.bones[n].tail for n in anchor]
    c = sum(pts, Vector()) / len(pts)
    rig.location = (-c.x, -c.y, -zmin + p[2])
    bpy.context.view_layer.update()


BONE_NAMES = {o: {g.index: g.name for g in o.vertex_groups if g.name in bones} for o in CONTACT}


def lows():
    """Lowest point (m) of each body part in the current pose."""
    dg = bpy.context.evaluated_depsgraph_get()
    low = {}
    for o in CONTACT:
        names_ = BONE_NAMES[o]
        for v in o.evaluated_get(dg).data.vertices:
            w = [(g.weight, names_[g.group]) for g in v.groups if g.group in names_]
            if not w:
                continue
            bone, z = max(w)[1], v.co.z
            for part, prefixes in PARTS.items():
                if bone.startswith(prefixes):
                    low[part] = min(low.get(part, 9), z)
    return low


PARTS = {"hands": ("hand", "index", "middle", "ring", "pinky", "thumb"), "forearms": ("lowerarm",),
         "feet": ("foot", "ball"), "knees": ("thigh", "calf"), "shoulders": ("clavicle", "spine_02", "spine_03", "neck", "head")}


def tilt(p, deg):
    pitch, dirs, hop = p
    rot = Matrix.Rotation(math.radians(deg), 3, "X")
    torso = ("spine", "neck", "head")
    return pitch + deg, {k: rot @ v if k.startswith(torso) else v for k, v in dirs.items()}, hop


def level(p, contact):
    """Tilt the torso until both contact parts rest on the floor (secant solve)."""
    if not contact:
        return p
    def gap(deg):
        apply(tilt(p, deg))
        low = lows()
        return low[contact[0]] - low[contact[1]]
    d0, d1 = 0.0, 4.0
    g0, g1 = gap(d0), gap(d1)
    for _ in range(8):
        if abs(g1) < 0.004 or g1 == g0:
            break
        d0, d1, g0 = d1, max(-40, min(40, d1 - g1 * (d1 - d0) / (g1 - g0))), g1
        g1 = gap(d1)
    assert abs(g1) < 0.015, f"{contact} still {g1 * 100:.1f} cm apart"
    return tilt(p, d1)


# ---------- exercises ----------
FEET, HIPS, HANDS = ("foot_l", "foot_r"), ("thigh_l", "thigh_r"), ("hand_l", "hand_r")
flat = STAND["ft"]

jA = pose()
jB = pose(ua=(1, 0, 0.05), la=(1, 0, 0.1), th=(0.18, 0, -1), ca=(0.16, 0, -1), hop=0.02)
jC = pose(ua=(0.4, 0, 1), la=(-0.15, 0, 1), th=(0.3, 0, -1), ca=(0.28, 0, -1))

sA = pose(ua=(0.15, -0.15, -1), th=(0.13, 0, -1), ca=(0.12, 0.02, -1))  # feet as wide as in sB, they stay planted
sB = pose(pitch=34, ua=(0.05, -1, -0.1), la=(-0.15, -1, 0.15), th=(0.3, -1, -0.08), ca=(-0.02, 0.5, -0.87), ft=flat)

palm = (0, -1, -0.12)
knee = dict(ca=(0, 0.55, 0.83), ft=(0, 0.6, 0.8), hd=palm)
uA = pose(pitch=66, ua=(0.14, 0, -1), la=(0.04, -0.05, -1), th=(0.04, 0.85, -0.52), **knee)
uB = pose(pitch=84, ua=(0.55, 0.75, -0.3), la=(-0.12, -0.35, -0.93), th=(0.04, 0.99, -0.14), **knee)

lie = dict(ua=(0.28, -1, -0.24), la=(0.12, -1, 0.07))
bA = pose(pitch=-90, th=(0.1, -0.68, 0.73), ca=(0, -0.25, -0.97), ft=flat, **lie)
bB = pose(pitch=-114, th=(0.1, -0.95, 0.3), ca=(0, -0.05, -1), ft=flat, spine=(0, 0.9, -0.42), **{**lie, "ua": (0.28, -1, -0.65)})

tuck = dict(th=(0.1, 0.05, 1), ca=(0, -1, 0), ft=(0, -0.5, 0.8), ua=(0.1, 0, 1), la=(0.02, 0, 1))
dA = pose(pitch=-90, **tuck)
dB = pose(pitch=-90, ua_r=(0.08, 1, 0.18), la_r=(0.05, 1, 0.14), th_l=(0.06, -1, 0.22), ca_l=(0, -1, 0.2), ft_l=(0, -0.7, 0.7), **tuck)
dC = pose(pitch=-90, ua_l=(0.08, 1, 0.18), la_l=(0.05, 1, 0.14), th_r=(0.06, -1, 0.22), ca_r=(0, -1, 0.2), ft_r=(0, -0.7, 0.7), **tuck)

flatback = dict(spine=(0, 1, 0), ft=(0, -0.5, 0.8), **lie)
rA = pose(pitch=-90, th=(0.08, -0.15, 1), ca=(0, -1, -0.15), **flatback)
rB = pose(pitch=-128, th=(0.08, 0.62, 0.78), ca=(0, -0.55, 0.45), **flatback)

fore = dict(ua=(0.08, 0.04, -1), la=(-0.08, -1, -0.02), ft=(0, -0.1, -1), hd=(0, -1, 0.26))
pA = pose(pitch=79, th=(0.04, 0.982, -0.19), ca=(0, 0.982, -0.19), **fore)
pB = pose(pitch=81, th=(0.04, 0.99, -0.155), ca=(0, 0.99, -0.155), **fore)

hands = dict(ua=(0.12, 0.02, -1), la=(0.02, -0.04, -1), ft=(0, -0.1, -1), hd=palm)
back, tucked = ((0.05, 0.9, -0.44), (0, 0.9, -0.44)), ((0.08, -0.45, -0.89), (0, 0.99, -0.12))
mA = pose(pitch=72, th_l=tucked[0], ca_l=tucked[1], th_r=back[0], ca_r=back[1], **hands)
mM = pose(pitch=72, th=back[0], ca=back[1], **hands)
mB = pose(pitch=72, th_r=tucked[0], ca_r=tucked[1], th_l=back[0], ca_l=back[1], **hands)

# back-friendly moves
up_l = dict(th_l=(0.03, -0.9, -0.42), ca_l=(0, 0.12, -1), ua_r=(0.15, -0.55, -0.82), la_r=(0.08, -0.85, -0.5))
up_r = dict(th_r=(0.03, -0.9, -0.42), ca_r=(0, 0.12, -1), ua_l=(0.15, -0.55, -0.82), la_l=(0.08, -0.85, -0.5))
wA, wL, wR = pose(), pose(**up_l), pose(**up_r)

four = dict(pitch=80, ua=(0.1, 0, -1), la=(0.02, -0.03, -1), th=(0.05, 0, -1), ca=(0, 1, -0.03), ft=(0, 1, -0.2), hd=palm)
reach, kick = (0.12, -1, 0.04), (0.04, 1, 0.03)
gA = pose(**four)
gB = pose(**four, ua_r=reach, la_r=reach, hd_r=None, th_l=kick, ca_l=kick, ft_l=kick)
gC = pose(**four, ua_l=reach, la_l=reach, hd_l=None, th_r=kick, ca_r=kick, ft_r=kick)

# split squat: feet stay planted front and back while the hips go straight down
heel_up = (0, -0.75, -0.66)
hips_hands = dict(ua=(0.5, 0.15, -0.85), la=(-0.55, -0.1, -0.8))
lA = pose(th_r=(0.04, -0.34, -0.94), ca_r=(0, 0.02, -1), th_l=(0.04, 0.34, -0.94), ca_l=(0, 0.4, -0.92), ft_r=flat, ft_l=heel_up, **hips_hands)
lB = pose(th_r=(0.05, -1, -0.26), ca_r=(0, 0.04, -1), th_l=(0.04, 0.08, -1), ca_l=(0, 1, -0.16), ft_r=flat, ft_l=(0, -0.62, -0.78), **hips_hands)

def high(side, other):
    return pose(**{f"th_{side}": (0.03, -1, -0.02), f"ca_{side}": (0, 0.12, -1), f"ua_{other}": (0.15, -0.55, -0.82), f"la_{other}": (0.05, -0.8, 0.6), f"hd_{other}": None,
                   f"ua_{side}": (0.15, 0.45, -0.88), f"la_{side}": (0.05, -0.7, -0.5)})

guard = dict(ua=(0.16, -0.3, -0.95), la=(-0.3, -0.5, 0.8), th=(0.14, 0, -1), ca=(0.12, 0.02, -1))
xA = pose(**guard)
xL = pose(**{**guard, "ua_l": (-0.08, -1, 0.02), "la_l": (-0.08, -1, 0.04)})
xR = pose(**{**guard, "ua_r": (-0.08, -1, 0.02), "la_r": (-0.08, -1, 0.04)})

ears = dict(ua=(0.95, 0, 0.15), la=(-0.6, -0.05, 0.8))
kA = pose(**ears)
kL = pose(**{**ears, "ua_l": (0.55, -0.45, -0.7), "la_l": (-0.45, -0.25, 0.85)}, th_l=(0.45, -0.85, 0.05), ca_l=(0.05, 0.2, -1))
kR = pose(**{**ears, "ua_r": (0.55, -0.45, -0.7), "la_r": (-0.45, -0.25, 0.85)}, th_r=(0.45, -0.85, 0.05), ca_r=(0.05, 0.2, -1))

arms_wide = dict(ua=(0.75, 0, -0.66), la=(0.75, -0.05, -0.66))
oA = pose(**arms_wide)
oL = pose(th_l=(0.68, 0, -0.73), ca_l=(0.68, 0, -0.73), **arms_wide)
oR = pose(th_r=(0.68, 0, -0.73), ca_r=(0.68, 0, -0.73), **arms_wide)

clasp = dict(ua=(-0.05, -0.55, -0.83), la=(-0.45, -0.75, 0.25))
qA = pose(th=(0.38, 0, -0.93), ca=(0.3, 0, -0.95), **clasp)
qB = pose(pitch=22, th=(0.85, -0.45, -0.25), ca=(-0.12, 0.2, -0.97), ft=flat, **clasp)

yL = pose(**four, th_l=(0.05, 0.93, 0.36), ca_l=(0, -0.05, 1), ft_l=(0, 0.9, 0.3))
yR = pose(**four, th_r=(0.05, 0.93, 0.36), ca_r=(0, -0.05, 1), ft_r=(0, 0.9, 0.3))

flutter = dict(pitch=-90, spine=(0, 1, 0), ft=(0, -1, 0.3), **lie)
up, low = (0.07, -0.9, 0.5), (0.07, -1, 0.16)
zA = pose(th_l=up, ca_l=up, th_r=low, ca_r=low, **flutter)
zB = pose(th_r=up, ca_r=up, th_l=low, ca_l=low, **flutter)

# id: (keyframe loop, frames per step, anchor bones, parts that must both touch the floor, camera azimuth from the front, elevation)
EXERCISES = {
    "jacks": ([jA, jB, jC, jB], 6, HIPS, None, 18, 8),  # airborne between feet-together and feet-apart, see HOPS
    "march": ([wA, wL, wA, wR], 10, HIPS, None, 40, 8),
    "birddog": ([gA, gB, gA, gC], 18, HIPS, ("hands", "knees"), 74, 14),
    "squat": ([sA, sB], 20, FEET, None, 55, 10),
    "pushup": ([uA, uB], 20, HANDS, ("hands", "knees"), 78, 12),
    "bridge": ([bA, bB], 20, FEET, ("shoulders", "feet"), 80, 14),
    "deadbug": ([dA, dB, dA, dC], 16, HIPS, None, 68, 28),
    "revcrunch": ([rA, rB], 20, HIPS, None, 80, 16),
    "plank": ([pA, pB], 24, HANDS, ("forearms", "feet"), 76, 10),
    "climber": ([mA, mM, mB, mM], 6, HANDS, ("hands", "feet"), 74, 12),
    "splitsquat": ([lA, lB], 20, ("foot_r",), None, 70, 10),
    "highknees": ([high("l", "r"), wA, high("r", "l"), wA], 5, HIPS, None, 40, 8),
    "punches": ([xA, xL, xA, xR], 7, FEET, None, 45, 8),
    "kneeup": ([kA, kL, kA, kR], 12, HIPS, None, 20, 8),
    "legout": ([oA, oL, oA, oR], 14, HIPS, None, 10, 8),
    "sumo": ([qA, qB], 20, FEET, None, 20, 10),
    "donkey": ([gA, yL, gA, yR], 14, HIPS, ("hands", "knees"), 74, 14),
    "flutter": ([zA, zB], 10, HIPS, None, 75, 18),
}

HOPS = {"jacks": (0.11, 12), "highknees": (0.05, 10)}  # (jump height in m, frames per jump)
STEPS = {"climber": "lrrl"}  # which leg travels in each keyframe step; it is picked up instead of dragged


def animate(ex, loop, n):
    frames = [mix(loop[i], loop[(i + 1) % len(loop)], smooth(f / n)) for i in range(len(loop)) for f in range(n)]
    for i, (_, dirs, _) in enumerate(frames):
        if ex in STEPS:
            s, up = STEPS[ex][i // n], math.sin(math.pi * (i % n) / n)
            dirs[f"calf_{s}"] = (dirs[f"calf_{s}"] + Vector((0, 0, 0.6 * up))).normalized()
    if ex in HOPS:
        height, period = HOPS[ex]
        frames = [(p, d, height * math.sin(math.pi * (i % period) / period)) for i, (p, d, _) in enumerate(frames)]
    return frames


smooth = lambda t: t * t * (3 - 2 * t)

# ---------- studio ----------
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.exposure = 0.05
scene.render.use_persistent_data = True
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "HIP"):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue
    prefs.get_devices()
    gpus = [d for d in prefs.devices if d.type == kind]
    if gpus:
        for d in prefs.devices:
            d.use = d in gpus
        scene.cycles.device = "GPU"
        break
print("DEVICE", scene.cycles.device)
scene.render.resolution_x = scene.render.resolution_y = 480
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.72, 0.74, 0.8, 1)
bg.inputs["Strength"].default_value = 0.75
bpy.ops.mesh.primitive_plane_add(size=60)
bpy.context.object.is_shadow_catcher = True
for rot, power, color in [((16, 0, 25), 2.6, (1, 0.95, 0.9)), ((70, 0, -55), 1.8, (0.85, 0.9, 1)), ((-50, 0, 160), 1.6, (1, 1, 1))]:
    light = bpy.data.lights.new("sun", "SUN")
    light.energy, light.color, light.angle = power, color, math.radians(22)
    light.use_shadow = rot == (16, 0, 25)
    o = bpy.data.objects.new("sun", light)
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 80
scene.collection.objects.link(cam)
scene.camera = cam


def frame_camera(points, az, el):
    lo = Vector([min(p[i] for p in points) for i in range(3)])
    hi = Vector([max(p[i] for p in points) for i in range(3)])
    centre = (lo + hi) / 2
    a, e = math.radians(az), math.radians(el)
    toward_cam = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    rot = (-toward_cam).to_track_quat("-Z", "Y")
    right, up = rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))
    tan = 18 / cam.data.lens * 0.9  # half sensor / focal length, with a 10% margin
    dist = max(max(abs((p - centre).dot(right)), abs((p - centre).dot(up))) / tan + (p - centre).dot(toward_cam) for p in points)
    cam.location, cam.rotation_euler = centre + toward_cam * dist, rot.to_euler()


only = [a for a in sys.argv[sys.argv.index("--") + 1:] if a != "test"] if "--" in sys.argv else []
os.makedirs(OUT, exist_ok=True)
for ex, (loop, n, anchor, contact, az, el) in EXERCISES.items():
    if only and ex not in only:
        continue
    if TEST:
        frames = loop
    else:
        frames = animate(ex, loop, n)
    highlight(MUSCLES[ex])
    frames = [level(p, contact) for p in frames]
    points = []
    for p in frames:
        place(p, anchor)
        points += evaluated_points()[::23]
    frame_camera(points, az, el)
    tmp = os.path.join(HERE, "test") if TEST else tempfile.mkdtemp()
    for i, p in enumerate(frames):
        place(p, anchor)
        for strength in GLOW:  # pulse
            strength.default_value = 0.22 + 0.22 * math.sin(2 * math.pi * i / len(frames))
        scene.render.filepath = os.path.join(tmp, f"{ex}_{i:03d}.png")
        bpy.ops.render.render(write_still=True)
    if not TEST:
        # composite the transparent render (and its floor shadow) over a flat backdrop
        over = ["-f", "lavfi", "-i", "color=c=0xeeeef2:s=480x480:r=24", "-framerate", "24", "-i", os.path.join(tmp, f"{ex}_%03d.png"),
                "-filter_complex", "[0][1]overlay=shortest=1:format=auto"]
        run = lambda *out: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *over, *out], check=True)
        # animated WebP, not video: iOS will not play service-worker-cached MP4 without range requests
        run("-c:v", "libwebp_anim", "-loop", "0", "-q:v", "72", os.path.join(OUT, f"{ex}.webp"))
        shutil.rmtree(tmp)
    print("DONE", ex)
