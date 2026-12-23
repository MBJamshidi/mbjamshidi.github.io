from kit import *
from math import sin, cos, pi
import scenes1 as A

rg = random.Random(9)


def coil(c, ax, r, w, m="copper", turns=11, wr=None):
    """Wound coil on a former; ax is the axis direction."""
    c, ax = V(c), V(ax).normalized()
    u = ax.orthogonal().normalized()
    v = ax.cross(u)
    wr = wr or w / turns / 2
    for lay in range(3):
        for i in range(turns - lay % 2):
            p = c + ax * (-w / 2 + wr * (2 * i + 1 + lay % 2))
            rr = r + lay * wr * 1.75
            tube([p + u * rr * math.cos(t) + v * rr * math.sin(t) for t in [j / 56 * 6.2832 for j in range(56)]], wr, m, cyc=True, res=3)
    for e in (-1, 1):
        p = c + ax * e * (w / 2 + 0.02)
        cyl(p - ax * 0.025, p + ax * 0.025, r + wr * 6, "dark", n=60, bev=0.012)
    cyl(c - ax * (w / 2 + 0.1), c + ax * (w / 2 + 0.1), r * 0.62, "gun", n=48, bev=0.02)


def helix(p, d, L, r, n, wr, m, up=V((0, 0, 1))):
    p, d = V(p), V(d).normalized()
    u = d.cross(up).normalized()
    v = d.cross(u)
    N = int(n * 28)
    pts = [
        p + d * (L * i / N) + u * (r * min(1, i / 12) * math.cos(i / 28 * 6.2832)) + v * (r * min(1, i / 12) * math.sin(i / 28 * 6.2832))
        for i in range(N + 1)
    ]
    tube(pts, wr, m, res=6)


def microrobot_lab():
    """Magnetic micromanipulation cell: coil array around a glass chip, helical microrobots placing a microgear."""
    L = k.light
    disc(3.9)
    box((0, 0, 0.2), (3.1, 3.1, 0.4), "dark", bev=0.1)
    for i in range(8):
        t = i * math.pi / 4 + math.pi / 8
        d = V((math.cos(t), math.sin(t), 0))
        if d.y < -0.8:
            continue
        c = d * 2.75 + V((0, 0, 1.0))
        coil(c, d, 0.44, 0.62)
        cyl(c - d * 0.4, c - d * 0.95, 0.27, "steel", r2=0.1, n=40, bev=0.02)
        box(d * 3.15 + V((0, 0, 0.35)), (0.5, 0.8, 0.7), "dark", (0, 0, t), 0.05)
    # chip with microchannels and glass lid
    box((0, 0, 0.62), (2.5, 2.3, 0.42), film("chip", "#CBE9F2", "#7FC4DE", 0.3, 0.05), bev=0.05)
    box((0, 0, 0.43), (2.5, 2.3, 0.04), "white", bev=0.01)
    ch = mat("chan", "#5FBFD2" if L else "#2FA6C6", 0.15, 0, 1)
    tube([(-1.2, -0.7, 0.47), (-0.6, -0.7, 0.47), (-0.35, -0.35, 0.47), (0.2, -0.35, 0.47)], 0.09, ch)
    tube([(1.2, 0.75, 0.47), (0.75, 0.75, 0.47), (0.5, 0.3, 0.47), (0.2, 0.1, 0.47)], 0.09, ch)
    tube([(-1.2, 0.75, 0.47), (-0.8, 0.75, 0.47), (-0.45, 0.35, 0.47), (-0.1, 0.15, 0.47)], 0.09, ch)
    Z = 1.12
    ro = mat("robo", "#7A8AA6" if L else "#B8C8E2", 0.16, 1, 0.5)
    for p, d, s in [((-0.95, -0.75, Z), (0.95, 0.45, 0), 1), ((0.95, -0.8, Z + 0.12), (-0.75, 0.75, 0), 0.8)]:
        g = group(p, s)
        d = V(d).normalized()
        sph(d * 0.0, 0.13, "gold", (1, 1, 1))
        cyl(d * -0.02, d * -0.02 + d * 0.2, 0.13, "gold", r2=0.05, n=32, bev=0.02)
        helix(-d * 0.05, -d, 0.8, 0.11, 3.6, 0.032, ro)
        k.par = None

    # microgear being seated on its shaft
    def gear(c, R, n, m, h=0.12):
        vs = []
        N = n * 4
        for z in (0, h):
            for i in range(N):
                q = i % 4
                r = R * (1.16 if q in (1, 2) else 0.96)
                t = i / N * 6.2832
                vs.append((r * math.cos(t), r * math.sin(t), z))
            for i in range(N):
                t = i / N * 6.2832
                vs.append((R * 0.28 * math.cos(t), R * 0.28 * math.sin(t), z))
        f = []
        for i in range(N):
            j = (i + 1) % N
            f += [
                (i, j, 2 * N + j, 2 * N + i),
                (N + i, 3 * N + i, 3 * N + j, N + j),
                (2 * N + i, 2 * N + j, 3 * N + j, 3 * N + i),
                (i, N + i, N + j, j),
            ]
        o = pyd("g", vs, f, m, False, c)
        b = o.modifiers.new("b", "BEVEL")
        b.width = 0.012
        b.segments = 2
        return o

    gear((0, 0.02, Z - 0.05), 0.36, 14, "amber").rotation_euler = (0.12, 0.08, 0.1)
    gear((0.02, 0.05, 0.84), 0.36, 14, "steel")
    cyl((0.02, 0.05, 0.84), (0.02, 0.05, 1.0), 0.08, "steel", bev=0.01)
    gear((0.74, 0.28, 0.84), 0.36, 14, "steel").rotation_euler = (0, 0, 0.22)
    cyl((0.74, 0.28, 0.84), (0.74, 0.28, 1.0), 0.08, "steel", bev=0.01)
    dash([(-1.55, -1.05, Z), (-0.95, -0.75, Z), (-0.35, -0.42, Z + 0.02), (0, 0.02, Z + 0.1)], 0.022)
    dash([(1.45, -1.35, Z + 0.1), (0.95, -0.8, Z + 0.12), (0.42, -0.32, Z + 0.1), (0, 0.02, Z + 0.1)], 0.022)
    # field lines and an overhead microscope as the sensor
    for r in (1.75, 2.05):
        dash(ring((0, 0, Z + 0.02), r, 90, a0=0.2, a1=2.95), 0.012, "amber", 0.07, 0.09)
    cyl((0, 1.55, 0.2), (0, 1.55, 3.6), 0.1, "steel")
    box((0, 0.85, 3.5), (0.3, 1.7, 0.22), "white", bev=0.06)
    cyl((0, 0.1, 3.3), (0, 0.1, 3.95), 0.3, "white", bev=0.05)
    cyl((0, 0.1, 2.75), (0, 0.1, 3.3), 0.2, "dark", bev=0.03)
    cyl((0, 0.1, 2.5), (0, 0.1, 2.75), 0.12, "steel", r2=0.18, bev=0.02)
    tube(ring((0, 0.1, 2.5), 0.13, 40), 0.028, "glowA", cyc=True)


