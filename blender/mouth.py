"""Side cut-away of the head for the anti-snoring exercises.
blender -b --python mouth.py            -> ../public/anim/mouth-<id>.webp
blender -b --python mouth.py -- test    -> test/<id>.png (peak of each movement)
Outlines are in cm: u = back from the front of the lips, v = up from the line between the lips."""
import bpy, bmesh, math, os, subprocess, sys, shutil, tempfile
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "render.py"), encoding="utf-8").read()
exec(src[:src.index("# ---------- muscle highlight")])  # same character, same helpers
TEST = "test" in sys.argv

skin_pts = [co[i] for i in range(len(co)) if "body" in vg[i]]
lip_pts = [co[i] for i in range(len(co)) if "lips" in vg[i] and abs(co[i].x) < 0.006]
Y0 = min(p.y for p in lip_pts)
Z0 = (max(p.z for p in lip_pts) + min(p.z for p in lip_pts)) / 2
mid = [p for p in skin_pts if abs(p.x) < 0.012 and p.z > Z0 - 0.09]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def noise_bump(mat, scale, strength):
    tree = mat.node_tree
    noise, bump = tree.nodes.new("ShaderNodeTexNoise"), tree.nodes.new("ShaderNodeBump")
    noise.inputs["Scale"].default_value = scale
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.002
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], noise.inputs["Vector"])
    tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], tree.nodes["Principled BSDF"].inputs["Normal"])
    return mat


M = {
    "skin": noise_bump(material("m_skin", (190, 134, 104), 0.5, 0.3), 700, 0.15),
    "flesh": noise_bump(material("m_flesh", (206, 128, 118), 0.55, 0.3), 260, 0.35),
    "cavity": material("m_cavity", (62, 22, 28), 0.8),
    "bone": noise_bump(material("m_bone", (230, 214, 184), 0.6, 0.2), 900, 0.5),
    "palate": noise_bump(material("m_palate", (214, 112, 118), 0.35, 0.4), 400, 0.3),
    "tongue": noise_bump(material("m_tongue", (196, 66, 82), 0.38, 0.5), 600, 0.8),
    "lip": noise_bump(material("m_lip", (180, 84, 86), 0.32, 0.4), 500, 0.25),
    "tooth": material("m_tooth", (240, 236, 224), 0.15, 0.2),
    "hair": noise_bump(material("m_hair", (40, 26, 20), 0.45), 1400, 1.0),
}


def smooth_loop(pts, steps=8):
    """Closed Catmull-Rom curve through the control points."""
    out, n = [], len(pts)
    for i in range(n):
        p0, p1, p2, p3 = (Vector(pts[(i + k - 1) % n]) for k in range(4))
        for s in range(steps):
            t = s / steps
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out


