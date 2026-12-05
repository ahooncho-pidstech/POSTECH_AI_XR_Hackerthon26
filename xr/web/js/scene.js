// 3D 장면: 결정 그리기, 모아레, 카메라·조작, WebXR 세션(컨트롤러 잡기·스틱·누르고 말하기).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { S, cur, kindOf, hasPlanes, hasSymmetry, on, emit } from './state.js';

const AXC = { 2: 0x38d39f, 3: 0xffd23f, 4: 0xff4d6d, 6: 0xb388ff };
export const ACCENT = 0xe5246d;
export const HOME = new THREE.Vector3(0, 1.35, -0.7);

export let renderer, scene, camera, controls, root, model, session = null;
const hooks = { frame: [], xrstart: [], xrend: [] };
export const onFrame = f => hooks.frame.push(f);
export const onXR = (kind, f) => hooks[kind].push(f);
let host, pulses = [], moireTop = null;

export function init(el) {
  host = el;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.xr.enabled = true;
  renderer.localClippingEnabled = true;          // uikit 패널 스크롤 영역
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.01, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3140, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(1, 3, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.6); rim.position.set(-2, 1, -2); scene.add(rim);
  root = new THREE.Group(); root.position.copy(HOME); scene.add(root);   // 잡고 돌리는 것
  model = new THREE.Group(); root.add(model);                              // Å 단위, 크기 맞춤
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 0.18; controls.maxDistance = 3;
  resetView();
  new ResizeObserver(resize).observe(el); resize();
  setupControllers();
  const clock = new THREE.Timer();
  renderer.setAnimationLoop((t, frame) => {
    clock.update(t); const dt = Math.min(clock.getDelta(), 0.1);
    if (S.spin && !ctrls.some(c => c.userData.grab)) root.rotateY(dt * 0.3);
    if (pulses.length) { const o = 0.32 + 0.2 * Math.sin(clock.getElapsed() * 4); for (const m of pulses) m.opacity = o; }
    if (session) xrInput(dt); else controls.update();
    for (const f of hooks.frame) f(dt, frame);
    renderer.render(scene, camera);
  });
  on(kind => { if (kind === 'struct' || kind === 'view' || kind === 'mode') build(); if (kind === 'twist' || kind === 'twist-live') setTwistVisual(); });
}

let shift = 0;
function resize() {
  const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
  if (renderer.xr.isPresenting) return;
  renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  camera.aspect = w / h;
  // 아래에 XRD 판이 떠 있으면 화면 중심을 위로 옮겨 결정이 판에 가리지 않게
  // shift = 아래 판 높이의 절반: 중심을 그만큼 올리고, 남은 영역에 맞게 조금 줄인다
  if (shift) camera.setViewOffset(w, h, 0, shift, w, h); else camera.clearViewOffset();
  camera.zoom = shift ? Math.max(0.55, (h - shift * 1.7) / h) : 1;
  camera.updateProjectionMatrix();
}
export function setViewShift(px) { if (Math.abs(px - shift) < 1) return; shift = px; resize(); }
export function resetView() {
  const w = host?.clientWidth || innerWidth, h = host?.clientHeight || innerHeight;
  const D = (w / h < 0.9 ? 1.35 : 1.12) * (kindOf(cur() || {}) === 'moire' ? 1.1 : 1);
  camera.position.copy(HOME).add(new THREE.Vector3(0.28, 0.3, 1).normalize().multiplyScalar(D));
  controls.target.copy(HOME); controls.update();
  if (kindOf(cur() || {}) !== 'moire') root.rotation.set(0, 0.5, 0);
  root.scale.setScalar(1);
}

// ---------- 그리기 ----------
const disposeAll = g => { g.traverse(o => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); g.clear(); };
const v3 = a => new THREE.Vector3(...a);
const f2c = (L, f) => L[0].clone().multiplyScalar(f[0]).add(L[1].clone().multiplyScalar(f[1])).add(L[2].clone().multiplyScalar(f[2]));
function textSprite(t, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.font = '700 42px Pretendard Variable, Pretendard, system-ui, sans-serif'; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 10; return s;
}
const axisLabel = (d, dir, n) => {
  const r = (d.rotoinv || []).find(x => Math.abs(Math.abs(v3(x.dir).normalize().dot(v3(dir).normalize())) - 1) < 1e-3);
  return r && (r.n > n || r.n === 3) ? '-' + r.n : String(n);
};

