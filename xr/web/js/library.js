// 내 작업 구조 보존(새로 고쳐도 남게)과 파일 내보내기(CIF · POSCAR).
// 프리셋이 아닌 구조(파일로 연 것, AI가 만든 것, 직접 편집한 것)를 이 기기의 localStorage에 둔다.
import { DATA, S, cur, on, emit, select, store } from './state.js';

const KEY = 'cx.work.v1', CUR = 'cx.cur';
const MAX = 40;                                   // 너무 많으면 오래된 것부터 뺀다

// 화면이 계산해 붙인 값(_poly 등)은 빼고, 편집 뿌리(_base)는 남긴다
const strip = d => Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('_') || k === '_base'));

export function save() {
  let work = DATA.filter(d => !d.preset).slice(-MAX).map(strip);
  // 저장 공간이 모자라면 오래된 것부터 빼며 다시 시도
  while (work.length) {
    try { localStorage.setItem(KEY, JSON.stringify(work)); return true; }
    catch { work = work.slice(1); }
  }
  try { localStorage.removeItem(KEY); } catch { }
  return false;
}

// 부팅 때 한 번: 저장된 구조를 목록에 넣고, 마지막으로 보던 구조를 고른다
export function restore() {
  let work = [];
  try { work = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { }
  for (const d of Array.isArray(work) ? work : []) {
    if (!d?.mp || !Array.isArray(d.species) || DATA.some(x => x.mp === d.mp)) continue;
    d._saved = true; DATA.push(d);
  }
  const id = store.get(CUR), j = id ? DATA.findIndex(d => d.mp === id) : -1;
  if (j >= 0 && !DATA[j].preset) { select(j, { quiet: true }); return true; }   // 내 작업을 보던 중이었으면 이어서
  return false;
}

export function initLibrary() {
  on(kind => {
    if (kind === 'data') save();
    if (kind === 'struct' || kind === 'data') { const d = cur(); if (d) store.set(CUR, d.mp); }
  });
}

// 목록에서 지우기 (프리셋은 못 지움)
export function remove(d) {
  if (!d || d.preset) return;
  const j = DATA.indexOf(d); if (j < 0) return;
  DATA.splice(j, 1);
  // 다음 내 작업이 있으면 그것, 없으면 기본 구조(편집본은 뿌리 정보 _base를 따로 갖고 있어 뿌리를 지워도 그대로 쓸 수 있다)
  const next = DATA.findIndex((x, i) => i >= j && !x.preset), prev = DATA.findLastIndex(x => !x.preset);
  const k = next >= 0 ? next : prev >= 0 ? prev : DATA.findIndex(x => x.key === (S.mode === 'research' ? 'Si:P 도핑' : 'Si'));
  select(Math.max(0, k), { quiet: true });
  emit('data'); emit('struct');
}

// ---------------- 내보내기 ----------------
// 형식 호환을 위해 파일 안 내용은 ASCII(영문)로 쓴다. 편집 이력은 주석으로 남긴다.
export const exportable = d => !!d && d.kind !== 'moire' && (Array.isArray(d.lattice) || Array.isArray(d.xyz));
export const isMolecule = d => d?.kind === 'molecule';

const deg = r => r * 180 / Math.PI;
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
function cellParams(L) {
  const [a, b, c] = L.map(v => Math.hypot(...v));
  const ang = (u, v, nu, nv) => deg(Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (nu * nv)))));
  const V = Math.abs(dot(L[0], [L[1][1] * L[2][2] - L[1][2] * L[2][1], L[1][2] * L[2][0] - L[1][0] * L[2][2], L[1][0] * L[2][1] - L[1][1] * L[2][0]]));
  return { a, b, c, al: ang(L[1], L[2], b, c), be: ang(L[0], L[2], a, c), ga: ang(L[0], L[1], a, b), V };
}
const wrap = x => { const y = ((x % 1) + 1) % 1; return y > 1 - 1e-9 ? 0 : y; };
const f6 = x => x.toFixed(6), f4 = x => x.toFixed(4);

// 원소 순서(처음 나온 순)와 개수
function groups(d) {
  const order = [], n = {};
  d.species.forEach(e => { if (!(e in n)) { order.push(e); n[e] = 0; } n[e]++; });
  return { order, n };
}
const formulaSum = d => { const { order, n } = groups(d); return order.map(e => `${e}${n[e]}`).join(' '); };