def microrobot():
    """Conceptual in-body magnetic microrobots and a separate meshed vascular twin; not to scale."""
    L = k.light
    disc(3.9)
    tissue = mat("vascular_tissue", "#C59B94" if L else "#936E7B", .55, 0, .10, sss=.3, noise_=11)
    wall = film("vessel_wall", "#C57578", "#AE657E", .25, r=.24)
    meshskin = film("vessel_twin", "#B0DDE7", "#40BDD0", .12, r=.22)
    rng = random.Random(47)
    def centre(x, y):
        return V((x + .17 * sin(y*1.15), y, 1.12 + .07*cos(y)))
    def vessel(x, twin=False):
        VERT=[]; F=[]; n=33; m=36
        for i in range(n):
            y=-2.25+i*4.5/(n-1)
            p=centre(x,y)
            r=.66+.04*cos(y*1.5)
            for j in range(m):
                t=2*pi*j/m
                VERT.append(tuple(p+V((r*cos(t),0,r*sin(t)))))
        for i in range(n-1):
            for j in range(m):
                F.append((i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j))
        obj=pyd("vascular mesh" if twin else "vessel wall",VERT,F,meshskin if twin else wall)
        if twin:
            mesh_outline(obj,.23,.013)
        else:
            for y in (-2.24,2.24):
                p=centre(x,y)
                r=.66+.04*cos(y*1.5)
                tube(ring(p,r,60,ax="y"),.07,tissue,cyc=True)
            for i in range(19):
                y=rng.uniform(-2.1,2.1)
                while abs(y+.65)<.48 or abs(y-.85)<.48:
                    y=rng.uniform(-2.1,2.1)
                p=centre(x,y)+V((rng.uniform(-.45,.45),0,rng.uniform(-.34,.12)))
                A._rbc(p,(rng.uniform(0,3),rng.uniform(0,3),rng.uniform(0,3)))
        for i,y in enumerate((-.65,.85)):
            p=centre(x,y)+V((.10*(-1)**i,0,.24))
            m="cy" if twin else mat("medicalbot", "#8997A8" if L else "#BAC8DD",.23,1,.35)
            d=V((.10*(-1)**i,.99,0)).normalized()
            g=group(p,1.12)
            cyl(-d*.10,d*.16,.15,"cy" if twin else "gold",r2=.12,n=32,bev=.025)
            helix(-d*.12,-d,.7,.11,3.2,.031,m)
            if twin:
                dashed=[(-.33, -.73,0),(.0,-.30,0),(.13,.2,0),(.16,.8,0)]
                dash(dashed,.015,"cy",on=.10,off=.055)
            k.par=g.parent
    # A physical vascular tissue vignette, separate from its digital reconstruction.
    box((-1.55,0,.20),(2.0,4.9,.32),tissue,bev=.27)
    vessel(-1.55,False)
    box((1.55,0,.20),(2.0,4.9,.20),film("twin_base","#C1EAED","#3CA5BC",.22,r=.22),bev=.23)
    vessel(1.55,True)
    dash([(-.66,-.15,.85),(-.3,-.15,.85),(.3,-.15,.85),(.66,-.15,.85)],.018,"cy",on=.12,off=.08)


