from kit import *

rnd = random.uniform


def fold(p, f, w):
    q = V(p) * f
    q = q + V((noise.noise(q * 0.9 + V((3, 1, 2))), noise.noise(q * 0.9 + V((9, 5, 1))), noise.noise(q * 0.9 + V((1, 8, 4))))) * w
    return abs(noise.noise(q))


def hemi(s, q, m, shell=False):
    """One hemisphere: egg-like cortex with temporal lobe and folded gyri."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=q, radius=1)
    o = bpy.context.object
    me = o.data
    bpy.data.objects.remove(o)
    for v in me.vertices:
        d = v.co.normalized()
        x, y, z = d
        R = V((x * 0.86, y * 1.62, z * 1.12 + (0.16 if z > 0 else 0.05) * (1 - y * y)))  # y is front(-) to back(+)
        if z < 0:
            R.z *= 0.72
        t = math.exp(-(((y + 0.3) / 0.42) ** 2 + ((z + 0.55) / 0.36) ** 2))
        R += V((0.16, -0.12, -0.26)) * t if x > 0 else V((0, -0.05, -0.1)) * t  # temporal lobe
        R.z -= 0.12 * max(0, y - 0.5)
        sy = math.exp(-(((z + 0.18 - 0.25 * (y + 0.2)) / 0.09) ** 2)) * (1 if (-0.75 < y < 0.45 and x > 0.3) else 0)  # Sylvian fissure
        if x < 0:
            R.x *= 0.16
        n = V((x * 1.2, y * 0.7, z)).normalized()
        g = fold(d * 1 + V((s * 5, 0, 0)), 3.9, 0.95)
        h = min(1, g / 0.17)
        h = h * h * (3 - 2 * h)
        R += n * ((0.03 * h if shell else 0.13 * h) - 0.08 - 0.1 * sy) * (1 if x > -0.05 else 0.3)
        v.co = (s * (R.x + 0.045), R.y, R.z)
    if s < 0:
        me.flip_normals()
    me.shade_smooth()
    ob = bpy.data.objects.new("hemi", me)
    link(ob, m)
    return ob


def brain(q=7):
    L = k.light
    tis = mat("cortex", "#B98279" if L else "#B07C75", 0.43, 0, 0.18, sss=0.32, sr=0.08, noise_=32)
    g = group((0.85, -0.25, 1.76), 1.08, -0.48)
    hemi(1, q, tis)
    hemi(-1, q, tis)
    T0 = len(bpy.data.objects)
    # right side: the twin, a clear shell with a network inside
    tw = bpy.data.objects.new("tw", None)
    bpy.context.scene.collection.objects.link(tw)
    tw.parent = g.parent
    tw.location = (-1.65, 0.70, 1.69)
    tw.scale = (1.02,) * 3
    tw.rotation_euler = (0, 0, -0.48)
    k.par = tw
    shell = film("twinshell", "#BFE9EF", "#3FBCD0", 0.22 if L else 0.16, r=0.24)
    for side in (-1, 1):
        obj = hemi(side, 5, shell, True)
        mesh_outline(obj, 0.10, 0.009)
    pts = []
    rg = random.Random(3)
    while len(pts) < 74:
        d = V((-rg.random(), rg.uniform(-1, 1), rg.uniform(-0.8, 1)))
        if d.length < 1:
            pts.append(V((d.x * 0.66 - 0.12, d.y * 1.36, d.z * 0.9 + 0.1)))
    E = []
    for i, a in enumerate(pts):
        for j in sorted(range(len(pts)), key=lambda j: (pts[j] - a).length)[1:4]:
            E.append([a, pts[j]])
    multi(E, 0.009, "cy")
    [sph(p, 0.03 + 0.03 * rg.random(), "glowC", q=2) for p in pts]
    k.par = g
    # cerebellum with folia, brainstem
    for s in (-1, 1):
        for i in range(11):
            t = (i - 5) / 5.5
            w = math.sqrt(max(0, 1 - t * t))
            sph(
                (s * 0.36, 1.12 + 0.09 * w, -0.78 + t * 0.36),
                1,
                tis,
                (0.42 * w + 0.03, 0.40 * w + 0.03, 0.05),
                q=3,
            )
    tube([(0, 0.55, -0.5), (0, 0.66, -0.95), (0, 0.74, -1.35), (0, 0.74, -1.62)], 0.2, tis, radii=[1.25, 1.1, 0.85, 0.75])
    # EEG electrodes on the physical side
    dep = []
    for a, b in [(-1.1, 0.45), (-0.55, 0.75), (0.05, 0.85), (0.65, 0.75), (-0.95, 0.05), (-0.35, 0.3), (0.3, 0.38), (0.95, 0.3)]:
        x = 1.0 * math.cos(b * 1.15)
        z = 1.22 * math.sin(b * 1.15) + 0.1
        y = a * 0.98
        n = V((x, y * 0.35, z * 0.8)).normalized()
        p = V((x * 0.97, y * 1.12, z))
        cyl(p, p + n * 0.09, 0.1, "amber", bev=0.02)
        sph(p + n * 0.1, 0.05, "glowA", q=3)
        e = V((1.75, 0.75 + a * 0.22, -1.36))
        c = p + n * 0.75
        tube(
            [
                ((1 - t) ** 3) * (p + n * 0.08)
                + 3 * (1 - t) ** 2 * t * c
                + 3 * (1 - t) * t * t * (V((1.95, p.y * 0.5 + 0.5, 0.1)))
                + t**3 * e
                for t in [i / 24 for i in range(25)]
            ],
            0.012,
            "amber",
            res=2,
        )
    k.par = g.parent
    disc(3.8)
    o = box((2.62, -0.62, 0.16), (0.6, 1.2, 0.32), "dark", (0, 0, -0.72), 0.07)
    dash(ring((0, 0.1, 0.02), 2.5, a0=2.6, a1=4.6), 0.028)


def cell():
    L = k.light
    g = group((0, 0, 2.45), 1)
    R = 2.15
    cut = lambda d: (d.x > 0.02 and d.y < -0.02 and d.z > -0.12)
    head1 = mat("lip", "#58B6C9" if L else "#3FB4CC", 0.3, 0, 0.5, sss=0.2)
    mem = film("mem", "#9ED6E2", "#3C9DB8", 0.42 if L else 0.4)
    glowlight((1.1, -1.3, 1.0), 60 if L else 130)
    # membrane shell with a quarter removed
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=96, radius=R)
    o = bpy.context.object
    me = o.data
    bpy.data.objects.remove(o)
    import bmesh

    b = bmesh.new()
    b.from_mesh(me)
    bmesh.ops.delete(b, geom=[f for f in b.faces if cut(f.calc_center_median().normalized())], context="FACES")
    b.to_mesh(me)
    me.shade_smooth()
    o = bpy.data.objects.new("m", me)
    link(o, mem)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.16
    # lipid bilayer beads along the cut edges
    for rr in (R + 0.02, R - 0.2):
        n = int(1.5 * rr / 0.115)
        zc = -0.12
        for i in range(n + 1):
            t = i / n * math.pi / 2
            c = math.sqrt(1 - zc * zc)
            sph((rr * c * math.cos(t), -rr * c * math.sin(t), rr * zc), 0.062, head1, q=2)
            a = math.asin(zc) + (i / n) * (math.pi / 2 - math.asin(zc))
            sph((rr * math.cos(a), 0, rr * math.sin(a)), 0.062, head1, q=2)
            sph((0, -rr * math.cos(a), rr * math.sin(a)), 0.062, head1, q=2)

    # nucleus, cut open, with pores and nucleolus
    nu = mat("nu", "#8F86DB" if L else "#7A70D6", 0.3, 0, 0.5, sss=0.25)
    ch = mat("chrom", "#C9C2F5" if L else "#A79DF0", 0.35, 0, 0.3, sss=0.2)
    c = V((-0.35, 0.35, -0.05))
    sph(c, 0.86, nu)
    [sph(c + V((rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))).normalized() * 0.86, 0.045, ch, q=2) for _ in range(70)]
    w = [c + V((math.cos(a * 2.1) * 0.93, -0.35 + 0.1 * math.sin(a * 5), 0.1)) for a in []]
    # ER: folded sheets around the nucleus
    er = mat("er", "#3E9FB0" if L else "#2D94AA", 0.32, 0, 0.5, sss=0.15)
    for j in range(4):
        r = 1.06 + 0.15 * j
        P = []
        F = []
        n = 60
        for i in range(n + 1):
            t = -1.5 + i / n * (1.7 - 0.12 * j)
            for q in range(7):
                z = -0.5 + q / 6 * (1.0)
                rr = r + 0.035 * math.sin(t * 9 + q * 0.9 + j)
                P.append((c.x + rr * math.cos(t), c.y + rr * math.sin(t), z * 0.8 + 0.02 * math.sin(t * 7)))
        for i in range(n):
            for q in range(6):
                F.append((i * 7 + q, i * 7 + 7 + q, i * 7 + 8 + q, i * 7 + q + 1))
        o = pyd("er", P, F, er)
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness = 0.05
        for i in range(0, len(P), 5):
            sph(V(P[i]) * 1.0 + V((0, -0.0, 0.03)), 0.022, "gold", q=1)
    # Golgi stack
    go = mat("golgi", "#E9B44C", 0.3, 0, 0.6, sss=0.2)
    for i in range(5):
        r = 0.42 - 0.035 * i
        tube(
            [
                V((1.25, -0.95, 0.18 + i * 0.105)) + V((r * math.cos(t), r * 0.75 * math.sin(t), 0.12 * math.cos(t * 1.0) ** 2))
                for t in [u / 30 * 4.2 + 2.2 for u in range(31)]
            ],
            0.04,
            go,
            res=6,
        )
    [sph((1.25 + rnd(-0.5, 0.5), -0.95 + rnd(-0.5, 0.1), 0.75 + rnd(0, 0.25)), rnd(0.04, 0.075), go, q=3) for _ in range(12)]
    # mitochondria, two with visible cristae
    mi = mat("mito", "#E8734F", 0.3, 0, 0.55, sss=0.3)
    cr = mat("crist", "#FBC7A8", 0.35, 0, 0.3, sss=0.2)
    for p, rot in [((0.35, -1.5, 0.15), 0.4), ((1.55, -0.25, 0.12), 1.3)]:
        g2 = group(p, 1, rot)
        n = 40
        lathe(
            [(0.0, -0.42), (0.12, -0.41), (0.2, -0.33), (0.23, -0.2), (0.23, 0.2), (0.2, 0.33), (0.12, 0.41), (0, 0.42)],
            mi,
            a0=0.1,
            a1=math.pi * 1.62,
            rot=(0, math.pi / 2, 0),
        )
        pts = [(-0.34 + i * 0.0227, (0.13 if (i // 3) % 2 else -0.13), 0.0) for i in range(31)]
        tube(pts, 0.035, cr, res=4)
        k.par = g
    for p in [(-1.45, -0.55, 0.7), (-0.2, -0.95, -0.95), (-1.3, 0.7, -1.0)]:
        sph(p, 0.2, mi, (1, 1, 1.7), (rnd(0, 3), rnd(0, 3), 0))
    # cytoskeleton
    multi(
        [
            [V((rnd(-1, 0.2), rnd(-0.3, 1), rnd(-1, 0.9))).normalized() * 2.0, V((rnd(-1, 1), rnd(-1, 1), rnd(-1, 0))).normalized() * 1.95]
            for _ in range(22)
        ],
        0.008,
        "steel",
    )
    # channel proteins with ions streaming through
    pr = mat("prot", "#6E8BE0" if L else "#6C8CFF", 0.3, 0, 0.6, sss=0.2)
    for a, e in [(-2.0, 0.25), (-2.45, 0.55), (0.35, -0.0), (0.6, 0.5), (-1.9, -0.4)]:
        d = V((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
        u = d.cross(V((0, 0, 1))).normalized()
        w = d.cross(u)
        for j in range(5):
            t = j * 2 * math.pi / 5
            p = d * (R - 0.08) + (u * math.cos(t) + w * math.sin(t)) * 0.12
            cyl(p - d * 0.2, p + d * 0.2, 0.065, pr, bev=0.04)
        for j in range(7):
            sph(d * (R + 0.95 - 0.2 * j) + u * rnd(-0.05, 0.05) * (1 + j % 3) + w * rnd(-0.05, 0.05), 0.042, "glowA", q=2)
    k.par = None
    disc(3.3)
    # bio-nano sensors around the cell, linked by dashed twin path
    N = [V((2.55, -1.2, 1.0)), V((2.35, -1.6, 3.7)), V((-2.55, -1.1, 3.6)), V((-2.6, -1.2, 1.2))]
    for p in N:
        cyl(p - V((0, 0.05, 0)), p + V((0, 0.05, 0)), 0.2, "dark", n=6, bev=0.02)
        sph(p - V((0, 0.08, 0)), 0.075, "glowA", q=3)
        multi(
            [
                [p + V((0.2 * math.cos(t), 0, 0.2 * math.sin(t))), p + V((0.32 * math.cos(t), 0, 0.32 * math.sin(t)))]
                for t in [i * math.pi / 3 for i in range(6)]
            ],
            0.012,
            "amber",
        )
    dash(ring((0, 0, 2.45), 2.62, ax="y", a0=-0.25, a1=3.4), 0.02)


def blob(p, r, m, s, amp=0.12, f=1.6, q=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=q, radius=1)
    o = bpy.context.object
    me = o.data
    bpy.data.objects.remove(o)
    for v in me.vertices:
        d = v.co.normalized()
        v.co = d * (1 + amp * noise.noise(d * f + V((s, s * 2, 0))) * 2 + amp * 0.25 * noise.noise(d * 7 + V((s, 0, 0))))
    me.shade_smooth()
    o = bpy.data.objects.new("b", me)
    o.location = p
    o.scale = (r,) * 3
    return link(o, m)


def tumour():
    L = k.light
    disc(4.3)
    physical = group((-1.25, 0.13, 0.03), 0.68)
    cm = film("cyt", "#B87985", "#A86879", 0.48, r=0.31)
    nu = mat("nucT", "#86516B" if L else "#95617C", 0.44, 0, 0.18, sss=0.28, noise_=22)
    un = mat("und", "#A96475" if L else "#9F5C71", 0.44, 0, 0.16, sss=0.36, sr=0.10, noise_=24)
    rg = random.Random(11)
    P = []

    def ok(p, r):
        return all((p - q).length > (r + s) * 0.84 for q, s in P)

    P.append((V((0.75, -1.35, 1.15)), 1.02))
    for _ in range(9000):
        r = rg.uniform(0.4, 0.66)
        d = V((rg.gauss(0, 1), rg.gauss(0, 1), abs(rg.gauss(0, 1))))
        d.normalize()
        p = V((0.55, 0.35, 0.75)) + V((d.x * 2.0, d.y * 1.75, d.z * 2.1)) * rg.random() ** 0.4
        if p.z > r * 0.85 and ok(p, r) and (p.x + 0.0) > -1.35:
            P.append((p, r))
        if len(P) > 42:
            break
    for i, (p, r) in enumerate(P):
        big = i == 0
        blob(p, r, cm if (big or i % 3 == 0) else un, i, 0.16, 2.4)
        if big or i % 3 == 0:
            blob(p + V((0.02, 0.02, 0)), r * 0.5, nu, i + 50, 0.14)
    # vessel with red cells, leaky wall
    ves = film("ves", "#EE8F80", "#E0685A", 0.36)
    path = [V((-2.55 + 0.28 * math.sin(t * 2.4), -3.2 + t * 6.4, 1.0 + 0.2 * math.sin(t * 4))) for t in [i / 40 for i in range(41)]]
    o = tube(path, 0.62, ves, res=14)
    o.data.use_fill_caps = False
    rb = lambda p, rot: _rbc(p, rot)
    for i in range(30):
        t = rg.random()
        q = path[int(t * 40)]
        rb(q + V((rg.uniform(-0.34, 0.34), 0, rg.uniform(-0.34, 0.34))), (rg.uniform(0, 3), rg.uniform(0, 3), 0))
    # collagen fibres of the microenvironment
    fb = mat("fib", "#E8DCCB" if L else "#8FA0BF", 0.4, 0, 0.3)
    for i in range(16):
        a = V((rg.uniform(-1.7, 3.0), rg.uniform(-3, 2.6), 0.06))
        b = a + V((rg.uniform(-1.8, 1.8), rg.uniform(-1, 1), rg.uniform(0.0, 0.25)))
        tube(
            [a.lerp(b, t) + V((0, 0.12 * math.sin(t * 9 + i), 0.08 * math.sin(t * 6))) for t in [j / 20 for j in range(21)]],
            0.028,
            fb,
            res=3,
        )
    # folate receptors on the foreground cell and beaded polymer chains with folate tips
    c, r = P[0]
    rec = mat("rec", "#4E79E6" if L else "#6E98FF", 0.25, 0, 0.7)
    R = []
    for i in range(46):
        z = 1 - 2 * (i + 0.5) / 46
        t = i * 2.39996
        d = V((math.sqrt(1 - z * z) * math.cos(t), math.sqrt(1 - z * z) * math.sin(t), z))
        if d.y > 0.35:
            continue
        a = c + d * r * 1.0
        b = c + d * (r + 0.2)
        u = d.orthogonal().normalized() * 0.075
        multi([[a, b], [b, b + u + d * 0.08], [b, b - u + d * 0.08]], 0.018, rec)
        R.append((b + d * 0.12, d))

    def chain(end, d, n=17, s=0):
        p = V(end)
        dr = V(d)
        sph(p, 0.07, "glowC", q=3)
        L_ = [p.copy()]
        for i in range(n):
            dr = (dr + V((rg.gauss(0, 0.55), rg.gauss(0, 0.55), rg.gauss(0, 0.55)))).normalized()
            p = p + dr * 0.115
            L_.append(p.copy())
            sph(p, 0.055, "amber", q=2)
        tube(L_, 0.02, "amber", res=2)

    for i in range(0, len(R), 3):
        chain(R[i][0], R[i][1], 13)
    for i in range(13):
        chain(V((rg.uniform(-1.9, -0.4), rg.uniform(-3.0, -1.5), rg.uniform(0.6, 2.3))), V((1, 0, 0)), 12)
    for q in [(0.55, -1.75, 1.45), (1.15, -1.85, 0.95)]:
        sph(q, 0.17, film("endo", "#FFE3B0", "#FFE3B0", 0.35))
        [sph(V(q) + V((rg.gauss(0, 0.06), rg.gauss(0, 0.06), rg.gauss(0, 0.06))), 0.035, "glowA", q=2) for _ in range(6)]
    # A distinct transparent, meshed copy of the same conceptual cell geometry.
    k.par = physical.parent
    twin = group((2.05, 0.3, 0.03), 0.68)
    shell = film("tumour_twin", "#A8DCE2", "#39BED0", 0.19 if L else 0.13, r=0.23)
    for i, (pos, r) in enumerate(P):
        obj = blob(pos, r, shell, i, 0.16, 2.4, q=3)
        mesh_outline(obj, 0.28, 0.009)
    k.par = twin.parent
    dash([(-0.4, -1.45, 0.08), (0.2, -1.72, 0.08), (0.85, -1.45, 0.08)], 0.014, on=0.15, off=0.10)


def _rbc(p, rot):
    if "rbc" not in k.me:
        o = lathe(
            [
                (0, 0.035),
                (0.06, 0.04),
                (0.12, 0.07),
                (0.16, 0.065),
                (0.185, 0.03),
                (0.19, 0),
                (0.185, -0.03),
                (0.16, -0.065),
                (0.12, -0.07),
                (0.06, -0.04),
                (0, -0.035),
            ],
            "red",
            n=28,
        )
        k.me["rbc"] = o.data
        bpy.data.objects.remove(o)
    o = bpy.data.objects.new("r", k.me["rbc"])
    o.location = p
    o.rotation_euler = rot
    link(o, None)


def reactor():
    L = k.light
    disc(3.1)
    g = group((-0.35, 0, 0.1), 1)
    H = 3.7
    R = 1.35
    lathe(
        [
            (0, 0.0),
            (R * 0.55, 0.05),
            (R * 0.9, 0.28),
            (R, 0.62),
            (R, H),
            (R + 0.12, H + 0.03),
            (R + 0.12, H + 0.09),
            (R - 0.06, H + 0.09),
            (R - 0.06, 0.64),
            (R * 0.86, 0.34),
            (R * 0.5, 0.12),
            (0, 0.07),
        ],
        film("jar", "#DDEFF7", "#9CC6E8", 0.16, 0.04),
        n=120,
    )
    glowlight((-0.2, -0.9, 2.0), 25 if L else 70)
    liq = film("liq", "#F2CF74", "#D9A53C", 0.2)
    lathe([(0, 0.1), (R * 0.5, 0.14), (R * 0.84, 0.35), (R - 0.09, 0.66), (R - 0.09, 2.95), (0, 2.95)], liq, n=100)
    lathe([(0, H + 0.1), (R + 0.2, H + 0.1), (R + 0.22, H + 0.13), (R + 0.22, H + 0.27), (R + 0.2, H + 0.3), (0, H + 0.3)], "steel", n=120)
    for i in range(10):
        t = i * math.pi / 5
        cyl(
            (1.44 * math.cos(t), 1.44 * math.sin(t), H + 0.28),
            (1.44 * math.cos(t), 1.44 * math.sin(t), H + 0.42),
            0.075,
            "gun",
            n=6,
            bev=0.01,
        )
    cyl((0, 0, 0.55), (0, 0, H + 0.3), 0.055, "steel")
    cyl((0, 0, H + 0.3), (0, 0, H + 0.62), 0.3, "steel", bev=0.03)
    cyl((0, 0, H + 0.62), (0, 0, H + 1.4), 0.36, "dark", bev=0.06)
    cyl((0, 0, H + 1.4), (0, 0, H + 1.5), 0.24, "amber", bev=0.03)
    for z in (0.9, 2.0):
        cyl((0, 0, z - 0.04), (0, 0, z + 0.04), 0.34, "steel", bev=0.01)
        for i in range(6):
            t = i * math.pi / 3 + 0.3
            box((0.46 * math.cos(t), 0.46 * math.sin(t), z), (0.3, 0.03, 0.22), "steel", (0, 0, t), 0.008)
    for i in range(4):
        t = i * math.pi / 2 + 0.55
        box((1.12 * math.cos(t), 1.12 * math.sin(t), 1.9), (0.2, 0.03, 2.4), "steel", (0, 0, t), 0.008)
    tube([(0.52 * math.cos(t), 0.52 * math.sin(t), 0.42) for t in [i / 50 * 6.283 for i in range(50)]], 0.035, "steel", cyc=True)
    for x, y, m in ((0.75, -0.45, "amber"), (-0.8, -0.3, "gun"), (0.1, 0.85, "steel"), (-0.5, 0.75, "steel")):
        cyl((x, y, 1.35 if m != "steel" else 2.7), (x, y, H + 0.95), 0.06, m)
        cyl((x, y, H + 0.3), (x, y, H + 0.55), 0.11, "steel", bev=0.02)
        cyl((x, y, H + 0.95), (x, y, H + 1.12), 0.09, m, bev=0.02)
    sph((0.75, -0.45, 1.35), 0.09, "glowA", q=3)
    ba = mat("bac", "#7FAE4B" if L else "#9BD15C", 0.3, 0, 0.5, sss=0.3)
    rg = random.Random(5)
    for i in range(300):
        t = rg.random() * 6.283
        r = 1.16 * math.sqrt(rg.random())
        z = rg.uniform(0.45, 2.85)
        sph((r * math.cos(t), r * math.sin(t), z), 0.036, ba, (1, 1, 2.7), (rg.uniform(0, 3), rg.uniform(0, 3), 0), q=2)
    for i in range(90):
        t = rg.random() * 6.283
        r = 0.5 * rg.random() + 0.05
        sph((r * math.cos(t), r * math.sin(t), rg.uniform(0.5, 2.9)), rg.uniform(0.02, 0.05), "glass", q=2)
    k.par = None
    # magnified nano-sensor beside the vessel: IoBNT node on a bacterium
    big = mat("bacB", "#8DBB57" if L else "#8CC654", 0.28, 0, 0.6, sss=0.35)
    sph((2.0, -1.15, 0.62), 0.36, big, (1, 1, 2.0), (0, 1.35, 0.5))
    for i in range(3):
        tube(
            [
                V((1.35, -1.45 + 0.12 * i, 0.6)) + V((-0.75 * t, 0.1 * math.sin(t * 9 + i), 0.12 * math.sin(t * 8 + i * 2) - 0.25 * t))
                for t in [j / 24 for j in range(25)]
            ],
            0.018,
            big,
            res=2,
        )
    for p in ((1.85, -1.45, 1.0), (2.35, -1.0, 0.95)):
        cyl(p, V(p) + V((0, -0.03, 0.09)), 0.12, "dark", n=6, bev=0.015)
        sph(V(p) + V((0, -0.05, 0.13)), 0.055, "glowA", q=3)
    [
        tube(
            [
                (2.05 + (0.45 + 0.22 * i) * math.sin(t), -1.3, 1.35 + (0.4 + 0.2 * i) * math.cos(t))
                for t in [-0.6 + j / 20 * 1.2 for j in range(21)]
            ],
            0.016,
            "amber",
        )
        for i in range(3)
    ]
    dash([(-0.35 + 1.75 * math.cos(t), 1.75 * math.sin(t), 0.03) for t in [i / 80 * 6.283 for i in range(80)]], 0.024, cyc=True)


def grid():
    L = k.light
    disc(4.1)
    soil = mat("soil", "#DDE7E0" if L else "#1D3140", 0.7)
    box((0, 0.2, 0.05), (6.6, 5.0, 0.1), soil, bev=0.05)
    # PV rows
    for r in range(3):
        for c in range(4):
            p = V((-2.9 + c * 0.62, -1.9 + r * 0.72, 0.42))
            g = group(p, 1)
            box((0, 0, 0), (0.58, 0.5, 0.03), "pv", (0.5, 0, 0), 0.008)
            multi(
                [[V((-0.27 + 0.135 * i, -0.23, 0.02)), V((-0.27 + 0.135 * i, 0.23, 0.02))] for i in range(5)]
                + [[V((-0.28, -0.2 + 0.13 * i, 0.02)), V((0.28, -0.2 + 0.13 * i, 0.02))] for i in range(4)],
                0.004,
                "steel",
            ).rotation_euler = (0.5, 0, 0)
            cyl((-0.2, 0, -0.3), (-0.2, 0, -0.02), 0.015, "steel", n=8)
            cyl((0.2, 0, -0.3), (0.2, 0, -0.02), 0.015, "steel", n=8)
            k.par = None
    # wind turbines
    for x, y, h, a in ((-2.5, 1.75, 3.5, 0.3), (-0.95, 2.2, 3.0, 1.1), (-3.0, 0.75, 2.6, 0.8)):
        cyl((x, y, 0.1), (x, y, h), 0.085, "white", r2=0.045)
        box((x, y - 0.02, h + 0.05), (0.16, 0.42, 0.16), "white", bev=0.05)
        sph((x, y - 0.27, h + 0.05), 0.085, "white", (1, 1.3, 1), q=4)
        for i in range(3):
            t = a + i * 2.0944
            d = V((math.sin(t), 0, math.cos(t)))
            u = V((math.cos(t), 0, -math.sin(t)))
            o = V((x, y - 0.28, h + 0.05))
            vs = []
            n = 14
            for j in range(n + 1):
                s = j / n
                w = 0.075 * (1 - s) ** 0.7 * (1 + 0.9 * math.exp(-(((s - 0.2) / 0.13) ** 2))) + 0.008
                q = o + d * (0.06 + 1.28 * s)
                tw = 0.5 * (1 - s)
                vs += [
                    q - u * w * 0.45 + V((0, 0.02 * tw, 0)),
                    q + V((0, -0.022 * (1 - s), 0)),
                    q + u * w + V((0, -0.05 * tw, 0)),
                    q + V((0, 0.022 * (1 - s), 0)),
                ]
            pyd(
                "bl",
                vs,
                [(4 * j + e, 4 * j + (e + 1) % 4, 4 * j + 4 + (e + 1) % 4, 4 * j + 4 + e) for j in range(n) for e in range(4)],
                "white",
            )
    # transformer: tank, fins, conservator, bushings
    g = group((1.05, -0.75, 0.1), 1.05)
    box((0, 0, 0.55), (1.1, 0.7, 0.85), "navy", bev=0.05)
    [box((s * (0.36), -0.02 + 0, 0.5), (0.02, 1.12, 0.66), "gun", (0, 0, 0), 0.006) for s in ()]
    for s in (-1, 1):
        [box((-0.42 + i * 0.12, s * 0.47, 0.52), (0.025, 0.22, 0.66), "gun", bev=0.006) for i in range(8)]
    cyl((-0.45, 0.12, 1.28), (0.5, 0.12, 1.28), 0.13, "navy", bev=0.03)
    [cyl((x, 0.12, 0.95), (x, 0.12, 1.2), 0.03, "gun") for x in (-0.3, 0.35)]
    pc = mat("porc", "#B8654A", 0.2, 0, 0.8)
    for x in (-0.32, 0, 0.32):
        lathe(
            [(0, 0)]
            + sum([[(0.05, 0.045 * i), (0.085, 0.045 * i + 0.018), (0.05, 0.045 * i + 0.036)] for i in range(9)], [])
            + [(0.02, 0.42), (0.02, 0.5), (0, 0.5)],
            pc,
            (x, -0.18, 0.96),
            n=24,
        )
        sph((x, -0.18, 1.47), 0.035, "gold", q=3)
    box((0, 0, 0.06), (1.3, 0.95, 0.12), "conc")
    dash([(-0.72, -0.66, 0.02), (0.72, -0.66, 0.02), (0.72, -0.66, 1.62), (-0.72, -0.66, 1.62), (-0.72, -0.66, 0.02)], 0.018)
    dash([(-0.72, 0.66, 1.62), (0.72, 0.66, 1.62)], 0.018)
    dash([(-0.72, -0.66, 1.62), (-0.72, 0.66, 1.62)], 0.018)
    dash([(0.72, -0.66, 1.62), (0.72, 0.66, 1.62), (0.72, 0.66, 0.02), (0.72, -0.66, 0.02)], 0.018)
    sensor(V((0.2, -0.37, 0.6)), 0.055)
    k.par = None
    # batteries
    for i in range(3):
        g = group((2.65, -1.55 + i * 0.62, 0.1), 1)
        box((0, 0, 0.32), (1.05, 0.46, 0.58), "white", bev=0.03)
        [box((-0.4 + j * 0.16, -0.235, 0.32), (0.11, 0.02, 0.42), "gun", bev=0.005) for j in range(6)]
        box((0, 0, 0.63), (0.5, 0.3, 0.05), "steel")
        [box((-0.42 + j * 0.1, -0.24, 0.57), (0.07, 0.012, 0.025), "glowC", bev=0.002) for j in range(4 + i)]
        k.par = None

    # lattice pylons and conductors
    def pyl(x, y, h=2.7):
        w = 0.3
        t = 0.07
        c = lambda z, i: V(
            (
                x + (1 if i in (0, 3) else -1) * (w + (t - w) * min(1, z / h / 0.8)),
                y + (1 if i < 2 else -1) * (w + (t - w) * min(1, z / h / 0.8)),
                0.1 + z,
            )
        )
        Ls = [[c(0, i), c(h * 0.8, i), c(h, i)] for i in range(4)]
        n = 7
        for j in range(n):
            a, b = h * 0.8 * j / n, h * 0.8 * (j + 1) / n
            for i in range(4):
                Ls += [[c(a, i), c(b, (i + 1) % 4)], [c(a, (i + 1) % 4), c(b, i)]]
        A = []
        for q, z in enumerate((h * 0.72, h * 0.86, h * 0.99)):
            s = 0.62 - 0.09 * q
            Ls += [
                [V((x, y - s, 0.1 + z)), V((x, y + s, 0.1 + z))],
                [V((x, y - s, 0.1 + z)), V((x, y, 0.1 + z + 0.13))],
                [V((x, y + s, 0.1 + z)), V((x, y, 0.1 + z + 0.13))],
            ]
            for e in (-1, 1):
                p = V((x, y + e * s, 0.1 + z))
                multi([[p, p - V((0, 0, 0.16))]], 0.022, pc)
                A.append(p - V((0, 0, 0.17)))
        multi(Ls, 0.013, "steel")
        return A

    pa = [pyl(0.35, 1.75), pyl(1.95, 1.45), pyl(3.25, 0.75, 2.5)]
    for a, b in zip(pa, pa[1:]):
        [
            tube([p.lerp(q, t) - V((0, 0, 0.9 * t * (1 - t) * 0.6)) for t in [i / 16 for i in range(17)]], 0.009, "copper", res=2)
            for p, q in zip(a, b)
        ]
    [
        tube(
            [V((1.05 + x * 1.05, -0.94, 1.64)).lerp(pa[1][2 * i], t) - V((0, 0, 0.8 * t * (1 - t))) for t in [j / 16 for j in range(17)]],
            0.009,
            "copper",
            res=2,
        )
        for i, x in enumerate((-0.32, 0, 0.32))
    ]
    # homes with rooftop PV
    wl = mat("wall", "#F4EEE6" if L else "#B8C2D2", 0.6)
    rf = mat("roof", "#C26B4E" if L else "#8B4E42", 0.5)
    for x, y in ((-0.55, -2.05), (0.3, -2.15), (1.15, -2.1)):
        box((x, y, 0.28), (0.5, 0.42, 0.36), wl, bev=0.01)
        pyd(
            "rf",
            [
                (x - 0.29, y - 0.25, 0.45),
                (x + 0.29, y - 0.25, 0.45),
                (x + 0.29, y + 0.25, 0.45),
                (x - 0.29, y + 0.25, 0.45),
                (x - 0.29, y, 0.7),
                (x + 0.29, y, 0.7),
            ],
            [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)],
            rf,
            False,
        )
        o = box((x, y - 0.135, 0.592), (0.4, 0.2, 0.015), "pv", (0.785, 0, 0), 0.003)
        [box((x + dx, y - 0.213, 0.3), (0.08, 0.01, 0.1), "glowA") for dx in (-0.12, 0.12)]
    # measured feeders in amber, control in cyan
    Z = 0.115
    tube([(-1.95, -2.3, Z), (-1.95, -0.25, Z), (-0.2, -0.25, Z), (-0.2, -0.75, Z), (0.4, -0.75, Z)], 0.026, "glowA")
    tube([(1.7, -0.75, Z), (2.05, -0.75, Z), (2.05, -1.25, Z)], 0.026, "glowA")
    tube([(-0.55, -1.8, Z), (-0.55, -1.45, Z), (1.05, -1.45, Z), (1.05, -1.25, Z)], 0.026, "glowA")
    dash([(-2.5, 1.75, Z), (-1.4, 0.9, Z), (-0.3, 0.9, Z), (0.7, 0.2, Z), (1.0, -0.2, Z)], 0.024)


def offshore():
    L = k.light
    con = "conc"
    R = 3.2
    # block of sea, cut away at the front, over a seabed
    sea = film("sea", "#7FC4DA", "#2F8FC4", 0.42)
    bed = mat("bed", "#D9CBB0" if L else "#6B6A66", 0.85, noise_=4)
    n = 110
    P = []
    F = []
    wl = 2.6
    hz = lambda x, y: wl + 0.055 * math.sin(x * 2.3 + y * 0.8) + 0.04 * math.sin(y * 3.1 - x) + 0.025 * noise.noise(V((x * 2, y * 2, 0)))
    X = lambda i: -3.4 + 6.8 * i / n
    Y = lambda j: -0.35 + 3.1 * j / n
    P = [(X(i), Y(j), hz(X(i), Y(j))) for i in range(n + 1) for j in range(n + 1)]
    b0 = len(P)
    P += [(X(i), Y(j), 0.42) for i in range(n + 1) for j in range(n + 1)]
    m = n + 1
    F = [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(n)] + [
        (b0 + i * m + j, b0 + i * m + j + 1, b0 + (i + 1) * m + j + 1, b0 + (i + 1) * m + j) for i in range(n) for j in range(n)
    ]
    for i in range(n):
        F += [
            (i * m, b0 + i * m, b0 + (i + 1) * m, (i + 1) * m),
            (i * m + n, (i + 1) * m + n, b0 + (i + 1) * m + n, b0 + i * m + n),
            (i, i + 1, b0 + i + 1, b0 + i),
            (n * m + i, b0 + n * m + i, b0 + n * m + i + 1, n * m + i + 1),
        ]
    pyd("sea", P, F, sea)
    vs = []
    q = 60
    for i in range(q + 1):
        for j in range(q + 1):
            x = -3.55 + 7.1 * i / q
            y = -2.75 + 5.6 * j / q
            vs.append((x, y, 0.34 + 0.09 * noise.noise(V((x * 0.9, y * 0.9, 2))) + 0.03 * noise.noise(V((x * 4, y * 4, 2)))))
    e = len(vs)
    vs += [(-3.55, -2.75, -0.2), (3.55, -2.75, -0.2), (3.55, 2.85, -0.2), (-3.55, 2.85, -0.2)]
    fs = [(i * (q + 1) + j, (i + 1) * (q + 1) + j, (i + 1) * (q + 1) + j + 1, i * (q + 1) + j + 1) for i in range(q) for j in range(q)] + [
        (e,) + tuple(i * (q + 1) for i in range(q, -1, -1))[::-1] + (e + 1,),
        (e + 1,) + tuple(q * (q + 1) + j for j in range(q + 1)) + (e + 2,),
        (e + 2,) + tuple(i * (q + 1) + q for i in range(q, -1, -1)) + (e + 3,),
        (e + 3,) + tuple(range(q, -1, -1)) + (e,),
    ]
    pyd("bed", vs, fs, bed)
    # gravity base with storage cells, two reinforced concrete shafts
    for i in range(7):
        t = i * math.pi / 3
        x, y = (0.0, 0) if i == 6 else (0.95 * math.cos(t), 0.95 * math.sin(t))
        lathe([(0, 0.35), (0.52, 0.35), (0.54, 0.38), (0.54, 1.0), (0.46, 1.13), (0.25, 1.22), (0, 1.25)], con, (x, y - 0.2, 0), n=48)
    top = 4.05

    def leg(x, y, cut):
        a0, a1 = (-0.15 * math.pi, 1.25 * math.pi) if cut else (0, 2 * math.pi)
        pr = lambda z: 0.40 - 0.1 * min(1, (z - 1) / 1.9)
        z = [1 + i * (top - 1) / 24 for i in range(25)]
        lathe([(pr(q), q) for q in z] + [(pr(q) - 0.12, q) for q in z[::-1]] + [(pr(z[0]), z[0])], con, (x, y, 0), n=64, a0=a0, a1=a1)
        if cut:  # exposed rebar cage: verticals and hoops
            rb = mat("rebar", "#A8603A", 0.45, 0.8)
            multi(
                [
                    [(x + (pr(q) - 0.06) * math.cos(t), y + (pr(q) - 0.06) * math.sin(t), q) for q in z]
                    for t in [-0.75 * math.pi + i * 0.6 * math.pi / 8 for i in range(9)]
                ],
                0.017,
                rb,
            )
            multi(
                [
                    [
                        (x + (pr(q) - 0.045) * math.cos(t), y + (pr(q) - 0.045) * math.sin(t), q)
                        for t in [-0.78 * math.pi + i * 0.66 * math.pi / 24 for i in range(25)]
                    ]
                    for q in [1.05 + i * 0.105 for i in range(28)]
                ],
                0.012,
                rb,
            )
            for q in (1.55, 2.2, 2.75, 3.4):
                sensor(V((x - 0.05, y - pr(q) - 0.03, q)), 0.06)
            tube([(x + 0.12, y - pr(q) - 0.01, q) for q in z], 0.016, "glowA")

    leg(-0.8, -0.25, True)
    leg(0.8, -0.25, False)
    for z in (2.55,):
        lathe(
            [(0.345, z - 0.22), (0.36, z - 0.2), (0.36, z + 0.3), (0.345, z + 0.32)],
            mat("algae", "#5E8F6A", 0.8, noise_=8),
            (0.8, -0.25, 0),
            n=48,
        )
    # topside: deck, truss, modules, crane, helideck, flare
    g = group((0, -0.15, top), 1)
    box((0, 0, 0.08), (3.3, 1.9, 0.14), "steel", bev=0.02)
    box((0, 0, 0.62), (3.3, 1.9, 0.1), "steel", bev=0.02)
    multi(
        [[(-1.6 + i * 0.4, y, 0.14), (-1.4 + i * 0.4, y, 0.58)] for i in range(8) for y in (-0.9, 0.9)]
        + [[(-1.4 + i * 0.4, y, 0.58), (-1.2 + i * 0.4, y, 0.14)] for i in range(7) for y in (-0.9, 0.9)],
        0.022,
        "amber",
    )
    ye = "amber"
    box((-1.0, 0.1, 0.98), (0.85, 1.3, 0.6), "white", bev=0.03)
    box((-1.0, 0.1, 1.42), (0.7, 1.0, 0.26), "white", bev=0.03)
    [
        box((-1.3 + i * 0.2, -0.56, 1.0 + j * 0.22), (0.1, 0.02, 0.1), "glowA" if (i + j) % 3 else "black")
        for i in range(4)
        for j in range(2)
    ]
    box((0.15, 0.35, 0.95), (0.75, 0.9, 0.55), "navy", bev=0.03)
    [cyl((-0.05 + i * 0.32, -0.45, 0.68), (-0.05 + i * 0.32, -0.45, 1.25), 0.12, "steel", bev=0.05) for i in range(3)]
    box((1.05, 0.3, 0.88), (0.7, 1.0, 0.4), "gun", bev=0.03)
    cyl((-1.05, 0.1, 1.55), (-1.05, 0.1, 1.75), 0.05, "steel")
    cyl((-1.05, 0.1, 1.75), (-1.05, 0.1, 1.8), 0.62, "green", n=8, bev=0.01)
    tube(ring((-1.05, 0.1, 1.812), 0.36, 50), 0.014, "white", cyc=True)
    cyl((1.15, -0.65, 0.66), (1.15, -0.65, 1.5), 0.09, ye, bev=0.01)
    box((1.15, -0.65, 1.58), (0.26, 0.3, 0.2), ye)
    jib = [V((1.15, -0.7, 1.62)), V((2.55, -1.15, 2.5))]
    multi(
        [[jib[0] + o, jib[1] + o * 0.4] for o in (V((0, 0.06, 0.06)), V((0, -0.06, 0.06)), V((0, 0.06, -0.06)), V((0, -0.06, -0.06)))]
        + [
            [
                jib[0].lerp(jib[1], i / 12) + V((0, 0.05 * (-1) ** i, 0.05)),
                jib[0].lerp(jib[1], (i + 1) / 12) + V((0, 0.05 * (-1) ** i, -0.05)),
            ]
            for i in range(12)
        ],
        0.013,
        ye,
    )
    multi(
        [[jib[1], jib[1] - V((0, 0, 1.25))], [V((1.15, -0.55, 2.0)), jib[1]], [V((1.15, -0.65, 1.6)), V((1.15, -0.55, 2.0))]], 0.008, "dark"
    )
    Lf = [(1.55, 0.8, 0.7), (2.2, 1.0, 2.3)]
    multi(
        [[V(Lf[0]) + V(o), V(Lf[1]) + V(o) * 0.4] for o in ((0.1, 0, 0), (-0.1, 0, 0), (0, 0.1, 0))]
        + [
            [
                V(Lf[0]).lerp(V(Lf[1]), i / 9) + V((0.08 * (-1) ** i, 0, 0)),
                V(Lf[0]).lerp(V(Lf[1]), (i + 1) / 9) + V((-0.08 * (-1) ** i, 0.05, 0)),
            ]
            for i in range(9)
        ],
        0.013,
        "steel",
    )
    multi(
        [[(sx * 1.6, sy * 0.92, 0.68), (sx * 1.6, sy * 0.92, 0.88)] for sx in (-1, 1) for sy in (-1, 1)]
        + [
            [(-1.62, -0.93, 0.86), (1.62, -0.93, 0.86)],
            [(1.62, -0.93, 0.86), (1.62, 0.93, 0.86)],
            [(-1.62, -0.93, 0.77), (1.62, -0.93, 0.77)],
        ],
        0.009,
        "gold",
    )
    k.par = None
    # twin of the intact shaft beside it, swaying
    for dx in (0,):
        f = lambda z: -2.0 - 0.10 * ((z - 1) / 3) ** 2
        for t in (0, 0.785, 1.571, 2.356, 3.142, 3.927, 4.712, 5.498):
            dash([(f(z) + 0.3 * math.cos(t), -0.7 + 0.3 * math.sin(t), z) for z in [1 + i * 0.11 for i in range(28)]], 0.014)
        for z in (1.0, 1.75, 2.5, 3.25, 3.95):
            dash(ring((f(z), -0.7, z), 0.3, 40), 0.014, cyc=True, on=0.1, off=0.07)