function buildMoire(d) {
  const m = d.extra.moire, a = m.a, R = m.radius, s3 = Math.sqrt(3) / 2, pts = {}, N = Math.ceil(R / a * 1.2) + 2;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (const [el, f1, f2, z] of m.basis) {
    const x = (i + f1) * a + (j + f2) * a / 2, y = (j + f2) * a * s3; if (x * x + y * y > R * R) continue; (pts[el] ??= []).push([x, y, z]);
  }
  const geo = new THREE.IcosahedronGeometry(1, 1), LAYER = [0x4fc3f7, 0xffb74d], els = Object.keys(pts);
  const sc = 0.62 / (2 * R); model.scale.setScalar(sc); model.position.set(0, 0, 0); model.quaternion.identity();
  for (let layer = 0; layer < 2; layer++) {
    const g = new THREE.Group(); g.position.z = (layer - 0.5) * m.interlayer;
    els.forEach((el, ei) => {
      const list = pts[el], r = Math.min(d.radii?.[el] ?? .6, .7) * .9, col = new THREE.Color(LAYER[layer]);
      if (ei > 0) col.offsetHSL(0, 0, -.2);
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: .5 }), list.length), mt = new THREE.Matrix4();
      list.forEach((p, i) => { mt.makeScale(r, r, r).setPosition(p[0], p[1], p[2]); mesh.setMatrixAt(i, mt); }); g.add(mesh);
    });
    if (layer === 1) { g.rotation.z = THREE.MathUtils.degToRad(S.twist); moireTop = g; }
    model.add(g);
  }
  root.rotation.set(-0.35, 0, 0);
}
function setTwistVisual() { if (moireTop) moireTop.rotation.z = THREE.MathUtils.degToRad(S.twist); }