def arm():
    """Industrial cell: six-axis arm with a magnetic holder, hot billet, conveyor, IIoT gateway."""
    L = k.light
    disc(4.1)
    sh = mat("shell", "#F2920C" if L else "#F58A14", 0.26, 0, 1)
    wh = "white"
    g = group((-0.75, 0.35, 0), 1)
    cyl((0, 0, 0), (0, 0, 0.22), 0.82, "dark", bev=0.05)
    cyl((0, 0, 0.22), (0, 0, 0.55), 0.62, sh, bev=0.06)
    [
        cyl((0.72 * math.cos(t), 0.72 * math.sin(t), 0.2), (0.72 * math.cos(t), 0.72 * math.sin(t), 0.28), 0.05, "steel", n=6)
        for t in [i * math.pi / 4 for i in range(8)]
    ]
    J = [V((0, 0, 0.95)), V((-0.75, -0.1, 2.65)), V((0.95, -0.35, 3.35)), V((1.75, -0.48, 2.95))]
    cyl((0, 0, 0.55), (0, 0, 0.95), 0.5, sh, r2=0.42, bev=0.05)
    ax = V((0.12, 1, 0)).normalized()

    def joint(p, r, w):
        cyl(p - ax * w, p + ax * w, r, "dark", n=56, bev=0.04)
        cyl(p - ax * (w + 0.06), p - ax * w, r * 0.72, "steel", n=48, bev=0.02)
        cyl(p - ax * (w + 0.075), p - ax * (w + 0.05), r * 0.3, "glowA", n=32)

    def limb(a, b, r1, r2, m):
        d = b - a
        cyl(a, b, r1, m, r2=r2, n=48, bev=0.05)
        n = d.normalized()
        side = ax
        tube(
            [a.lerp(b, t) + side * -(r1 * (1 - t) + r2 * t + 0.03) + n.cross(ax) * 0.12 for t in [0.12 + i / 12 * 0.76 for i in range(13)]],
            0.035,
            "dark",
        )

    joint(J[0], 0.44, 0.44)
    limb(J[0], J[1], 0.33, 0.25, sh)
    joint(J[1], 0.36, 0.36)
    limb(J[1], J[2], 0.27, 0.17, sh)
    joint(J[2], 0.22, 0.2)
    limb(J[2], J[3], 0.17, 0.13, wh)
    e = J[3]
    cyl(e + V((0, 0, 0.1)), e - V((0, 0, 0.12)), 0.2, "dark", bev=0.03)
    e2 = e - V((0, 0, 0.12))
    cyl(e2, e2 - V((0, 0, 0.12)), 0.13, "steel")
    tube(ring(e2 - V((0, 0, 0.06)), 0.18, 50), 0.03, "glowA", cyc=True)
    # magnetic holder: yoke with two poles and windings
    y = e2 - V((0, 0, 0.12))
    box(y - V((0, 0, 0.1)), (1.0, 0.34, 0.2), "gun", bev=0.03)
    for s in (-1, 1):
        c = y + V((s * 0.36, 0, -0.45))
        coil(c, (0, 0, 1), 0.12, 0.34, turns=8)
        cyl(c + V((0, 0, -0.2)), c + V((0, 0, -0.34)), 0.13, "steel", bev=0.015)
    hot = mat("hot", "#FF5A1F", 0.5, emi=3.2 if L else 7)
    cyl(y + V((-0.62, 0, -0.9)), y + V((0.62, 0, -0.9)), 0.105, hot, bev=0.03)
    cyl(y + V((-0.8, 0, -0.9)), y + V((-0.62, 0, -0.9)), 0.105, "gun", bev=0.02)
    cyl(y + V((0.62, 0, -0.9)), y + V((0.8, 0, -0.9)), 0.105, "gun", bev=0.02)
    k.par = None
    # conveyor with parts
    box((1.35, -1.15, 0.62), (4.0, 0.9, 0.12), "dark", bev=0.04)
    [cyl((-0.55 + i * 0.2, -1.56, 0.7), (-0.55 + i * 0.2, -0.74, 0.7), 0.06, "steel", n=24) for i in range(20)]
    [box((x, y_, 0.3), (0.1, 0.1, 0.6), "gun") for x in (-0.4, 3.1) for y_ in (-1.5, -0.8)]
    for s in (-1, 1):
        box((1.35, -1.15 + s * 0.47, 0.7), (4.05, 0.05, 0.18), "white", bev=0.02)
    for x in (0.1, 2.75):
        cyl((x - 0.45, -1.15, 0.87), (x + 0.45, -1.15, 0.87), 0.105, "gun", bev=0.03)
    # IIoT gateway and cabinet, amber fieldbus
    box((-2.75, -0.55, 0.75), (0.75, 0.55, 1.5), "white", bev=0.05)
    box((-2.75, -0.835, 0.95), (0.55, 0.02, 0.75), "black", bev=0.01)
    [
        box((-2.95 + i * 0.1, -0.85, 1.18 - j * 0.13), (0.055, 0.015, 0.055), "glowA" if (i * 3 + j) % 4 else "glowC")
        for i in range(5)
        for j in range(3)
    ]
    tube([(-2.95 + i * 0.045, -0.852, 0.72 + 0.06 * math.sin(i * 1.1) + 0.03 * math.sin(i * 2.7)) for i in range(10)], 0.01, "glowC")
    [cyl((-2.95 + 0.4 * i, -0.45, 1.5), (-2.95 + 0.4 * i, -0.45, 2.0), 0.02, "dark") for i in range(2)]
    [
        tube(
            [
                (-2.95 + (0.16 + 0.13 * i) * math.sin(t), -0.45, 2.02 + (0.16 + 0.13 * i) * math.cos(t))
                for t in [-0.7 + j / 16 * 1.4 for j in range(17)]
            ],
            0.014,
            "glowA",
        )
        for i in range(3)
    ]
    tube([(-2.36, -0.6, 0.03), (-1.8, -0.9, 0.03), (-1.4, -0.5, 0.03)], 0.03, "glowA")
    tube([(-2.36, -0.75, 0.03), (-1.5, -1.55, 0.03), (-0.4, -1.6, 0.03)], 0.03, "glowA")
    # twin: the arm's next pose
    G = [V((-0.75, 0.35, 0.95)), V((-1.7, 0.2, 2.45)), V((-0.35, -0.05, 3.9)), V((0.55, -0.2, 3.95))]
    for a, b, r in ((G[0], G[1], 0.3), (G[1], G[2], 0.24), (G[2], G[3], 0.15)):
        d = (b - a).normalized()
        n_ = d.cross(ax)
        [dash([a + n_ * s * r, b + n_ * s * r * 0.8], 0.018) for s in (-1, 1)]
    for p, r in ((G[1], 0.36), (G[2], 0.26)):
        dash([p + V((r * math.cos(t), 0, r * math.sin(t))) for t in [i / 40 * 6.283 for i in range(40)]], 0.018, cyc=True)


