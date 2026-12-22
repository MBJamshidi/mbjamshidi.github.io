# Run from the project folder: python art/teachers.py
# Exact weighted least-squares fits for the "three teachers" figure. Data are made up.
import numpy as np, json

rng = np.random.default_rng(4)
w, z = 2 * np.pi * 2.3, 0.19
f = lambda t: np.exp(-z * w * t) * np.cos(w * np.sqrt(1 - z * z) * t)
td = np.array([0.02, 0.07, 0.11, 0.17, 0.22, 0.27, 0.33, 0.36, 0.41, 0.90])
yd = f(td) + rng.normal(0, 0.11, td.size)
yd[4] += 0.22
yd[9] += 0.62
K = 24
T = np.polynomial.chebyshev
B = lambda t, d=0: np.stack(
    [T.chebval(2 * t - 1, T.chebder(np.eye(K)[k], d)) * 2 ** d if d else T.chebval(2 * t - 1, np.eye(K)[k]) for k in range(K)], 1
)
tc = np.linspace(0, 1, 160)
wm = w * 1.02
zm = 0.07
Ad = B(td) / np.sqrt(td.size)
bd = yd / np.sqrt(td.size)
Ap = (B(tc, 2) + 2 * zm * wm * B(tc, 1) + wm * wm * B(tc)) / wm**2 / np.sqrt(tc.size)
te = np.linspace(0.82, 1, 8)
Ae = B(te) / np.sqrt(8)
reg = np.diag([(k / K) ** 6 * 400 * 0.05 for k in range(K)])
lv = [0, 0.25, 0.5, 0.75, 1]
W = lambda v, m: 0 if v == 0 else m * 10 ** (2.6 * (v - 1))
tp = np.linspace(0, 1, 61)
P = B(tp)
out = []
stats = []
for d in lv:
    for p in lv:
        for e in lv:
            c = np.linalg.solve(
                W(d, 1) * Ad.T @ Ad + W(p, 6) * Ap.T @ Ap + W(e, 12) * Ae.T @ Ae + 1e-1 * reg + 1e-6 * np.eye(K), W(d, 1) * Ad.T @ bd
            )
            y = P @ c
            out.append(np.round(np.clip(y, -1.9, 1.9) * 100).astype(int).tolist())
            stats.append((d, p, e, float(np.sqrt(np.mean((y - f(tp)) ** 2)))))
json.dump(
    dict(levels=lv, n=61, curves=out, td=td.round(3).tolist(), yd=yd.round(3).tolist(), truth=np.round(f(tp) * 100).astype(int).tolist()),
    open("src/data/teachers.json", "w"),
    separators=(",", ":"),
)
for s in stats:
    if all(q in (0, 1) for q in s[:3]):
        print(s)
