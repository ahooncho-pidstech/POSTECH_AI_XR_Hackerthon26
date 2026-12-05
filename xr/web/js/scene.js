// 3D 장면: 결정 그리기, 모아레, 카메라·조작, WebXR 세션(컨트롤러 잡기·스틱·누르고 말하기).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { S, cur, kindOf, hasPlanes, hasSymmetry, on, emit, ANION } from './state.js';

const AXC = { 2: 0x2f9e44, 3: 0xe8a200, 4: 0xd6336c, 6: 0x7048e8 };
export const ACCENT = 0xd6336c;
const ABC = ['#e03131', '#2f9e44', '#1c7ed6'];   // a·b·c 축 색 (VESTA와 같은 빨강·초록·파랑)
export const HOME = new THREE.Vector3(0, 1.42, -0.78);   // 눈높이보다 조금 아래, 아래 패널과 겹치지 않게

export let renderer, scene, camera, controls, root, model, session = null;
const hooks = { frame: [], xrstart: [], xrend: [] };
export const onFrame = f => hooks.frame.push(f);
export const onXR = (kind, f) => hooks[kind].push(f);
let host, pulses = [], moireTop = null, pickables = [], lastLattice = null, picks = [], pickId = '', pickGroup = null;

export function init(el) {
  host = el;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.xr.enabled = true;
  renderer.localClippingEnabled = true;          // uikit 패널 스크롤 영역
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.01, 50);
  // 조명: 위에서 오는 부드러운 빛 + 주광 하나 + 약한 보조광 (원자 색이 VESTA 색 그대로 읽히도록 색조 없는 흰 빛)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8d939c, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(1.5, 4, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.45); fill.position.set(-3, 1, 1); scene.add(fill);
  setupTriad(); setupPick(el);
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
    if (!session) drawTriad();
  });
  on(kind => { if (kind === 'struct' || kind === 'view' || kind === 'mode') build(); if (kind === 'twist' || kind === 'twist-live' || kind === 'view') pickMarks(); if (kind === 'twist' || kind === 'twist-live') setTwistVisual(); });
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
  const geo = new THREE.IcosahedronGeometry(1, 1), LAYER = [0x1c7ed6, 0xe8590c], els = Object.keys(pts);
  const sc = 0.62 / (2 * R); model.scale.setScalar(sc); model.position.set(0, 0, 0); model.quaternion.identity();
  for (let layer = 0; layer < 2; layer++) {
    const g = new THREE.Group(); g.position.z = (layer - 0.5) * m.interlayer;
    els.forEach((el, ei) => {
      const list = pts[el], r = .42, col = new THREE.Color(LAYER[layer]);
      if (ei > 0) col.offsetHSL(0, 0, -.12);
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
  // 분자: 셀 없이 데카르트 좌표(질량중심 = 원점)와 결합 목록 [i, j, 결합차수]
  const mol = k === 'molecule';
  const L = mol ? null : d.lattice.map(v3), n = !mol && S.sup ? 2 : 1, eps = 1e-3, atoms = [], seen = new Set();
  const periodic = k === 'bulk' || k === 'upload' || k === 'supercell';
  if (mol) d.xyz.forEach((x, j) => atoms.push({ el: d.species[j], p: v3(x), j, f: x, cart: true }));
  else for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) d.frac.forEach((f, j) => {
    // 주기 구조는 셀 경계(0 또는 1)에 걸친 원자를 반대편에도 그린다
    const reps = periodic ? 2 : 1;
    for (let sx = 0; sx < reps; sx++) for (let sy = 0; sy < reps; sy++) for (let sz = 0; sz < reps; sz++) {
      const g = [f[0] + a + sx, f[1] + b + sy, f[2] + c + sz];
      if (g.some(v => v > n + eps)) continue;
      const key = g.map(v => v.toFixed(3)).join(',') + d.species[j]; if (seen.has(key)) continue; seen.add(key);
      atoms.push({ el: d.species[j], p: f2c(L, g), j, f: g });
    }
  });
  let centre, span;
  if (mol) {          // 대칭 요소가 질량중심을 지나므로 중심은 원점, 크기는 원자 범위 + 원자 반지름
    centre = new THREE.Vector3();
    span = Math.max(4, 2 * Math.max(...atoms.map(a => a.p.length())) + 1.6);
  } else { centre = f2c(L, [n / 2, n / 2, n / 2]); span = Math.max(...L.map(v => v.length())) * n; }
  if (k === 'slab') {   // 슬랩: 진공을 빼고 원자들이 있는 범위로 크기·중심을 잡는다
    const bb = new THREE.Box3().setFromPoints(atoms.map(a => a.p)); centre = bb.getCenter(new THREE.Vector3());
    span = Math.max(bb.getSize(new THREE.Vector3()).length() * 0.8, 4);
  }
  // 방향: 결정은 c축을 위로(VESTA와 같은 보기), 슬랩은 표면 법선(a×b)을 위로
  if (mol) model.quaternion.setFromEuler(new THREE.Euler(-0.32, 0.28, 0));   // 분자는 주축 정렬(평면 분자는 xy면)된 채 살짝 기울여 입체감
  else {
    const up = k === 'slab' ? L[0].clone().cross(L[1]).normalize() : new THREE.Vector3(0, 0, 1);
    model.quaternion.setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
  }
  // 분자는 셀 테두리가 없으니 원자들이 차지하는 공 지름(+원자 반지름)을 결정 셀과 비슷한 크기(약 0.55)로
  const sc = mol ? 0.55 / Math.max(2.5, span - 0.4) : (k === 'slab' ? 0.42 : 0.34) / span; model.scale.setScalar(sc);
  model.position.copy(centre).applyQuaternion(model.quaternion).multiplyScalar(-sc);
  // 원자: 무광 재질 + 얇은 검은 윤곽선(뒷면을 조금 키워 그림, 논문 그림·VESTA 같은 인상, Quest에서도 가벼움)
  const sg = new THREE.SphereGeometry(1, 32, 20), olm = new THREE.MeshBasicMaterial({ color: 0x15181d, side: THREE.BackSide });
  const OL = 1 + 0.045 * Math.max(1, span / 6) ** 0.3;
  pickables = []; lastLattice = L;
  for (const el of new Set(atoms.map(a => a.el))) {
    const list = atoms.filter(a => a.el === el), r = (d.radii?.[el] ?? .6) * (S.bonds ? .82 : 1);
    const mesh = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: new THREE.Color(d.colors?.[el] ?? '#cccccc'), roughness: .55, metalness: 0 }), list.length);
    const ol = new THREE.InstancedMesh(sg, olm, list.length);
    const m = new THREE.Matrix4(); list.forEach((a, i) => { m.makeScale(r, r, r).setPosition(a.p); mesh.setMatrixAt(i, m); m.makeScale(r * OL, r * OL, r * OL).setPosition(a.p); ol.setMatrixAt(i, m); });
    mesh.userData.atoms = list; mesh.userData.r = r; pickables.push(mesh);
    model.add(mesh, ol);
  }
  // 결함·흡착 강조: highlight 원자에 노란 껍질(깜빡임), 공공 자리에 빨간 와이어 구
  const hl = new Set(d.highlight || []);
  if (hl.size) {
    // 다른 원자에 가려도 보이도록 깊이 검사 없이 그린다 (엑스레이처럼 비치는 노란 후광)
    const hg = new THREE.SphereGeometry(1, 24, 16), hm = new THREE.MeshBasicMaterial({ color: 0xf59f00, transparent: true, opacity: .4, depthWrite: false, depthTest: false });
    pulses.push(hm);
    atoms.filter(a => hl.has(a.j)).forEach(a => { const s = new THREE.Mesh(hg, hm); s.renderOrder = 5; s.scale.setScalar((d.radii?.[a.el] ?? .6) * 1.8); s.position.copy(a.p); model.add(s); });
  }
  for (const v of d.extra?.vacancies || []) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(d.radii?.[v.element] ?? .6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xe03131, wireframe: true, transparent: true, opacity: .85 }));
    if (L) { s.position.copy(f2c(L, v.frac)); model.add(s); }
  }
  // 배위 다면체 (셀 안에 드는 것만, 고르는 규칙은 coordPolyhedra)
  const poly = mol ? null : coordPolyhedra(d, L, atoms, periodic, n);
  d._poly = !!poly && poly.centers.size > 0;
  if (S.poly && d._poly) drawPolyhedra(d, poly, poly.clip ? cellPlanes(L, n) : null);
  if (S.bonds) {
    const bl = [];
    if (mol) bl.push(...molBonds(d, atoms));
    else for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
      const cut = d.bonds[[atoms[i].el, atoms[j].el].sort().join('-')]; if (!cut) continue;
      // 다면체를 그렸으면 양이온–음이온 결합은 다면체 안에 있으므로 뺀다 (VESTA 다면체 보기와 같음)
      if (S.poly && d._poly && ANION.has(atoms[i].el) !== ANION.has(atoms[j].el)) continue;
      if (atoms[i].p.distanceTo(atoms[j].p) < cut) bl.push([atoms[i], atoms[j]]);
    }
    // 결합은 가운데서 나눠 양쪽 원자 색으로 칠한다 (VESTA 기본과 같음)
    // 이중·삼중 결합(분자)은 결합 평면 안에서 나란한 가는 막대 2·3개 (off = 옆으로 민 거리, w = 굵기 배율)
    const halves = {};
    for (const [a, b, off, w = 1] of bl) {
      const pa = off ? a.p.clone().add(off) : a.p, pb = off ? b.p.clone().add(off) : b.p, mid = pa.clone().add(pb).multiplyScalar(.5);
      (halves[a.el] ??= []).push([pa, mid, w]); (halves[b.el] ??= []).push([mid, pb, w]);
    }
    const cg = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), R0 = 0.11;
    for (const [el, segs] of Object.entries(halves)) {
      const mesh = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: new THREE.Color(d.colors?.[el] ?? '#cccccc'), roughness: .55 }), segs.length);
      const ol = new THREE.InstancedMesh(cg, olm, segs.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      segs.forEach(([p, r, w], i) => { const v = r.clone().sub(p), c = p.clone().add(r).multiplyScalar(.5), R1 = R0 * w; q.setFromUnitVectors(up, v.clone().normalize());
        m.compose(c, q, new THREE.Vector3(R1, v.length(), R1)); mesh.setMatrixAt(i, m); m.compose(c, q, new THREE.Vector3(R1 * 1.45, v.length(), R1 * 1.45)); ol.setMatrixAt(i, m); });
      model.add(mesh, ol);
    }
  }
  if (S.cell && k !== 'slab' && !mol) {
    const pts = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
      const C = (x, y, z) => f2c(L, [a + x, b + y, c + z]);
      [[0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1], [1, 1, 0, 0, 1, 0], [1, 1, 0, 1, 0, 0], [1, 1, 0, 1, 1, 1], [1, 0, 1, 0, 0, 1], [1, 0, 1, 1, 1, 1], [1, 0, 1, 1, 0, 0], [0, 1, 1, 1, 1, 1], [0, 1, 1, 0, 0, 1], [0, 1, 1, 0, 1, 0]]
        .forEach(e => pts.push(C(e[0], e[1], e[2]), C(e[3], e[4], e[5])));
    }
    model.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: session && !isAR ? 0xc9ced6 : 0x30353d })));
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
    if (d.inversion) { const s = new THREE.Mesh(new THREE.SphereGeometry(span * .025, 16, 12), new THREE.MeshBasicMaterial({ color: 0x15181d })); s.position.copy(centre); model.add(s); }
  }
  if (S.mirrors && hasSymmetry(d)) d.mirrors.forEach(nv => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.25, span * 1.25), new THREE.MeshBasicMaterial({ color: 0x339af0, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }));
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3(nv).normalize()); p.position.copy(centre); model.add(p);
  });
  if (S.plane && hasPlanes(d) && S.hkl.some(x => x)) drawPlanes(L, n);
  // 구조가 바뀌면(편집으로 원자 수·순서가 바뀐 경우 포함) 고른 원자를 비운다
  const id = [d.mp, S.sup, d.species.length, d.extra?.edit?.ops?.length || 0].join('|'); if (id !== pickId) { picks = []; pickId = id; emit('pick'); }
  pickMarks();
}