def humanoid(mini=False):
    """Full-size humanoid mid-step on force plates, with balance twin and an instructor's violet guide."""
    L = k.light
    if not mini:
        disc(2.9)
    wh = "white"
    dk = "dark"
    J = "gun"

    def lb(a, b, r1, r2, m, bulge=0.12):
        a, b = V(a), V(b)
        d = b - a
        Ln = d.length
        o = lathe(
            [(0, -0.0)]
            + [
                (
                    max(
                        0.001,
                        (r1 + (r2 - r1) * t)
                        * (1 + bulge * math.sin(math.pi * t))
                        * min(1, (t / 0.06 + 0.35))
                        * min(1, ((1 - t) / 0.06 + 0.35)),
                    ),
                    t * Ln,
                )
                for t in [i / 22 for i in range(23)]
            ]
            + [(0, Ln)],
            m,
            a,
            n=40,
        )
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        return o

    ank = [V((-0.33, -0.62, 0.24)), V((0.33, 0.72, 0.34))]
    kn = [V((-0.35, -0.52, 1.32)), V((0.35, -0.02, 1.28))]
    hip = [V((-0.3, 0, 2.3)), V((0.3, 0, 2.3))]
    if not mini:
        for i, (x, y) in enumerate(((-0.36, -0.75), (0.36, 0.62))):
            box((x, y, 0.05), (0.62, 1.15, 0.09), "gun", bev=0.03)
            [sph((x + a * 0.23, y + b * 0.48, 0.105), 0.035, "glowA", q=2) for a in (-1, 1) for b in (-1, 1)]
    for a, q, h, s in zip(ank, kn, hip, (-1, 1)):
        f = a - V((0, 0.14, 0.09)) if s < 0 else a - V((0, 0.1, 0.09))
        o = box(f, (0.26, 0.62, 0.14), wh, ((0, 0, 0) if s < 0 else (-0.22, 0, 0)), 0.06)
        box(f - V((0, 0, 0.075)), (0.27, 0.63, 0.04), dk, ((0, 0, 0) if s < 0 else (-0.22, 0, 0)), 0.02)
        sph(a, 0.115, J)
        lb(a + V((0, 0, 0.08)), q - V((0, 0, 0.08)), 0.105, 0.14, wh, 0.35)
        sph(q, 0.15, dk)
        cyl(q - V((0.15, 0, 0)), q + V((0.15, 0, 0)), 0.1, J, bev=0.02)
        tube(ring(q + V((s * 0.155, 0, 0)), 0.07, 30, "x"), 0.014, "glowA", cyc=True)
        lb(q + V((0, 0, 0.08)), h - V((0, 0, 0.1)), 0.15, 0.2, wh, 0.18)
        sph(h, 0.18, dk)
    sph((0, 0, 2.42), 1, wh, (0.4, 0.25, 0.22))
    cyl((0, 0, 2.5), (0, 0, 2.85), 0.17, dk, bev=0.03)
    [tube(ring((0, 0, 2.56 + i * 0.07), 0.18, 40), 0.018, J, cyc=True) for i in range(4)]
    # torso: tapered shell with chest panel
    P = []
    F = []
    n = 48
    m = 20
    for i in range(m + 1):
        t = i / m
        w = 0.27 + 0.25 * math.sin(min(1, t * 1.18) * math.pi / 2) - (0.32 * max(0, (t - 0.82) / 0.18) ** 2)
        d = 0.2 + 0.1 * math.sin(t * math.pi * 0.85) - (0.14 * max(0, (t - 0.82) / 0.18) ** 2)
        for j in range(n):
            a = j / n * 6.2832
            c, s_ = math.cos(a), math.sin(a)
            P.append((w * math.copysign(abs(c) ** 0.8, c), d * math.copysign(abs(s_) ** 0.85, s_) - 0.02, 2.82 + t * 0.98))
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)] + [
        tuple(range(n - 1, -1, -1)),
        tuple(m * n + j for j in range(n)),
    ]
    pyd("torso", P, F, wh)
    box((0, -0.29, 3.42), (0.36, 0.06, 0.24), dk, (-0.08, 0, 0), 0.05)
    cyl((0, -0.31, 3.42), (0, -0.345, 3.42), 0.075, "glowC", bev=0.01)
    tube(ring((0, -0.335, 3.42), 0.1, 40, "y"), 0.012, "steel", cyc=True)
    cyl((0, 0, 3.78), (0, 0, 3.98), 0.1, dk)
    sph((0, -0.01, 4.22), 1, wh, (0.225, 0.25, 0.29))
    vis = mat("visor", "#0E1522", 0.05, 0, 1)
    sph((0, -0.075, 4.21), 1, vis, (0.19, 0.205, 0.2))
    [sph((s * 0.075, -0.272, 4.24), 0.02, "glowC", q=2) for s in (-1, 1)]
    [cyl((s * 0.215, 0, 4.22), (s * 0.25, 0, 4.22), 0.07, J, bev=0.01) for s in (-1, 1)]
    sh = [V((-0.62, 0, 3.55)), V((0.62, 0, 3.55))]
    el = [V((-0.86, -0.12, 2.78)), V((0.85, 0.12, 2.8))]
    wr = [V((-0.72, -0.78, 2.98)), V((0.92, -0.2, 2.12))]
    for a, b, c, s in zip(sh, el, wr, (-1, 1)):
        sph(a, 0.18, wh)
        cyl(a - V((s * 0.22, 0, 0)), a, 0.1, dk)
        lb(a, b, 0.12, 0.105, wh)
        sph(b, 0.12, dk)
        tube(ring(b + V((s * 0.115, 0, 0)), 0.055, 30, "x"), 0.012, "glowA", cyc=True)
        lb(b, c, 0.1, 0.075, wh)
        sph(c, 0.075, dk)
        d = (c - b).normalized()
        pm = c + d * 0.13
        sph(pm, 0.085, dk, (1, 0.6, 1.1))
        u = d.cross(V((1, 0, 0.2))).normalized()
        w = d.cross(u)
        for i in range(4):
            f = pm + d * 0.05 + w * (-0.055 + 0.037 * i)
            tube([f, f + d * 0.08 + u * 0.01, f + d * 0.14 + u * 0.045], 0.016, wh)
        f = pm + w * 0.07
        tube([f, f + w * 0.05 + d * 0.04, f + w * 0.05 + d * 0.1 + u * 0.03], 0.018, wh)
    if mini:
        return
    # balance twin: centre of mass, support line, next step
    com = V((0, -0.02, 2.55))
    sph(com + V((0, -0.45, 0)), 0.06, "glowC", q=3)
    dash([com + V((0, -0.45, 0)), (0, -0.47, 0.03)], 0.018)
    dash(
        [(-0.72, -1.4, 0.03), (0.05, -1.4, 0.03), (0.72, 0.05, 0.03), (0.72, 1.25, 0.03), (-0.02, 1.25, 0.03), (-0.72, -0.1, 0.03)],
        0.022,
        cyc=True,
    )
    dash([(0.36, 0.62, 0.35), (0.38, 0.1, 0.62), (0.38, -0.7, 0.6), (0.36, -1.5, 0.12)], 0.02)
    dash([(0.12, -1.95, 0.03), (0.6, -1.95, 0.03), (0.6, -1.15, 0.03), (0.12, -1.15, 0.03)], 0.02, cyc=True)
    # expert demonstration: violet reach path
    tube(
        [
            V((-0.72, -0.78, 2.98)).lerp(V((-1.5, -1.35, 3.7)), t) + V((0, 0, 0.35 * math.sin(math.pi * t)))
            for t in [i / 24 for i in range(25)]
        ],
        0.024,
        "vio",
    )
    sph((-1.5, -1.35, 3.7), 0.09, "vio")
    [
        sph(V((-0.72, -0.78, 2.98)).lerp(V((-1.5, -1.35, 3.7)), t) + V((0, 0, 0.35 * math.sin(math.pi * t))), 0.045, "vio", q=3)
        for t in (0.25, 0.5, 0.75)
    ]


