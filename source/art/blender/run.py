# python run.py <scene> <dark|light> <width> <height> <samples> <out.png>
import sys

sys.path.insert(0, ".")
from kit import *
import scenes1, scenes2, scenes3, scenes4, time

CAM = {
    "heart": ((-1.2, -12, 5.0), (0.05, 0, 2.0), 45),
    "hero3": ((-0.4, -21, 11.4), (0.24, 0.2, 1.3), 45),
    "brain": ((-0.6, -11.4, 5.6), (0.1, 0.0, 1.95), 50),
    "cell": ((3.2, -11.3, 6.0), (0, 0, 2.2), 52),
    "tumour": ((0.6, -11.6, 6.6), (0.0, -0.15, 1.15), 46),
    "reactor": ((1.2, -12, 5.2), (0.25, 0, 2.35), 46),
    "grid": ((1.6, -12, 7.4), (0, 0.1, 1.45), 47),
    "offshore": ((-3.2, -12.5, 6.2), (0, 0, 2.75), 44),
    "microrobot": ((1.6, -10.4, 6.6), (0, 0, 1.25), 52),
    "arm": ((-2.6, -12, 5.2), (0.1, 0, 2.1), 46),
    "humanoid": ((-4.2, -11.2, 4.6), (-0.05, -0.1, 2.2), 52),
    "motor": ((-4.6, -10.8, 5.0), (0, 0, 1.75), 47),
    "coax": ((-2.6, -12, 5.6), (0, 0, 1.45), 44),
    "bridge": ((-3.6, -12, 5.4), (0, 0, 1.75), 45),
    "hero": ((0, -21, 12.2), (-0.05, -0.1, 0.95), 55),
}
n, th, w, h, s, out = sys.argv[1:]
reset(th == "light")
t = time.time()
f = scenes4.heart_ if n == "heart" else getattr(scenes1, n, None) or getattr(scenes2, n, None) or getattr(scenes3, n)
f()
c = CAM[n]
a = c[1]
c = c if n in ("hero3", "heart") else (c[0], (a[0], a[1], a[2] - 0.17), c[2] * 0.945)
render(out, *c, int(w), int(h), int(s))
print("OK", n, th, round(time.time() - t), "s")
