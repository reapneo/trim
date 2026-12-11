"""Renders the exercise loops. Needs Blender 5.x + MPFB add-on and ffmpeg.
blender -b --python render.py            -> ../public/anim/<id>.webp
blender -b --python render.py -- test    -> test/<id>_<keyframe>.png (pose check)
Directions are world space: +x character's left, -y forward, +z up."""
import bpy, math, os, subprocess, sys, shutil, tempfile
from mathutils import Vector, Matrix, Quaternion
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "anim")
TEST = "test" in sys.argv

# ---------- character ----------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
macro = TargetService.get_default_macro_info_dict()
macro.update(gender=0.0, age=0.5, muscle=0.62, weight=0.55, height=0.5)
body = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(body, "game_engine")
bpy.context.view_layer.update()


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


MATS = {k: i for i, k in enumerate(["skin", "top", "legs", "shoe", "hair", "lips", "eye", "iris", "brow"])}
body.data.materials.clear()
for args in [("skin", (176, 120, 90), 0.5, 0.15), ("top", (230, 84, 112), 0.7), ("legs", (38, 44, 60), 0.65),
             ("shoe", (238, 238, 240), 0.4), ("hair", (38, 24, 18), 0.45), ("lips", (158, 82, 76), 0.35),
             ("eye", (225, 222, 218), 0.2), ("iris", (45, 28, 18), 0.15), ("brow", (60, 40, 28), 0.6)]:
    body.data.materials.append(material(*args))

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
eye_y = {s: min(co[i].y for i in range(len(co)) if f"helper-{s}-eye" in vg[i]) for s in "lr"}
eye_c = {}
for s in "lr":
    pts = [co[i] for i in range(len(co)) if f"helper-{s}-eye" in vg[i]]
    eye_c[s] = sum(pts, Vector()) / len(pts)

for p in body.data.polygons:
    ids = list(p.vertices)
    c = sum((co[i] for i in ids), Vector()) / len(ids)
    z = (c.z - floor) / H
    has = lambda g: all(g in vg[i] for i in ids)
    bone = dom[ids[0]]
    kind = "skin"
    eye = "l" if has("helper-l-eye") else "r" if has("helper-r-eye") else None
    if eye:
        d = Vector((c.x - eye_c[eye].x, 0, c.z - eye_c[eye].z)).length
        kind = "iris" if d < 0.0065 and c.y < eye_c[eye].y else "eye"
    elif has("lips"):
        kind = "lips"
    elif has("scalp"):
        kind = "hair"
    elif bone.startswith(("foot", "ball")) or (bone.startswith("calf") and z < 0.065):
        kind = "shoe"
    elif bone.startswith(("thigh", "calf", "pelvis")) and z < 0.615:
        kind = "legs"
    elif bone.startswith("spine") and z < 0.615:
        kind = "legs"
    elif bone.startswith(("spine", "clavicle")) and 0.69 < z < 0.815:
        kind = "top"
    p.material_index = MATS[kind]

show = body.vertex_groups.new(name="show")
show.add([i for i, g in enumerate(vg) if g & {"body", "helper-l-eye", "helper-r-eye"}], 1, "ADD")
body.modifiers["Hide helpers"].vertex_group = "show"
sub = body.modifiers.new("smooth", "SUBSURF")
sub.levels = sub.render_levels = 1
sub.show_viewport = False  # smooth only when rendering; posing updates the mesh dozens of times per frame
for p in body.data.polygons:
    p.use_smooth = True

# bun and eyebrows follow the head bone
head_pts = [co[i] for i in range(len(co)) if "scalp" in vg[i]]
top_z = max(p.z for p in head_pts)
back_y = max(p.y for p in head_pts)


def follow_head(obj, mat):
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    bpy.context.view_layer.update()
    m = obj.matrix_world.copy()
    obj.parent, obj.parent_type, obj.parent_bone = rig, "BONE", "head"
    bpy.context.view_layer.update()
    obj.matrix_world = m