def motor():
    L = k.light
    disc(3.9)
    g = group((0, 0.2, 1.85), 1.12, 0)
    a0, a1 = -0.32 * math.pi + 0.0, 1.12 * math.pi + 0.0
    X = lambda o: setattr(o, "rotation_euler", (0, math.pi / 2, 0))
    H = lambda pr, m, a=(a0, a1), n=96: lathe(pr, m, n=n, a0=a[0], a1=a[1], rot=(0, math.pi / 2, 0))
    # revolve about x; the open quarter faces the camera
    a0, a1 = 1.56 * math.pi, 3.0 * math.pi
    H = lambda pr, m, a=(a0, a1), n=110: lathe(pr, m, n=n, a0=a[0], a1=a[1], rot=(0, math.pi / 2, 0))
    L2 = 1.35
    H([(1.36, -L2), (1.46, -L2), (1.46, L2), (1.36, L2), (1.36, -L2)], "navy")
    n = 34
    for i in range(n):
        t = a0 + 0.03 + (a1 - a0 - 0.06) * i / (n - 1)
        c, s = math.cos(t), math.sin(t)
        box((0, s * 1.56, -c * 1.56), (2 * L2, 0.028, 0.22), "navy", (math.atan2(s, -c) * -1, 0, 0), 0.008)
    # laminated stator with slots, copper windings
    for j in range(26):
        x = -0.92 + j * 0.0736
        H([(0.96, x), (1.36, x), (1.36, x + 0.055), (0.96, x + 0.055), (0.96, x)], "steel" if j % 2 else "gun")
    ns = 26
    for i in range(ns):
        t = a0 + 0.06 + (a1 - a0 - 0.12) * i / (ns - 1)
        c, s = math.cos(t), math.sin(t)
        p = lambda r, x: V((x, s * r, -c * r))
        for r in (1.03, 1.13):
            cyl(p(r, -1.0), p(r, 1.0), 0.045, "copper", n=14)
        for e in (-1, 1):
            t2 = min(a1 - 0.05, t + 0.42)
            q = lambda r, x, tt: V((x, math.sin(tt) * r, -math.cos(tt) * r))
            tube(
                [
                    q(1.08, e * 1.0, t),
                    q(1.12, e * 1.12, t + 0.25 * (t2 - t)),
                    q(1.13, e * 1.2, 0.5 * (t + t2)),
                    q(1.12, e * 1.12, t + 0.75 * (t2 - t)),
                    q(1.08, e * 1.0, t2),
                ],
                0.05,
                "copper",
                res=4,
            )
    # rotor with skewed bars and end rings, whole
    cyl((-0.92, 0, 0), (0.92, 0, 0), 0.86, "gun", n=100)
    for i in range(30):
        t = i / 30 * 6.2832
        tube(
            [(x, 0.865 * math.sin(t + x * 0.14), 0.865 * math.cos(t + x * 0.14)) for x in [-0.95 + j * 0.19 for j in range(11)]],
            0.034,
            "amber",
            res=3,
        )
    for e in (-1, 1):
        cyl((e * 0.92, 0, 0), (e * 1.06, 0, 0), 0.88, "amber", n=90, bev=0.03)
        cyl((e * 1.06, 0, 0), (e * 1.075, 0, 0), 0.6, "gun", n=60)
    cyl((-2.35, 0, 0), (1.8, 0, 0), 0.2, "steel", n=60, bev=0.03)
    cyl((-1.6, 0, 0), (-1.3, 0, 0), 0.27, "steel", n=60, bev=0.03)
    box((-2.05, -0.0, 0.19), (0.5, 0.09, 0.07), "gun", bev=0.01)
    for x in (-1.42, 1.42):
        H([(0.34, x - 0.09), (0.52, x - 0.09), (0.52, x + 0.09), (0.34, x + 0.09), (0.34, x - 0.09)], "steel", (0, 2 * math.pi))
        [sph((x - 0.1, 0.43 * math.sin(t), 0.43 * math.cos(t)), 0.06, "steel", q=3) for t in [i * math.pi / 6 for i in range(12)]]
        H([(0.52, x - 0.06), (1.46, x - 0.02), (1.46, x + 0.06), (0.52, x + 0.06), (0.52, x - 0.06)], "navy")
    for i in range(9):
        t = i / 9 * 6.2832
        box((1.78, 0.62 * math.sin(t), 0.62 * math.cos(t)), (0.16, 0.05, 0.7), "dark", (-t, 0, 0.3), 0.01)
    k.par = None
    [box((x, 0.25, 0.12), (0.45, 2.6, 0.24), "navy", bev=0.04) for x in (-0.95, 0.95)]
    box((0, 1.0, 3.55), (0.9, 0.6, 0.4), "navy", bev=0.05)
    # measured current and vibration, estimated speed
    sensor(V((-1.72, -0.45, 2.3)), 0.075)
    tube([(-1.72, -0.45, 2.24), (-2.2, -1.2, 1.2), (-2.35, -1.6, 0.03), (-1.2, -2.5, 0.03)], 0.02, "amber")
    sensor(V((0.4, -1.35, 0.35)), 0.07)
    cyl((0.4, -1.35, 0), (0.4, -1.35, 0.33), 0.03, "steel")
    dash([(-2.62, 0.2 + 0.55 * math.cos(t), 1.85 + 0.55 * math.sin(t)) for t in [-2.4 + i / 50 * 4.6 for i in range(51)]], 0.026)
    pyd(
        "ah",
        [
            (-2.62, 0.2 + 0.55 * math.cos(2.2) + 0.0, 1.85 + 0.55 * math.sin(2.2) + 0.0 + 0.16),
            (-2.62, 0.2 + 0.55 * math.cos(2.2) - 0.17, 1.85 + 0.55 * math.sin(2.2) - 0.09),
            (-2.62, 0.2 + 0.55 * math.cos(2.2) + 0.12, 1.85 + 0.55 * math.sin(2.2) - 0.1),
        ],
        [(0, 1, 2)],
        "cy",
        False,
    )


