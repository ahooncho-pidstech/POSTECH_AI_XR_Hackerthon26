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
