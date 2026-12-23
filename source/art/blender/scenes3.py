# Opening picture, second version: one landscape, six systems of different size and height, one physics model.
from kit import *
import scenes1 as A, scenes2 as B
from heart import heart, heart_twin, sm, smin, ell, cone, nrm, marching_cubes

rg = random.Random(4)


def closed(pts, n=12):
    P = [V((*p, 0)) for p in pts]
    N = len(P)
    o = []
    for i in range(N):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % N], P[(i + 2) % N]
        for j in range(n):
            t = j / n
            o.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return o


def slab(pts, z, h, m, bev=0.05):
    P = closed(pts)
    n = len(P)
    o = pyd(
        "slab",
        [(p.x, p.y, z) for p in P] + [(p.x, p.y, z - h) for p in P],
        [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)],
        m,
        True,
    )
    b = o.modifiers.new("b", "BEVEL")
    b.width = bev
    b.segments = 4
    b.limit_method = "ANGLE"
    b.angle_limit = 0.9
    o.modifiers.new("w", "WEIGHTED_NORMAL")
    return P


def inside(P, x, y):
    c = False
    for i in range(len(P)):
        a, b = P[i - 1], P[i]
        if (a.y > y) != (b.y > y) and x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x:
            c = not c
    return c


LAND = [
    (-7.5, -1.6),
    (-6.6, -3.7),
    (-4.3, -4.9),
    (-1.9, -4.5),
    (-0.5, -3.7),
    (0.2, -2.2),
    (1.6, -1.1),
    (2.0, 0.6),
    (1.2, 2.0),
    (1.3, 3.6),
    (0.4, 5.6),
    (-1.8, 6.9),
    (-4.4, 6.7),
    (-6.7, 5.7),
    (-8.5, 4.3),
    (-8.5, 1.4),
]
BT = [(-8.0, 2.7), (-6.9, 1.8), (-5.2, 1.9), (-4.2, 2.8), (-4.7, 4.1), (-6.2, 4.8), (-7.8, 4.1)]
UP = [(-4.3, 4.1), (-3.3, 3.0), (-1.7, 2.9), (-0.2, 3.4), (0.5, 4.6), (-0.3, 5.9), (-2.1, 6.4), (-3.8, 5.7)]
RIGHT = [(5.4, -0.7), (6.7, -1.3), (8.2, -0.9), (9.0, 0.6), (8.6, 2.4), (7.4, 3.1), (6.0, 2.7), (5.1, 1.6), (5.6, 0.4)]
SEA = [
    (-1.6, -4.5),
    (0.4, -5.9),
    (3.4, -6.0),
    (6.6, -5.3),
    (8.5, -3.5),
    (9.15, 0.2),
    (8.8, 4.0),
    (7.0, 7.0),
    (3.8, 7.6),
    (1.0, 6.6),
    (-0.2, 3.4),
    (0, -1.0),
]


def isolines(P, z, c, m, levels=(0.18, 0.3, 0.44, 0.6, 0.78, 0.98)):
    from skimage.measure import find_contours

    x = np.arange(-8.5, 9, 0.06)
    y = np.arange(-6.5, 7, 0.06)
    X, Y = np.meshgrid(x, y, indexing="ij")
    F = np.zeros_like(X)
    for a, b, s, w in c:
        F += w * np.exp(-((X - a) ** 2 + (Y - b) ** 2 * 1.25) / s**2)
    F += 0.05 * np.sin(X * 1.3 + Y * 0.7) + 0.035 * np.sin(Y * 1.9 - X * 0.6)
    Ls = []
    for l in levels:
        for q in find_contours(F, l):
            cur = []
            for i, j in q[::2]:
                p = (x[0] + i * 0.06, y[0] + j * 0.06)
                if inside(P, *p):
                    cur.append((*p, z))
                else:
                    if len(cur) > 6:
                        Ls.append(cur)
                    cur = []
            if len(cur) > 6:
                Ls.append(cur)
    multi(Ls, 0.011, m)