export function build() {
  disposeAll(model); moireTop = null; pulses = [];
  const d = cur(); if (!d) return;
  const k = kindOf(d);
  if (k === 'moire') return buildMoire(d);
  const L = d.lattice.map(v3), n = S.sup ? 2 : 1, eps = 1e-3, atoms = [], seen = new Set();
  const periodic = k === 'bulk' || k === 'upload' || k === 'supercell';
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) d.frac.forEach((f, j) => {
    // 주기 구조는 셀 경계(0 또는 1)에 걸친 원자를 반대편에도 그린다
    const reps = periodic ? 2 : 1;
    for (let sx = 0; sx < reps; sx++) for (let sy = 0; sy < reps; sy++) for (let sz = 0; sz < reps; sz++) {
      const g = [f[0] + a + sx, f[1] + b + sy, f[2] + c + sz];
      if (g.some(v => v > n + eps)) continue;
      const key = g.map(v => v.toFixed(3)).join(',') + d.species[j]; if (seen.has(key)) continue; seen.add(key);
      atoms.push({ el: d.species[j], p: f2c(L, g), j });
    }
  });
  let centre = f2c(L, [n / 2, n / 2, n / 2]), span = Math.max(...L.map(v => v.length())) * n;
  if (k === 'slab') {   // 슬랩: 진공을 빼고 원자들이 있는 범위로 크기·중심을 잡는다
    const bb = new THREE.Box3().setFromPoints(atoms.map(a => a.p)); centre = bb.getCenter(new THREE.Vector3());
    span = Math.max(bb.getSize(new THREE.Vector3()).length() * 0.8, 4);
  }
  // 방향: 결정은 c축을 위로(VESTA와 같은 보기), 슬랩은 표면 법선(a×b)을 위로
  const up = k === 'slab' ? L[0].clone().cross(L[1]).normalize() : new THREE.Vector3(0, 0, 1);
  model.quaternion.setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
  const sc = (k === 'slab' ? 0.42 : 0.34) / span; model.scale.setScalar(sc);
  model.position.copy(centre).applyQuaternion(model.quaternion).multiplyScalar(-sc);
  const sg = new THREE.SphereGeometry(1, 32, 20);
  for (const el of new Set(atoms.map(a => a.el))) {
    const list = atoms.filter(a => a.el === el), r = d.radii?.[el] ?? .6;
    const mesh = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: new THREE.Color(d.colors?.[el] ?? '#cccccc'), roughness: .32, metalness: .08 }), list.length);
    const m = new THREE.Matrix4(); list.forEach((a, i) => { m.makeScale(r, r, r).setPosition(a.p); mesh.setMatrixAt(i, m); });
    model.add(mesh);
  }
  // 결함·흡착 강조: highlight 원자에 노란 껍질(깜빡임), 공공 자리에 빨간 와이어 구
  const hl = new Set(d.highlight || []);
  if (hl.size) {
    // 다른 원자에 가려도 보이도록 깊이 검사 없이 그린다 (엑스레이처럼 비치는 노란 후광)
    const hg = new THREE.SphereGeometry(1, 24, 16), hm = new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: .4, depthWrite: false, depthTest: false });
    pulses.push(hm);
    atoms.filter(a => hl.has(a.j)).forEach(a => { const s = new THREE.Mesh(hg, hm); s.renderOrder = 5; s.scale.setScalar((d.radii?.[a.el] ?? .6) * 1.8); s.position.copy(a.p); model.add(s); });
  }
  for (const v of d.extra?.vacancies || []) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(d.radii?.[v.element] ?? .6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff6b6b, wireframe: true, transparent: true, opacity: .85 }));
    s.position.copy(f2c(L, v.frac)); model.add(s);
  }
  if (S.bonds) {
    const bl = [];
    for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
      const cut = d.bonds[[atoms[i].el, atoms[j].el].sort().join('-')]; if (!cut) continue;
      if (atoms[i].p.distanceTo(atoms[j].p) < cut) bl.push([atoms[i].p, atoms[j].p]);
    }
    if (bl.length) {
      const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .1, 1, 10), new THREE.MeshStandardMaterial({ color: 0xb8c2d6, roughness: .5 }), bl.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      bl.forEach(([p, r], i) => { const v = r.clone().sub(p); q.setFromUnitVectors(up, v.clone().normalize()); m.compose(p.clone().add(r).multiplyScalar(.5), q, new THREE.Vector3(1, v.length(), 1)); mesh.setMatrixAt(i, m); });
      model.add(mesh);
    }
  }
  if (S.cell && k !== 'slab') {
    const pts = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
      const C = (x, y, z) => f2c(L, [a + x, b + y, c + z]);
      [[0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1], [1, 1, 0, 0, 1, 0], [1, 1, 0, 1, 0, 0], [1, 1, 0, 1, 1, 1], [1, 0, 1, 0, 0, 1], [1, 0, 1, 1, 1, 1], [1, 0, 1, 1, 0, 0], [0, 1, 1, 1, 1, 1], [0, 1, 1, 0, 0, 1], [0, 1, 1, 0, 1, 0]]
        .forEach(e => pts.push(C(e[0], e[1], e[2]), C(e[3], e[4], e[5])));
    }
    model.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 })));
    ['a', 'b', 'c'].forEach((t, i) => { const s = textSprite(t, '#aeb7c8'); s.position.copy(L[i].clone().multiplyScalar(1.1)); s.scale.setScalar(span * .07); model.add(s); });
  }
  if (S.axes && hasSymmetry(d)) {
    const len = span * 1.55;
    d.axes.forEach(ax => {
      const dir = v3(ax.dir).normalize(), lab = axisLabel(d, ax.dir, ax.n), g = new THREE.Group(), col = AXC[ax.n] ?? 0xffffff;
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(span * .006, span * .006, len, 8), new THREE.MeshBasicMaterial({ color: col })));
      const mk = new THREE.CylinderGeometry(span * .035, span * .035, span * .012, ax.n === 2 ? 24 : ax.n);
      [1, -1].forEach(sg => { const t = new THREE.Mesh(mk, new THREE.MeshBasicMaterial({ color: col })); if (ax.n === 2) t.scale.set(1, 1, .45); t.position.y = sg * len / 2; g.add(t); });
      const s = textSprite(lab, '#' + col.toString(16).padStart(6, '0')); s.position.y = len / 2 + span * .07; s.scale.setScalar(span * .09); g.add(s);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.position.copy(centre); model.add(g);
    });
    if (d.inversion) { const s = new THREE.Mesh(new THREE.SphereGeometry(span * .025, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.copy(centre); model.add(s); }
  }
  if (S.mirrors && hasSymmetry(d)) d.mirrors.forEach(nv => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.25, span * 1.25), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }));
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3(nv).normalize()); p.position.copy(centre); model.add(p);
  });
  if (S.plane && hasPlanes(d) && S.hkl.some(x => x)) drawPlanes(L, n);
}

