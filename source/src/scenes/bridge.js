import { T, mat, gloss, flat, box, mesh, inst, bar, put, lines, glow } from './stage.js';
import { TO_MM } from '../lib/physics/beam';
import { SENS, EXAG } from '../lib/bridge-model';
const L = 12,
  H = L / 2,
  N = 24,
  W = 0.78,
  TOP = 2.7,
  UP = 3.75,
  SC = (TO_MM / 1000 / 10) * EXAG;
const cableY = (x) => {
  const u = Math.abs(x);
  return u <= H ? 0.42 + (TOP - 0.42) * (u / H) ** 2 : TOP - (TOP + 0.02) * ((u - H) / 3.2) ** 0.92;
};
// Laminated river banks, like an architect's site model.
function bank(p, side, edges) {
  const g = new T.Group(),
    Z0 = 4.3,
    n = 9;
  for (let k = 0; k < n; k++) {
    const s = new T.Shape(),
      pts = [];
    for (let i = 0; i <= 44; i++) {
      const z = -Z0 + (i / 44) * Z0 * 2,
        road = Math.exp(-((z / 1.7) ** 2));
      pts.push([
        5.15 + k * 0.17 + (1 - road) * k * 0.2 + 0.42 * Math.sin(z * 0.8 + side + k * 0.22) + 0.18 * Math.sin(z * 2.1 + k * 0.5 + side * 2),
        z,
      ]);
    }
    s.moveTo(10.2, -Z0);
    pts.forEach(([x, z]) => s.lineTo(Math.min(x, 10.1), z));
    s.lineTo(10.2, Z0);
    const e = new T.ExtrudeGeometry(s, { depth: 0.235, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 1 });
    e.rotateX(Math.PI / 2);
    if (side < 0) e.rotateY(Math.PI);
    g.add(mesh(e, mat(k % 2 ? p.card : p.card2, { roughness: 0.78, metalness: 0 }), [0, -2.3 + k * 0.25, 0]));
    pts.slice(0, -1).forEach((a, i) => {
      const b = pts[i + 1],
        y = -2.28 + k * 0.25;
      edges.seg(side * Math.min(a[0], 10.1), y, side * a[1], side * Math.min(b[0], 10.1), y, side * b[1]);
    });
  }
  return g;
}
function truck(p, color, len) {
  const g = new T.Group(),
    m = mat(color, { roughness: 0.25, clearcoat: 1 }),
    k = mat(p.dark, { roughness: 0.5 }),
    w = new T.CylinderGeometry(0.055, 0.055, 0.05, 14).rotateX(Math.PI / 2);
  if (len > 0.7) {
    g.add(
      mesh(box, m, [-0.13, 0.27, 0], [len - 0.28, 0.32, 0.3]),
      mesh(box, m, [len / 2 - 0.13, 0.22, 0], [0.2, 0.24, 0.28]),
      mesh(box, k, [len / 2 - 0.05, 0.27, 0], [0.06, 0.1, 0.25]),
      mesh(box, k, [0, 0.09, 0], [len, 0.04, 0.2]),
    );
  } else g.add(mesh(box, m, [0, 0.12, 0], [len, 0.1, 0.24]), mesh(box, k, [-0.03, 0.2, 0], [len * 0.55, 0.09, 0.21]));
  for (const x of len > 0.7 ? [-0.38, -0.25, 0.1, 0.36] : [-len / 3, len / 3])
    for (const z of [-0.13, 0.13]) g.add(mesh(w, k, [x, 0.055, z]));
  return g;
}
export function bridgeScene(model, o = {}) {
  return (st, p) => {
    const s = st.scene,
      xs = Array.from({ length: N + 1 }, (_, i) => -H + (i / N) * L);
    st.shadow(12);
    const contour = lines(44 * 18, p.light ? 0xb4c0d0 : 0x34466a, 0.8);
    contour.begin();
    s.add(bank(p, 1, contour), bank(p, -1, contour));
    contour.end();
    s.add(contour);
    // Plinth and river
    s.add(mesh(box, mat(p.light ? 0xffffff : 0x0f1728, { roughness: 0.3, clearcoat: 0.6 }), [0, -2.86, 0], [20.9, 0.5, 9.1]));
    s.add(
      mesh(
        box,
        gloss(p.water, p.light ? 0.62 : 0.72, { depthWrite: true, roughness: 0.42, clearcoat: 0, specularIntensity: 0.32 }),
        [0, -2.42, 0],
        [20.3, 0.4, 8.56],
      ),
    );
    const flow = lines(260, p.light ? 0xffffff : 0x4f88a8, 0.9);
    flow.material.opacity = p.light ? 0.95 : 0.5;
    s.add(flow);
    const steel = mat(p.steel, { metalness: 0.55, roughness: 0.35 }),
      amber = mat(p.amberSolid, { metalness: 0.25, roughness: 0.34, clearcoat: 0.7 });
    // Towers and piers
    for (const x of [-H, H]) {
      for (const z of [-W - 0.12, W + 0.12]) {
        s.add(mesh(box, amber, [x, 0.4, z], [0.2, 4.7, 0.16]), mesh(box, steel, [x, TOP + 0.08, z], [0.34, 0.1, 0.26]));
        const c = mesh(new T.CylinderGeometry(0.2, 0.26, 1.1, 20), mat(p.card, { roughness: 0.8 }), [x, -2, z]);
        s.add(c);
      }
      for (const y of [TOP - 0.15, 1.35, -0.62]) s.add(mesh(box, amber, [x, y, 0], [0.14, 0.13, 2 * W + 0.2]));
      const tie = inst(box, amber, 4);
      [
        [1.42, TOP - 0.22],
        [TOP - 0.22, 1.42],
        [-1.6, -0.68],
        [-0.68, -1.6],
      ].forEach(([a, b], i) => bar(tie, i, x, a, -W, x, b, W, 0.055));
      s.add(tie);
    }
    // Side spans
    for (const q of [-1, 1]) {
      s.add(
        mesh(box, mat(p.road, { roughness: 0.7 }), [q * 8.1, 0.05, 0], [4.2, 0.05, 1.3]),
        mesh(box, amber, [q * 8.1, -0.02, 0], [4.2, 0.09, 1.62]),
      );
    }
    // Moving members
    const deck = inst(box, mat(p.road, { roughness: 0.7 }), N),
      slab = inst(box, amber, N),
      truss = inst(box, amber, N * 8 + 4),
      cross = inst(box, steel, N + 1),
      dashes = inst(box, flat(p.light ? 0xffffff : 0x9fb0c8), N),
      hang = inst(box, steel, (N + 1) * 2),
      cable = inst(new T.CylinderGeometry(0.5, 0.5, 1.1, 10).rotateZ(Math.PI / 2), amber, 2 * 64),
      rail = inst(box, steel, N * 2 + (N + 1) * 2);
    s.add(deck, slab, truss, cross, dashes, hang, cable, rail);
    const trucks = model.vehicles.map((v) => {
      const g = truck(p, v.P === 1 ? p.amberSolid : p.light ? 0xffffff : 0xcdd7e6, v.len);
      if (v.v < 0) g.rotation.y = Math.PI;
      s.add(g);
      return g;
    });
    // Twin
    const tw = lines(N * 14 + 80, p.twin, o.small ? 1.1 : 1.35, [0.16, 0.085]);
    tw.redash = false;
    s.add(tw);
    const plate = new T.PlaneGeometry(L, 2 * W, N, 1).rotateX(-Math.PI / 2),
      twin = mesh(plate, gloss(p.cyanSolid, p.light ? 0.26 : 0.17, { emissive: p.twin, emissiveIntensity: p.light ? 0.05 : 0.25 }));
    s.add(twin);
    const seen = lines(N * 2, p.measured, 2.4);
    s.add(seen);
    const posts = lines(6, p.light ? 0x9aa7ba : 0x53627c, 0.8);
    s.add(posts);
    const sens = SENS.map((f, i) => {
      const m = mesh(new T.SphereGeometry(0.135, 24, 16), flat(p.light ? 0xffa51f : 0xffd08a)),
        h = glow(p.light ? 0xf0a63c : 0xffa838, p.light ? 0.7 : 1.05);
      s.add(m, h);
      const lb = o.small ? null : st.label((innerWidth < 768 ? 'S' : 'Sensor ') + (i + 1), [0, 0, 0], 'm');
      return { f, m, h, lb };
    });
    const pulses = SENS.flatMap((f, i) =>
      [0, 1].map((k) => {
        const g = glow(p.measured, 0.34);
        s.add(g);
        return { i, o: k * 0.5 + i * 0.17, g };
      }),
    );
    if (!o.small) {
      st.label('Physical bridge', [-H - 2.1, 1.75, 1.3], 'm name');
      st.label('Digital twin', [-H + 0.35, UP + 1.55, 1], 't name');
    }
    const y = new Array(N + 1),
      yt = new Array(N + 1),
      Q = new T.Quaternion(),
      ZA = new T.Vector3(0, 0, 1);
    const at = (arr, f) => {
      const u = Math.min(N - 1e-6, Math.max(0, f * N)),
        i = Math.floor(u);
      return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
    };
    let paint = 0;
    return {
      update(dt, t) {
        if (dt && !o.external) model.step(dt);
        const k = 1 / model.k(),
          D = 0.46;
        xs.forEach((x, i) => {
          const u = model.unit(i / N) * SC;
          y[i] = -u * k;
          yt[i] = UP - u * model.c;
        });
        let c = 0;
        for (let i = 0; i < N; i++) {
          const a = xs[i],
            b = xs[i + 1],
            ya = y[i],
            yb = y[i + 1];
          bar(deck, i, a, ya + 0.05, 0, b, yb + 0.05, 0, 0.05, 1.3);
          bar(slab, i, a, ya - 0.02, 0, b, yb - 0.02, 0, 0.09, 1.62);
          bar(dashes, i, a + 0.14, ya + 0.08 + (yb - ya) * 0.28, 0, a + 0.36, ya + 0.08 + (yb - ya) * 0.72, 0, 0.006, 0.03);
          for (const z of [-W, W]) {
            bar(truss, c++, a, ya - D, z, b, yb - D, z, 0.07);
            i % 2 ? bar(truss, c++, a, ya - D, z, b, yb - 0.05, z, 0.045) : bar(truss, c++, a, ya - 0.05, z, b, yb - D, z, 0.045);
            bar(truss, c++, a, ya - D, z, a, ya, z, 0.04);
          }
          bar(truss, c++, a, ya - D, -W, b, yb - D, W, 0.028);
          bar(truss, c++, a, ya - D, W, b, yb - D, -W, 0.028);
        }
        truss.count = c;
        xs.forEach((x, i) => bar(cross, i, x, y[i] - D, -W, x, y[i] - D, W, 0.05));
        c = 0;
        for (const z of [-W, W]) {
          for (let i = 0; i < N; i++) bar(rail, c++, xs[i], y[i] + 0.24, z, xs[i + 1], y[i + 1] + 0.24, z, 0.018);
          xs.forEach((x, i) => bar(rail, c++, x, y[i], z, x, y[i] + 0.24, z, 0.014));
        }
        c = 0;
        for (const z of [-W - 0.06, W + 0.06])
          xs.forEach((x, i) => {
            bar(hang, c++, x, y[i], z, x, cableY(x) + y[i] * 0.9, z, 0.02);
          });
        c = 0;
        for (const z of [-W - 0.06, W + 0.06])
          for (let i = 0; i < 64; i++) {
            const X = (j) => -9.2 + (j / 64) * 18.4,
              a = X(i),
              b = X(i + 1),
              d = (v) => (Math.abs(v) < H ? at(y, (v + H) / L) * 0.9 : 0);
            bar(cable, c++, a, cableY(a) + d(a), z, b, cableY(b) + d(b), z, 0.075);
          }
        for (const m of [deck, slab, truss, cross, dashes, hang, cable, rail]) m.instanceMatrix.needsUpdate = true;
        model.vehicles.forEach((v, i) => {
          const x = -H + v.x * L,
            f = Math.min(1, Math.max(0, v.x)),
            h = at(y, f),
            sl = (at(y, Math.min(1, f + 0.02)) - at(y, Math.max(0, f - 0.02))) / (0.04 * L);
          trucks[i].position.set(x, h + 0.08, v.z);
          trucks[i].rotation.z = v.v < 0 ? -sl : sl;
        });
        tw.begin();
        for (let i = 0; i < N; i++) {
          const a = xs[i],
            b = xs[i + 1],
            ya = yt[i],
            yb = yt[i + 1];
          for (const z of [-W, W]) {
            tw.seg(a, ya, z, b, yb, z);
            tw.seg(a, ya - D, z, b, yb - D, z);
            i % 2 ? tw.seg(a, ya - D, z, b, yb, z) : tw.seg(a, ya, z, b, yb - D, z);
            if (!(i % 2)) tw.seg(a, ya, z, a, cableY(a) * 0.55 + UP + (ya - UP), z);
            tw.seg(a, cableY(a) * 0.55 + ya, z, b, cableY(b) * 0.55 + yb, z);
          }
          tw.seg(a, ya - D, -W, a, ya - D, W);
          tw.seg(a, ya, -W, a, ya, W);
        }
        for (const x of [-H, H]) {
          for (const z of [-W, W]) tw.seg(x, UP - D, z, x, UP + TOP * 0.55, z);
          tw.seg(x, UP + TOP * 0.55, -W, x, UP + TOP * 0.55, W);
          tw.seg(x, UP - D, -W, x, UP - D, W);
        }
        tw.end();
        const g = plate.attributes.position;
        for (let i = 0; i <= N; i++) {
          g.setY(i, yt[i]);
          g.setY(i + N + 1, yt[i]);
        }
        g.needsUpdate = true;
        if (paint++ % 6 === 0) plate.computeVertexNormals();
        seen.begin();
        for (let i = 0; i < N; i++) seen.seg(xs[i], y[i] + UP, W + 0.05, xs[i + 1], y[i + 1] + UP, W + 0.05);
        seen.end();
        posts.begin();
        sens.forEach((q) => {
          const x = -H + q.f * L,
            h = at(y, q.f) - 0.1,
            z = W + 0.12;
          q.m.position.set(x, h, z);
          q.h.position.set(x, h, z + 0.1);
          q.h.material.opacity = 0.75 + 0.25 * Math.sin(t * 3 + q.f * 9);
          q.y = h;
          q.lb?.pos.set(x, h - 0.72, z);
          posts.seg(x, h, z, x, at(yt, q.f) - D, z);
        });
        posts.end();
        pulses.forEach((q) => {
          const u = (t * 0.55 + q.o) % 1,
            e = sens[q.i],
            y1 = at(yt, e.f) - 0.1;
          q.g.position.set(-H + e.f * L, e.y + (y1 - e.y) * u, W + 0.14);
          q.g.material.opacity = Math.sin(u * Math.PI);
          q.g.material.color.set(u > 0.72 ? p.twin : p.measured);
        });
        flow.begin();
        for (let i = 0; i < 26; i++) {
          const z0 = ((i * 0.83 + t * 0.16) % 8.2) - 4.1,
            x0 = Math.sin(i * 12.9) * 4.1;
          for (let j = 0; j < 6; j++) {
            const f = (v) => x0 + 0.22 * Math.sin(v * 1.4 + i),
              a = z0 + j * 0.11,
              b = a + 0.11;
            if (Math.abs(b) < 4.2) flow.seg(f(a), -2.21, a, f(b), -2.21, b);
          }
        }
        flow.end();
      },
      frame(cam, w, h, px, py) {
        const a = w / h;
        if (o.frame) return o.frame(cam, w, h, px, py);
        const wide = w >= 1000,
          d = wide ? 29.5 * Math.max(1, 1.72 / a) : a < 1 ? 31 / Math.max(a, 0.72) : 30 / Math.min(1.2, a),
          az = -0.5 + px * 0.12,
          el = 0.25 + py * 0.05;
        cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d + 1.2, Math.cos(az) * Math.cos(el) * d);
        cam.lookAt(0, wide ? 1.5 : 1.6, 0);
        if (wide) cam.setViewOffset(w, h, -w * 0.205, h * 0.055, w, h);
        else cam.clearViewOffset();
      },
    };
  };
}
