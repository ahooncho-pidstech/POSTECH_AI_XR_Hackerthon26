// 계산 탭 (웹과 VR이 같이 쓴다): 지금 어떤 계산을 할 수 있는지, 배치 나열 입력을 늘 유효한 값으로 맞추는 규칙.
// 원칙: 화면에 보이는 선택지는 모두 그대로 눌러도 되는 값이다. 입력(S.calcForm)이 어떤 값이든 batch()가
// 같은 규칙으로 가장 가까운 유효한 값으로 고친다. 3D 강조(S.selSites)와 색칠은 여기서만 정한다.
import { S, A, ANAL, PHON, CFGS, cur, on, emit } from './state.js';
import { SYMBOLS, suggest } from './elements.js';
import * as agent from './agent.js';

export const LIMIT = { combos: 300000, rank: 20, relax: 200, phonon: 48, n: 4 };
const NOBLE = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn']);
const ALL_EL = SYMBOLS.slice(0, 83).filter(s => !NOBLE.has(s));       // H…Bi

// 포논 결과 한 줄 판정 (웹·VR·Quest 공통). Γ점 허수 모드가 없어도 메쉬(브릴루앙 영역 안쪽)에 허수 진동이 있으면
// 불안정이다 (예: 입방 SrTiO₃의 영역 경계 불안정). 그때 "허수 모드 0개"를 빨갛게 보여 주면 모순처럼 읽힌다.
export function phVerdict(ph) {
  if (ph.stable) return { ok: true, text: '안정, 허수 모드 없음' };
  if (ph.imaginary_count > 0) return { ok: false, text: `Γ점 허수 모드 ${ph.imaginary_count}개` };
  const n = ph.thermal?.mesh_imag_points || 0;
  return { ok: false, text: `Γ점은 안정, 영역 안쪽 ${n}점에 허수 진동` };
}

export function comb(m, n) {
  if (n < 0 || n > m) return 0;
  let r = 1;
  for (let k = 1; k <= n; k++) r = r * (m - n + k) / k;
  return Math.round(r);
}

// ---------- 어떤 계산을 할 수 있나 ----------
export const crystal = d => agent.editable(d);
function serverWhy() {
  if (A.online === null) return '서버 연결을 확인하는 중입니다.';
  if (A.online === false) return '서버에 연결되지 않았습니다.';
  return '';
}
// 기본 구조(편집 안 한 것)는 미리 계산한 결과가 있으면 서버 없이도 연다
const pre = (d, kind) => !!d && !agent.edited(d) && agent.offlineHas(kind, d.mp);
export function tools(d) {
  const N = d?.species?.length || 0, srv = serverWhy(), model = A.mlip || '구조 완화 모델';
  const t = (key, title, sub, why = '') => ({ key, title, sub, ok: !why, why });
  return [
    t('anal', '셀 분석', '배위, 결합 길이, g(r)', pre(d, 'analyze') ? '' : srv),
    t('cfg', '배치 나열', '대칭으로 다른 치환과 공공', srv || (siteOptions(d).length ? '' : '고를 수 있는 원자가 없습니다.')),
    t('relax', '원자 위치 풀기', model, srv || (!A.relax ? '서버에 구조 완화 모델이 없습니다.' : N > LIMIT.relax ? `원자 ${LIMIT.relax}개 이하만 풉니다.` : '')),
    t('phonon', '포논', '감마점 진동 모드', pre(d, 'phonon') ? '' : srv || (!A.phonon ? '서버에 phonopy가 없습니다.' : N > LIMIT.phonon ? `원자 ${LIMIT.phonon}개 이하 셀만 계산합니다.` : '')),
  ];
}

