import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
export { T };
// One WebGL context for the whole page. Every figure is a 2D canvas that receives a copy.
let gl, env;
const stages = new Set();
export const isLight = () => document.documentElement.dataset.theme === 'light';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const PAL = () =>
  isLight()
    ? {
        light: 1,
        bg: 0xffffff,
        ink: '#111827',
        muted: '#465067',
        line: 'rgba(17,24,39,.14)',
        measured: 0x8f5400,
        twin: 0x0b6b78,
        expert: 0x6a4bc4,
        amberSolid: 0xd98a1f,
        cyanSolid: 0x1694a3,
        violetSolid: 0x7f63d6,
        steel: 0xc9d2de,
        dark: 0x55617a,
        card: 0xf3f6fa,
        card2: 0xdfe6ef,
        water: 0xa9cbd8,
        road: 0x596579,
        glass: 0xffffff,
        tissue: 0xe7a9a0,
        tissue2: 0xc9776f,
        copper: 0xc87f4a,
      }
    : {
        light: 0,
        bg: 0x0a0f1a,
        ink: '#E8EDF5',
        muted: '#93A0B4',
        line: 'rgba(147,160,180,.22)',
        measured: 0xffb454,
        twin: 0x5cd6e0,
        expert: 0xb9a2ff,
        amberSolid: 0xffa838,
        cyanSolid: 0x5cd6e0,
        violetSolid: 0xa78bfa,
        steel: 0x8d9bb0,
        dark: 0x2a364b,
        card: 0x1c2840,
        card2: 0x131d30,
        water: 0x16405a,
        road: 0x0f1726,
        glass: 0xbfdcf0,
        tissue: 0xa8605f,
        tissue2: 0x8a4548,
        copper: 0xc77b45,
      };
export const css = (h) => '#' + h.toString(16).padStart(6, '0');
function init() {
  gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(1);
  gl.toneMapping = T.NeutralToneMapping;
  gl.setScissorTest(true);
  gl.setClearColor(0, 0);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  const pm = new T.PMREMGenerator(gl);
  env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}
export const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.1, ...o });
export const gloss = (color, opacity, o = {}) =>
  mat(color, {
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    ...o,
  });
export const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...o });
export const box = new T.BoxGeometry(1, 1, 1);
export const mesh = (g, m, p = [0, 0, 0], s) => {
  const x = new T.Mesh(g, m);
  x.position.set(...p);
  if (s) x.scale.set(...s);
  x.castShadow = x.receiveShadow = !m.transparent;
  return x;
};
export const inst = (g, m, n) => {
  const x = new T.InstancedMesh(g, m, n);
  x.castShadow = x.receiveShadow = !m.transparent;
  x.frustumCulled = false;
  return x;
};
const _m = new T.Matrix4(),
  _q = new T.Quaternion(),
  _a = new T.Vector3(),
  _b = new T.Vector3(),
  _s = new T.Vector3(),
  Z = new T.Vector3(0, 0, 1),
  X = new T.Vector3(1, 0, 0);
