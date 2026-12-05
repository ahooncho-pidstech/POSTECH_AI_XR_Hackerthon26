// 오비탈 그리기: 혼성 로브(σ), 비공유 전자쌍, p 오비탈(위상 +/−), H 1s, Hückel π 분자오비탈.
// 데이터는 서버가 계산한 payload `orb`(원자별 방향)와 `huckel`(분자). 화면은 방향대로 로브만 놓는다.
import * as THREE from 'three';

// 로브 색은 데이터 색: 혼성 종류별, p 오비탈은 위상(+ 파랑, − 빨강)
export const ORBC = { sp3: 0x2fb36d, sp2: 0xf0a800, sp: 0x22a8d6, lp: 0x9b6bff, 'p+': 0x3f7fff, 'p-': 0xf03e5a, s: 0xb8bec7 };
const css = n => '#' + n.toString(16).padStart(6, '0');

export const hasOrb = d => Array.isArray(d?.orb) && d.orb.some(Boolean);
export const hasPi = d => hasOrb(d) && d.orb.some(o => o?.p?.length);
export const hasMO = d => !!d?.huckel?.C?.length;
export const ORB_MODES = d => [['off', '끄기'], ['hybrid', '혼성'], ...(hasPi(d) ? [['pi', 'π (p)']] : []), ...(hasMO(d) ? [['mo', 'π MO']] : [])];

// 핵에서 뾰족하게 시작해 둥글게 끝나는 물방울 (높이 1, +y 방향)
let LOBE = null, SPH = null;
function lobeGeometry() {
  if (LOBE) return LOBE;
  const pts = [], N = 28;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(new THREE.Vector2(0.5 * Math.pow(Math.sin(Math.PI * t), 0.85) * Math.pow(t, 0.3), t)); }
  return (LOBE = new THREE.LatheGeometry(pts, 24));
}

// atoms: [{el, p: Vector3(Å, 그릴 좌표), j: payload 원자 번호}], mode: hybrid | pi | mo, mo: 0부터
// size: 로브 길이 배율(Å). 결정은 결합이 길어 조금 크게.
export function buildOrbitals(d, atoms, mode, { mo = 0, molecule = false, size = 1 } = {}) {
  if (!mode || mode === 'off') return null;
  const lists = {}, add = (k, p, dir, Lh, W) => (lists[k] ??= []).push([p, dir, Lh * size, W * size]), V = a => new THREE.Vector3(...a);
  const hu = d.huckel, C = mode === 'mo' && hu ? hu.C[Math.min(mo, hu.C.length - 1)] : null;
  const cmax = C ? Math.max(...C.map(Math.abs)) : 1;
  for (const a of atoms) {
    const o = d.orb?.[a.j];
    if (mode === 'hybrid') {
      if (o) {
        o.s.forEach(v => { add(o.h, a.p, V(v), .9, .95); add(o.h, a.p, V(v).negate(), .28, .55); });   // 큰 로브 + 뒤쪽 작은 로브
        o.l.forEach(v => add('lp', a.p, V(v), .8, 1.05));
      } else if (a.el === 'H' && molecule) add('s', a.p, null, .5, .5);
    }
    if (o && (mode === 'hybrid' || mode === 'pi')) o.p.forEach(v => { add('p+', a.p, V(v), 1, 1); add('p-', a.p, V(v).negate(), 1, 1); });
    if (C && o?.p?.length) {
      const m = hu.atoms.indexOf(a.j); if (m < 0) continue;
      const c = C[m], s = Math.abs(c) / cmax; if (s < .04) continue;          // 계수 ≈ 0 → 마디
      const v = V(o.p[0]), Lh = .35 + .95 * s, W = .45 + .75 * s;
      add(c > 0 ? 'p+' : 'p-', a.p, v, Lh, W); add(c > 0 ? 'p-' : 'p+', a.p, v.clone().negate(), Lh, W);
    }
  }
  const g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  SPH ??= new THREE.SphereGeometry(1, 20, 14);
  for (const [k, list] of Object.entries(lists)) {
    const mat = new THREE.MeshStandardMaterial({ color: ORBC[k], emissive: ORBC[k], emissiveIntensity: .15, transparent: true, opacity: k === 's' ? .3 : .5, roughness: .45, depthWrite: false });
    const mesh = new THREE.InstancedMesh(k === 's' ? SPH : lobeGeometry(), mat, list.length);
    list.forEach(([p, dir, Lh, W], i) => {
      if (k === 's') m.makeScale(Lh, Lh, Lh).setPosition(p);
      else { q.setFromUnitVectors(up, dir.clone().normalize()); m.compose(p, q, new THREE.Vector3(W, Lh, W)); }
      mesh.setMatrixAt(i, m);
    });
    mesh.renderOrder = 2; mesh.userData.shared = true; g.add(mesh);
  }
  return g;
}

// 범례 (상태줄·VR 한 줄): [[css 색, 이름]]
export function orbLegend(d, mode) {
  if (mode === 'hybrid') {
    const used = new Set((d.orb || []).filter(Boolean).map(o => o.h)), lp = (d.orb || []).some(o => o?.l?.length);
    return [...['sp3', 'sp2', 'sp'].filter(h => used.has(h)).map(h => [css(ORBC[h]), { sp3: 'sp³', sp2: 'sp²', sp: 'sp' }[h]]),
      ...(lp ? [[css(ORBC.lp), '비공유쌍']] : []), ...(hasPi(d) ? [[css(ORBC['p+']), 'p +'], [css(ORBC['p-']), 'p −']] : [])];
  }
  if (mode === 'pi' || mode === 'mo') return [[css(ORBC['p+']), mode === 'mo' ? '계수 +' : 'p +'], [css(ORBC['p-']), mode === 'mo' ? '계수 −' : 'p −']];
  return [];
}
// 한 문장 설명 (속성·VR)
export const ORB_NOTE = {
  hybrid: '로브끼리 머리를 맞댄 곳이 σ 결합. 색 = 혼성 종류, 보라 = 비공유 전자쌍.',
  pi: 'p 오비탈만 표시. 같은 색끼리 옆으로 겹치면 π 결합, 여러 원자에 이어지면 공액(비편재화).',
  mo: 'Hückel π 분자오비탈: 로브 크기 = 계수 크기, 색 = 부호. 이웃 원자 사이에서 색이 뒤집히는 곳이 마디. E = α + xβ (β < 0).',
};

// Hückel 에너지 준위: [{k, x, occ, tag}] (x가 클수록 낮은 에너지, β < 0)
export function moLevels(d) {
  const hu = d?.huckel; if (!hu) return [];
  return hu.x.map((x, k) => ({ k, x, occ: k <= hu.homo, tag: k === hu.homo ? 'HOMO' : k === hu.homo + 1 ? 'LUMO' : '' }));
}
export const moEnergy = x => `α ${x >= 0 ? '+' : '−'} ${Math.abs(x).toFixed(3)}β`;
export function moLabel(d, k) {
  const L = moLevels(d)[k]; if (!L) return '';
  return `ψ${k + 1}${L.tag ? ' ' + L.tag : ''} · ${L.occ ? '점유' : '비어 있음'} · E = ${moEnergy(L.x)}`;
}