def coax():
    L = k.light
    disc(4.3)
    g = group((0, 0.35, 1.15), 1, 0.0)
    lay = [
        (0.62, -3.3, -1.5, "navy"),
        (0.53, -3.3, -0.55, None),
        (0.47, -3.3, 0.2, "steel"),
        (0.44, -3.3, 1.9, film("die", "#EAF3F8", "#B9D7EE", 0.34, 0.08)),
        (0.15, -3.3, 3.2, "copper"),
    ]
    for r, a, b, m in lay:
        if m:
            cyl((a, 0, 0), (b, 0, 0), r, m, n=90, bev=0.02)
        else:
            Ls = []
            for s in (-1, 1):
                for i in range(18):
                    Ls.append(
                        [
                            (a + (b - a) * t, r * math.cos(s * t * 11 + i * 6.2832 / 18), r * math.sin(s * t * 11 + i * 6.2832 / 18))
                            for t in [j / 90 for j in range(91)]
                        ]
                    )
            multi(Ls, 0.03, "steel", res=2)
            cyl((a, 0, 0), (b, 0, 0), r - 0.03, "gun", n=60)
    # voltage wave as a ribbon that fades with distance, with the twin on top
    f = lambda x: (0.95 * math.exp(-0.22 * (x + 3.3))) * math.sin((x + 3.3) * 3.1)
    n = 200
    xs = [-3.3 + 6.5 * i / n for i in range(n + 1)]
    z0 = 1.65
    pyd(
        "rib",
        [p for x in xs for p in ((x, 0, z0), (x, 0, z0 + f(x)))],
        [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)],
        film("rib", "#FFC271", "#FFB040", 0.42),
    )
    tube([(x, 0, z0 + f(x)) for x in xs], 0.035, "glowA")
    tube([(x, 0, z0) for x in xs], 0.01, "steel")
    dash([(x, -0.03, z0 + 0.95 * math.exp(-0.22 * (x + 3.3))) for x in xs], 0.022)
    dash([(x, -0.03, z0 - 0.95 * math.exp(-0.22 * (x + 3.3))) for x in xs], 0.022)
    k.par = None
    for x in (-2.6, 0.9):
        box((x, 0.35, 0.32), (0.3, 0.9, 0.64), "white", bev=0.05)
    for x in (-3.0, 2.7):
        sensor(V((x, -0.35, 1.15 if x > 0 else 1.15)), 0.08)
        tube([(x, -0.4, 1.1), (x, -0.9, 0.5), (x * 0.97, -1.3, 0.02)], 0.018, "amber")


