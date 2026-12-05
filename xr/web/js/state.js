// 앱 상태 하나를 웹 화면·VR 패널·3D 장면이 같이 본다. 바뀌면 emit(종류) → 구독자가 다시 그림.
//   'struct' 구조가 바뀜 · 'view' 표시 옵션 · 'agent' AI 패널 · 'twist' 모아레 각 · 'mode' 수업/연구 · 'data' 목록
import { planeInfo, hklText, isHex, moirePeriod, fmt } from './science.js';

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { } },
};

const subs = new Set();
export const on = fn => (subs.add(fn), () => subs.delete(fn));
export function emit(kind) { for (const f of subs) { try { f(kind); } catch (e) { console.error(e); } } }

export const DATA = [];
export const S = {
  i: 0, mode: store.get('cx.mode') === 'research' ? 'research' : 'class',
  cell: true, bonds: true, sup: false, axes: false, mirrors: false, spin: true,
  plane: false, hkl: [1, 1, 1], twist: 5, xrd: true,
};
export const A = {
  sid: store.get('cx.sid') || null, busy: '', heard: '', err: '', rec: false, want: false,
  tts: store.get('cx.tts') !== '0', followups: [], thread: [], online: null, tokenRequired: false,
};

export const cur = () => DATA[S.i];

export const KIND = {
  bulk: { label: '결정', icon: 'box' },
  upload: { label: '업로드', icon: 'file-up' },
  supercell: { label: '초격자', icon: 'grid-3x3' },
  defect: { label: '결함', icon: 'circle-dashed' },
  slab: { label: '표면 슬랩', icon: 'layers-2' },
  moire: { label: '모아레', icon: 'blend' },
};
export const kindOf = d => d.kind || 'bulk';
export const hasXRD = d => !!d.extra?.xrd?.peaks?.length && ['bulk', 'upload'].includes(kindOf(d));
export const hasPlanes = d => ['bulk', 'upload', 'supercell'].includes(kindOf(d));
export const hasSymmetry = d => (d.axes?.length || d.mirrors?.length) && kindOf(d) === 'bulk';

// 모드에 맞는 첫 구조로: 연구 → 예시 모델, 수업 → 실리콘 (직접 고른 구조·AI가 만든 구조는 그대로 둔다)
export function setMode(m) {
  S.mode = m; store.set('cx.mode', m);
  const d = cur();
  if (d && m === 'research' && d.preset && kindOf(d) === 'bulk') select(DATA.findIndex(x => x.key === 'Si:P 도핑'), { quiet: true });
  if (d && m === 'class' && d.demo) select(DATA.findIndex(x => x.key === 'Si'), { quiet: true });
  emit('mode');
}

export function select(i, { quiet = false } = {}) {
  if (i < 0 || i >= DATA.length) return;
  S.i = i; const d = DATA[i], k = kindOf(d);
  if (k === 'moire') { S.spin = false; S.twist = d.extra.moire.angle; }
  if (!hasPlanes(d)) S.plane = false;
  if (!hasSymmetry(d)) S.axes = S.mirrors = false;
  if (k !== 'bulk' && k !== 'upload') S.sup = false;
  if (isHex(d) && S.hkl.join() === '1,1,1') S.hkl = [0, 0, 1];
  if (!quiet) emit('struct');
}
export const selectId = (id, o) => select(DATA.findIndex(d => d.mp === id), o);

export function addStructures(list) {
  for (const s of list || []) {
    const j = DATA.findIndex(x => x.mp === s.mp);
    if (j >= 0) DATA[j] = s; else DATA.push(s);
  }
  emit('data');
}

export function setPlane(hkl, show = true) {
  S.hkl = hkl.map(x => Math.max(-6, Math.min(6, Math.round(x)))); S.plane = show && S.hkl.some(x => x); emit('view');
}
export function setTwist(t, kind = 'twist') { S.twist = Math.round(Math.max(0, Math.min(30, t)) * 100) / 100; emit(kind); }
export function toggle(k) { S[k] = !S[k]; emit('view'); }

// 서버가 돌려준 view (docs/api.md) 적용
export function applyView(v = {}) {
  for (const [k, s] of [['cell', 'cell'], ['bonds', 'bonds'], ['supercell', 'sup'], ['axes', 'axes'], ['mirrors', 'mirrors'], ['spin', 'spin'], ['xrd', 'xrd']])
    if (typeof v[k] === 'boolean') S[s] = v[k];
  if (typeof v.twist === 'number') S.twist = Math.max(0, Math.min(30, v.twist));
  if (Array.isArray(v.plane)) { const p = v.plane.map(Number); if (p.some(x => x)) { S.hkl = p; S.plane = true; } else S.plane = false; }
}

// ---------- 화면에 보일 정보 (웹·VR 공통) ----------
const ORD = { NM: '비자성', FM: '강자성', AFM: '반강자성', FiM: '준강자성' };
const CELL = { conventional: '관용 단위격자', primitive: '기본 단위격자', as_is: '받은 셀 그대로' };

export function displayName(d) {
  if (d.demo || kindOf(d) === 'defect' || kindOf(d) === 'slab') return d.key && d.demo ? d.key : d.name;
  return d.name;
}