function drawPlanes(L, n) {
  const hk = S.hkl, corners = [];
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) corners.push([x * n, y * n, z * n]);
  const val = f => hk[0] * f[0] + hk[1] * f[1] + hk[2] * f[2], vs = corners.map(val), lo = Math.min(...vs), hi = Math.max(...vs);
  const edges = []; corners.forEach((p, i) => corners.forEach((q, j) => { if (j > i && [0, 1, 2].filter(t => p[t] !== q[t]).length === 1) edges.push([p, q]); }));
  const fill = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false });
  const line = new THREE.LineBasicMaterial({ color: 0xa61e4d });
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
  isAR = mode === 'immersive-ar';
  scene.background = isAR ? null : new THREE.Color(0x0d0f13); build();
  floor.visible = mode !== 'immersive-ar';
  root.position.copy(HOME); root.scale.setScalar(1);
  hooks.xrstart.forEach(f => f(mode));
  session.addEventListener('end', () => {
    session = null; scene.background = null; floor.visible = false; scene.attach(root); root.position.copy(HOME);
    hooks.xrend.forEach(f => f()); resize(); build();
  });
}
let floor, isAR = false;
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
    // 트리거: 광선이 패널 위가 아니면 결정의 원자를 고른다 (VR은 하나만, 다시 누르면 해제)
    c.addEventListener('selectend', () => { if (!c.userData.uiHit && session) xrPick(c); });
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

