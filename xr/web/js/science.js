// 결정학 계산 (화면에서 직접): 역격자, 면간거리, 구조인자, Bragg 2θ, 모아레 주기. three 의존 없음.
export const LAMBDA = 1.5406; // Cu Kα, Å

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a, s) => a.map(x => x * s);
const add = (...vs) => vs.reduce((s, v) => s.map((x, i) => x + v[i]), [0, 0, 0]);
const norm = a => Math.hypot(...a);

export function recip(L) {
  const V = dot(L[0], cross(L[1], L[2]));
  return [scale(cross(L[1], L[2]), 1 / V), scale(cross(L[2], L[0]), 1 / V), scale(cross(L[0], L[1]), 1 / V)];
}
export function dSpacing(d, [h, k, l]) {
  const R = recip(d.lattice), G = norm(add(scale(R[0], h), scale(R[1], k), scale(R[2], l)));
  return G ? 1 / G : 0;
}
// 구조인자 |F| (원자산란인자를 원자번호 Z로 근사)
export function sfactor(d, [h, k, l]) {
  let re = 0, im = 0;
  d.frac.forEach((f, j) => { const p = 2 * Math.PI * (h * f[0] + k * f[1] + l * f[2]); re += d.Z[j] * Math.cos(p); im += d.Z[j] * Math.sin(p); });
  return Math.hypot(re, im);
}
export function twoTheta(dsp) {
  const s = LAMBDA / (2 * dsp);
  return dsp && s <= 1 ? 2 * Math.asin(s) * 180 / Math.PI : null;
}
export const isHex = d => d.system === '육방정' || (d.system === '삼방정' && Math.abs(d.angles[2] - 120) < 0.5);
const bar = n => n < 0 ? '−' + -n : String(n);
export const hklText = ([h, k, l], d) => d && isHex(d) && d.kind !== 'moire'
  ? `(${bar(h)} ${bar(k)} ${bar(-(h + k))} ${bar(l)})` : `(${bar(h)} ${bar(k)} ${bar(l)})`;

// 지금 고른 면의 정보: d, 2θ, |F|, 소멸 여부
export function planeInfo(d, hkl) {
  if (!hkl.some(x => x)) return null;
  const dsp = dSpacing(d, hkl), F = sfactor(d, hkl), Fmax = d.Z.reduce((a, b) => a + b, 0);
  return { d: dsp, tth: twoTheta(dsp), F, Fmax, extinct: F < 1e-3 * Fmax };
}

export const moirePeriod = (a, t) => t > 1e-3 ? a / (2 * Math.sin(t * Math.PI / 180 / 2)) : Infinity;

export const fmt = (v, dg = 2) => typeof v === 'number' ? v.toFixed(dg) : v;

// 격자(브라베)로는 나와야 하지만 원자 배치(basis) 때문에 |F| = 0이 되는 반사. 예: 다이아몬드 Si (2 0 0), 육방 밀집 (0 0 0 1)
// 같은 d의 다른 면이 하나라도 살아 있으면 뺀다. 2θ 순으로 max개.
const centred = (c, [h, k, l]) => c === 'F' ? (h & 1) === (k & 1) && (k & 1) === (l & 1) : c === 'I' ? !((h + k + l) & 1)
  : c === 'C' ? !((h + k) & 1) : c === 'A' ? !((k + l) & 1) : c === 'B' ? !((h + l) & 1) : c === 'R' ? ((-h + k + l) % 3 + 3) % 3 === 0 : true;
// 대표 지수: 음수 없는 것 → 앞자리가 큰 것 (2 0 0) > (0 2 0)
const better = (v, w) => { const p = v.every(x => x >= 0), q = w.every(x => x >= 0); if (p !== q) return p; for (let i = 0; i < 3; i++) if (v[i] !== w[i]) return v[i] > w[i]; return false; };
export function ghostReflections(d, peaks = [], max = 4) {
  if (!d?.lattice || !d.spacegroup) return [];
  const c = d.spacegroup[0], Fmax = d.Z.reduce((a, b) => a + b, 0), byD = new Map();
  for (let h = -6; h <= 6; h++) for (let k = -6; k <= 6; k++) for (let l = -6; l <= 6; l++) {
    const v = [h, k, l]; if (!h && !k && !l || !centred(c, v)) continue;
    const dsp = dSpacing(d, v), tth = twoTheta(dsp); if (!tth || tth < 10 || tth > 90) continue;
    const key = dsp.toFixed(3), g = byD.get(key) || { d: dsp, tth, alive: false, hkl: null };
    if (sfactor(d, v) > 1e-3 * Fmax) g.alive = true;
    else if (!g.hkl || better(v, g.hkl)) g.hkl = v;
    byD.set(key, g);
  }
  return [...byD.values()].filter(g => !g.alive && g.hkl && !peaks.some(p => Math.abs(p.two_theta - g.tth) < 0.15))
    .sort((a, b) => a.tth - b.tth).slice(0, max).map(g => ({ hkl: g.hkl.every(x => x <= 0) ? g.hkl.map(x => -x) : g.hkl, d: g.d, two_theta: g.tth }));
}
