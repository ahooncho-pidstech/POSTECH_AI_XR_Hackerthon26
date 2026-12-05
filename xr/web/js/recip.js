// 역격자(k 공간): 점 하나 = 실공간 (hkl) 면 한 묶음. 원점→점 벡터 G는 그 면에 수직이고 |G| = 1/d.
// 점 크기 = 구조인자 |F|, 작은 빈 점 = 소멸(회절 안 됨). 고른 Miller 면은 3D 면과 같은 마젠타, a*·b*·c*는 a·b·c 축 색.
import * as THREE from 'three';
import { recip, sfactor } from './science.js';

const RN = 4;                     // |h|,|k|,|l| ≤ 4 중 |G| ≤ gcut 인 점만 (구 모양으로 잘라 너무 빽빽하지 않게)
const ABC = [0xe03131, 0x2f9e44, 0x1c7ed6], ACCENT = 0xd6336c, ZONE = 0xe8a200;
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

// 반환 { group (Å⁻¹ 단위, 원점 중심), span (지름, Å⁻¹) }. 크기·위치 맞춤은 부르는 쪽이 한다.
// opts: hkl = 고른 면(없으면 null), zone = [u,v,w] 정대축(전자회절과 함께일 때, 영차 라우에 영역 강조), dark = VR 어두운 배경
export function buildRecip(d, { hkl = null, zone = null, dark = false, label = null } = {}) {
  const R = recip(d.lattice).map(v => new THREE.Vector3(...v)), Fmax = d.Z.reduce((a, b) => a + b, 0);
  const G = (h, k, l) => R[0].clone().multiplyScalar(h).add(R[1].clone().multiplyScalar(k)).add(R[2].clone().multiplyScalar(l));
  const Rl = R.map(r => r.length()), gcut = Math.max(2.02 * Math.min(...Rl), 1.05 * Math.max(...Rl));
  const span = 2 * gcut * 1.05, base = span * .02, g = new THREE.Group();
  const ink = dark ? 0xdee2e6 : 0x343a40, faint = dark ? 0x868e96 : 0xadb5bd;
  const styles = {}, put = (key, col, op, p, r) => (styles[key] ??= { col, op, list: [] }).list.push([p, r]);
  for (let h = -RN; h <= RN; h++) for (let k = -RN; k <= RN; k++) for (let l = -RN; l <= RN; l++) {
    const p = G(h, k, l); if (p.length() > gcut) continue;
    if (!h && !k && !l) { put('o', ink, 1, p, base * 1.5); continue; }
    if (hkl && (same([h, k, l], hkl) || same([-h, -k, -l], hkl))) { put('sel', ACCENT, 1, p, base * 1.8); continue; }
    const F = sfactor(d, [h, k, l]), ext = F < 1e-3 * Fmax, r = ext ? base * .42 : base * (.5 + 1.05 * Math.sqrt(F / Fmax));
    if (zone && h * zone[0] + k * zone[1] + l * zone[2] !== 0) { put('far', faint, .25, p, ext ? base * .35 : r * .8); continue; }
    if (ext) put('ext', faint, .55, p, r); else put(zone ? 'zolz' : 'ok', zone ? ZONE : ink, 1, p, r);
  }
  const sg = new THREE.SphereGeometry(1, 18, 12), m = new THREE.Matrix4();
  for (const { col, op, list } of Object.values(styles)) {
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .5, ...(op < 1 ? { transparent: true, opacity: op, depthWrite: false } : {}) });
    const mesh = new THREE.InstancedMesh(sg, mat, list.length);
    list.forEach(([p, r], i) => { m.makeScale(r, r, r).setPosition(p); mesh.setMatrixAt(i, m); });
    g.add(mesh);
  }
  // 역격자 단위 셀 (점선 느낌의 옅은 선)
  const pe = [];
  [[0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1], [1, 1, 0, 0, 1, 0], [1, 1, 0, 1, 0, 0], [1, 1, 0, 1, 1, 1], [1, 0, 1, 0, 0, 1], [1, 0, 1, 1, 1, 1], [1, 0, 1, 1, 0, 0], [0, 1, 1, 1, 1, 1], [0, 1, 1, 0, 0, 1], [0, 1, 1, 0, 1, 0]]
    .forEach(e => pe.push(G(e[0], e[1], e[2]), G(e[3], e[4], e[5])));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pe), new THREE.LineBasicMaterial({ color: faint, transparent: true, opacity: .7 })));
  const arrow = (vec, col, text, thick = 1) => {
    const len = vec.length(); if (len < 1e-9) return;
    const a = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(span * .005 * thick, span * .005 * thick, len, 8), mat); shaft.position.y = len / 2; a.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(span * .016 * thick, span * .045, 12), mat); tip.position.y = len; a.add(tip);
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.clone().normalize()); g.add(a);
    if (label) { const s = label(text, '#' + col.toString(16).padStart(6, '0')); s.position.copy(vec.clone().multiplyScalar(1 + .1 * span / Math.max(len, span * .2))); s.scale.setScalar(span * .1); g.add(s); }
  };
  arrow(R[0], ABC[0], 'a*'); arrow(R[1], ABC[1], 'b*'); arrow(R[2], ABC[2], 'c*');
  if (hkl) arrow(G(...hkl), ACCENT, 'G', 1.4);
  if (zone) {   // 영차 라우에 영역: 정대축에 수직인 역격자 평면 (전자회절 무늬가 이 평면의 점들)
    const L = d.lattice.map(v => new THREE.Vector3(...v)), z = L[0].clone().multiplyScalar(zone[0]).add(L[1].clone().multiplyScalar(zone[1])).add(L[2].clone().multiplyScalar(zone[2])).normalize();
    const pl = new THREE.Mesh(new THREE.CircleGeometry(span * .5, 48), new THREE.MeshBasicMaterial({ color: ZONE, transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }));
    pl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), z); g.add(pl);
  }
  return { group: g, span };
}

// 역격자 상수 (속성 표): a*, b*, c* (Å⁻¹), α*, β*, γ* (°)
export function recipInfo(d) {
  const R = recip(d.lattice).map(v => new THREE.Vector3(...v)), ang = (a, b) => a.angleTo(b) * 180 / Math.PI;
  return { abc: R.map(r => r.length()), angles: [ang(R[1], R[2]), ang(R[0], R[2]), ang(R[0], R[1])] };
}