// ---------- 원자 고르기: 1개 좌표 · 2개 거리 · 3개 각도 (웹. 상태줄에 표시) ----------
const xrRay = new THREE.Raycaster();
export function atomUnderRay(c) {
  xrRay.setFromXRController(c);
  const hit = xrRay.intersectObjects(pickables, false)[0];
  return hit ? { hit, a: hit.object.userData.atoms[hit.instanceId], r: hit.object.userData.r } : null;
}
function xrPick(c) {
  const h = atomUnderRay(c); if (!h) return;
  picks = picks.length === 1 && picks[0].p.equals(h.a.p) ? [] : [{ ...h.a, r: h.r }];
  S.spin = false; haptic(.4, 25); pickMarks(); emit('pick');
}
export const picked = () => picks;
export function unpick() { picks = []; pickMarks(); emit('pick'); }
// 시험·디버그용: j번 원자 하나를 고른다 (tests/xr, window.__scene.pickAtom)
export function pickAtom(j) { for (const m of pickables) { const a = m.userData.atoms.find(a => a.j === j); if (a) { picks = [{ ...a, r: m.userData.r }]; pickMarks(); emit('pick'); return true; } } return false; }
function setupPick(el) {
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let down = null;
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => {
    // 3D 위에 뜬 창(편집 창 등)을 누른 것은 원자 고르기가 아니다
    if (!down || e.target !== renderer.domElement || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || session) return;
    const r = renderer.domElement.getBoundingClientRect();
    nd.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(nd, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) { if (picks.length) unpick(); return; }
    const a = hit.object.userData.atoms[hit.instanceId];
    const k = picks.findIndex(p => p.p.equals(a.p));
    if (k >= 0) picks.splice(k, 1); else { if (picks.length >= 3) picks = []; picks.push({ ...a, r: hit.object.userData.r }); }
    S.spin = false; pickMarks(); emit('pick'); emit('view');
  });
}
function pickMarks() {
  if (pickGroup) { disposeAll(pickGroup); model.remove(pickGroup); }
  pickGroup = new THREE.Group(); model.add(pickGroup);
  if (!picks.length) return;
  const mm = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: .45, depthTest: false, depthWrite: false });
  for (const p of picks) { const m = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.35, 24, 16), mm); m.position.copy(p.p); m.renderOrder = 6; pickGroup.add(m); }
  if (picks.length > 1) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(picks.map(p => p.p)), new THREE.LineDashedMaterial({ color: ACCENT, dashSize: .25, gapSize: .15, depthTest: false }));
    l.computeLineDistances(); l.renderOrder = 7; pickGroup.add(l);
  }
}

