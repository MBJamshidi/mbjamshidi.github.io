import { T, mat, gloss, flat, box, mesh, inst, put, bar, lines, glow } from './stage.js';
import { monod } from '../lib/physics/monod';
import { kalman } from '../lib/physics/kalman';
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const curve = (pts) => new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)));
const tube = (pts, r, m, n = 60) => mesh(new T.TubeGeometry(curve(pts), n, r, 14), m);
const V = (x, y, z) => new T.Vector3(x, y, z);

export function tissueScene(st, p) {
  const s = st.scene,
    r = rnd(77),
    A = 5,
    B = 2.3,
    C = 1.9;
  st.shadow(7);
  s.add(mesh(box, gloss(p.tissue, p.light ? 0.13 : 0.12, { roughness: 0.2 }), [0, 0, 0], [2 * A, 2 * B, 2 * C]));
  const e = lines(12, p.light ? 0xc9a6a2 : 0x6b4a55, 1);
  e.begin();
  for (const y of [-B, B]) for (const z of [-C, C]) e.seg(-A, y, z, A, y, z);
  for (const x of [-A, A]) {
    for (const z of [-C, C]) e.seg(x, -B, z, x, B, z);
    for (const y of [-B, B]) e.seg(x, y, -C, x, y, C);
  }
  e.end();
  s.add(e);
  const path = curve([
      [-5.6, -0.95, 0.2],
      [-2.6, -0.6, 0.3],
      [0, -0.95, 0.1],
      [2.6, -0.55, -0.1],
      [5.6, -0.9, 0.1],
    ]),
    vr = 0.56;
  const wall = new T.TubeGeometry(path, 120, vr, 40),
    wm = gloss(p.light ? 0xcf5f58 : 0xe07a72, p.light ? 0.36 : 0.3);
  s.add(mesh(wall, wm));
  const rib = inst(new T.TorusGeometry(vr, 0.018, 8, 44), mat(p.tissue2, { roughness: 0.4 }), 34),
    Q = new T.Quaternion();
  for (let i = 0; i < 34; i++) {
    const u = (i + 0.5) / 34;
    Q.setFromUnitVectors(V(0, 0, 1), path.getTangent(u));
    const c = path.getPoint(u);
    put(rib, i, c.x, c.y, c.z, 1, Q);
  }
  s.add(rib);
  const cells = [];
  for (let k = 0; k < 9000 && cells.length < 86; k++) {
    const c = V((r() * 2 - 1) * (A - 0.4), (r() * 2 - 1) * (B - 0.4), (r() * 2 - 1) * (C - 0.35)),
      R = 0.3 + r() * 0.2;
    let d = 9;
    for (let j = 0; j <= 24; j++) d = Math.min(d, path.getPoint(j / 24).distanceTo(c));
    if (d < vr + R + 0.12) continue;
    if (cells.every((q) => q.c.distanceTo(c) > (q.R + R) * 0.93)) cells.push({ c, R, d });
  }
  const body = inst(
      new T.IcosahedronGeometry(1, 5),
      gloss(p.light ? 0xe2a7b4 : 0xb9798d, p.light ? 0.5 : 0.42, { side: T.FrontSide, depthWrite: true }),
      cells.length,
    ),
    nuc = inst(new T.IcosahedronGeometry(1, 4), mat(p.light ? 0x86618f : 0x8d6da0, { roughness: 0.5 }), cells.length);
  cells.forEach((q, i) => {
    Q.setFromEuler(new T.Euler(r() * 3, r() * 3, r() * 3));
    put(body, i, q.c.x, q.c.y, q.c.z, [q.R, q.R * (0.84 + r() * 0.14), q.R * 0.95], Q);
    put(nuc, i, q.c.x, q.c.y, q.c.z, q.R * 0.42, Q);
  });
  s.add(nuc, body);
  const N = 340,
    part = inst(
      new T.SphereGeometry(0.05, 12, 8),
      mat(p.amberSolid, { roughness: 0.25, clearcoat: 1, emissive: p.measured, emissiveIntensity: p.light ? 0.15 : 0.55 }),
      N,
    ),
    P = Array.from({ length: N }, () => ({ s: 0, u: r(), o: [r() * 6.28, Math.sqrt(r()) * 0.42], p: V(0, 0, 0), h: 0 }));
  const spawn = (q) => {
    q.s = 0;
    q.u = 0;
    q.o = [Math.random() * 6.28, Math.sqrt(Math.random()) * 0.42];
  };
  s.add(part);
  const rings = [0.8, 1.05, 1.3].map((R) => {
    const l = lines(80, p.twin, 1.9, [0.17, 0.11]);
    l.redash = true;
    s.add(l);
    return { l, R };
  });
  st.label('Blood vessel', [-4.1, -1.7, 1.9]);
  st.label('Nanoparticles', [2.6, 2.75 + (innerWidth < 768 ? 0.75 : 0), 1.5], 'm name');
  st.label('Predicted spread', [-2.6, 2.75, 1.5], 't name');
  const step = (dt) => {
    for (const q of P) {
      if (q.s === 0) {
        q.u += dt * 0.085;
        const c = path.getPoint(Math.min(1, q.u));
        q.p.set(c.x, c.y + Math.cos(q.o[0]) * q.o[1], c.z + Math.sin(q.o[0]) * q.o[1]);
        if (q.u >= 1) spawn(q);
        else if (q.u > 0.08 && q.u < 0.92 && Math.random() < dt * 0.2) {
          q.s = 1;
          q.h = 0;
          q.p.y = c.y + Math.cos(q.o[0]) * (vr + 0.06);
          q.p.z = c.z + Math.sin(q.o[0]) * (vr + 0.06);
        }
      } else if (q.s === 1) {
        const k = Math.sqrt(dt) * 0.62;
        q.p.x += (Math.random() - 0.5) * k;
        q.p.y += (Math.random() - 0.5) * k;
        q.p.z += (Math.random() - 0.5) * k;
        q.p.clamp(V(-A, -B, -C), V(A, B, C));
        q.h += dt;
        for (const c of cells) {
          const d = q.p.distanceTo(c.c);
          if (d < c.R + 0.05) {
            q.p
              .sub(c.c)
              .multiplyScalar((c.R + 0.03) / Math.max(d, 0.01))
              .add(c.c);
            if (Math.random() < dt * 5) {
              q.s = 2;
              q.h = 0;
            }
            break;
          }
        }
        if (q.h > 22) spawn(q);
      } else {
        q.h += dt;
        if (q.h > 9 && Math.random() < dt * 0.09) spawn(q);
      }
    }
  };
  for (let i = 0; i < 260; i++) step(0.05);
  return {
    update(dt, t) {
      if (dt) step(dt);
      P.forEach((q, i) => put(part, i, q.p.x, q.p.y, q.p.z, q.s === 2 ? 1.25 : 1));
      part.instanceMatrix.needsUpdate = true;
      rings.forEach(({ l, R }, k) => {
        const rr = R + 0.04 * Math.sin(t * 0.8 - k),
          pt = (th, x) => {
            const c = path.getPoint((x + 5.6) / 11.2);
            return [x, Math.max(-B, Math.min(B, c.y + Math.cos(th) * rr)), Math.max(-C, Math.min(C, c.z + Math.sin(th) * rr))];
          };
        l.begin();
        const x = [3.6, 1.6, -0.6][k];
        for (let i = 0; i < 80; i++) l.seg(...pt((i / 80) * 6.2832, x), ...pt(((i + 1) / 80) * 6.2832, x));
        l.end();
      });
    },
    frame(cam, w, h, px, py) {
      const a = w / h,
        d = 19 * Math.max(1, 1.62 / a),
        az = -0.42 + px * 0.2,
        el = 0.26 + py * 0.08;
      cam.position.set(Math.sin(az) * d * Math.cos(el), d * Math.sin(el), Math.cos(az) * d * Math.cos(el));
      cam.lookAt(0, 0.12, 0);
    },
  };
}
const plot = (c, p, x, y, w, h) => {
  c.lineWidth = 1;
  c.strokeStyle = p.line;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + h);
  c.lineTo(x + w, y + h);
  c.stroke();
};
const path2 = (c, pts, col, w, dash = []) => {
  c.beginPath();
  pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
};
export function reactorScene(st, p) {
  const s = st.scene,
    r = rnd(31),
    Rr = 1.5,
    g = new T.Group();
  s.add(g);
  st.shadow(6);
  const gl = gloss(p.glass, p.light ? 0.3 : 0.13, { roughness: 0.03 }),
    steel = mat(p.steel, { metalness: 0.9, roughness: 0.22 });
  const prof = [];
  for (let i = 0; i <= 20; i++) {
    const th = ((i / 20) * Math.PI) / 2;
    prof.push(new T.Vector2(Math.sin(th) * Rr, -1.6 - Math.cos(th) * 0.55));
  }
  prof.push(new T.Vector2(Rr, 2.05), new T.Vector2(Rr + 0.14, 2.1), new T.Vector2(Rr + 0.14, 2.18));
  g.add(mesh(new T.LatheGeometry(prof, 96), gl));
  const fl = [];
  for (let i = 0; i <= 20; i++) {
    const th = ((i / 20) * Math.PI) / 2;
    fl.push(new T.Vector2(Math.sin(th) * (Rr - 0.05), -1.6 - Math.cos(th) * 0.5));
  }
  fl.push(new T.Vector2(Rr - 0.05, 1.3), new T.Vector2(0, 1.36));
  const fluid = mesh(new T.LatheGeometry(fl, 96), gloss(p.light ? 0xe9c98d : 0x9d7a44, 0.3, { side: T.FrontSide }));
  g.add(fluid);
  g.add(
    mesh(new T.CylinderGeometry(Rr + 0.24, Rr + 0.24, 0.2, 96), steel, [0, 2.28, 0]),
    mesh(new T.CylinderGeometry(0.3, 0.36, 0.5, 48), mat(p.light ? 0xffffff : 0x24324a, { roughness: 0.25, clearcoat: 1 }), [0, 2.62, 0]),
    mesh(new T.CylinderGeometry(0.42, 0.42, 0.14, 48), steel, [0, 2.92, 0]),
  );
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * 6.283;
    g.add(
      mesh(new T.CylinderGeometry(0.06, 0.06, 0.1, 6), mat(p.dark, { metalness: 0.7 }), [Math.cos(th) * 1.58, 2.42, Math.sin(th) * 1.58]),
    );
  }
  for (const [x, z, h] of [
    [-0.85, 0.3, 0.55],
    [0.8, 0.55, 0.42],
    [0.62, -0.75, 0.7],
  ])
    g.add(mesh(new T.CylinderGeometry(0.1, 0.1, h, 24), steel, [x, 2.38 + h / 2, z]));
  g.add(mesh(new T.CylinderGeometry(0.055, 0.055, 3.2, 20), mat(p.amberSolid, { roughness: 0.3, clearcoat: 1 }), [-0.98, 0.85, 0.55]));
  const tip = glow(p.light ? 0xf0a63c : 0xffa838, 0.7);
  tip.position.set(-0.98, -0.75, 0.6);
  g.add(tip);
  st.label('Probe', [-0.98, -1.15, 0.7], 'm');
  const rot = new T.Group();
  rot.add(mesh(new T.CylinderGeometry(0.06, 0.06, 3.9, 24), steel, [0, 0.4, 0]));
  for (const y of [-1.25, 0.05]) {
    rot.add(mesh(new T.CylinderGeometry(0.46, 0.46, 0.04, 48), steel, [0, y, 0]));
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * 6.283,
        b = mesh(box, steel, [Math.cos(th) * 0.52, y, Math.sin(th) * 0.52], [0.26, 0.24, 0.03]);
      b.rotation.y = -th;
      rot.add(b);
    }
  }
  g.add(rot);
  for (let i = 0; i < 4; i++) {
    const th = 0.6 + (i / 4) * 6.283,
      b = mesh(box, steel, [Math.cos(th) * 1.32, -0.1, Math.sin(th) * 1.32], [0.2, 2.7, 0.025]);
    b.rotation.y = -th;
    g.add(b);
  }
  g.add(mesh(new T.TorusGeometry(0.5, 0.035, 12, 60).rotateX(Math.PI / 2), steel, [0, -1.72, 0]));
  const N = 420,
    rods = inst(
      new T.CapsuleGeometry(0.026, 0.09, 4, 10),
      mat(p.amberSolid, { roughness: 0.35, clearcoat: 0.8, emissive: p.measured, emissiveIntensity: p.light ? 0.1 : 0.4 }),
      N,
    ),
    B = Array.from({ length: N }, () => ({
      a: r() * 6.283,
      q: 0.2 + Math.sqrt(r()) * 1.1,
      y: -1.75 + r() * 2.95,
      w: 0.35 + r() * 0.5,
      e: new T.Euler(r() * 3, r() * 3, r() * 3),
      f: r() * 6,
    }));
  g.add(rods);
  const M = 60,
    bub = inst(new T.SphereGeometry(0.04, 12, 8), gloss(0xffffff, p.light ? 0.7 : 0.4), M),
    U = Array.from({ length: M }, () => [r() * 6.283, 0.35 + r() * 0.5, r(), 0.5 + r()]);
  g.add(bub);
  const mo = monod(),
    Xm = mo.X.at(-1),
    Q = new T.Quaternion(),
    noise = mo.X.map(() => 1 + (r() - 0.5) * 0.1);
  let u = 0.34;
  return {
    update(dt, t) {
      if (dt) u = u > 0.8 ? 0.12 : u + dt * 0.03;
      const k = Math.max(0.08, mo.X[Math.floor(u * mo.n)] / Xm);
      rot.rotation.y = t * 2.1;
      fluid.material.opacity = 0.16 + 0.3 * k;
      rods.count = Math.ceil(N * k);
      for (let i = 0; i < rods.count; i++) {
        const b = B[i],
          a = b.a + t * b.w;
        Q.setFromEuler(b.e);
        put(rods, i, Math.cos(a) * b.q, b.y + 0.09 * Math.sin(t + b.f), Math.sin(a) * b.q, 1, Q);
      }
      rods.instanceMatrix.needsUpdate = true;
      U.forEach((b, i) => {
        const y = (b[2] + t * 0.16 * b[3]) % 1;
        put(bub, i, Math.cos(b[0] + t) * (b[1] + y * 0.2), -1.7 + y * 3, Math.sin(b[0] + t) * (b[1] + y * 0.2), b[3]);
      });
      bub.instanceMatrix.needsUpdate = true;
    },
    overlay(c, w, h) {
      const nar = w < 520,
        x = w * (nar ? 0.53 : 0.54),
        W = w - x - (nar ? 16 : 34),
        y = h * 0.26,
        H = h * 0.42,
        f = (i, v) => [x + (i / mo.n) * W, y + H - (v / Xm) * H * 0.92],
        now = Math.floor(u * mo.n);
      plot(c, p, x, y, W, H);
      path2(
        c,
        mo.X.slice(now).map((v, i) => f(now + i, v)),
        css6(p.twin),
        2,
        [6, 5],
      );
      path2(
        c,
        mo.X.slice(0, now + 1).map((v, i) => f(i, v * noise[i])),
        css6(p.measured),
        2,
      );
      const q = f(now, mo.X[now]);
      c.fillStyle = css6(p.measured);
      c.beginPath();
      c.arc(...q, 4.5, 0, 7);
      c.fill();
      c.font = '14px Calibri, Carlito, sans-serif';
      c.fillStyle = p.muted;
      c.textAlign = 'left';
      c.fillText('biomass', x + 8, y + 4);
      c.textAlign = 'right';
      c.fillText('time', x + W, y + H + 18);
      c.fillStyle = p.ink;
      c.textAlign = u > 0.5 ? 'right' : 'left';
      c.fillText('now', q[0] + (u > 0.5 ? -9 : 9), q[1] + (u > 0.5 ? -8 : 14));
    },
    frame(cam, w, h, px) {
      const d = 15.4 * Math.max(1, 1.12 / (w / h)),
        az = 0.35 + px * 0.25;
      cam.position.set(Math.sin(az) * d, 2.6, Math.cos(az) * d);
      cam.lookAt(0, 0.35, 0);
      cam.setViewOffset(w, h, w * 0.215, 0, w, h);
    },
  };
}
const css6 = (n) => '#' + n.toString(16).padStart(6, '0');
export function motorScene(st, p) {
  const s = st.scene,
    g = new T.Group();
  s.add(g);
  st.shadow(6);
  const D = 2.5,
    ARC = Math.PI * 1.38,
    A0 = Math.PI * 0.42,
    steel = mat(p.steel, { metalness: 0.8, roughness: 0.3 }),
    cu = mat(p.copper, { metalness: 0.85, roughness: 0.28 });
  // Stator lamination with teeth, cut open.
  const sh = new T.Shape(),
    slots = 27,
    ri = 1.12,
    rs = 1.52,
    ro = 1.86;
  for (let i = 0; i <= 90; i++) {
    const a = A0 + (i / 90) * ARC;
    i ? sh.lineTo(Math.cos(a) * ro, Math.sin(a) * ro) : sh.moveTo(Math.cos(a) * ro, Math.sin(a) * ro);
  }
  for (let i = slots; i > 0; i--) {
    const w = ARC / slots,
      a = A0 + i * w,
      L = (th, q) => sh.lineTo(Math.cos(th) * q, Math.sin(th) * q);
    L(a, ri);
    L(a - w * 0.24, ri);
    L(a - w * 0.24, rs);
    L(a - w * 0.76, rs);
    L(a - w * 0.76, ri);
    L(a - w, ri);
  }
  const lam = 26,
    plates = new T.ExtrudeGeometry(sh, { depth: (D / lam) * 0.72, bevelEnabled: false, curveSegments: 1 });
  const im = inst(plates, mat(p.light ? 0xb9c4d3 : 0x7688a3, { metalness: 0.7, roughness: 0.38 }), lam);
  for (let i = 0; i < lam; i++) put(im, i, 0, 0, -D / 2 + (i / lam) * D);
  g.add(im);
  const coil = inst(new T.CylinderGeometry(0.062, 0.062, D + 0.5, 12).rotateX(Math.PI / 2), cu, slots * 3);
  let c = 0;
  for (let i = 0; i < slots; i++) {
    const a = A0 + ((i + 0.5) * ARC) / slots;
    for (const q of [1.22, 1.33, 1.44]) put(coil, c++, Math.cos(a) * q, Math.sin(a) * q, 0);
  }
  g.add(coil);
  for (const z of [-1, 1])
    for (let k = 0; k < 7; k++) {
      const q = mesh(new T.TorusGeometry(1.33 + 0.1 * Math.cos(k * 0.9), 0.055, 10, 90, ARC), cu, [
        0,
        0,
        z * (D / 2 + 0.24 + 0.1 * Math.sin(k * 0.9)),
      ]);
      q.rotation.z = A0;
      g.add(q);
    }
  const hs = new T.Shape();
  hs.absarc(0, 0, 2.02, A0 + 0.12, A0 + ARC - 0.12, false);
  hs.absarc(0, 0, 1.88, A0 + ARC - 0.12, A0 + 0.12, true);
  const hm = mat(p.light ? 0xffffff : 0x22304a, { roughness: 0.28, clearcoat: 1 });
  g.add(mesh(new T.ExtrudeGeometry(hs, { depth: D + 0.7, bevelEnabled: false, curveSegments: 80 }), hm, [0, 0, -D / 2 - 0.35]));
  const fin = inst(box, hm, 24);
  for (let i = 0; i < 24; i++) {
    const a = A0 + 0.2 + (i / 23) * (ARC - 0.4),
      Q = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
    put(fin, i, Math.cos(a) * 2.12, Math.sin(a) * 2.12, 0, [0.24, 0.05, D + 0.6], Q);
  }
  g.add(fin);
  const rot = new T.Group();
  rot.add(
    mesh(
      new T.CylinderGeometry(1.0, 1.0, D, 72).rotateX(Math.PI / 2),
      mat(p.light ? 0x8592a6 : 0x5a6a84, { metalness: 0.75, roughness: 0.35 }),
    ),
  );
  const bars = inst(
      new T.CapsuleGeometry(0.05, D * 1.03, 4, 10).rotateX(Math.PI / 2),
      mat(p.amberSolid, { metalness: 0.4, roughness: 0.3, clearcoat: 0.6 }),
      24,
    ),
    Q = new T.Quaternion();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    Q.setFromAxisAngle(V(Math.cos(a), Math.sin(a), 0), 0.13);
    put(bars, i, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, 1, Q);
  }
  rot.add(bars);
  for (const z of [-1, 1])
    rot.add(
      mesh(new T.TorusGeometry(0.93, 0.1, 14, 72), mat(p.amberSolid, { metalness: 0.4, roughness: 0.3, clearcoat: 0.6 }), [
        0,
        0,
        z * (D / 2 + 0.04),
      ]),
      mesh(new T.TorusGeometry(0.36, 0.11, 16, 48), steel, [0, 0, z * (D / 2 + 0.62)]),
    );
  rot.add(
    mesh(new T.CylinderGeometry(0.24, 0.24, D + 3, 40).rotateX(Math.PI / 2), steel, [0, 0, 0.35]),
    mesh(box, mat(p.dark, { metalness: 0.5 }), [0, 0.23, 1.55 + 0.1], [0.1, 0.08, 0.6]),
  );
  g.add(rot);
  g.rotation.set(0.06, -0.62, 0);
  const f = kalman(3, 0.05),
    N = 150,
    raw = [],
    est = [],
    sp = (t) => 0.55 + 0.26 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3);
  let k = 0,
    acc = 0;
  const push = () => {
    const t = k++ / 30,
      z = sp(t) + (Math.random() - 0.5) * 0.24;
    raw.push(z);
    est.push(f(z, 1 / 30));
    if (raw.length > N) {
      raw.shift();
      est.shift();
    }
  };
  for (let i = 0; i < 260; i++) push();
  let ang = 0;
  return {
    update(dt) {
      acc += dt;
      while (acc > 1 / 30) {
        acc -= 1 / 30;
        push();
      }
      ang += dt * 3.2 * est.at(-1);
      rot.rotation.z = ang;
    },
    overlay(c, w, h) {
      const nar = w < 520,
        x = nar ? 16 : w * 0.5,
        W = w - x - (nar ? 16 : 30),
        H = h * (nar ? 0.22 : 0.36),
        y = nar ? h * 0.72 : h * 0.3,
        q = (v, i) => [x + (i / (N - 1)) * W, y + H - v * H * 0.95];
      plot(c, p, x, y, W, H);
      c.globalAlpha = p.light ? 0.6 : 0.65;
      path2(c, raw.map(q), css6(p.measured), 1.2);
      c.globalAlpha = 1;
      path2(c, est.map(q), css6(p.twin), 2.4, [7, 5]);
      c.font = '14px Calibri, Carlito, sans-serif';
      c.fillStyle = p.muted;
      c.textAlign = 'left';
      c.fillText('speed', x + 8, y + 2);
      c.textAlign = 'right';
      c.fillText('time', x + W, y + H + 17);
    },
    frame(cam, w, h, px, py) {
      const nar = w < 520,
        d = nar ? 17 : 13.5 * Math.max(1, 1.2 / (w / h));
      cam.position.set(px * 2.4, 2.5 + py, d);
      cam.lookAt(0, 0, 0);
      nar ? cam.setViewOffset(w, h, 0, h * 0.13, w, h) : cam.setViewOffset(w, h, w * 0.23, 0, w, h);
    },
  };
}