bpy.ops.mesh.primitive_uv_sphere_add(radius=0.052, location=(0, back_y - 0.012, top_z - 0.04))
follow_head(bpy.context.object, body.data.materials[MATS["hair"]])
for s in "lr":
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(eye_c[s].x, eye_y[s] - 0.008, eye_c[s].z + 0.026))
    bpy.context.object.scale = (0.022, 0.004, 0.0032)
    follow_head(bpy.context.object, body.data.materials[MATS["brow"]])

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
        d[f"hand_{s}"] = V(*p["hd"]) if "hd" in p else d[f"lowerarm_{s}"]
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
    ev = body.evaluated_get(dg)
    return [ev.matrix_world @ v.co for v in ev.data.vertices]


def place(p, anchor):
    """Pose, drop onto the floor and keep the anchor bones from sliding."""
    apply(p)
    sub.show_viewport = True  # ground on the smoothed skin that gets rendered, it sits slightly inside the base mesh
    bpy.context.view_layer.update()
    zmin = min(v.z for v in evaluated_points()) + 0.004  # sink 4 mm so contacts do not read as hovering
    sub.show_viewport = False
    bpy.context.view_layer.update()
    pts = [rig.pose.bones[n].tail for n in anchor]
    c = sum(pts, Vector()) / len(pts)
    rig.location = (-c.x, -c.y, -zmin + p[2])
    bpy.context.view_layer.update()


BONE_NAMES = {g.index: g.name for g in body.vertex_groups if g.name in bones}


def lows():
    """Lowest point (m) of each body part in the current pose."""
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    low = {}
    for v in ev.data.vertices:
        w = [(g.weight, BONE_NAMES[g.group]) for g in v.groups if g.group in BONE_NAMES]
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

sA = pose(ua=(0.15, -0.15, -1))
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

# id: (keyframe loop, frames per step, anchor bones, parts that must both touch the floor, camera azimuth from the front, elevation)
EXERCISES = {
    "jacks": ([jA, jB, jC, jB], 6, HIPS, None, 18, 8),
    "squat": ([sA, sB], 20, FEET, None, 55, 10),
    "pushup": ([uA, uB], 20, HANDS, ("hands", "knees"), 78, 12),
    "bridge": ([bA, bB], 20, FEET, ("shoulders", "feet"), 80, 14),
    "deadbug": ([dA, dB, dA, dC], 16, HIPS, None, 68, 28),
    "revcrunch": ([rA, rB], 20, HIPS, None, 80, 16),
    "plank": ([pA, pB], 24, HANDS, ("forearms", "feet"), 76, 10),
    "climber": ([mA, mM, mB, mM], 6, HANDS, ("hands", "feet"), 74, 12),
}

# ---------- studio ----------
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.film_transparent = True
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
for rot, power, color in [((16, 0, 25), 2.6, (1, 0.95, 0.9)), ((60, 0, -70), 1.0, (0.85, 0.9, 1)), ((-50, 0, 160), 1.6, (1, 1, 1))]:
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


smooth = lambda t: t * t * (3 - 2 * t)
only = [a for a in sys.argv[sys.argv.index("--") + 1:] if a != "test"] if "--" in sys.argv else []
os.makedirs(OUT, exist_ok=True)
for ex, (loop, n, anchor, contact, az, el) in EXERCISES.items():
    if only and ex not in only:
        continue
    if TEST:
        frames = loop
    else:
        frames = [mix(loop[i], loop[(i + 1) % len(loop)], smooth(f / n)) for i in range(len(loop)) for f in range(n)]
    frames = [level(p, contact) for p in frames]
    points = []
    for p in frames:
        place(p, anchor)
        points += evaluated_points()[::23]
    frame_camera(points, az, el)
    tmp = os.path.join(HERE, "test") if TEST else tempfile.mkdtemp()
    for i, p in enumerate(frames):
        place(p, anchor)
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