// ---------- 왼쪽 아래 축 표시 (a·b·c 방향, 웹 화면에서만) ----------
let triScene, triCam, triAxes = [];
function setupTriad() {
  triScene = new THREE.Scene(); triCam = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 10); triCam.position.z = 5;
  ['a', 'b', 'c'].forEach((t, i) => {
    const col = new THREE.Color(ABC[i]), g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .8, 8), new THREE.MeshBasicMaterial({ color: col })); shaft.position.y = .4;
    const head = new THREE.Mesh(new THREE.ConeGeometry(.1, .25, 12), new THREE.MeshBasicMaterial({ color: col })); head.position.y = .9;
    const s = textSprite(t, ABC[i]); s.position.y = 1.22; s.scale.set(.9, .45, 1);
    g.add(shaft, head, s); triScene.add(g); triAxes.push(g);
  });
}
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function drawTriad() {
  const d = cur(); if (!d || !lastLattice || kindOf(d) === 'moire') return;
  // 결정 방향(root·model 회전) → 카메라 시점 기준으로 돌린 a·b·c
  const rq = root.getWorldQuaternion(new THREE.Quaternion()).multiply(model.quaternion);
  const vq = camera.quaternion.clone().invert().multiply(rq);
  lastLattice.forEach((v, i) => { const dir = v.clone().normalize().applyQuaternion(vq); triAxes[i].quaternion.setFromUnitVectors(_up, dir); });
  const S0 = 76, pr = renderer.getPixelRatio();
  renderer.autoClear = false; renderer.clearDepth();
  renderer.setScissorTest(true); renderer.setScissor(6, 6, S0, S0); renderer.setViewport(6, 6, S0, S0);
  renderer.render(triScene, triCam);
  renderer.setScissorTest(false); const sz = renderer.getSize(new THREE.Vector2()); renderer.setViewport(0, 0, sz.x, sz.y); renderer.autoClear = true;
}

