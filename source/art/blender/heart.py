# Human heart, anterior view, from an implicit surface. Viewer's left is the patient's right.
from kit import *
from skimage.measure import marching_cubes

A_ = np.array
nrm = lambda p: np.sqrt((p**2).sum(-1))


def smin(a, b, q):
    h = np.clip(0.5 + 0.5 * (b - a) / q, 0, 1)
    return b * (1 - h) + a * h - q * h * (1 - h)


def cone(p, a, b, r1, r2):
    a, b = A_(a, float), A_(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return nrm(p - a - t[..., None] * d) - (r1 + (r2 - r1) * t)


def ell(p, c, r):
    r = A_(r)
    q = (p - A_(c)) / r
    return (nrm(q) - 1) * r.min()


def path(p, pts, rs):
    return np.min([cone(p, a, b, r, s) for a, b, r, s in zip(pts, pts[1:], rs, rs[1:])], 0)


def sm(pts, n=8):
    P = [V(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    o = []
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n
            a, b, c, d = P[i - 1 : i + 3]
            o.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [tuple(q) for q in o + [P[-2]]]


AO = sm(
    [
        (-0.12, -0.05, 0.5),
        (-0.26, -0.14, 1.0),
        (-0.2, -0.08, 1.45),
        (0.08, 0.12, 1.74),
        (0.42, 0.4, 1.62),
        (0.6, 0.62, 1.2),
        (0.62, 0.7, 0.5),
    ],
    6,
)
PT = sm([(-0.02, -0.5, 0.42), (0.12, -0.5, 0.82), (0.34, -0.3, 1.16), (0.58, 0.02, 1.3)], 6)
LPA = sm([(0.5, -0.06, 1.27), (0.85, 0.12, 1.36), (1.22, 0.2, 1.3)], 5)
RPA = [(0.45, 0.12, 1.2), (-0.3, 0.3, 1.12), (-1.12, 0.2, 1.12)]
SV = sm([(-0.8, 0.02, 0.55), (-0.76, 0.02, 1.1), (-0.7, 0.04, 1.72)], 5)
IV = [(-0.72, 0.2, -0.1), (-0.66, 0.26, -0.95)]
BR = [[(-0.16, 0.0, 1.6), (-0.3, -0.02, 2.12)], [(0.08, 0.12, 1.74), (0.08, 0.1, 2.2)], [(0.32, 0.3, 1.7), (0.42, 0.28, 2.16)]]
PV = [
    [(0.72, 0.42, 0.8), (1.34, 0.3, 0.92)],
    [(0.72, 0.45, 0.58), (1.36, 0.38, 0.62)],
    [(-0.6, 0.45, 0.72), (-1.26, 0.36, 0.76)],
    [(-0.6, 0.45, 0.5), (-1.24, 0.4, 0.48)],
]
LA0, LA1 = (0.22, 0.12, 0.32), (0.78, -0.16, -1.18)


def parts(p):
    w = 0.02 * np.sin(p[..., 0] * 5 + p[..., 2] * 3) * np.sin(p[..., 1] * 4)
    lv = cone(p, LA0, LA1, 0.74, 0.24) + w
    rv = (
        smin(
            cone(p, (-0.4, -0.24, 0.12), (0.42, -0.42, -0.92), 0.56, 0.17), cone(p, (-0.12, -0.45, 0.05), (0, -0.5, 0.5), 0.38, 0.27), 0.18
        )
        + w
    )
    ra = smin(
        ell(p, (-0.82, 0.02, 0.34), (0.44, 0.5, 0.62)),
        smin(ell(p, (-0.6, -0.42, 0.62), (0.26, 0.2, 0.2)), ell(p, (-0.42, -0.46, 0.74), (0.15, 0.13, 0.13)), 0.1),
        0.12,
    ) + 0.012 * np.sin(p[..., 2] * 26) * np.sin(p[..., 0] * 9)
    la = smin(
        ell(p, (0.3, 0.55, 0.68), (0.68, 0.42, 0.42)),
        smin(ell(p, (0.76, 0.0, 0.68), (0.26, 0.26, 0.2)), ell(p, (0.62, -0.28, 0.72), (0.17, 0.17, 0.13)), 0.12),
        0.12,
    )
    art = smin(
        path(p, AO, [0.25] * 6 * 2 + [0.24 - 0.0012 * i for i in range(len(AO) - 12)]),
        np.min([cone(p, a, b, 0.105, 0.09) for a, b in BR], 0),
        0.09,
    )
    pul = smin(
        path(p, PT, [0.26 - 0.002 * i for i in range(len(PT))]), np.minimum(path(p, LPA, [0.17] * len(LPA)), path(p, RPA, [0.15] * 3)), 0.08
    )
    ven = np.minimum(path(p, SV, [0.2] * len(SV)), path(p, IV, [0.21] * 2))
    pv = np.min([cone(p, a, b, 0.105, 0.095) for a, b in PV], 0)
    return lv, rv, ra, la, art, pul, ven, pv


def hollow(p):
    """Bores at the cut ends of the great vessels."""
    e = [
        (BR[0], 0.06),
        (BR[1], 0.06),
        (BR[2], 0.06),
        (SV[-2:], 0.15),
        ([LPA[-2], LPA[-1]], 0.125),
        ([RPA[1], RPA[2]], 0.11),
        (AO[-2:], 0.16),
        (IV, 0.16),
    ] + [(q, 0.065) for q in PV]
    o = []
    for (a, b), r in e:
        a, b = A_(a, float), A_(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        o.append(cone(p, b - d * 0.16, b + d * 0.4, r, r))
    cuts = []
    for (a, b), r in e:
        a, b = A_(a, float), A_(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        u = (p - b) @ d
        cuts.append(np.maximum(-u, nrm(p - b) - 0.34))
    return np.min(o, 0), np.min(cuts, 0)


def field(p):
    lv, rv, ra, la, art, pul, ven, pv = parts(p)
    d = smin(lv, rv, 0.045)
    at = smin(ra, la, 0.06)
    d = smin(d, at, 0.05)
    d = smin(d, smin(ven, pv, 0.05), 0.07)
    d = smin(d, np.minimum(art, pul), 0.05)
    h, c = hollow(p)
    return np.maximum(np.maximum(d, -h), -c)


import pickle, os

CF = "heart.pkl"
CA = pickle.load(open(CF, "rb")) if os.path.exists(CF) else {}


def cached(key, fn):
    if key not in CA:
        CA[key] = fn()
        pickle.dump(CA, open(f"{CF}.{os.getpid()}", "wb"))
        os.replace(f"{CF}.{os.getpid()}", CF)
    return CA[key]


def f1(q):
    return float(field(A_([tuple(q)]))[0])


def grad(q):
    e = 0.01
    q = V(q)
    return V([f1(q + V(d) * e) - f1(q - V(d) * e) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]).normalized()


def snap(q, off=0):
    q = V(q)
    for _ in range(9):
        q = q - grad(q) * (f1(q) - off) * 0.85
    return q


def mesh(h):
    lo = A_([-1.45, -1.15, -1.6])
    hi = A_([1.55, 1.1, 2.35])
    ax = [np.arange(a, b, h) for a, b in zip(lo, hi)]
    F = (
        np.stack([field(np.stack(np.meshgrid(x, ax[1], ax[2], indexing="ij"), -1)) for x in ax[0]])
        if 0
        else field(np.stack(np.meshgrid(*ax, indexing="ij"), -1))
    )
    v, f, _, _ = marching_cubes(F, 0, spacing=(h,) * 3)
    return v + lo, f[:, ::-1]


def heart(h=0.026, mesh_=True):
    L = k.light
    v, f = cached(("m", h), lambda: mesh(h))
    p = cached(("p", h), lambda: np.stack(parts(v), -1))
    lin = lambda c: A_(C(c))
    D = p
    T = [
        lin(x)
        for x in (
            ("#9F4748", "#9B4142", "#AF6258", "#9C514C", "#A63D37", "#776A80", "#72657D", "#B34D48")
            if L
            else ("#A14A47", "#92403E", "#AD5D54", "#98534B", "#B54740", "#81758A", "#756C86", "#A94C48")
        )
    ]
    w = np.exp(-np.clip(D - D.min(-1, keepdims=True), 0, None) / 0.022)
    w /= w.sum(-1, keepdims=True)
    col = w @ np.stack(T)
    # epicardial fat along the grooves between chambers
    S = np.sort(D[:, :4], -1)
    gap = S[:, 1] - S[:, 0]
    nz = A_([noise.noise(V(q) * 4) for q in v])
    fat = np.exp(-((gap / 0.075) ** 2)) * (D[:, 4:].min(-1) > 0.03)
    fat = np.clip(fat * 1.05 + 0.28 * nz * (fat > 0.12), 0, 0.86)[:, None]
    st = A_([noise.noise(V((q[0] * 3 + q[2] * 7, q[1] * 4, q[2] * 2 - q[0] * 7))) for q in v])
    col = col * (1 + 0.13 * st[:, None])
    col = col * (1 - fat) + lin("#EDC27E") * fat
    me = bpy.data.meshes.new("heart")
    me.from_pydata(v.tolist(), [], f.tolist())
    me.shade_smooth()
    a = me.color_attributes.new("c", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.concatenate([np.clip(col, 0, 1), np.ones((len(v), 1))], 1).ravel())
    m = mat("myo", "#A34B48", 0.44, 0, 0.19, sss=0.25, sr=0.07, noise_=40)
    t = m.node_tree
    x = t.nodes.new("ShaderNodeVertexColor")
    x.layer_name = "c"
    t.links.new(x.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    o = bpy.data.objects.new("heart", me)
    link(o, m)
    s = o.modifiers.new("s", "SMOOTH")
    s.factor = 0.5
    s.iterations = 4

    # coronary arteries and veins laid on the surface
    def ves(pts, r0, r1, m, off=0.012, n=7):
        P = sm(pts, n)
        P = [V(q) for q in cached(("v", tuple(map(tuple, pts)), off), lambda: [tuple(snap(q, off)) for q in P])]
        tube(P, 1, m, radii=[r0 + (r1 - r0) * i / (len(P) - 1) for i in range(len(P))], res=4)

    art = mat("cor", "#9E3029" if L else "#B94B42", 0.36, 0, 0.25)
    vn = mat("cvn", "#635D77" if L else "#7A718B", 0.37, 0, 0.25)
    LAD = [
        (0.34, -0.62, 0.5),
        (0.38, -0.75, 0.2),
        (0.48, -0.82, -0.15),
        (0.6, -0.8, -0.5),
        (0.72, -0.68, -0.85),
        (0.82, -0.5, -1.18),
        (0.8, -0.3, -1.4),
    ]
    ves(LAD, 0.04, 0.014, art)
    for pts, r in [
        ([LAD[1], (0.68, -0.68, 0.0), (0.95, -0.42, -0.3), (1.05, -0.2, -0.6)], 0.026),
        ([LAD[2], (0.75, -0.7, -0.4), (0.98, -0.42, -0.75)], 0.022),
        ([LAD[3], (0.42, -0.8, -0.66), (0.3, -0.72, -0.8)], 0.017),
        ([LAD[2], (0.25, -0.85, -0.3), (0.05, -0.82, -0.42)], 0.017),
        ([LAD[3], (0.85, -0.6, -0.8), (0.98, -0.36, -1.02)], 0.017),
    ]:
        ves(pts, r, 0.007, art)
    RCA = [(-0.3, -0.6, 0.62), (-0.5, -0.66, 0.4), (-0.66, -0.6, 0.08), (-0.68, -0.5, -0.25), (-0.55, -0.38, -0.52)]
    ves(RCA, 0.038, 0.026, art)
    ves([RCA[2], (-0.38, -0.78, -0.12), (-0.05, -0.8, -0.38), (0.12, -0.78, -0.6)], 0.02, 0.007, art)
    ves([RCA[4], (-0.25, -0.55, -0.7), (0.1, -0.62, -0.85), (0.4, -0.6, -1.02)], 0.024, 0.007, art)
    ves([(0.5, -0.6, 0.45), (0.5, -0.74, 0.18), (0.58, -0.78, -0.16), (0.7, -0.74, -0.5), (0.8, -0.6, -0.86)], 0.03, 0.01, vn)
    ves([(0.58, -0.78, -0.16), (0.84, -0.56, -0.35), (1.0, -0.3, -0.7)], 0.018, 0.006, vn)
    if not mesh_:
        return
    # the computed ventricle: fibre-aligned mesh that lifts away from the wall on the viewer's right
    a, b = V(LA0), V(LA1)
    d = b - a
    e = d.normalized()
    u = V((0, -1, 0))
    u = (u - e * u.dot(e)).normalized()
    w_ = e.cross(u)
    if w_.x < 0:
        w_ = -w_
    N, Mm = 26, 30
    t0, t1 = 0, 2 * math.pi
    G = []
    for i in range(N + 1):
        g = i / N
        row = []
        for j in range(Mm + 1):
            t = t0 + (t1 - t0) * j / Mm
            dr = u * math.cos(t) + w_ * math.sin(t)
            if g < 0.24:
                ph = (g / 0.24 - 1) * 1.4
                c = a
                dr = (dr * math.cos(ph) + e * math.sin(ph)).normalized()
            elif g < 0.76:
                c = a + d * ((g - 0.24) / 0.52)
            else:
                ph = (g - 0.76) / 0.24 * 1.42
                c = b
                dr = (dr * math.cos(ph) + e * math.sin(ph)).normalized()
            lo, hi = 0.02, 1.4
            for _ in range(18):
                m_ = (lo + hi) / 2
                q = c + dr * m_
                if cone(A_([tuple(q)]), LA0, LA1, 0.74, 0.24)[0] < 0:
                    lo = m_
                else:
                    hi = m_
            row.append(c + dr * lo)
        G.append(row)
    for _ in range(0):
        G = [
            [
                (G[max(i - 1, 0)][j] + G[min(i + 1, N)][j] + G[i][max(j - 1, 0)] + G[i][min(j + 1, Mm)] + G[i][j] * 2) / 6
                for j in range(Mm + 1)
            ]
            for i in range(N + 1)
        ]
    ss = lambda x: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, x)))
    off = w_ * 0.36 + V((0.02, -0.13, 0.03))
    G = [[p + off for p in q] for q in G]
    q = [(i * (Mm + 1) + j, i * (Mm + 1) + j + 1, (i + 1) * (Mm + 1) + j + 1, (i + 1) * (Mm + 1) + j) for i in range(N) for j in range(Mm)]
    pyd("sh", [p for r in G for p in r], q, film("hshell", "#7FD3DE", "#3FC6DA", 0.2 if L else 0.13))
    multi([r for r in G] + [[r[j] for r in G] for j in range(Mm + 1)], 0.0065 if not L else 0.0085, "cy")
    multi(
        [
            [G[i + o][min(j + o, Mm)] for o in range(0, min(N - i, Mm - j) + 1)]
            for i, j in [(i, 0) for i in range(0, N, 2)] + [(0, j) for j in range(2, Mm, 2)]
            if min(N - i, Mm - j) > 0
        ],
        0.004,
        "cy",
    )
    [sph(G[i][j], 0.016, "glowC", q=1) for i in range(0, N + 1, 3) for j in range(0, Mm, 2)]


def heart_twin(h=0.035):
    """A separate digital silhouette from the same complete anatomical geometry."""
    v, f = cached(("m", h), lambda: mesh(h))
    o = pyd("heart_twin", v.tolist(), f.tolist(), film("heart_twin_skin", "#A8DCE2", "#39BED0", 0.22 if k.light else 0.15, r=0.24))
    mesh_outline(o, 0.014, 0.013)
    return o
