# Shared kit: materials, lights, primitives. One visual language for every scene:
# amber = measured, cyan dashed = twin, violet = human expertise.
import bpy, math, random, numpy as np
from mathutils import Vector as V, Matrix, noise

C = lambda h: tuple((lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(int(h[i : i + 2], 16) / 255) for i in (1, 3, 5))


class K:
    pass


k = K()
k.par = None


def reset(light):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k.light = light
    k.m = {}
    k.par = None
    random.seed(7)
    np.random.seed(7)
    k.me = {}


def inp(n, name, v):
    if name in n.inputs:
        n.inputs[name].default_value = v


def mat(name, col, r=0.35, metal=0, coat=0, trans=0, sss=0, emi=0, alpha=1, ior=1.45, sr=0.2, noise_=0, sheen=0):
    key = name
    if key in k.m:
        return k.m[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes["Principled BSDF"]
    c = (*C(col), 1)
    inp(n, "Base Color", c)
    inp(n, "Roughness", r)
    inp(n, "Metallic", metal)
    inp(n, "Coat Weight", coat)
    inp(n, "Coat Roughness", 0.06)
    inp(n, "Transmission Weight", trans)
    inp(n, "IOR", ior)
    inp(n, "Alpha", alpha)
    if sss:
        inp(n, "Subsurface Weight", sss)
        inp(n, "Subsurface Radius", (1, 0.45, 0.3))
        inp(n, "Subsurface Scale", sr)
    if emi:
        inp(n, "Emission Color", c)
        inp(n, "Emission Strength", emi)
    if noise_:
        t = m.node_tree
        x = t.nodes.new("ShaderNodeTexNoise")
        x.inputs["Scale"].default_value = noise_
        x.inputs["Detail"].default_value = 8
        b = t.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.35
        b.inputs["Distance"].default_value = 0.03
        co = t.nodes.new("ShaderNodeTexCoord")
        t.links.new(co.outputs["Object"], x.inputs["Vector"])
        t.links.new(x.outputs[0], b.inputs["Height"])
        t.links.new(b.outputs[0], n.inputs["Normal"])
    k.m[key] = m
    return m


def M(q):
    L = k.light
    T = {
        "amber": lambda: mat(q, "#F2920C" if L else "#FF9E1F", 0.28, 0, 0.7),
        "glowA": lambda: mat(q, "#FF9A14" if L else "#FFA02A", 0.3, emi=1.6 if L else 5),
        "cy": lambda: mat(q, "#07818F" if L else "#46DCEA", 0.3, emi=0.35 if L else 2.6),
        "glowC": lambda: mat(q, "#0FA3B5" if L else "#5CE6F2", 0.3, emi=1.1 if L else 5),
        "vio": lambda: mat(q, "#6A4BC4" if L else "#A78BFF", 0.25, emi=0.35 if L else 2.2, coat=0.5),
        "base": lambda: mat(q, "#DDE4ED" if L else "#1B2741", 0.3 if L else 0.5, 0 if L else 0.25, 0.6),
        "rim": lambda: mat(q, "#B9C4D2" if L else "#5B6E90", 0.18, 1),
        "white": lambda: mat(q, "#DCE2EA" if L else "#D5DDE9", 0.25, 0, 0.8),
        "dark": lambda: mat(q, "#2B3750" if L else "#1B2740", 0.3, 0.3, 0.6),
        "navy": lambda: mat(q, "#34486F" if L else "#27406F", 0.25, 0.2, 0.8),
        "steel": lambda: mat(q, "#AEB8C6" if L else "#8C9AB0", 0.24, 1),
        "gun": lambda: mat(q, "#5B667A" if L else "#46536B", 0.32, 1),
        "copper": lambda: mat(q, "#D9762B", 0.22, 1),
        "gold": lambda: mat(q, "#E2A63A", 0.2, 1),
        "glass": lambda: mat(q, "#F2FAFD" if L else "#DCEBFA", 0.03, trans=1, ior=1.08),
        "glassC": lambda: mat(q, "#BFEAF0" if L else "#9BE6F0", 0.05, trans=1, ior=1.07),
        "black": lambda: mat(q, "#10151F", 0.18, 0, 0.9),
        "pv": lambda: mat(q, "#16336F" if L else "#143A8C", 0.1, 0.3, 1),
        "conc": lambda: mat(q, "#C3C6C6" if L else "#98A0A8", 0.8, noise_=9),
        "green": lambda: mat(q, "#8FB79A" if L else "#3D6B5F", 0.6),
        "red": lambda: mat(q, "#D8434A", 0.28, 0, 0.5, sss=0.35),
        "blue": lambda: mat(q, "#4F6FD0", 0.28, 0, 0.5, sss=0.3),
    }
    return T[q]()


def film(name, l, d, a, r=0.12, **kw):
    return mat(name, l if k.light else d, r, 0, 1, alpha=a, **kw)


def glowlight(p, e, col="#FFF1DD", r=0.4):
    l = bpy.data.lights.new("p", "POINT")
    l.energy = e
    l.color = C(col)
    l.shadow_soft_size = r
    o = bpy.data.objects.new("p", l)
    o.location = p
    bpy.context.scene.collection.objects.link(o)
    if k.par:
        o.parent = k.par


def link(o, m=None, par=None):
    bpy.context.scene.collection.objects.link(o)
    if m is not None:
        mm = M(m) if isinstance(m, str) else m
        if o.type == "MESH" and not o.data.materials:
            o.data.materials.append(mm)
        else:
            if o.type != "MESH":
                o.data.materials.append(mm)
            else:
                o.material_slots[0].link = "OBJECT"
                o.material_slots[0].material = mm
    if k.par:
        o.parent = k.par
    return o


def pyd(name, vs, fs, m, smooth=True, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in vs], [], fs)
    me.update()
    if smooth:
        me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    return link(o, m)


def _prim(key, f):
    if key in k.me:
        return k.me[key]
    f()
    o = bpy.context.object
    me = o.data
    bpy.data.objects.remove(o)
    k.me[key] = me
    return me


def _o(me, m, loc, rot=(0, 0, 0), sc=(1, 1, 1), bev=0, seg=3):
    o = bpy.data.objects.new("o", me)
    o.location = loc
    o.rotation_euler = rot
    o.scale = sc
    link(o, m)
    if bev:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bev
        b.segments = seg
        b.limit_method = "ANGLE"
    return o


def sph(loc, r, m, sc=(1, 1, 1), rot=(0, 0, 0), q=4):
    def f():
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=q, radius=1)
        bpy.context.object.data.shade_smooth()

    return _o(_prim(("s", q), f), m, loc, rot, (r * sc[0], r * sc[1], r * sc[2]))