// 분자 결합: [원자a, 원자b, 옆으로 민 벡터, 굵기 배율]. 다중 결합은 이웃 원자로 결합 평면을 정해 그 안에서 나란히
function molBonds(d, atoms) {
  const out = [], nb = atoms.map(() => []);
  for (const [i, j] of d.bonds || []) { nb[i].push(j); nb[j].push(i); }
  for (const [i, j, o = 1] of d.bonds || []) {
    const a = atoms[i], b = atoms[j]; if (!a || !b) continue;
    if (o < 2) { out.push([a, b]); continue; }
    const ab = b.p.clone().sub(a.p), k = [...nb[i].filter(x => x !== j), ...nb[j].filter(x => x !== i)][0];
    let side = k != null ? atoms[k].p.clone().sub(a.p) : new THREE.Vector3(0, 0, 1);
    let off = ab.clone().cross(side).cross(ab);
    if (off.lengthSq() < 1e-6) off = ab.clone().cross(Math.abs(ab.z) < .9 * ab.length() ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0));
    off.normalize();
    const g = 0.11 * (o === 2 ? 1.25 : 1.6), w = o === 2 ? .62 : .5;
    if (o === 2) out.push([a, b, off.clone().multiplyScalar(g), w], [a, b, off.clone().multiplyScalar(-g), w]);
    else out.push([a, b, null, w], [a, b, off.clone().multiplyScalar(g), w], [a, b, off.clone().multiplyScalar(-g), w]);
  }
  return out;
}