// 카드 펼치기/접기. 접으면 그 카드가 3D에 남긴 것(색칠, 강조, 진동)을 지운다
export function setCalc(k) {
  const d = cur(), list = d && crystal(d) ? tools(d) : [];
  const next = k && k !== S.calc && list.find(x => x.key === k)?.ok ? k : null;
  const prev = S.calc; S.calc = next;
  if (prev === 'anal' && next !== 'anal' && S.colorBy !== 'el') { S.colorBy = 'el'; emit('anal'); }
  if (prev === 'phonon' && next !== 'phonon' && S.phMode >= 0) { S.phMode = -1; S.phPlay = false; emit('phonon'); }
  S.cfgPrev = -1; S.analRow = -1;
  if (next === 'anal' && d && !ANAL[d.mp]) agent.analyzeStructure(d);
  emit('calc');
}

// ---------- 배치 나열: "[자리] 중 [n]개를 [원소|빈자리]로" ----------
// 자리 선택지: 와이코프 자리마다 하나 (+ 한 원소가 자리 여러 개면 그 원소 전체). 자리 정보가 없는 구조(편집본 등)는 원소마다 하나.
export function siteOptions(d) {
  if (!d || !crystal(d)) return [];
  const els = [...new Set(d.species)], byEl = e => d.species.map((s, i) => s === e ? i : -1).filter(i => i >= 0);
  const ws = Array.isArray(d.sites) && d.sites.length && d.sites.every(w => Array.isArray(w.idx) && w.idx.length) ? d.sites : null;
  if (!ws) return els.map(e => ({ key: `e:${e}`, el: e, name: e, idx: byEl(e) }));
  const out = ws.map(w => ({ key: `w:${w.el}:${w.w}`, el: w.el, name: `${w.el} ${w.w}`, idx: w.idx.slice() }));
  for (const e of els) if (ws.filter(w => w.el === e).length > 1) out.push({ key: `e:${e}`, el: e, name: `${e} 전체`, idx: byEl(e) });
  return out;
}
// 초격자 배수: 원자가 적은 결정은 2×2×2 (편집 창과 같은 규칙)
export const scaleOf = d => agent.edited(d) ? 1 : agent.defaultScale(d);

// 입력을 정규화한 모델. 같은 (d, form)이면 늘 같은 결과
export function batch(d, form = S.calcForm) {
  const sites = siteOptions(d);
  if (!sites.length) return { ok: false, why: '고를 수 있는 원자가 없습니다.', sites };
  const scale = scaleOf(d), m3 = scale ** 3, Ntot = d.species.length * m3;
  const site = sites.find(s => s.key === form.site) || sites[0];
  const M = site.idx.length * m3;
  const sugg = suggest(site.el, 8).filter(e => !NOBLE.has(e) && e !== site.el);
  const toOpts = [{ v: 'vac', label: '빈자리' }, ...sugg.map(e => ({ v: e, label: e, group: '추천' })),
    ...ALL_EL.filter(e => e !== site.el && !sugg.includes(e)).map(e => ({ v: e, label: e, group: '모든 원소' }))];
  const to = toOpts.some(o => o.v === form.to) ? form.to : (sugg[0] || 'vac');
  const op = to === 'vac' ? 'vac' : 'sub';
  const nOpts = [];
  for (let n = 1; n <= LIMIT.n; n++) if (n <= M && comb(M, n) <= LIMIT.combos && !(op === 'vac' && n >= Ntot)) nOpts.push(n);
  if (!nOpts.length) return { ok: false, why: '이 자리에서는 고를 수 있는 개수가 없습니다.', sites, site, toOpts, to };
  const n = nOpts.includes(+form.n) ? +form.n : nOpts.includes(2) ? 2 : nOpts[nOpts.length - 1];
  // 초격자 번호: pymatgen 초격자는 원래 원자 i를 i*m3 … i*m3+m3-1 에 둔다 (edit.py와 같은 가정)
  const idx = site.idx.flatMap(i => Array.from({ length: m3 }, (_, k) => i * m3 + k));
  const key = JSON.stringify([d.mp, site.key, n, to, scale]);
  return { ok: true, sites, site, toOpts, to, op, nOpts, n, scale, M, Ntot, combos: comb(M, n), sel: { idx }, key };
}
// 입력 하나를 바꾼다: 나머지는 batch()가 다시 맞춘다. 이전 결과와 미리보기는 지운다
export function setForm(patch) {
  const d = cur(); if (!d) return;
  const f = { ...S.calcForm, ...patch };
  if ('site' in patch) delete f.to;               // 자리를 바꾸면 그 원소에 맞는 추천으로
  const b = batch(d, f);
  S.calcForm = b.ok ? { site: b.site.key, n: b.n, to: b.to } : f;
  S.cfgPrev = -1;
  emit('calc');
}
// 지금 입력에 맞는 결과만 보여 준다 (입력이 바뀌면 이전 결과는 숨김)
export function result(d) {
  const b = batch(d), r = CFGS[d.mp];
  if (!b.ok || !r) return null;
  if (r.loading && r.key === b.key) return r;
  return r.key === b.key ? r : null;
}
export function runConfigs(d, rank = false) {
  const b = batch(d);
  if (!b.ok || A.online !== true) return;
  if (rank && !(A.relax && result(d)?.configs?.length && result(d).distinct <= LIMIT.rank)) return;
  S.cfgPrev = -1;
  agent.enumerateConfigs(d, { sel: b.sel, op: b.op, to: b.op === 'vac' ? '' : b.to, n: b.n, scale: b.scale, rank, key: b.key });
}
export function openConfig(d, i) {
  const r = result(d), c = r?.configs?.[i];
  if (c && !r.loading) agent.openConfig(d, c, r);
}