function drawPlanes(L, n) {
  const hk = S.hkl, corners = [];
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) corners.push([x * n, y * n, z * n]);
  const val = f => hk[0] * f[0] + hk[1] * f[1] + hk[2] * f[2], vs = corners.map(val), lo = Math.min(...vs), hi = Math.max(...vs);
  const edges = []; corners.forEach((p, i) => corners.forEach((q, j) => { if (j > i && [0, 1, 2].filter(t => p[t] !== q[t]).length === 1) edges.push([p, q]); }));
  const fill = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false });
  const line = new THREE.LineBasicMaterial({ color: 0xff7aa8 });
  for (let m = Math.ceil(lo); m <= Math.floor(hi); m++) {
    const P = []; edges.forEach(([p, q]) => { const a = val(p) - m, b = val(q) - m; if (a === 0) P.push(p); if (a * b < 0) { const t = a / (a - b); P.push(p.map((v, i) => v + (q[i] - v) * t)); } });
    const uniq = []; P.forEach(p => { if (!uniq.some(u => u.every((v, i) => Math.abs(v - p[i]) < 1e-6))) uniq.push(p); }); if (uniq.length < 3) continue;
    const C = uniq.map(f => f2c(L, f)), cen = C.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(C.length);
    const nrm = new THREE.Vector3().subVectors(C[1], C[0]).cross(new THREE.Vector3().subVectors(C[2], C[0])).normalize();
    const u = new THREE.Vector3().subVectors(C[0], cen).normalize(), w = nrm.clone().cross(u);
    C.sort((A, B) => Math.atan2(A.clone().sub(cen).dot(w), A.clone().sub(cen).dot(u)) - Math.atan2(B.clone().sub(cen).dot(w), B.clone().sub(cen).dot(u)));
    const pos = []; for (let i = 1; i < C.length - 1; i++) pos.push(...C[0].toArray(), ...C[i].toArray(), ...C[i + 1].toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    model.add(new THREE.Mesh(g, fill)); model.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(C), line));
  }
}

// ---------- WebXR ----------
export const ctrls = [];
let pttWas = false, onPTT = () => { };
export const setPTT = f => { onPTT = f; };
export function haptic(v, ms) { for (const c of ctrls) c.userData.gp?.hapticActuators?.[0]?.pulse?.(v, ms); }

export async function xrSupport() {
  if (!navigator.xr) return { vr: false, ar: false };
  const [vr, ar] = await Promise.all(['immersive-vr', 'immersive-ar'].map(m => navigator.xr.isSessionSupported(m).catch(() => false)));
  return { vr, ar };
}
export async function startXR(mode) {
  if (session) { session.end(); return; }
  session = await navigator.xr.requestSession(mode, { optionalFeatures: ['local-floor', 'hand-tracking'] });
  renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(session);
  scene.background = mode === 'immersive-ar' ? null : new THREE.Color(0x0d0f13);
  floor.visible = mode !== 'immersive-ar';
  root.position.copy(HOME); root.scale.setScalar(1);
  hooks.xrstart.forEach(f => f(mode));
  session.addEventListener('end', () => {
    session = null; scene.background = null; floor.visible = false; scene.attach(root); root.position.copy(HOME);
    hooks.xrend.forEach(f => f()); resize();
  });
}
let floor;
function setupControllers() {
  // VR 바닥: 은은한 원형 격자 (방향 감각용)
  floor = new THREE.PolarGridHelper(1.2, 8, 6, 48, 0x2a3242, 0x1c222d); floor.visible = false; scene.add(floor);
  const cmf = new XRControllerModelFactory();
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i); scene.add(c); ctrls.push(c);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 }));
    line.scale.z = 2; c.add(line); c.userData.line = line;
    c.addEventListener('connected', e => { c.userData.gp = e.data.gamepad; c.userData.hand = e.data.handedness; });
    c.addEventListener('disconnected', () => { c.userData.gp = null; });
    c.addEventListener('squeezestart', () => { c.attach(root); c.userData.grab = true; });
    c.addEventListener('squeezeend', () => { if (c.userData.grab) { scene.attach(root); c.userData.grab = false; } });
    const g = renderer.xr.getControllerGrip(i); g.add(cmf.createControllerModel(g)); scene.add(g);
  }
}
function xrInput(dt) {
  let ptt = false;
  for (const c of ctrls) {
    const gp = c.userData.gp; if (!gp) continue;
    if (gp.buttons[4]?.pressed) ptt = true;                      // A(오른손) / X(왼손)
    if (gp.axes.length < 4) continue;
    const x = gp.axes[2], y = gp.axes[3];
    if (Math.abs(x) > .2) { if (moireTop) { S.twist = Math.round(Math.max(0, Math.min(30, S.twist + x * dt * 4)) * 100) / 100; setTwistVisual(); twistLive(); } else root.rotateY(x * dt * 2); }
    if (Math.abs(y) > .2) root.scale.setScalar(Math.max(.3, Math.min(4, root.scale.x * (1 - y * dt))));
  }
  if (ptt !== pttWas) onPTT(ptt); pttWas = ptt;
}
let twistT = 0;
function twistLive() { const t = performance.now(); if (t - twistT > 200) { twistT = t; emit('twist-live'); } }