def model(loc, s):
    """The physics model: an uneven glass body with a layered network and an open ribbon of human guidance."""
    g = group(loc, s)
    L = k.light
    h = 0.045

    def F(p):
        d = smin(ell(p, (-0.5, 0, 0.05), (1.0, 0.72, 0.86)), ell(p, (0.62, 0.05, 0.3), (0.98, 0.72, 0.74)), 0.5)
        d = smin(d, ell(p, (0.35, -0.05, -0.55), (0.62, 0.5, 0.5)), 0.4)
        return smin(d, ell(p, (-0.2, 0, 0.86), (0.5, 0.42, 0.4)), 0.45)

    ax = [np.arange(a, b, h) for a, b in ((-1.8, 1.9), (-1.1, 1.1), (-1.35, 1.55))]
    v, f, _, _ = marching_cubes(F(np.stack(np.meshgrid(*ax, indexing="ij"), -1)), 0, spacing=(h,) * 3)
    v = v + np.array([-1.8, -1.1, -1.35])
    o = pyd("body", v.tolist(), f[:, ::-1].tolist(), film("orb", "#A9DCEB", "#4FAFD0", 0.36 if L else 0.16, 0.03))
    m = o.modifiers.new("s", "SMOOTH")
    m.factor = 0.5
    m.iterations = 6
    lay = [4, 6, 7, 8, 6, 3]
    P = []
    for i, n in enumerate(lay):
        x = -1.2 + i * 0.5
        zc = [-0.02, 0.1, 0.12, 0.12, 0.26, 0.36][i]
        hh = [0.42, 0.62, 0.86, 0.8, 0.55, 0.3][i]
        P.append(
            [V((x + 0.07 * math.sin(j * 2.1 + i), 0.26 * math.sin(j * 1.9 + i * 1.3), zc - hh + 2 * hh * j / (n - 1))) for j in range(n)]
        )
    multi([[a, b] for a_, b_ in zip(P, P[1:]) for a in a_ for b in b_], 0.0095 if L else 0.0065, "cy")
    [sph(p, 0.052 + 0.01 * ((j * 7 + i * 3) % 3), "glowA" if i == 0 else "glowC", q=3) for i, l in enumerate(P) for j, p in enumerate(l)]
    R = sm(
        [
            (-1.35, -1.0, -0.92),
            (-0.4, -1.15, -1.12),
            (0.7, -1.05, -0.85),
            (1.38, -0.7, -0.2),
            (1.55, 0, 0.6),
            (1.1, 0.6, 1.3),
            (0.1, 0.5, 1.62),
            (-0.9, 0.3, 1.36),
        ],
        10,
    )
    mono = mat("hero_signal", "#1D2024" if L else "#D7DCE3", 0.53)
    dash(R, 0.012, mono, on=0.14, off=0.085)
    k.par = g.parent