def slab(pts, mat, layer, depth=0.5, round_=0.22, curve=True):
    """A rounded solid cut to the outline. layer and depth in cm, higher layer is nearer the camera."""
    outline = smooth_loop(pts) if curve else [Vector(p) for p in pts]
    bm = bmesh.new()
    verts = [bm.verts.new((layer / 100, Y0 + p.x / 100, Z0 + p.y / 100)) for p in outline]
    face = bm.faces.new(verts)
    out = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[v for v in out["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(-depth / 100, 0, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new("slab")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(M[mat])
    obj = bpy.data.objects.new("slab", mesh)
    bpy.context.scene.collection.objects.link(obj)
    bev = obj.modifiers.new("round", "BEVEL")
    bev.width, bev.segments, bev.limit_method, bev.use_clamp_overlap = round_ / 100, 4, "ANGLE", True
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(40))
    return obj


# face profile taken from the character; the mesh is too sparse behind, so skull and neck are drawn by hand
front = []
step = 0.006
z = Z0 - 0.06
while z <= max(p.z for p in mid):
    band = [p for p in mid if z - step / 2 <= p.z < z + step / 2]
    if band:
        u = (min(p.y for p in band) - Y0) * 100
        if u < 3.5:  # bands that only caught points behind the face are not part of the profile
            front.append((u, (z - Z0) * 100))
    z += step
assert len(front) > 12
T = min((max(p.z for p in mid) - Z0) * 100, 11.0)
forehead = front[-1]
crown_line = [(forehead[0] + 1.4, (forehead[1] + T) / 2 + 0.4), (5.0, T), (8.5, T - 0.6), (11.6, T - 3.0), (12.8, T - 6.5),
              (12.3, 1.0), (11.4, -1.8)]
neck = [(11.8, -5.5), (12.4, -10.0), (4.6, -10.0), (4.2, -7.0)]


def thin(pts, gap=0.9):
    """Fewer, evenly spaced points, so the smoothed outline has no kinks."""
    out = [pts[0]]
    for p in pts[1:]:
        if (Vector(p) - Vector(out[-1])).length >= gap:
            out.append(p)
    return out


head = thin(front) + crown_line + neck
centre = Vector((6.0, 0.5))
shrink = lambda pts, f: [tuple(centre + (Vector(p) - centre) * f) for p in pts]
slab(head, "skin", 0.0, 1.2, 0.3)
slab(shrink(head, 0.94), "flesh", 0.1, 0.3, 0.08)
crown = [forehead] + crown_line
slab(crown + shrink(crown[::-1], 0.84), "hair", 0.15, 0.3, 0.15)

# fixed anatomy
slab([(2.2, 2.7), (4.5, 2.7), (7.2, 2.8), (8.6, 3.6), (7.8, 5.0), (5.5, 5.2), (3.2, 4.4)], "cavity", 0.2)  # nose
slab([(1.2, 0.5), (3.0, 1.9), (5.4, 2.1), (6.8, 1.9), (8.5, 3.2), (8.9, 0.0), (8.6, -4.0), (8.4, -8.0), (7.2, -8.0),
      (7.0, -4.2), (5.0, -3.6), (3.0, -2.8), (1.4, -1.0), (1.0, -0.1)], "cavity", 0.22)  # mouth and throat
slab([(1.0, 0.8), (2.0, 1.9), (3.8, 2.6), (6.0, 2.6), (6.0, 2.1), (3.9, 2.05), (2.4, 1.5), (1.5, 0.7)], "bone", 0.35)  # hard palate
slab([(1.4, 0.75), (2.5, 1.55), (3.9, 2.1), (6.0, 2.15), (6.0, 1.9), (4.0, 1.8), (2.7, 1.3), (1.7, 0.6)], "palate", 0.45)
slab([(1.6, -1.7), (3.2, -2.4), (5.2, -2.7), (7.0, -2.6), (7.1, -4.0), (5.0, -4.0), (3.0, -3.4), (1.8, -2.7)], "palate", 0.5)  # floor of mouth
slab([(1.1, -1.5), (2.2, -2.5), (3.2, -3.7), (2.4, -4.6), (1.2, -4.0), (0.8, -2.6)], "bone", 0.35)  # jaw
for k in range(4):  # neck vertebrae
    v = 0.6 - 2.3 * k
    slab([(9.5, v + 0.9), (11.0, v + 1.0), (11.4, v), (11.0, v - 0.8), (9.5, v - 0.9), (9.3, v)], "bone", 0.35)
slab([(6.9, -3.8), (7.2, -3.0), (7.7, -2.7), (7.6, -3.4), (7.3, -4.4)], "palate", 0.5)  # epiglottis
slab([(0.1, 0.25), (0.5, 1.0), (1.2, 1.0), (1.2, 0.35), (0.7, 0.0)], "lip", 0.5, 0.7, 0.3)
slab([(0.3, -0.15), (0.9, 0.0), (1.2, -0.5), (1.1, -1.2), (0.5, -1.0)], "lip", 0.5, 0.7, 0.3)
slab([(1.1, 0.9), (1.7, 0.9), (1.62, 0.2), (1.4, -0.15), (1.2, 0.1)], "tooth", 0.9, 0.5, 0.15, curve=False)
slab([(1.25, -1.45), (1.9, -1.45), (1.75, -0.55), (1.5, -0.2), (1.3, -0.5)], "tooth", 0.9, 0.5, 0.15, curve=False)

# moving parts: same number of control points in every shape
T_REST = [(1.9, -0.55), (2.8, 0.3), (4.4, 0.75), (5.9, 0.35), (6.8, -1.0), (6.9, -3.0), (5.2, -3.4), (3.2, -2.6), (2.1, -1.4)]


def tongue(top, tip_under=(2.1, -1.4)):
    return top + T_REST[len(top):-1] + [tip_under]


SOFT = [(5.8, 2.35), (6.9, 2.15), (7.65, 1.2), (7.75, -0.1), (7.35, -0.35), (7.1, 0.5), (6.6, 1.35), (5.7, 1.9)]
SOFT_UP = [(5.8, 2.35), (6.9, 2.7), (8.0, 2.8), (8.65, 2.5), (8.5, 2.15), (7.7, 2.15), (6.7, 2.0), (5.7, 1.9)]

MOVES = {  # id: list of (tongue, soft palate) keyframes, starting at rest
    "slide": [(T_REST, SOFT), (tongue([(1.85, 0.5), (2.8, 0.65), (4.4, 0.75), (5.9, 0.3)], (2.5, -0.4)), SOFT),
              (tongue([(3.9, 1.6), (4.7, 1.55), (5.5, 1.3), (6.3, 0.5)], (3.1, 0.2)), SOFT)],
    "suction": [(T_REST, SOFT), (tongue([(1.95, 0.6), (2.85, 1.35), (4.3, 1.85), (5.7, 1.65), (6.7, 0.1)], (2.3, -0.5)), SOFT)],
    "backdown": [(T_REST, SOFT), (tongue([(1.75, -0.7), (2.8, -0.3), (4.2, -1.1), (5.5, -1.9), (6.4, -2.3)], (1.9, -1.4)), SOFT)],
    "aah": [(T_REST, SOFT), (tongue([(1.85, -0.8), (2.8, -0.45), (4.3, -0.6), (5.7, -1.0), (6.7, -1.7)]), SOFT_UP)],
}

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.use_persistent_data = True
scene.render.resolution_x = scene.render.resolution_y = 480
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.75, 0.76, 0.8, 1)
bg.inputs["Strength"].default_value = 0.6
for rot, power in [((0, 55, -35), 2.6), ((0, 70, 50), 0.8)]:
    light = bpy.data.lights.new("sun", "SUN")
    light.energy, light.angle = power, math.radians(25)
    o = bpy.data.objects.new("sun", light)
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type, cam.data.ortho_scale = "ORTHO", 0.165
cam.location = (1, Y0 + 0.058, Z0 - 0.002)
cam.rotation_euler = (math.radians(90), 0, math.radians(90))  # looking along -x, face to the left
scene.collection.objects.link(cam)
scene.camera = cam