// ---------- 3D 강조: 펼친 카드에서만 정해진다 ----------
// 분석: 표에서 누른 자리의 원자 / 배치: 미리 보는 배치(단위격자일 때) 또는 후보 자리 / 그 밖: 없음
export function selection(d) {
  if (!d || !crystal(d)) return [];
  if (S.calc === 'anal') {
    const an = ANAL[d.mp], ps = an?.per_site, s = an?.sites?.[S.analRow];
    if (!s || !Array.isArray(ps?.orbit)) return [];
    const o = ps.orbit[s.i];
    return ps.orbit.map((v, j) => v === o ? j : -1).filter(j => j >= 0);
  }
  if (S.calc === 'cfg') {
    const b = batch(d); if (!b.ok) return [];
    const r = result(d), c = r?.configs?.[S.cfgPrev];
    if (c && b.scale === 1) return c.sites.slice();
    return b.site.idx.slice();
  }
  return [];
}
function sync() {
  const d = cur(), want = selection(d), have = S.selSites || [];
  if (want.length !== have.length || want.some((v, i) => v !== have[i])) { S.selSites = want; emit('sel'); }
}
on(kind => { if (kind === 'struct' || kind === 'calc' || kind === 'cfg' || kind === 'anal' || kind === 'data') sync(); });

// ---------- 분석 표시용 ----------
// 색칠 선택지: 계산값이 있는 것만
export function colorModes(an) {
  const ps = an?.per_site || {}, has = k => Array.isArray(ps[k]) && ps[k].some(v => typeof v === 'number' && Number.isFinite(v));
  return [['el', '원소'], ['wyckoff', '자리'], ...(has('cn') ? [['cn', '배위수']] : []), ...(has('baur') ? [['baur', '뒤틀림']] : []), ...(has('ox') ? [['ox', '산화수']] : [])]
    .filter(([k]) => k !== 'wyckoff' || Array.isArray(ps.wyckoff));
}
export function setColor(k) {
  const d = cur(), ok = colorModes(ANAL[d?.mp]).some(([x]) => x === k);
  S.colorBy = ok ? k : 'el'; emit('anal');
}
// 대칭 스캔에서 공간군이 바뀌는 곳만 (모두 같으면 빈 배열)
export function symScan(an) {
  const sc = an?.symmetry?.scan || [];
  return new Set(sc.map(x => x.symbol)).size > 1 ? sc : [];
}