def bridge(mini=False):
    L = k.light
    if not mini:
        disc(4.4)
    S = 3.0
    zt = 2.75
    zd = 0.95
    W = 0.42
    con = "steel"
    if not mini:
        box((0, 0, 0.03), (7.2, 2.3, 0.06), film("riv", "#8FCBDD", "#2B86B4", 0.65), bev=0.02)
    sag = lambda x: zd + 0.3 + (zt - zd - 0.35) * (x / 2.1) ** 2
    dk = lambda x: zd - 0.10 * (1 - (x / 2.1) ** 2) if abs(x) < 2.1 else zd
    xs = [-3.6 + 7.2 * i / 90 for i in range(91)]
    vs = [p for x in xs for p in ((x, -W, dk(x)), (x, W, dk(x)), (x, W, dk(x) - 0.07), (x, -W, dk(x) - 0.07))]
    pyd(
        "dk",
        vs,
        [(4 * i + e, 4 * i + (e + 1) % 4, 4 * i + 4 + (e + 1) % 4, 4 * i + 4 + e) for i in range(90) for e in range(4)],
        "dark",
        False,
    )
    tr = []
    for y in (-W, W):
        tr += [[(x, y, dk(x) - 0.3) for x in xs]]
        tr += [
            [(xs[i], y, dk(xs[i]) - (0.05 if (i // 2) % 2 else 0.3)), (xs[i + 2], y, dk(xs[i + 2]) - (0.3 if (i // 2) % 2 else 0.05))]
            for i in range(0, 89, 2)
        ]
        cb = [(x, y, sag(x)) for x in [-2.1 + 4.2 * i / 60 for i in range(61)]]
        tube([(-3.6, y, zd)] + cb + [(3.6, y, zd)], 0.032, "amber")
        multi([[(x, y, sag(x)), (x, y, dk(x))] for x in [-1.9 + i * 0.2 for i in range(20)]], 0.007, "steel")
    multi(tr, 0.016, "amber")
    multi([[(xs[i], -W, dk(xs[i]) - 0.3), (xs[i], W, dk(xs[i]) - 0.3)] for i in range(0, 91, 3)], 0.012, "amber")
    for x in (-2.1, 2.1):
        for y in (-W - 0.06, W + 0.06):
            box((x, y, (zt + 0.1) / 2), (0.16, 0.13, zt + 0.1), "amber", bev=0.02)
            box((x, y, zt + 0.12), (0.22, 0.2, 0.08), "steel", bev=0.02)
        for z in (1.5, 2.1, 2.6):
            box((x, 0, z), (0.1, 0.9, 0.09), "amber", bev=0.01)
        box((x, 0, 0.14), (0.6, 1.3, 0.28), "conc", bev=0.05)
    for x in (-3.6, 3.6):
        box((x, 0, 0.48), (0.5, 1.2, 0.96), "conc", bev=0.04)
    for x, m, s in ((-0.6, "white", 0.3), (0.55, "navy", 0.5), (1.35, "white", 0.28), (-1.5, "red", 0.28)):
        box((x, -0.17, dk(x) + 0.09), (s, 0.17, 0.14), m, bev=0.03)
    for x in (-1.05, 0, 1.05):
        sensor(V((x, -W - 0.06, dk(x) - 0.34)), 0.055)
    if mini:
        return
    o = 2.3
    dash([(x, -W, dk(x) * 1 + o) for x in xs[18:73]], 0.018)
    dash([(x, W, dk(x) + o) for x in xs[18:73]], 0.018)
    dash([(x, -W, dk(x) - 0.3 + o) for x in xs[18:73]], 0.018)
    multi(
        [
            [(xs[i], -W, dk(xs[i]) - (0.3 if (i // 3) % 2 else 0) + o), (xs[i + 3], -W, dk(xs[i + 3]) - (0 if (i // 3) % 2 else 0.3) + o)]
            for i in range(18, 72, 3)
        ],
        0.009,
        "cy",
    )
    multi([[(xs[i], -W, dk(xs[i]) + o), (xs[i], W, dk(xs[i]) + o)] for i in range(18, 73, 6)], 0.009, "cy")
    [dash([(x, -W, dk(x) - 0.2), (x, -W, dk(x) + o - 0.35)], 0.008, "cy", 0.05, 0.07) for x in (-1.05, 0, 1.05)]


def core(loc=(0, 0, 0)):
    """The shared model: a physics-constrained network in glass, measured ring below, human ring above."""
    g = group(loc, 1)
    R = 1.15
    c = V((0, 0, 1.95))
    L = k.light
    lathe([(0, 0.0), (1.5, 0.0), (1.56, -0.05), (1.56, -0.22), (1.5, -0.27), (0, -0.27)], "base", n=120)
    tube(ring((0, 0, 0.03), 1.32, 120), 0.045, "glowA", cyc=True)
    cyl((0, 0, 0), (0, 0, 0.5), 0.5, "dark", bev=0.05)
    cyl((0, 0, 0.5), (0, 0, 0.62), 0.62, "steel", bev=0.03)
    sph(c, R, film("orb", "#D5EEF5", "#4FAFD0", 0.16 if L else 0.13, 0.03), q=6)
    # layered network: inputs, three hidden layers, output
    lay = [4, 7, 8, 7, 3]
    P = []
    for i, n in enumerate(lay):
        x = -0.8 + i * 0.4
        r = math.sqrt(max(0.05, 0.86 - x * x)) * 0.78
        P.append([c + V((x, r * math.cos(j * 6.2832 / n + i * 0.4), r * math.sin(j * 6.2832 / n + i * 0.4))) for j in range(n)])
    multi([[a, b] for A_, B in zip(P, P[1:]) for a in A_ for b in B], 0.0065, "cy")
    [sph(p, 0.062, "glowA" if i == 0 else "glowC", q=3) for i, l in enumerate(P) for p in l]
    tube(
        [c + V((1.34 * math.cos(t), 1.34 * math.sin(t) * 0.98, 0.38 * math.sin(t + 0.6))) for t in [i / 140 * 6.2832 for i in range(140)]],
        0.032,
        "vio",
        cyc=True,
    )
    [sph(c + V((1.34 * math.cos(t), 1.34 * math.sin(t) * 0.98, 0.38 * math.sin(t + 0.6))), 0.085, "vio", q=3) for t in (3.9, 5.0, 1.1)]
    k.par = None


HP = {
    "grid": (-4.35, 3.15, 0.42, 0.05),
    "offshore": (4.1, 3.35, 0.41, 0),
    "brain": (-5.55, -1.05, 0.45, 0.1),
    "arm": (5.5, -1.0, 0.43, 0),
    "tumour": (-2.75, -4.0, 0.43, 0.05),
    "humanoid": (2.85, -3.95, 0.47, 0.25),
}


def hero():
    core()
    done = set(bpy.data.objects)
    for n, (x, y, s, rz) in HP.items():
        f = getattr(A, n, None) or globals()[n]
        (f(6) if n == "brain" else f())
        new = [o for o in bpy.data.objects if o not in done]
        e = bpy.data.objects.new("pod", None)
        bpy.context.scene.collection.objects.link(e)
        for o in new:
            if o.parent is None:
                o.parent = e
        e.location = (x, y, 0)
        e.scale = (s,) * 3
        e.rotation_euler = (0, 0, rz)
        # measured data in (solid amber), decisions out (dashed cyan)
        p = V((x, y, 0))
        d = -p.normalized()
        r = {"offshore": 1.35, "humanoid": 1.36}.get(n, 1.72)
        a = p + d * (r + 0.05)
        b = d * -1.62
        u = V((-d.y, d.x, 0))
        z = V((0, 0, -0.13))
        m = (a + b) / 2
        bz = lambda A_, B, o: [(A_ * (1 - t) ** 2 + (m + u * o) * 2 * t * (1 - t) + B * t * t) + z for t in [i / 30 for i in range(31)]]
        tube(bz(a + u * 0.13, b + u * 0.13, 0.45), 0.045, "glowA")
        dash(bz(a - u * 0.13, b - u * 0.13, 0.45), 0.036)
        done = set(bpy.data.objects)