smooth = lambda t: t * t * (3 - 2 * t)
lerp = lambda a, b, t: [tuple(Vector(p).lerp(Vector(q), t)) for p, q in zip(a, b)]
OUT = os.path.join(HERE, "..", "public", "anim")


def draw(shape):
    t, s = shape
    assert len(t) == len(T_REST) and len(s) == len(SOFT)
    return [slab(t, "tongue", 0.7, 0.9, 0.35), slab(s, "palate", 0.6, 0.6, 0.25)]


for name, keys_ in MOVES.items():
    loop = keys_ + [keys_[0]]
    if TEST:
        frames = [keys_[-1]]
    else:
        frames = []
        for a, b in zip(loop, loop[1:]):
            frames += [(lerp(a[0], b[0], smooth(f / 18)), lerp(a[1], b[1], smooth(f / 18))) for f in range(18)]
            frames += [b] * 6  # hold, as the exercise does
    tmp = os.path.join(HERE, "test") if TEST else tempfile.mkdtemp()
    for i, shape in enumerate(frames):
        objs = draw(shape)
        scene.render.filepath = os.path.join(tmp, f"{name}.png" if TEST else f"{name}_{i:03d}.png")
        bpy.ops.render.render(write_still=True)
        for o in objs:
            bpy.data.objects.remove(o)
    if not TEST:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=0xeeeef2:s=480x480:r=24",
                        "-framerate", "24", "-i", os.path.join(tmp, f"{name}_%03d.png"),
                        "-filter_complex", "[0][1]overlay=shortest=1:format=auto", "-c:v", "libwebp_anim", "-loop", "0",
                        "-q:v", "72", os.path.join(OUT, f"mouth-{name}.webp")], check=True)
        shutil.rmtree(tmp)
    print("DONE", name)