// ---------- 배위 다면체 ----------
// 다면체 = 중심 원자 + 결합 거리 안의 반대 이온(양이온 중심이면 음이온) 4~8개. 셀 밖으로 삐져나오지 않게 고른다:
//  1) 꼭짓점이 모두 셀 안인 양이온 다면체 (SrTiO₃ TiO₆)  2) 없으면 꼭짓점이 모두 셀 안인 음이온 중심 다면체 (CaF₂ FCa₄, ZnS SZn₄)
//  3) 그래도 없으면 (원점이 옮겨진 루타일 등) 양이온 다면체를 셀 면에서 잘라 셀 안 부분만 (중심이 셀 안쪽인 것 먼저)
function coordPolyhedra(d, L, atoms, periodic, n = 1) {
  const out = { list: [], centers: new Set(), clip: false };
  if (!d.species.some(e => ANION.has(e)) || !d.species.some(e => !ANION.has(e)) || !d.bonds) return out;
  const R = periodic ? [-1, 0, 1] : [0], tol = 0.02;
  const inCell = g => g.every(v => v > -tol && v < n + tol);
  const cand = [], seen = new Set();
  for (const a of atoms) {
    const an = ANION.has(a.el), nb = [];
    d.frac.forEach((f, j) => {
      const el = d.species[j]; if (ANION.has(el) === an) return;
      const cut = d.bonds[[a.el, el].sort().join('-')]; if (!cut) return;
      for (const x of R) for (const y of R) for (const z of R) {
        // a.f에 가장 가까운 이미지 ±1
        const g = f.map((v, i) => v + Math.round(a.f[i] - v) + [x, y, z][i]);
        const p = f2c(L, g), r = p.distanceTo(a.p);
        if (r < cut && r > 0.3 && !nb.some(q => q.distanceTo(p) < 1e-3)) { p.g = g; nb.push(p); }
      }
    });
    if (nb.length < 4 || nb.length > 8) continue;
    const key = a.el + a.p.toArray().map(v => v.toFixed(3)).join(); if (seen.has(key)) continue; seen.add(key);
    cand.push({ el: a.el, c: a.p, v: nb, an, inside: !periodic || nb.every(p => inCell(p.g)), core: a.f.every(v => v > tol && v < n - tol) });
  }
  let pick = cand.filter(c => !c.an && c.inside);
  if (!pick.length) pick = cand.filter(c => c.an && c.inside);
  if (!pick.length) { pick = cand.filter(c => !c.an && c.core); if (!pick.length) pick = cand.filter(c => !c.an); out.clip = periodic; }
  out.list = pick; pick.forEach(c => out.centers.add(c.el));
  return out;
}
// 볼록 껍질 (점 8개 이하라 모든 세 점 조합으로 면을 찾는다). 같은 평면의 점은 한 다각형으로 묶어 겹쳐 그리지 않는다
function hullFaces(P) {
  const faces = [], planes = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const n = new THREE.Vector3().subVectors(P[j], P[i]).cross(new THREE.Vector3().subVectors(P[k], P[i]));
    if (n.lengthSq() < 1e-8) continue; n.normalize();
    let pos = 0, neg = 0; for (const q of P) { const s = n.dot(q.clone().sub(P[i])); if (s > 1e-3) pos++; else if (s < -1e-3) neg++; }
    if (pos && neg) continue;
    if (pos) n.negate();                                   // 바깥을 향하게
    const dd = n.dot(P[i]); if (planes.some(([m, e]) => m.dot(n) > 0.9999 && Math.abs(e - dd) < 1e-3)) continue;
    planes.push([n, dd]);
    const on = P.filter(q => Math.abs(n.dot(q) - dd) < 1e-3), c = on.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(on.length);
    const u = on[0].clone().sub(c).normalize(), w = n.clone().cross(u);
    on.sort((A, B) => Math.atan2(A.clone().sub(c).dot(w), A.clone().sub(c).dot(u)) - Math.atan2(B.clone().sub(c).dot(w), B.clone().sub(c).dot(u)));
    faces.push(on);
  }
  return faces;
}
// 셀(n×n×n)의 여섯 면 = 자르는 평면 (모델 좌표, 안쪽이 +). 그릴 때마다 월드 좌표로 옮긴다 (결정을 잡고 돌려도 맞게)
function cellPlanes(L, n) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const nrm = L[(i + 1) % 3].clone().cross(L[(i + 2) % 3]).normalize(); if (nrm.dot(L[i]) < 0) nrm.negate();
    out.push(new THREE.Plane(nrm.clone(), 0.02), new THREE.Plane(nrm.clone().negate(), nrm.dot(L[i]) * n + 0.02));
  }
  return out;
}
function drawPolyhedra(d, poly, local) {
  const world = local ? local.map(p => p.clone()) : null;
  const sync = () => { model.updateWorldMatrix(true, false); local.forEach((p, i) => world[i].copy(p).applyMatrix4(model.matrixWorld)); };
  const byEl = {};
  for (const ph of poly.list) (byEl[ph.el] ??= []).push(ph);
  for (const [el, list] of Object.entries(byEl)) {
    const pos = [], edges = [];
    for (const ph of list) for (const f of hullFaces(ph.v)) {
      for (let i = 1; i < f.length - 1; i++) pos.push(...f[0].toArray(), ...f[i].toArray(), ...f[i + 1].toArray());
      for (let i = 0; i < f.length; i++) edges.push(f[i], f[(i + 1) % f.length]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const col = new THREE.Color(d.colors?.[el] ?? '#888888');
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: .6, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, flatShading: true, clippingPlanes: world }));
    const line = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edges), new THREE.LineBasicMaterial({ color: col.clone().multiplyScalar(.55), clippingPlanes: world }));
    if (world) mesh.onBeforeRender = line.onBeforeRender = sync;
    model.add(mesh, line);
  }
}