// Place a unit box between two points (box length on x).
export function bar(im, i, ax, ay, az, bx, by, bz, h, d = h) {
  _a.set(bx - ax, by - ay, bz - az);
  const l = _a.length();
  _q.setFromUnitVectors(X, _a.divideScalar(l || 1));
  im.setMatrixAt(i, _m.compose(_b.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), _q, _s.set(l, h, d)));
}
export function put(im, i, x, y, z, s = 1, q) {
  im.setMatrixAt(i, _m.compose(_b.set(x, y, z), q || _q.identity(), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)));
}
// Fat line segments whose end points can be rewritten each frame.
export function lines(n, color, width, dash) {
  const g = new LineSegmentsGeometry();
  g.setPositions(new Float32Array(n * 6));
  const m = new LineMaterial({
    color,
    linewidth: width,
    dashed: !!dash,
    dashSize: dash ? dash[0] : 1,
    gapSize: dash ? dash[1] : 0,
    transparent: true,
    toneMapped: false,
    alphaToCoverage: false,
  });
  const l = new LineSegments2(g, m);
  l.frustumCulled = false;
  l.userData.w = width;
  const a = g.attributes.instanceStart.data;
  let c = 0,
    first = true;
  l.begin = () => (c = 0);
  l.seg = (...p) => {
    a.array.set(p, c);
    c += 6;
  };
  l.end = () => {
    g.instanceCount = c / 6;
    a.needsUpdate = true;
    if (dash && (first || l.redash)) {
      g.boundingSphere = null;
      l.computeLineDistances();
      first = false;
    }
  };
  return l;
}
let glowTex;
export function glow(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,.95)');
    r.addColorStop(0.3, 'rgba(255,255,255,.32)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    glowTex = new T.CanvasTexture(c);
  }
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: isLight() ? T.NormalBlending : T.AdditiveBlending,
    }),
  );
  s.scale.setScalar(size);
  return s;
}
export class Stage {
  constructor(canvas, build, o = {}) {
    Object.assign(this, {
      canvas,
      build,
      o,
      t: 0,
      visible: false,
      paused: reduced(),
      ctx: canvas.getContext('2d'),
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
    });
    this.wrap = canvas.parentElement;
    this.labels = [];
    stages.add(this);
    this.rebuild();
    new IntersectionObserver(
      (e) => {
        this.visible = e[0].isIntersecting;
        if (this.visible) this.once = 2;
      },
      { rootMargin: '80px' },
    ).observe(canvas);
    new ResizeObserver(() => (this.once = 2)).observe(canvas);
    if (o.parallax && matchMedia('(hover:hover)').matches)
      this.wrap.addEventListener(
        'pointermove',
        (e) => {
          const r = this.wrap.getBoundingClientRect();
          this.tx = (e.clientX - r.left) / r.width - 0.5;
          this.ty = (e.clientY - r.top) / r.height - 0.5;
        },
        { passive: true },
      );
  }
  rebuild() {
    this.labels.forEach((l) => l.el.remove());
    this.labels = [];
    this.scene?.traverse((x) => {
      x.geometry && x.geometry !== box && x.geometry.dispose();
      x.material && [].concat(x.material).forEach((m) => m.dispose());
    });
    const p = PAL(),
      s = (this.scene = new T.Scene());
    s.environment = env;
    s.environmentIntensity = p.light ? 0.75 : 0.5;
    this.camera = new T.PerspectiveCamera(this.o.fov || 28, 1, 0.1, 200);
    const k = new T.DirectionalLight(0xffffff, p.light ? 2.1 : 2.4);
    k.position.set(-6, 13, 9);
    const rim = new T.DirectionalLight(p.light ? 0xdcecff : 0x6fb8ff, p.light ? 0.3 : 0.45);
    rim.position.set(8, 5, -10);
    s.add(k, k.target, rim);
    this.key = k;
    this.api = this.build(this, p);
    this.api.update(0, this.t);
    this.once = 2;
  }
  poke() {
    this.api.update(0, this.t);
    this.once = 1;
  }
  shadow(r, bias = -0.0006) {
    const k = this.key;
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 50 });
    k.shadow.bias = bias;
    k.shadow.normalBias = 0.03;
    k.shadow.radius = 3;
  }
  label(text, pos, cls = '') {
    const el = document.createElement('span');
    el.className = 'tag3d ' + cls;
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    this.wrap.append(el);
    const l = { el, pos: new T.Vector3(...pos) };
    this.labels.push(l);
    return l;
  }
  draw(dt) {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width) return;
    const mob = innerWidth < 768,
      d = Math.min(devicePixelRatio || 1, mob ? 1.5 : 2),
      w = Math.round(r.width * d),
      h = Math.round(r.height * d);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const c = gl.domElement;
    if (c.width < w || c.height < h) gl.setSize(Math.max(c.width, w), Math.max(c.height, h), false);
    this.px += (this.tx - this.px) * 0.06;
    this.py += (this.ty - this.py) * 0.06;
    this.camera.aspect = w / h;
    this.api.frame(this.camera, r.width, r.height, this.px, this.py);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    if (dt) this.api.update(dt, (this.t += dt));
    this.scene.traverse((x) => {
      if (x.isLineSegments2) {
        x.material.resolution.set(w, h);
        x.material.linewidth = x.userData.w * d;
      }
    });
    gl.setViewport(0, 0, w, h);
    gl.setScissor(0, 0, w, h);
    gl.render(this.scene, this.camera);
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h);
    if (this.api.overlay) {
      this.ctx.save();
      this.ctx.scale(d, d);
      this.api.overlay(this.ctx, r.width, r.height);
      this.ctx.restore();
    }
    for (const l of this.labels) {
      const v = _a.copy(l.pos).project(this.camera);
      const hw = (l.w ||= l.el.offsetWidth) / 2 + 8,
        x = Math.min(r.width - hw, Math.max(hw, ((v.x + 1) / 2) * r.width));
      l.el.style.transform = `translate(${x}px,${((1 - v.y) / 2) * r.height}px) translate(-50%,-50%)`;
      l.el.hidden = !!l.off;
    }
    if (!this.drawn) {
      this.drawn = true;
      this.wrap.classList.add('drawn');
    }
  }
}
let last = 0;
export const perf = { n: 0, ms: 0 };
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  for (const s of stages) {
    if (!s.visible) continue;
    if (!s.paused) {
      const a = performance.now();
      s.draw(dt);
      perf.n++;
      perf.ms += performance.now() - a;
    } else if (s.once > 0) {
      s.once--;
      s.draw(0);
    }
  }
}
export function start(make) {
  try {
    // Ask first, so browsers without WebGL do not fill the console with errors.
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('No WebGL 2');
    init();
  } catch {
    document.documentElement.classList.add('no-gl');
    return false;
  }
  make();
  requestAnimationFrame(tick);
  addEventListener('themechange', () => stages.forEach((s) => s.rebuild()));
  document.documentElement.classList.add('gl-ready');
  return true;
}
export const allStages = stages;