def span(loc, s, rz):
    """Suspension bridge. The near half is steel; the far half is its computed structural mesh."""
    g = group(loc, s, rz)
    L = k.light
    W = 0.46
    T = 2.75
    E_ = 4.6
    zt = 3.35
    zd = 1.15
    x0 = 0.55
    dk = lambda x: zd + 0.16 * math.cos(min(abs(x) / E_, 1) * math.pi / 2)
    cb = lambda x: (dk(0) + 0.22 + (zt - dk(0) - 0.22) * (x / T) ** 2) if abs(x) <= T else zt + (zd + 0.05 - zt) * (abs(x) - T) / (E_ - T)
    N = 92
    X = [-E_ + 2 * E_ * i / N for i in range(N + 1)]
    real = [x for x in X if x <= x0]
    tw = [x for x in X if x >= -0.35]
    am = "amber"
    road = mat("road", "#46526A" if L else "#2A3652", 0.6, 0.1)
    vs = [p for x in real for p in ((x, -W, dk(x)), (x, W, dk(x)), (x, W, dk(x) - 0.05), (x, -W, dk(x) - 0.05))]
    pyd(
        "dk",
        vs,
        [(4 * i + e, 4 * i + (e + 1) % 4, 4 * i + 4 + (e + 1) % 4, 4 * i + 4 + e) for i in range(len(real) - 1) for e in range(4)]
        + [(4 * len(real) - 4 + e) and tuple(4 * len(real) - 4 + e for e in range(4)) for e in (1,)],
        road,
        False,
    )
    multi([[(x, 0, dk(x) + 0.006), (x + 0.055, 0, dk(x) + 0.006)] for x in real[::2]], 0.006, "white")

    def truss(xs, m1, r, z0=0):
        o = []
        for y in (-W, W):
            o += [[(x, y, dk(x)) for x in xs], [(x, y, dk(x) - 0.27) for x in xs]]
            for i in range(0, len(xs) - 2, 2):
                o += [
                    [(xs[i], y, dk(xs[i])), (xs[i], y, dk(xs[i]) - 0.27)],
                    [(xs[i], y, dk(xs[i]) - (0.27 if i % 4 else 0)), (xs[i + 2], y, dk(xs[i + 2]) - (0 if i % 4 else 0.27))],
                ]
        o += [[(xs[i], -W, dk(xs[i]) - 0.27), (xs[i], W, dk(xs[i]) - 0.27)] for i in range(0, len(xs), 2)] + [
            [(xs[i], (-W if i % 4 else W), dk(xs[i]) - 0.27), (xs[i + 2], (W if i % 4 else -W), dk(xs[i + 2]) - 0.27)]
            for i in range(0, len(xs) - 2, 2)
        ]
        multi(o, r, m1)

    truss(real, am, 0.015)
    multi(
        [[(x, y, dk(x) + 0.13) for x in real] for y in (-W, W)]
        + [[(x, y, dk(x)), (x, y, dk(x) + 0.13)] for x in real[::2] for y in (-W, W)],
        0.006,
        "steel",
    )
    for y in (-W, W):
        c = [(x, y, cb(x)) for x in np.linspace(-E_, x0, 70)]
        tube(c, 0.036, am)
        multi(
            [[(x, y, cb(x)), (x, y, dk(x))] for x in np.arange(-2.55, x0, 0.17)]
            + [[(x, y, cb(x)), (x, y, dk(x))] for x in np.arange(-4.2, -2.8, 0.2)],
            0.0065,
            "steel",
        )
    # steel tower: tapered legs, portal beams, X bracing, saddles
    for y in (-1, 1):
        P = []
        q = 12
        for i in range(q + 1):
            t = i / q
            a = 0.125 - 0.045 * t
            b = 0.105 - 0.03 * t
            yy = y * (W + 0.12 - 0.06 * t)
            P += [(-T - a, yy - b, zt * t), (-T + a, yy - b, zt * t), (-T + a, yy + b, zt * t), (-T - a, yy + b, zt * t)]
        o = pyd(
            "leg",
            P,
            [(4 * i + e, 4 * i + (e + 1) % 4, 4 * i + 4 + (e + 1) % 4, 4 * i + 4 + e) for i in range(q) for e in range(4)]
            + [tuple(4 * q + e for e in range(4))],
            am,
            False,
        )
        b_ = o.modifiers.new("b", "BEVEL")
        b_.width = 0.018
        b_.segments = 2
        b_.limit_method = "ANGLE"
        box((-T, y * (W + 0.06), zt + 0.04), (0.24, 0.18, 0.1), "steel", bev=0.02)
        sph((-T, y * (W + 0.06), zt + 0.16), 0.035, "glowA", q=2)
    for z in (0.78, 1.75, 2.5, 3.15):
        box((-T, 0, z), (0.11, 2 * W + 0.12, 0.1), am, bev=0.015)
    multi([[(-T, -W, z0), (-T, W, z1)] for z0, z1 in ((1.8, 2.46), (2.46, 1.8), (2.54, 3.1), (3.1, 2.54))], 0.022, am)
    pr = mat("pier", "#C3C6C6" if L else "#8E98AA", 0.75, noise_=9)
    box((-T, 0, -0.32), (0.72, 1.65, 0.75), pr, bev=0.09)
    box((-T, 0, 0.08), (0.5, 1.4, 0.14), pr, bev=0.04)
    box((-E_ - 0.18, 0, 0.4), (0.75, 1.35, 1.55), pr, bev=0.05)
    for x, m, s_, y in (
        (-3.7, "white", 0.26, -0.2),
        (-2.0, "red", 0.27, -0.2),
        (-1.2, "navy", 0.5, 0.2),
        (-0.35, "white", 0.27, -0.2),
        (0.2, "gold", 0.26, 0.2),
    ):
        box((x, y, dk(x) + 0.08), (s_, 0.15, 0.09), m, bev=0.03)
        box((x - 0.01, y, dk(x) + 0.14), (s_ * 0.55, 0.13, 0.07), "black" if s_ < 0.4 else m, bev=0.025)
    for x in (-3.6, -1.55, -0.5, 0.5):
        sensor(V((x, -W - 0.05, dk(x) - 0.14)), 0.06)
    sensor(V((-T, -W - 0.2, 2.35)), 0.055)
    # computed half: deck shell elements, lattice tower, dashed cables
    ny = 6
    gx = tw[::1]
    U = [[(x, -W + 2 * W * j / ny, dk(x) + 0.012) for x in gx] for j in range(ny + 1)] + [
        [(gx[i], -W, dk(gx[i]) + 0.012), (gx[i], W, dk(gx[i]) + 0.012)] for i in range(0, len(gx), 2)
    ]
    multi(U, 0.007, "cy")
    truss(tw[tw.index(real[-1]) :], "cy", 0.0095)
    st = len(tw)
    pyd(
        "ms",
        [p for x in gx for p in ((x, -W, dk(x)), (x, W, dk(x)))],
        [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(st - 1)],
        film("mshell", "#7FD3DE", "#3FC6DA", 0.3 if L else 0.2),
    )
    ln = []
    for y in (-1, 1):
        q = 11
        c = [
            [
                (T + sx * (0.13 - 0.045 * i / q), y * (W + 0.12 - 0.06 * i / q) + sy * (0.11 - 0.03 * i / q), zt * i / q)
                for i in range(q + 1)
            ]
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        ln += c
        for i in range(q + 1):
            ln.append([e[i] for e in c] + [c[0][i]])
        for i in range(q):
            ln += [[c[a][i], c[(a + 1) % 4][i + 1]] for a in range(4)]
        [sph(c[a][i], 0.02, "glowC", q=1) for i in range(0, q + 1, 2) for a in (0, 1)]
        dash([(x, y * W, cb(x)) for x in np.linspace(x0, E_, 60)], 0.024, on=0.14, off=0.08)
        ln += [[(x, y * W, cb(x)), (x, y * W, dk(x))] for x in np.arange(x0 + 0.1, 4.3, 0.24)]
    for z in (0.78, 1.75, 2.5, 3.15):
        ln += [[(T, -W, z + e), (T, W, z + e)] for e in (-0.05, 0.05)]
    ln += [[(T, -W, a), (T, W, b)] for a, b in ((1.8, 2.46), (2.46, 1.8), (2.54, 3.1), (3.1, 2.54))]
    bx = lambda x, w, d, a, b: [
        [(x + i * w, j * d, a), (x + i * w, j * d, b)] for i in (-1, 0, 1) for j in (-1, -0.5, 0, 0.5, 1) if abs(i) + abs(j) >= 1 or 1
    ] + [[(x - w, -d, z), (x + w, -d, z), (x + w, d, z), (x - w, d, z), (x - w, -d, z)] for z in np.linspace(a, b, 4)]
    ln += bx(T, 0.36, 0.8, -0.6, 0.1) + bx(E_ + 0.18, 0.36, 0.66, -0.35, 1.15)
    multi(ln, 0.0085, "cy")
    [sph((gx[i], y, dk(gx[i]) + 0.012), 0.024, "glowC", q=1) for i in range(0, len(gx), 4) for y in (-W, 0, W)]
    k.par = g.parent


def under(fn, loc, s, rz, nodisc=True, drop=()):
    """Place an existing scene in the landscape without its plinth."""
    keep = (A.disc, B.disc)
    A.disc = B.disc = lambda *a, **q: None
    done = set(bpy.data.objects)
    k.par = None
    fn()
    A.disc, B.disc = keep
    e = bpy.data.objects.new("pod", None)
    bpy.context.scene.collection.objects.link(e)
    for o in [o for o in bpy.data.objects if o not in done and o is not e]:
        if o.name.split(".")[0] in drop:
            bpy.data.objects.remove(o)
            continue
        if o.parent is None:
            o.parent = e
    e.location = loc
    e.scale = (s,) * 3
    e.rotation_euler = (0, 0, rz)
    k.par = None
    return e


CORE = V((1.05, 1.4, 3.3))
# each link: measured path in, predicted path out. Shapes differ on purpose.
LINKS = {
    "heart": (
        [
            (-2.05, -4.12, 0.16),
            (-1.25, -3.6, 0.12),
            (-1.0, -2.4, 0.12),
            (-0.95, -1.0, 0.12),
            (-0.68, 0.2, 0.5),
            (-0.55, 1.0, 1.7),
            (-0.62, 1.3, 2.8),
        ],
        [(0.75, 0.6, 2.4), (0.1, -0.7, 2.25), (-1.15, -2.25, 1.6), (-2.72, -3.38, 0.98)],
    ),
    "brain": (
        [
            (-4.9, 2.8, 1.15),
            (-4.3, 1.8, 0.4),
            (-3.2, 0.8, 0.13),
            (-1.95, 0.4, 0.13),
            (-1.05, 0.75, 0.85),
            (-0.75, 1.2, 2.0),
            (-0.72, 1.35, 3.05),
        ],
        [(-0.5, 1.4, 4.0), (-2.5, 2.1, 4.75), (-5.1, 2.8, 4.6), (-7.1, 3.1, 3.2)],
    ),
    "grid": (
        [(-1.25, 4.6, 1.45), (-0.95, 3.6, 1.5), (-0.95, 2.5, 2.2), (-0.75, 1.6, 3.4)],
        [(0.4, 1.9, 4.7), (-0.3, 3.0, 4.7), (-1.2, 4.2, 3.6), (-1.65, 4.75, 2.6)],
    ),
    "offshore": (
        [(4.75, 5.0, 0.95), (3.95, 4.3, 0.2), (3.1, 3.1, 0.1), (2.4, 2.2, 0.55), (1.75, 1.8, 1.6), (1.45, 1.65, 2.3)],
        [(2.7, 1.6, 4.0), (3.35, 2.6, 4.4), (3.95, 3.9, 3.4), (4.15, 4.9, 1.5)],
    ),
    "arm": (
        [(5.85, 1.0, 0.5), (5.0, 0.3, 0.08), (3.9, 0.4, 0.08), (2.8, 1.3, 0.3), (2.0, 1.5, 1.3), (1.65, 1.5, 2.2)],
        [(3.2, 1.0, 3.3), (4.7, 1.1, 3.7), (6.3, 1.2, 3.3), (7.15, 1.25, 2.3)],
    ),
    "bridge": (
        [(0.7, -3.75, 2.62), (0.5, -2.8, 2.4), (0.1, -1.4, 1.55), (-0.3, -0.1, 1.3), (-0.45, 0.8, 1.9), (-0.5, 1.2, 2.65)],
        [(2.4, 0.8, 2.5), (3.7, -0.7, 2.2), (4.55, -2.3, 2.7), (4.75, -3.6, 2.65)],
    ),
}
PIN = {
    "heart": (-6.05, -3.5, 0.1),
    "brain": (-6.75, 0.2, 3.0),
    "grid": (-3.6, 4.6, 3.55),
    "offshore": (6.0, 4.6, 2.8),
    "arm": (7.5, -1.6, 0.0),
    "bridge": (5.2, -4.3, 0.1),
    "core": (1.5, 0.2, 1.75),
}


def hero3():
    L = k.light
    land = mat("land", "#E2E8F0" if L else "#1C2946", 0.34 if L else 0.45, 0 if L else 0.25, 0.6)
    land2 = mat("land2", "#EDF1F6" if L else "#24345A", 0.3 if L else 0.42, 0 if L else 0.25, 0.6)
    bed = mat("bed3", "#C9D8E2" if L else "#16283F", 0.8, noise_=4)
    P = slab(LAND, 0, 0.85, land)
    slab([(x - 0.35, y + 0.35) for x, y in UP], 0.86, 0.9, land2)
    slab([(x * 0.62 - 1.72, y * 0.62 + 1.62) for x, y in UP], 0.55, 0.3, land2) if 0 else None
    R = slab(RIGHT, 0.12, 0.95, land2)
    slab(SEA, -0.92, 0.16, bed, 0.04)
    slab(SEA, -0.12, 0.72, film("sea3", "#8FD0E2", "#2C8CC4", 0.42 if L else 0.4, 0.06), 0.05)
    slab(BT, 0.62, 0.7, land2)
    isolines(P, 0.012, [(0.1, 0.3, 2.8, 1.0), (-4.0, -2.5, 1.7, 0.6)], mat("iso", "#9DB2C8" if L else "#3E6C98", 0.4, emi=0 if L else 0.35))
    model(CORE, 1.52)
    H0, HS = V((-4.0, -3.3, 1.02)), 0.563
    g = group(H0, HS, 0.1)
    heart(mesh_=False)
    from heart import snap

    e0 = V(snap((-0.05, -1, -0.25), 0.02))
    cyl(e0 + V((0, 0.03, 0)), e0 - V((0, 0.06, 0)), 0.075, "amber", bev=0.02)
    sph(e0 - V((0, 0.07, 0)), 0.04, "glowA", q=3)
    k.par = None
    group((-2.43, -3.12, 0.97), 0.49, 0.1)
    heart_twin()
    k.par = None
    q0 = H0 + (e0 - V((0, 0.08, 0))) * HS
    tube(sm([q0, q0 + V((-0.3, -0.35, -0.42)), V((-4.55, -4.25, 0.2)), V((-5.6, -4.0, 0.13)), V((-6.3, -3.55, 0.14))], 12), 0.012, "amber")
    glowlight((-2.7, -4.9, 3.0), 30 if L else 70)
    # generic ECG trace, a measured signal; not a recording
    ecg = (
        lambda t: 0.13 * math.exp(-(((t - 0.18) / 0.035) ** 2))
        - 0.12 * math.exp(-(((t - 0.335) / 0.012) ** 2))
        + 0.95 * math.exp(-(((t - 0.37) / 0.016) ** 2))
        - 0.27 * math.exp(-(((t - 0.405) / 0.014) ** 2))
        + 0.24 * math.exp(-(((t - 0.66) / 0.055) ** 2))
    )
    tube(
        [(-6.3 + 4.25 * i / 420, -3.55 - 0.57 * math.sin(i / 420 * math.pi / 2), 0.14 + 0.42 * ecg((i / 420 * 3) % 1)) for i in range(421)],
        0.023,
        "amber" if L else "glowA",
    )
    under(lambda: A.brain(6), (-6.5, 3.35, 0.62), 0.6, 0.1, drop=())
    cyl((-5.3, 1.3, 0), (-5.3, 1.3, 1.6), 0.03, "steel") if 0 else None
    under(A.grid, (-2.45, 5.05, 0.88), 0.6875, 0.1)
    e = under(A.offshore, (5.3, 5.4, -1.02), 0.70, -0.12, drop=("sea", "bed"))
    under(B.arm, (7.10, 1.3, 0.13), 0.625, -0.08)
    span((2.72, -3.95, 0.02), 0.925, 0.09)
    mono = mat("hero_signal", "#1D2024" if L else "#D7DCE3", 0.53)
    for m, t in LINKS.values():
        dash(sm(m, 10), 0.012, mono, on=0.14, off=0.085)
        dash(sm(t, 12), 0.012, mono, on=0.14, off=0.085)
        sph(m[0], 0.035, mono, q=3)
        sph(t[-1], 0.035, mono, q=3)
