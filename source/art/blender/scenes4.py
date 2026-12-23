from kit import *
import heart as H, math


def heart_():
    L = k.light
    disc(3.5)
    group((-1.45, -0.05, 2.04), 1.02, 0.1)
    H.heart(mesh_=False)
    e0 = V(H.snap((-0.05, -1, -0.25), 0.02))
    cyl(e0 + V((0, 0.03, 0)), e0 - V((0, 0.06, 0)), 0.075, "amber", bev=0.02)
    sph(e0 - V((0, 0.07, 0)), 0.04, "glowA", q=3)
    k.par = None
    group((1.38, 0.1, 2.04), 1.02, 0.1)
    H.heart_twin()
    k.par = None
    q0 = V((-1.45, -0.05, 2.04)) + (e0 - V((0, 0.08, 0))) * 1.02
    tube(H.sm([q0, q0 + V((-0.5, -0.6, -0.9)), (-1.5, -2.35, 0.5), (-2.2, -2.3, 0.14), (-2.55, -1.75, 0.14)], 12), 0.018, "amber")
    glowlight((1.4, -3.2, 3.4), 25 if L else 55)
    ecg = (
        lambda t: 0.13 * math.exp(-(((t - 0.18) / 0.035) ** 2))
        - 0.12 * math.exp(-(((t - 0.335) / 0.012) ** 2))
        + 0.95 * math.exp(-(((t - 0.37) / 0.016) ** 2))
        - 0.27 * math.exp(-(((t - 0.405) / 0.014) ** 2))
        + 0.24 * math.exp(-(((t - 0.66) / 0.055) ** 2))
    )
    tube(
        [(-2.55 + 4.6 * i / 420, -1.75 - 1.05 * math.sin(i / 420 * math.pi), 0.16 + 0.62 * ecg((i / 420 * 3) % 1)) for i in range(421)],
        0.028,
        "amber" if L else "glowA",
    )
