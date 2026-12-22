# Projects the hero's link paths and label positions to the picture. Copy the result into src/data/hero-map.json.
import sys, json

sys.path.insert(0, ".")
from kit import *
import scenes3 as S
import re

c = re.search(r'"hero3": (\(\(.*?\), \d+\))', open("run.py").read()).group(1)
c = eval(c)
reset(True)
render("-", *c, 1800, 1170, 1)
bpy.context.view_layer.update()
P = lambda p: project(p)
paths = []
for n, (m, t) in S.LINKS.items():
    for q in (S.sm(m, 5), S.sm(t, 5)):
        paths.append("M" + "L".join(f"{a:.2f} {b*.65:.2f}" for a, b in map(P, q)))
json.dump(paths, open("hero-paths.json", "w"))
W = {
    "heart": (-3.45, -4.9, 0.0),
    "brain": (-6.4, 2.0, 0.0),
    "grid": (-2.6, 3.4, 0.75),
    "offshore": (6.6, 5.2, 1.5),
    "arm": (7.4, -0.6, 0),
    "bridge": (3.0, -5.2, 0),
    "core": (1.05, 1.4, 3.3),
}
print({n: P(p) for n, p in W.items()})