def box(loc, s, m, rot=(0, 0, 0), bev=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    me = o.data
    bpy.data.objects.remove(o)
    me.transform(Matrix.Diagonal((*s, 1)))
    o = _o(me, m, loc, rot, bev=min(bev, min(s) * 0.45))
    me.shade_smooth()
    o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o


def cyl(a, b, r, m, r2=None, n=40, bev=0, cap=True):
    a, b = V(a), V(b)
    d = b - a
    r2 = r if r2 is None else r2
    vs = []
    fs = []
    for i in range(n):
        t = 2 * math.pi * i / n
        vs += [(r * math.cos(t), r * math.sin(t), 0), (r2 * math.cos(t), r2 * math.sin(t), d.length)]
    for i in range(n):
        j = (i + 1) % n
        fs.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    if cap:
        fs += [tuple(range(2 * n - 2, -1, -2)), tuple(range(1, 2 * n, 2))]
    me = bpy.data.meshes.new("c")
    me.from_pydata(vs, [], fs)
    me.update()
    me.shade_smooth()
    o = bpy.data.objects.new("c", me)
    o.location = a
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    link(o, m)
    if bev:
        x = o.modifiers.new("b", "BEVEL")
        x.width = bev
        x.segments = 3
        x.limit_method = "ANGLE"
        x.angle_limit = 0.9
    e = o.modifiers.new("e", "EDGE_SPLIT")
    e.split_angle = 0.7
    return o


def tube(pts, r, m, cyc=False, res=5, smooth=False, radii=None):
    cu = bpy.data.curves.new("t", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    s = cu.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
        s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = cyc
    s.use_smooth = True
    return link(bpy.data.objects.new("t", cu), m)


def multi(lines, r, m, res=2):
    cu = bpy.data.curves.new("t", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    for pts in lines:
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            s.points[i].co = (*p, 1)
        s.use_smooth = True
    return link(bpy.data.objects.new("t", cu), m)


def dash(pts, r=0.022, m="cy", on=0.16, off=0.11, cyc=False):
    P = [V(p) for p in pts] + ([V(pts[0])] if cyc else [])
    out = []
    cur = [P[0]]
    left = on
    draw = True
    for a, b in zip(P, P[1:]):
        L = (b - a).length
        u = 0
        while L - u > left:
            u += left
            q = a.lerp(b, u / L)
            if draw:
                cur.append(q)
                out.append(cur)
            cur = [q]
            draw = not draw
            left = on if draw else off
        left -= L - u
        if draw:
            cur.append(b)
    if draw and len(cur) > 1:
        out.append(cur)
    return multi([c for c in out if len(c) > 1], r, m)


def ring(c, r, n=72, ax="z", a0=0, a1=2 * math.pi):
    R = []
    for i in range(n + (a1 - a0 < 6.28)):
        t = a0 + (a1 - a0) * i / n
        x, y = r * math.cos(t), r * math.sin(t)
        R.append({"z": (c[0] + x, c[1] + y, c[2]), "x": (c[0], c[1] + x, c[2] + y), "y": (c[0] + x, c[1], c[2] + y)}[ax])
    return R


def lathe(prof, m, loc=(0, 0, 0), n=72, a0=0, a1=2 * math.pi, rot=(0, 0, 0)):
    full = a1 - a0 > 6.28
    N = n if full else n + 1
    vs = []
    fs = []
    L = len(prof)
    for i in range(N):
        t = a0 + (a1 - a0) * i / n
        for r, z in prof:
            vs.append((r * math.cos(t), r * math.sin(t), z))
    for i in range(n):
        j = (i + 1) % N
        for q in range(L - 1):
            fs.append((i * L + q, j * L + q, j * L + q + 1, i * L + q + 1))
    o = pyd("l", vs, fs, m, loc=loc)
    o.rotation_euler = rot
    e = o.modifiers.new("e", "EDGE_SPLIT")
    e.split_angle = 0.6
    return o


def sensor(p, r=0.07, halo=True):
    sph(p, r, "glowA", q=3)
    if halo:
        tube(ring(p, r * 1.9, 40), r * 0.2, "amber", cyc=True)


def mesh_outline(ob, ratio=0.12, thickness=0.009):
    """A separate, sparse finite-element-style surface mesh on a translucent shell."""
    wire = ob.copy()
    wire.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(wire)
    wire.data.materials.clear()
    wire.data.materials.append(M("cy"))
    dec = wire.modifiers.new("sparse triangulation", "DECIMATE")
    dec.ratio = ratio
    wf = wire.modifiers.new("visible mesh", "WIREFRAME")
    wf.thickness = thickness
    wf.use_even_offset = True
    return wire


def disc(r=4, z=0, h=0.28):
    """Invisible contact-shadow floor in place of the decorative circular plinth."""
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, z - 0.008))
    floor = bpy.context.object
    floor.name = "contact_shadow_floor"
    floor.is_shadow_catcher = True
    floor.data.materials.append(mat("shadow_floor", "#C8CFD8" if k.light else "#26344C", r=0.83))
    return floor


def group(loc=(0, 0, 0), s=1, rz=0):
    e = bpy.data.objects.new("g", None)
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    e.scale = (s,) * 3
    e.rotation_euler = (0, 0, rz)
    e.parent = k.par
    k.old = k.par
    k.par = e
    return e


def area(loc, at, size, e, col="#FFFFFF"):
    l = bpy.data.lights.new("a", "AREA")
    l.shape = "DISK"
    l.size = size
    l.energy = e
    l.color = C(col)
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (V(at) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def render(out, cam, at, lens, w, h, spp, power=1):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    c.samples = spp
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.02
    c.adaptive_min_samples = min(spp, 24)
    c.use_denoising = True
    try:
        c.denoiser = "OPENIMAGEDENOISE"
    except TypeError:
        c.use_denoising = False  # Some CPU-only Blender distributions omit OIDN.
    c.max_bounces = 10
    c.transmission_bounces = 10
    c.transparent_max_bounces = 12
    c.diffuse_bounces = 3
    c.glossy_bounces = 4
    c.sample_clamp_indirect = 4
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.blur_glossy = 0.5
    s.render.film_transparent = True
    c.film_transparent_glass = True
    c.film_transparent_roughness = 0.12
    w_ = bpy.data.worlds.new("w")
    s.world = w_
    w_.use_nodes = True
    bg = w_.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*C("#F3F7FC" if k.light else "#8496B4"), 1)
    bg.inputs[1].default_value = 0.8 if k.light else 0.55
    D = (V(cam) - V(at)).length
    q = (D / 12) ** 2 * power
    A = V(at)
    area(A + V((-7, -6, 9)) * D / 12, at, 6 * D / 12, (760 if k.light else 1150) * q, "#FFFDF8" if k.light else "#FFF3E2")
    area(A + V((8, 5, 6)) * D / 12, at, 9 * D / 12, (420 if k.light else 900) * q, "#E9F1FF" if k.light else "#A4C6FF")
    area(A + V((6, -8, 2.5)) * D / 12, at, 5 * D / 12, (200 if k.light else 230) * q, "#FFFFFF" if k.light else "#9FC4FF")
    cd = bpy.data.cameras.new("c")
    cd.lens = lens
    co = bpy.data.objects.new("c", cd)
    co.location = cam
    co.rotation_euler = (V(at) - V(cam)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x = w
    s.render.resolution_y = h
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.view_settings.exposure = 0
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.render.filepath = out
    k.cam = co
    if out != "-":
        bpy.ops.render.render(write_still=True)


LAB = {}


def lab(text, p, kind=""):
    LAB.setdefault("l", []).append((text, (k.par.matrix_world if False else p), kind))


def project(p):
    from bpy_extras.object_utils import world_to_camera_view as f

    q = f(bpy.context.scene, k.cam, V(p))
    return [round(q.x * 100, 2), round((1 - q.y) * 100, 2)]