export function facts(d = cur()) {
  const k = kindOf(d), P = d.props || {}, rows = [], notes = [], legend = [];
  const badges = [KIND[k]?.label || k];
  if (k === 'moire') {
    const m = d.extra.moire, L = moirePeriod(m.a, S.twist);
    rows.push(['재료', m.name], ['격자상수 a', `${m.a} Å`], ['층간 거리', `${m.interlayer} Å`],
      ['꼬임각 θ', `${S.twist.toFixed(2)}°`], ['모아레 주기 L', isFinite(L) ? `${L.toFixed(1)} Å` : '무늬 없음 (θ = 0)'],
      ['그린 범위', `지름 ${2 * m.radius} Å`]);
    if (m.magic_angle) rows.push(['매직각', `약 ${m.magic_angle}° (L ≈ ${moirePeriod(m.a, m.magic_angle).toFixed(0)} Å)`]);
    notes.push('L = a / (2 sin(θ/2)). 층간 구조 완화 없이 두 층을 겹친 모델입니다.');
    if (isFinite(L) && L > 2 * m.radius) notes.push('주기가 그린 범위보다 커서 무늬 한 칸이 다 보이지 않습니다.');
    legend.push(['#4fc3f7', '아래층'], ['#ffb74d', '위층 (회전)']);
    return { title: d.name, sub: `${m.source}`, badges, rows, notes, legend, desc: '', topics: [] };
  }
  if (d.spacegroup && d.spacegroup !== '-') rows.push(['공간군', `${d.spacegroup} (${d.sg_number}번)`]);
  if (d.pointgroup && d.pointgroup !== '-') rows.push(['점군', d.pointgroup]);
  if (d.system) rows.push(['결정계', d.system]);
  rows.push(['격자상수', `a ${fmt(d.abc[0], 3)} · b ${fmt(d.abc[1], 3)} · c ${fmt(d.abc[2], 3)} Å`]);
  rows.push(['축각', `α ${fmt(d.angles[0], 1)}° · β ${fmt(d.angles[1], 1)}° · γ ${fmt(d.angles[2], 1)}°`]);
  rows.push(['셀', `${CELL[d.cell_kind] || d.cell_kind} · 원자 ${d.species.length}개`]);
  if (P.density != null) rows.push(['밀도', `${fmt(P.density)} g/cm³`]);
  if (P.band_gap != null) rows.push(['밴드갭', P.is_metal || P.band_gap === 0 ? '0 eV (금속)' : `${fmt(P.band_gap)} eV (${P.is_gap_direct ? '직접' : '간접'})`]);
  if (P.energy_above_hull != null) rows.push(['E above hull', `${Math.round(P.energy_above_hull * 1000)} meV/atom${P.is_stable ? ' (안정)' : ''}`]);
  if (ORD[P.ordering]) rows.push(['자성', ORD[P.ordering]]);
  if (P.bulk_modulus_vrh) rows.push(['체적탄성률', `${fmt(P.bulk_modulus_vrh, 0)} GPa`]);
  if (Object.keys(P).length) notes.push('물성은 Materials Project의 DFT 계산값입니다. 밴드갭은 보통 실험값보다 작게 나옵니다.');
  const ex = d.extra || {};
  if (k === 'defect') {
    for (const c of ex.changes || []) rows.unshift([c.kind, c.kind === '치환' ? `${c.element} → ${c.new}` : `${c.element} 자리 비움`]);
    notes.unshift('구조 완화(DFT)를 하지 않은 기하학적 모델입니다.');
    if (d.highlight?.length) legend.push(['#ffd54a', '치환 원자']);
    if (ex.vacancies?.length) legend.push(['#ff6b6b', '빈 자리 (공공)']);
  }
  if (k === 'slab' && ex.slab) {
    const s = ex.slab;
    rows.unshift(['표면', `(${s.miller.join(' ')})`], ['층 수', `${s.layers}층`], ['진공', `${s.vacuum} Å`]);
    if (s.adsorbate) rows.splice(3, 0, ['흡착', `${s.adsorbate} · ${({ ontop: '꼭대기', bridge: '다리', hollow: '오목' })[s.site] || s.site} 자리`]);
    if (s.polar) notes.push('극성 표면입니다 (위·아래 끝면 조성이 다름).');
    notes.unshift('구조 완화·표면 재구성을 하지 않은 기하학적 모델입니다.');
    if (d.highlight?.length) legend.push(['#ffd54a', '흡착 분자']);
  }
  if (d.analysis) {
    const a = d.analysis;
    if (a.too_close_pairs?.length) notes.unshift(`원자 사이가 너무 가까운 곳이 ${a.too_close_pairs.length}군데 있습니다. 파일을 확인하세요.`);
    if (a.shortest_distance) rows.push(['최단 원자거리', `${fmt(a.shortest_distance, 3)} Å`]);
    if (a.coordination) rows.push(['배위수', Object.entries(a.coordination).map(([e, v]) => `${e} ${v.join('/')}`).join(' · ')]);
    if (a.density && !P.density) rows.push(['밀도', `${fmt(a.density)} g/cm³`]);
  }
  const sub = [d.formula, d.mp?.startsWith('mp-') ? d.mp : null, d.source].filter(Boolean).join(' · ');
  return { title: displayName(d), sub, badges, rows, notes, legend, desc: d.desc || '', topics: d.topics || [] };
}

// 지금 고른 Miller 면 정보 (XRD 패널·VR 공통)
export function planeView(d = cur()) {
  if (!hasPlanes(d)) return null;
  const I = planeInfo(d, S.hkl);
  return {
    hkl: hklText(S.hkl, d), info: I,
    line: !I ? '(000)은 면이 아닙니다' : `d = ${I.d.toFixed(3)} Å · 2θ = ${I.tth ? I.tth.toFixed(2) + '°' : '관측 불가'}`,
    F: !I ? '' : I.extinct ? '|F| ≈ 0 → 소멸 (회절 안 됨)' : `|F| = ${I.F.toFixed(1)} → 회절 허용`,
  };
}