// 사람이 읽을 이력 (영문, 주석용)
export function history(d) {
  const out = [];
  const root = d.extra?.edit?.root || (d.mp?.includes('/') ? d.mp.split('/')[0] : '');
  const src = /^mp-\d+$/.test(d.mp || '') ? `Materials Project ${d.mp}` : root && /^mp-\d+$/.test(root) ? `Materials Project ${root}` : '';
  if (src) out.push(`source: ${src}`);
  else if (/^업로드: /.test(d.source || '')) out.push(`source: uploaded file ${d.source.replace(/^업로드: /, '').replace(/[^\x20-\x7e]/g, '?')}`);
  else if (root) out.push(`source: ${root.replace(/[^\x20-\x7e]/g, '?')}`);
  const ops = d.extra?.edit?.ops || [];
  const sc = ops.find(o => o.op === 'supercell') || (d.kind === 'supercell' && d.extra?.scale ? { scale: d.extra.scale } : null);
  if (sc?.scale) out.push(`supercell: ${sc.scale.join('x')}`);
  (d.extra?.changes || []).forEach((c, k) => {
    const at = c.site != null ? ` (site ${c.site + 1})` : '';
    out.push(c.kind === '치환' ? `edit ${k + 1}: substitute ${c.element} -> ${c.new}${at}` : `edit ${k + 1}: vacancy, remove ${c.element}${at}`);
  });
  if (d.extra?.slab) { const s = d.extra.slab; out.push(`slab: (${s.miller.join(' ')}), ${s.layers} layers, vacuum ${s.vacuum} A${s.adsorbate ? `, adsorbate ${s.adsorbate}` : ''}`); }
  if (ops.length) out.push(`edit ops (Crystal XR /api/edit): ${JSON.stringify(ops)}`);
  return out;
}

const stamp = () => new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const safe = s => String(s || 'structure').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'structure';

export function toCIF(d) {
  const P = cellParams(d.lattice), name = safe(d.formula);
  const lines = [`# Crystal XR export, ${stamp()}`, ...history(d).map(h => `# ${h}`), '# symmetry: written as P1 (all atoms listed)', '',
    `data_${name}`,
    `_symmetry_space_group_name_H-M   'P 1'`, `_symmetry_Int_Tables_number   1`,
    `_cell_length_a   ${f6(P.a)}`, `_cell_length_b   ${f6(P.b)}`, `_cell_length_c   ${f6(P.c)}`,
    `_cell_angle_alpha   ${f6(P.al)}`, `_cell_angle_beta   ${f6(P.be)}`, `_cell_angle_gamma   ${f6(P.ga)}`,
    `_cell_volume   ${f4(P.V)}`, `_chemical_formula_sum   '${formulaSum(d)}'`,
    'loop_', ' _symmetry_equiv_pos_site_id', ' _symmetry_equiv_pos_as_xyz', "  1  'x, y, z'",
    'loop_', ' _atom_site_type_symbol', ' _atom_site_label', ' _atom_site_symmetry_multiplicity',
    ' _atom_site_fract_x', ' _atom_site_fract_y', ' _atom_site_fract_z', ' _atom_site_occupancy'];
  const cnt = {};
  d.species.forEach((e, i) => {
    cnt[e] = (cnt[e] || 0) + 1;
    lines.push(`  ${e}  ${e}${cnt[e]}  1  ${d.frac[i].map(x => f6(wrap(x))).join('  ')}  1`);
  });
  return lines.join('\n') + '\n';
}

export function toPOSCAR(d) {
  const { order, n } = groups(d);
  const head = [d.formula, ...history(d).filter(h => !h.startsWith('edit ops'))].join(' | ').replace(/[^\x20-\x7e]/g, '?').slice(0, 240);
  const lines = [head, '1.0', ...d.lattice.map(v => '  ' + v.map(x => x.toFixed(10).padStart(16)).join('')),
    '  ' + order.join('  '), '  ' + order.map(e => n[e]).join('  '), 'Direct'];
  for (const e of order) d.species.forEach((s, i) => { if (s === e) lines.push('  ' + d.frac[i].map(x => wrap(x).toFixed(10)).join('  ') + '  ' + e); });
  return lines.join('\n') + '\n';
}

// 분자: XYZ (데카르트 Å). 둘째 줄(설명)에 출처·점군
export function toXYZ(d) {
  const src = (d.source || '').replace(/^업로드: /, 'uploaded ').replace(/[^\x20-\x7e]/g, '?');
  const lines = [String(d.species.length), `${d.formula} | ${src || 'Crystal XR'} | point group ${String(d.pointgroup || '?').replace('*', 'inf')} | Crystal XR export ${stamp()}`];
  d.species.forEach((e, i) => lines.push(`${e.padEnd(3)}${d.xyz[i].map(x => x.toFixed(6).padStart(14)).join('')}`));
  return lines.join('\n') + '\n';
}

export function download(d, fmt) {
  if (fmt === 'xyz') {
    const name = `${safe(`${d.formula}_${d.mp || ''}`.replace(/\//g, '-'))}.xyz`;
    return save1(toXYZ(d), name, 'chemical/x-xyz');
  }
  const text = fmt === 'poscar' ? toPOSCAR(d) : toCIF(d);
  const base = safe(`${d.formula}_${d.mp || ''}`.replace(/\//g, '-'));
  const name = fmt === 'poscar' ? `${base}.vasp` : `${base}.cif`;
  return save1(text, name, fmt === 'poscar' ? 'text/plain' : 'chemical/x-cif');
}
function save1(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return name;
}
