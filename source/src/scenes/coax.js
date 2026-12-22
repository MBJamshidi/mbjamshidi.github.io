import { T, mat, gloss, flat, mesh, inst, lines, glow, bar } from './stage.js';
export function coaxScene(m, o = {}) {
  return (st, p) => {
    const s = st.scene,
      X0 = -6,
      LEN = 12,
      M = 96,
      A = 2.1,
      Y0 = 0.95,
      R = [0.82, 0.66, 0.6, 0.54, 0.17],
      cut = [2.2, 3.4, 4.6, 12.6, 13.2];
    st.shadow(8);
    const cyl = (r, a, b, mm, open, arc) => {
      const g = new T.CylinderGeometry(r, r, b - a, 72, 1, !!open, 0, arc || Math.PI * 2);
      g.rotateZ(Math.PI / 2);
      return mesh(g, mm, [X0 + (a + b) / 2, 0, 0]);
    };
    const ring = (r0, r1, x, mm) => {
      const g = new T.RingGeometry(r0, r1, 72);
      g.rotateY(Math.PI / 2);
      s.add(mesh(g, mm, [X0 + x, 0, 0]));
    };
    const jacket = mat(p.light ? 0x39465c : 0x24324a, { roughness: 0.35, clearcoat: 0.8, side: T.DoubleSide }),
      foil = mat(p.light ? 0xdfe5ee : 0xa9b6c8, { metalness: 0.95, roughness: 0.22, side: T.DoubleSide }),
      cu = mat(p.copper, { metalness: 0.9, roughness: 0.24 });
    s.add(
      cyl(R[0], -0.2, cut[0], jacket, 1),
      cyl(R[1], cut[0] - 0.05, cut[1], mat(p.dark, { roughness: 0.6, side: T.DoubleSide }), 1),
      cyl(R[2], cut[1] - 0.05, cut[2], foil, 1),
    );
    ring(R[1], R[0], cut[0], jacket);
    ring(R[3], R[2], cut[2], foil);
    s.add(
      cyl(R[3], -0.1, cut[3] - 0.5, gloss(p.light ? 0xdff1f6 : 0x9fd3e6, p.light ? 0.5 : 0.2, { roughness: 0.12 })),
      cyl(R[4], -0.7, LEN + 0.7, cu),
    );
    // Braid: two families of flat wires wound in opposite directions.
    const wires = 20,
      seg = 16,
      braid = inst(new T.BoxGeometry(1, 1, 1), mat(p.light ? 0xe9eef5 : 0xc3cedd, { metalness: 0.9, roughness: 0.28 }), wires * 2 * seg);
    let c = 0;
    for (const q of [-1, 1])
      for (let w = 0; w < wires; w++)
        for (let i = 0; i < seg; i++) {
          const f = (j) => {
            const u = j / seg,
              th = (w / wires) * Math.PI * 2 + q * u * 2.3,
              r = R[1] + 0.012 + 0.012 * Math.sign(Math.sin(j * 1.9 + w * Math.PI + (q > 0 ? 0 : Math.PI)));
            return [X0 + cut[0] - 0.02 + u * (cut[1] - cut[0]), Math.cos(th) * r, Math.sin(th) * r];
          };
          bar(braid, c++, ...f(i), ...f(i + 1), 0.02, 0.075);
        }
    s.add(braid);
    // End blocks: source and matched load
    if (!o.small)
      for (const [x, n] of [
        [X0 - 0.95, 0],
        [X0 + LEN + 0.95, 1],
      ]) {
        s.add(mesh(new T.BoxGeometry(0.7, 1.9, 1.9), mat(p.light ? 0xffffff : 0x1b2740, { roughness: 0.3, clearcoat: 0.8 }), [x, 0, 0]));
        for (let i = 0; i < 4; i++)
          s.add(
            mesh(new T.CylinderGeometry(0.07, 0.07, 0.72, 16).rotateZ(Math.PI / 2), mat(p.steel, { metalness: 0.9, roughness: 0.25 }), [
              x,
              i < 2 ? 0.72 : -0.72,
              i % 2 ? 0.72 : -0.72,
            ]),
          );
        const k = mesh(
          new T.CylinderGeometry(0.42, 0.42, 0.5, 6).rotateZ(Math.PI / 2),
          mat(0xc9a24a, { metalness: 0.9, roughness: 0.25 }),
          [x + (n ? -0.45 : 0.45), 0, 0],
        );
        s.add(k);
      }
    // Base rail with scale ticks
    s.add(
      mesh(new T.BoxGeometry(LEN + 3.4, 0.16, 2.6), mat(p.light ? 0xffffff : 0x0f1728, { roughness: 0.35, clearcoat: 0.6 }), [0, -1.28, 0]),
    );
    const tick = lines(60, p.light ? 0x8b98ad : 0x5b6b86, 1);
    tick.begin();
    for (let i = 0; i <= 20; i++) tick.seg(X0 + (i / 20) * LEN, -1.19, 1.24, X0 + (i / 20) * LEN, -1.19, i % 5 ? 1.08 : 0.86);
    tick.end();
    s.add(tick);
    for (const x of [0.25, 0.75])
      s.add(mesh(new T.BoxGeometry(0.16, 0.5, 0.9), mat(p.steel, { metalness: 0.5 }), [X0 + x * LEN, -0.95, 0]));
    if (!o.small) for (const x of [0, 0.5, 1]) st.label(x + ' m', [X0 + x * LEN, -1.35, 1.75]);
    // Field discs inside the dielectric
    const disc = inst(
      new T.TorusGeometry(0.37, 0.012, 8, 40).rotateY(Math.PI / 2),
      flat(0xffffff, { transparent: true, opacity: 0.9 }),
      60,
    );
    s.add(disc);
    const cA = new T.Color(p.light ? 0xc9781a : 0xffb454),
      cB = new T.Color(p.light ? 0xb9d7df : 0x2b4a60),
      cc = new T.Color(),
      mm = new T.Matrix4();
    // Voltage sheet above the cable
    const sg = new T.PlaneGeometry(LEN, 1, M, 1),
      sheet = mesh(sg, gloss(p.amberSolid, p.light ? 0.42 : 0.3, { emissive: p.measured, emissiveIntensity: p.light ? 0.1 : 0.4 }));
    s.add(sheet);
    const top = lines(M, p.measured, 2.6),
      pred = lines(M, p.twin, 2.6, [0.22, 0.13]),
      base = lines(1, p.light ? 0x8b98ad : 0x5b6b86, 1);
    base.begin();
    base.seg(X0, Y0, 0, X0 + LEN, Y0, 0);
    base.end();
    s.add(top, pred, base);
    const pr = [0, 1].map((x) => {
      const g = glow(p.light ? 0xf0a63c : 0xffa838, 1),
        b = mesh(new T.SphereGeometry(0.13, 24, 16), flat(p.light ? 0xe08a12 : 0xffd08a));
      b.position.set(X0 + x * LEN, Y0, 0);
      g.position.copy(b.position);
      s.add(g, b);
      if (!o.small) st.label(x ? 'Far sensor' : 'Near sensor', [X0 + x * LEN - (x ? -0.5 : 0.5), Y0 + 0.62, 0], 'm');
      return { x, g };
    });
    return {
      update(dt) {
        if (dt && !o.external) m.step(dt);
        const g = sg.attributes.position;
        top.begin();
        pred.begin();
        let a, b;
        for (let i = 0; i <= M; i++) {
          const u = i / M,
            x = X0 + u * LEN,
            v = Y0 + m.V(u) * A,
            w = Y0 + m.Vt(u) * A;
          g.setXYZ(i, x, v, 0);
          g.setXYZ(i + M + 1, x, Y0, 0);
          if (i) {
            top.seg(...a, x, v, 0);
            pred.seg(...b, x, w, 0.12);
          }
          a = [x, v, 0];
          b = [x, w, 0.12];
        }
        g.needsUpdate = true;
        top.end();
        pred.redash = true;
        pred.end();
        for (let i = 0; i < 60; i++) {
          const u = (i + 0.5) / 60,
            v = Math.min(1, Math.abs(m.V(u))),
            x = X0 + u * LEN;
          const show = x > X0 + cut[2] + 0.1 && x < X0 + cut[3] - 0.6;
          mm.makeScale(1, show ? 0.55 + 0.75 * v : 0, show ? 0.55 + 0.75 * v : 0).setPosition(x, 0, 0);
          disc.setMatrixAt(i, mm);
          disc.setColorAt(i, cc.copy(cB).lerp(cA, Math.min(1, v * 1.5)));
        }
        disc.instanceMatrix.needsUpdate = disc.instanceColor.needsUpdate = true;
        pr.forEach((q) => {
          const v = Math.max(0, m.V(q.x));
          q.g.scale.setScalar(0.7 + 1.1 * v);
          q.g.material.opacity = 0.45 + 0.55 * v;
        });
      },
      frame(cam, w, h, px, py) {
        const a = w / h,
          d = (o.small ? 19.5 : 21) * Math.max(1, (o.small ? 1.5 : 1.85) / a),
          az = (o.az ?? -0.42) + px * 0.12,
          el = 0.2 + py * 0.05;
        cam.position.set(Math.sin(az) * d * Math.cos(el), d * Math.sin(el) + 0.6, Math.cos(az) * d * Math.cos(el));
        cam.lookAt(0, o.small ? 0.7 : 0.65, 0);
      },
    };
  };
}
