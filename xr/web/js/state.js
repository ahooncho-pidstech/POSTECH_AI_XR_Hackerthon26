// 앱 상태 하나를 웹 화면·VR 패널·3D 장면이 같이 본다. 바뀌면 emit(종류) → 구독자가 다시 그림.
//   'struct' 구조가 바뀜 · 'view' 표시 옵션 · 'agent' AI 패널 · 'twist' 모아레 각 · 'level' 답 수준 · 'data' 목록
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
  i: 0, level: (store.get('cx.level') || (store.get('cx.mode') === 'research' ? 'deep' : 'easy')) === 'deep' ? 'deep' : 'easy',
  cell: true, bonds: true, sup: false, axes: false, mirrors: false, poly: false, spin: true,
  plane: false, hkl: [1, 1, 1], twist: 5, xrd: true,
  // 팀 기능 이식: 오비탈(off|hybrid|pi|mo)·MO 번호(0부터), 역격자, 비교 상대 id, 측정 탭(xrd|saed|eels|sem)·정대축·고른 항목, 공정 애니메이션
  orb: 'off', mo: 0, recip: false, cmp: null, mtab: 'xrd', zone: null, msel: null, hlEl: null, proc: null,
  // 계산 탭 (calc.js): 펼친 카드(null|anal|cfg|relax|phonon), 배치 입력 {site, n, to}, 미리 보는 배치 번호, 분석 표에서 고른 자리 번호, 셀까지 풀기
  calc: null, calcForm: {}, cfgPrev: -1, analRow: -1, relaxCell: false,
  // 계산 탭이 3D에 그리는 것: 원자 색칠(el|wyckoff|cn|baur|ox), 강조할 원자 번호(calc.js가 정함), 포논 모드 애니메이션
  colorBy: 'el', selSites: [], phMode: -1, phAmp: 0.32, phPlay: true,
};
// 측정 결과(서버 /api/measure) 캐시: key `${mp}|${kind}|${zone}` → 결과 | 'loading' | {error}
export const MEAS = {};
// 셀 정밀 분석(/api/analyze), 포논(/api/phonon), 대칭 배치(/api/configs) 캐시 (key = d.mp)
export const ANAL = {};
export const PHON = {};
export const CFGS = {};
export const A = {
  sid: store.get('cx.sid') || null, busy: '', heard: '', err: '', rec: false, want: false,
  tts: store.get('cx.tts') !== '0', followups: [], thread: [], online: null, tokenRequired: false,
  relax: false, mlip: '', phonon: false,
};

export const cur = () => DATA[S.i];

export const KIND = {
  bulk: { label: '결정', icon: 'box' },
  upload: { label: '업로드', icon: 'file-up' },
  supercell: { label: '슈퍼셀', icon: 'grid-3x3' },
  defect: { label: '결함', icon: 'circle-dashed' },
  slab: { label: '표면', icon: 'layers-2' },
  moire: { label: '모아레', icon: 'blend' },
  molecule: { label: '분자', icon: 'atom' },
};
export const kindOf = d => d.kind || 'bulk';
export const hasXRD = d => !!d.extra?.xrd?.peaks?.length && ['bulk', 'upload'].includes(kindOf(d));
export const hasPlanes = d => ['bulk', 'upload', 'supercell'].includes(kindOf(d));
// 배위 다면체: 음이온(O·F·Cl·S…)이 있고 다른 원소가 있는 구조. 실제로 그릴 다면체가 있는지는 scene.js가 계산해 d._poly에 적는다
export const ANION = new Set(['O', 'F', 'Cl', 'Br', 'I', 'S', 'Se', 'Te', 'N']);
export const hasPoly = d => kindOf(d) !== 'moire' && (d._poly ?? (d.species.some(e => ANION.has(e)) && d.species.some(e => !ANION.has(e))));
export const isMol = d => kindOf(d) === 'molecule';
// 대칭 요소(방향): 결정(MP)·올린 결정(그 셀로 판정)·분자(질량중심 기준 점군)
export const hasSymmetry = d => !!(d.axes?.length || d.mirrors?.length) && ['bulk', 'upload', 'molecule'].includes(kindOf(d));
// 쇤플리스 점군 기호(분자): D6h → D₆ₕ 꼴, D*h → D∞h
export const schText = pg => String(pg || '').replace('*', '∞');
export const schHTML = pg => { const m = /^([A-Z])(.*)$/.exec(schText(pg)); return m ? `<i>${m[1]}</i>${m[2] ? `<sub>${m[2]}</sub>` : ''}` : ''; };

// AI 답 수준: 쉽게(학부 수업) / 자세히(연구). 화면과 도구는 같고 답의 깊이만 다르다
export function setLevel(l) { S.level = l; store.set('cx.level', l); emit('level'); }

let lastSel = null;     // 같은 구조(같은 객체)를 다시 고르면 그 구조용 보기(측정 탭·정대축·오비탈…)를 그대로 둔다
export function select(i, { quiet = false } = {}) {
  if (i < 0 || i >= DATA.length) return;
  S.i = i; const d = DATA[i], k = kindOf(d), same = d === lastSel; lastSel = d;
  if (k === 'moire') { S.spin = false; S.twist = d.extra.moire.angle; }
  if (!hasPlanes(d)) S.plane = false;
  if (!hasSymmetry(d)) S.axes = S.mirrors = false;
  if (!hasPoly(d)) S.poly = false;
  if (k !== 'bulk' && k !== 'upload') S.sup = false;
  if (!same) {      // 구조가 바뀌면 그 구조에만 맞는 보기는 끈다
    if (!(Array.isArray(d.orb) && d.orb.some(Boolean))) S.orb = 'off';
    if (!d.huckel && S.orb === 'mo') S.orb = 'off';
    S.mo = d.huckel ? d.huckel.homo : 0;
    if (!Array.isArray(d.lattice) || k === 'moire') S.recip = false;
    if (!/^mp-[0-9a-z]+$/.test(d.mp || '') && S.mtab !== 'xrd') S.mtab = 'xrd';
    S.msel = null; S.hlEl = null; S.zone = S.mtab === 'saed' ? [0, 0, 1] : null; S.proc = null;
    S.colorBy = 'el'; S.selSites = []; S.phMode = -1; S.cfgPrev = -1; S.analRow = -1;
    if (isHex(d) && S.hkl.join() === '1,1,1') S.hkl = [0, 0, 1];
  }
  if (S.cmp === d.mp) S.cmp = null;
  if (!quiet) emit('struct');
}
export const selectId = (id, o) => select(DATA.findIndex(d => d.mp === id), o);

export function addStructures(list, { replace = false } = {}) {   // replace: 같은 id를 고쳐 만든 것 (편집·되돌리기)
  for (const s of list || []) {
    const j = DATA.findIndex(x => x.mp === s.mp);
    // 새로고침 뒤 되살린 구조와 서버가 새로 준 구조의 id가 우연히 같으면, 되살린 쪽 id를 바꿔 둘 다 남긴다
    if (j >= 0 && DATA[j]._saved && !replace) {
      let n = 2; while (DATA.some(x => x.mp === `${s.mp}~${n}`)) n++;
      DATA[j].mp = DATA[j].id = `${s.mp}~${n}`; DATA[j]._saved = false; DATA.push(s);
    } else if (j >= 0) DATA[j] = s; else DATA.push(s);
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
  for (const [k, s] of [['cell', 'cell'], ['bonds', 'bonds'], ['supercell', 'sup'], ['axes', 'axes'], ['mirrors', 'mirrors'], ['polyhedra', 'poly'], ['spin', 'spin'], ['xrd', 'xrd']])
    if (typeof v[k] === 'boolean') S[s] = v[k];
  if (typeof v.twist === 'number') S.twist = Math.max(0, Math.min(30, v.twist));
  if (Array.isArray(v.plane)) { const p = v.plane.map(Number); if (p.some(x => x)) { S.hkl = p; S.plane = true; } else S.plane = false; if (S.msel?.hkl) S.msel = null; }
  const d = cur() || {};
  if (typeof v.orbitals === 'string') S.orb = v.orbitals === 'mo' && !d.huckel ? 'off' : v.orbitals;
  if (typeof v.mo === 'number' && d.huckel) S.mo = Math.max(0, Math.min(d.huckel.x.length - 1, Math.round(v.mo) - 1));   // 서버는 1부터
  if (typeof v.compare === 'string') S.cmp = v.compare && v.compare !== d.mp && DATA.some(x => x.mp === v.compare) ? v.compare : null;
  if (typeof v.reciprocal === 'boolean') S.recip = v.reciprocal && Array.isArray(d.lattice);
  if (v.measure?.kind) {          // AI가 측정 시뮬레이션을 띄움: 탭을 열고, 고른 (hkl)·원소를 강조
    const m = v.measure; S.xrd = true; S.mtab = m.kind;
    S.zone = m.kind === 'saed' ? (m.zone || [0, 0, 1]).map(Number) : null;
    S.msel = m.select || null; S.hlEl = m.select?.el || null;
    if (m.select?.hkl) { S.hkl = m.select.hkl.map(Number); S.plane = true; }
  }
}

// AI 답이 화면에서 바꾼 것: 답 전후 보기 상태를 비교해 "(2 2 0) 면 표시됨" 같은 줄과 바뀐 버튼 키를 만든다
export const viewSnap = () => ({ id: cur()?.mp, cell: S.cell, bonds: S.bonds, poly: S.poly, sym: S.axes || S.mirrors, axes: S.axes, mirrors: S.mirrors,
  plane: S.plane, hkl: S.hkl.join(' '), xrd: S.xrd, mtab: S.mtab, msel: JSON.stringify(S.msel), orb: S.orb, recip: S.recip, cmp: S.cmp, twist: S.twist, proc: !!S.proc });
const TAB = { xrd: 'XRD', saed: 'TEM 회절', eels: 'EELS', sem: 'SEM' };
export function viewChanges(a, b) {
  const list = [], keys = [], d = cur();
  const onoff = (k, name, key = k) => { if (a[k] !== b[k]) { list.push(`${name} ${b[k] ? '표시됨' : '숨김'}`); keys.push(key); } };
  if (a.id !== b.id && d) list.push(`${formulaText(d.formula) || d.name} 열림`);
  if (b.proc && !a.proc) list.push('공정 애니메이션 재생');
  onoff('cell', '단위 셀'); onoff('bonds', '결합'); onoff('poly', '다면체');
  if (a.axes !== b.axes) { list.push(`회전축 ${b.axes ? '표시됨' : '숨김'}`); keys.push('sym'); }
  if (a.mirrors !== b.mirrors) { list.push(`거울면 ${b.mirrors ? '표시됨' : '숨김'}`); keys.push('sym'); }
  if (b.plane && (!a.plane || a.hkl !== b.hkl)) { list.push(`(${b.hkl}) 면 표시됨`); keys.push('plane'); }
  else if (a.plane && !b.plane) { list.push('면 숨김'); keys.push('plane'); }
  const sel = b.msel !== a.msel && b.msel !== 'null' ? JSON.parse(b.msel) : null;
  if (sel) { list.push(sel.el ? `${sel.el} 흡수단 선택됨` : b.mtab === 'saed' ? '회절점 선택됨' : `${TAB[b.mtab] || '측정'} 피크 선택됨`); keys.push('meas'); }
  else if (b.xrd && (!a.xrd || a.mtab !== b.mtab)) { list.push(`${TAB[b.mtab] || '측정'} 열림`); keys.push('meas'); }
  if (a.orb !== b.orb) { list.push(b.orb === 'off' ? '오비탈 숨김' : '오비탈 표시됨'); keys.push('orb'); }
  if (a.recip !== b.recip) { list.push(`역격자 ${b.recip ? '표시됨' : '숨김'}`); keys.push('recip'); }
  if (a.cmp !== b.cmp && b.cmp) list.push('나란히 비교');
  if (a.twist !== b.twist && d && kindOf(d) === 'moire') list.push(`꼬임각 ${b.twist.toFixed(2)}°`);
  return { list: [...new Set(list)], keys: [...new Set(keys)] };
}

// ---------- 화면에 보일 정보 (웹·VR 공통) ----------
// 이름 규칙: 별칭("Si:P 도핑") 대신 화학식 + 모델 설명(Kröger–Vink 비슷한 결함 표기)을 쓴다.
export const ORD = { NM: '비자성', FM: '강자성', AFM: '반강자성', FiM: '준강자성' };
const SITE = { ontop: '꼭대기', bridge: '다리', hollow: '오목' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SUBD = '₀₁₂₃₄₅₆₇₈₉';
export const parts = f => [...String(f || '').matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], m[2]]).filter(p => p[0]);
// 화학식: HTML(아래첨자 태그) / 평문(유니코드 아래첨자, VR·title용)
export const formulaHTML = f => parts(f).map(([e, n]) => esc(e) + (n && n !== '1' ? `<sub>${n}</sub>` : '')).join('') || esc(f);
export const formulaText = f => parts(f).map(([e, n]) => e + (n && n !== '1' ? [...n].map(c => SUBD[c]).join('') : '')).join('') || String(f || '');
// Hermann–Mauguin 기호: P4_2/mnm → P4₂/mnm, Fd-3m → Fd3̄m (HTML은 윗줄)
export function sgHTML(sg) {
  if (!sg || sg === '-') return '';
  return String(sg).replace(/-(\d)|(\d)_(\d)|([A-Za-z])/g, (m, bar, a, b, L) =>
    bar ? `<span class="ob">${bar}</span>` : a ? `${a}<sub>${b}</sub>` : `<i>${L}</i>`);
}
export const sgText = sg => (!sg || sg === '-') ? '' : String(sg).replace(/(\d)_(\d)/g, (m, a, b) => a + SUBD[b]);
const nameParts = n => { const m = /^(.*?)\s*\((.*)\)\s*$/.exec(n || ''); return m ? [m[1], m[2]] : [n || '', '']; };

// 목록·제목에 쓰는 이름: { f: 화학식, sub: 한 줄 설명(평문), subHTML }
export function label(d) {
  const k = kindOf(d), ex = d.extra || {};
  if (k === 'moire') { const m = ex.moire; return { f: '그래핀 이중층', fHTML: '<span class="ko">그래핀 이중층</span>', sub: '꼬인 이중층', subHTML: '꼬인 이중층' }; }
  const fH = formulaHTML(d.formula), fT = formulaText(d.formula);
  if (k === 'defect') {
    // 결함 표기 (Kröger–Vink): P_Si 치환, V_O 공공
    const tag = (c, h) => c.kind === '치환' ? (h ? `${esc(c.new)}<sub>${esc(c.element)}</sub> 치환` : `${c.element} 자리에 ${c.new}`) : (h ? `V<sub>${esc(c.element)}</sub> 공공` : `${c.element} 공공`);
    const ch = ex.changes || [];
    const txt = ch.map(c => tag(c, false)).join(', ') || '결함', html = ch.map(c => tag(c, true)).join(', ') || '결함';
    const rx = ex.relax ? ', 완화' : '';
    return { f: fT, fHTML: fH, sub: txt + rx, subHTML: html + rx };
  }
  if (k === 'slab' && ex.slab) {
    const s = ex.slab, host = (d.name || '').split('(')[0].trim() || d.formula;
    const t = `${host}(${s.miller.join('')}) 표면`;
    return { f: t, fHTML: `${formulaHTML(host)}(${s.miller.join('')}) <span class="ko">표면</span>`, sub: `${s.layers}층` + (s.adsorbate ? `, ${s.adsorbate} 흡착` : ''),
      subHTML: `${s.layers}층` + (s.adsorbate ? `, ${formulaHTML(s.adsorbate)} 흡착` : '') };
  }
  if (k === 'molecule') {
    const nm = d.source?.startsWith('업로드') ? (d.source || '').replace(/^업로드:\s*/, '') : (d.name && d.name !== d.formula ? d.name : '');
    const sub = nm || '분자';
    return { f: fT, fHTML: fH, sub, subHTML: esc(sub) };
  }
  if (d.found && !d.preset) {   // 검색으로 연 MP 결정: 결정계
    const sub = d.system || '';
    return { f: fT, fHTML: fH, sub, subHTML: esc(sub) };
  }
  if (k === 'upload') return { f: fT, fHTML: fH, sub: (d.source || '').replace(/^업로드:\s*/, '') || '올린 파일', subHTML: esc((d.source || '').replace(/^업로드:\s*/, '') || '올린 파일') };
  if (k === 'supercell') return { f: fT, fHTML: fH, sub: '슈퍼셀', subHTML: '슈퍼셀' };
  const [ko, type] = nameParts(d.name);
  // 이름 끝에 붙은 화학식(…석 ZnS, 육방정 질화붕소 h-BN)은 앞에 따로 보이므로 뺀다
  const tail = /\s+(\S+)$/.exec(ko), norm = t => t.replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]);
  const ko2 = tail && norm(tail[1]).replace(/^[a-z]-/, '') === d.formula ? ko.slice(0, tail.index) : ko;
  return { f: fT, fHTML: fH, sub: ko2, subHTML: esc(ko2), type };
}
export const displayName = d => label(d).f;

export const vol = d => { const [a, b, c] = d.lattice; return Math.abs(a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])); };
export const composition = d => { const n = {}; d.species.forEach(e => n[e] = (n[e] || 0) + 1); return n; };

// 정보 표: sections = [{ h: 제목, rows: [[이름, 값(평문), 값HTML?]] }], rows = 전체 평문 (VR용)
// 7.8e20 → '7.8 × 10²⁰'
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sciText = x => { const k = Math.floor(Math.log10(x)); return `${(x / 10 ** k).toFixed(1)} × 10${String(k).replace(/\d/g, c => SUP[c])}`; };
const sciHTML = x => { const k = Math.floor(Math.log10(x)); return `${(x / 10 ** k).toFixed(1)} × 10<sup>${k}</sup>`; };
export function facts(d = cur()) {
  const k = kindOf(d), P = d.props || {}, notes = [], legend = [], sec = [];
  const add = (h, rows) => { rows = rows.filter(Boolean); if (rows.length) sec.push({ h, rows }); };
  if (k === 'moire') {
    const m = d.extra.moire, L = moirePeriod(m.a, S.twist);
    add('모델', [['재료', m.name], ['격자 상수', `${m.a} Å`], ['층간 거리', `${m.interlayer} Å`], ['표시 범위', `지름 ${2 * m.radius} Å`]]);
    add('모아레', [['꼬임각', `${S.twist.toFixed(2)}°`], ['주기', isFinite(L) ? `${L.toFixed(1)} Å` : '없음'],
      m.magic_angle ? ['매직각', `${m.magic_angle}°`] : null]);
    notes.push('두 층을 완화 없이 겹친 모델입니다.');
    if (isFinite(L) && L > 2 * m.radius) notes.push('주기가 표시 범위보다 커서 무늬가 다 보이지 않습니다.');
    legend.push(['#1c7ed6', '아래층'], ['#e8590c', '위층']);
    return finish(d, sec, notes, legend);
  }
  if (k === 'molecule') return molFacts(d, add, sec, notes, legend);
  const ex = d.extra || {};
  if (k === 'defect') {
    const Ns = d.species.length + (ex.vacancies?.length || 0), nd = (ex.changes || []).length;
    add('모델', [...(ex.changes || []).map(c => c.kind === '치환' ? ['치환', `${c.element} 자리에 ${c.new}`] : ['공공', `${c.element} 자리`]),
      ['자리 수', `${Ns}개`], ['농도', `${(100 * nd / Ns).toFixed(2)}%`]]);
    const dl = ex.delta, rx = ex.relax;
    if (dl) {
      const e = Math.abs(dl.electrons), hole = dl.electrons < 0;
      add('바뀐 점', [
        ['종류', dl.type ? `${dl.type}형` : '운반자 없음'],
        dl.type ? [hole ? '내놓는 정공' : '내놓는 전자', `${e}개`] : null,
        dl.type ? ['운반자 농도', `${sciText(dl.carriers)} cm⁻³`, `${sciHTML(dl.carriers)} cm⁻³`] : null,
        ['밀도', `${dl.density[0].toFixed(3)} → ${dl.density[1].toFixed(3)} g/cm³`],
      ]);
      const es = dl.estimate, pct = x => `${(100 * x).toFixed(x > 0.995 ? 0 : x < 0.1 ? 1 : 0)}%`;
      if (es && !es.skipped && es.dopants?.length) {
        const nc = hole ? es.p : es.n, ion = Math.min(...es.dopants.map(x => x.ionized));
        add('반도체 통계 (300 K)', [
          [hole ? '실제 정공' : '실제 전자', `${sciText(nc)} cm⁻³`, `${sciHTML(nc)} cm⁻³`],
          ['이온화', `${pct(ion)}${es.dopants.some(x => x.metallic) ? ', 금속적 (Mott 농도 넘음)' : ''}`],
          ['이온화 에너지', es.dopants.map(x => `${x.el} ${(1000 * x.Ei0).toFixed(0)} meV`).join(', ')],
          ['페르미 준위', `E_F = ${es.EF.toFixed(2)} eV${es.degenerate ? ', 축퇴' : ''}`],
          es.typical ? ['10¹⁷ cm⁻³ 도핑이면', `이온화 ${pct(Math.min(...es.typical.ionized))}, ${hole ? '정공' : '전자'} ${sciText(hole ? es.typical.p : es.typical.n)} cm⁻³`,
            `이온화 ${pct(Math.min(...es.typical.ionized))}, ${hole ? '정공' : '전자'} ${sciHTML(hole ? es.typical.p : es.typical.n)} cm⁻³`, '10<sup>17</sup> cm⁻³ 도핑이면'] : null,
        ]);
        notes.push('모델 셀의 농도는 실제 도핑(10¹⁵~10¹⁹ cm⁻³)보다 훨씬 높아 거의 늘 모두 이온화됩니다. 실제 시료는 고용 한계·보상(예: GaN:Mg의 수소)으로 더 낮을 수 있습니다.');
      }
    }
    if (rx) {
      const mName = rx.model || '머신러닝 퍼텐셜';
      const rows = [
        ['최대 이동', `${rx.max_disp.toFixed(2)} Å, ${rx.max_el}`],
        ...rx.pairs.map(q => [`${q.label.replace(/V<sub>(\w+)<\/sub>/, '$1 공공')} 거리`, `${q.before.toFixed(2)} → ${q.after.toFixed(2)} Å`,
          null, `${q.label} 거리`]),
        rx.cell ? ['격자 변화', `${rx.cell.abc_before[0].toFixed(3)} → ${rx.cell.abc_after[0].toFixed(3)} Å`] : null,
        rx.cell ? ['부피 변화', `${rx.cell.vol_before.toFixed(1)} → ${rx.cell.vol_after.toFixed(1)} Å³ (${rx.cell.dvol_pct >= 0 ? '+' : ''}${rx.cell.dvol_pct}%)`] : null,
        ['에너지', `${Math.abs(rx.de).toFixed(2)} eV 낮아짐`],
      ];
      add('원자 위치 풀기', rows);
      notes.push(`${mName}로 ${rx.fixed_cell ? "셀을 고정하고 원자 위치를 풀었습니다" : "셀과 원자 위치를 함께 풀었습니다"} (DFT 아님).`);
      if (rx.max_disp >= 0.03) legend.push(['#1c7ed6', '이동 방향, 6배']);
    } else notes.push('구조 완화 전 모델입니다.');
    if (dl?.type) notes.push(dl.estimate?.dopants ? '운반자 농도는 모두 이온화된 상한, 반도체 통계는 이온화 에너지 표와 전하 중성식으로 푼 값입니다.' : '운반자 농도는 결함이 모두 이온화된다고 본 값입니다.');
    if (d.highlight?.length) legend.push(['#f59f00', '치환 원자']);
    if (ex.vacancies?.length) legend.push(['#e03131', '공공 자리']);
  } else if (ex.relax) {
    const rx = ex.relax, mName = rx.model || '머신러닝 퍼텐셜';
    add('원자 위치 풀기', [
      ['모델', mName],
      rx.cell ? ['격자 변화', `${rx.cell.abc_before[0].toFixed(3)} → ${rx.cell.abc_after[0].toFixed(3)} Å`] : null,
      rx.cell ? ['부피 변화', `${rx.cell.vol_before.toFixed(1)} → ${rx.cell.vol_after.toFixed(1)} Å³ (${rx.cell.dvol_pct >= 0 ? '+' : ''}${rx.cell.dvol_pct}%)`] : null,
      ['최대 이동', `${rx.max_disp.toFixed(3)} Å, ${rx.max_el}`],
      ['에너지', `${Math.abs(rx.de).toFixed(3)} eV 낮아짐`],
    ]);
    notes.push(`${mName}로 ${rx.fixed_cell ? '셀을 고정하고 완화했습니다' : '셀과 원자를 함께 완화했습니다'} (DFT 아님).`);
  }
  if (k === 'slab' && ex.slab) {
    const s = ex.slab;
    add('슬랩', [['표면', `(${s.miller.join(' ')})`], ['층 수', `${s.layers}층`], ['진공', `${s.vacuum} Å`],
      s.adsorbate ? ['흡착', `${s.adsorbate}, ${SITE[s.site] || s.site} 자리`, `${formulaHTML(s.adsorbate)}, ${SITE[s.site] || s.site} 자리`] : null,
      ['극성', s.polar ? '있음' : '없음']]);
    notes.push('구조 완화 전 모델입니다.');
    if (d.highlight?.length) legend.push(['#f59f00', '흡착 분자']);
  }
  const C = composition(d), N = d.species.length;
  add('격자', [
    ['a, b, c', `${fmt(d.abc[0], 4)}, ${fmt(d.abc[1], 4)}, ${fmt(d.abc[2], 4)} Å`],
    ['α, β, γ', `${fmt(d.angles[0], 2)}°, ${fmt(d.angles[1], 2)}°, ${fmt(d.angles[2], 2)}°`],
    ['부피', `${fmt(vol(d), 1)} Å³`],
    ['셀', { conventional: '관용 셀', primitive: '기본 셀', as_is: '원본 셀' }[d.cell_kind] || d.cell_kind],
  ]);
  add('대칭', [
    d.spacegroup && d.spacegroup !== '-' ? ['공간군', `${sgText(d.spacegroup)}, ${d.sg_number}번`, `${sgHTML(d.spacegroup)}, ${d.sg_number}번`] : null,
    d.pointgroup && d.pointgroup !== '-' ? ['점군', d.pointgroup, sgHTML(d.pointgroup)] : null,
    d.system ? ['결정계', d.system] : null,
    hasSymmetry(d) ? ['회전축', `${d.axes.length}개`] : null,
    hasSymmetry(d) ? ['거울면', `${d.mirrors.length}개`] : null,
    hasSymmetry(d) ? ['반전 중심', d.inversion ? '있음' : '없음'] : null,
  ]);
  const fu = parts(d.formula).reduce((a, [, n]) => a + (+n || 1), 0), Zf = k === 'bulk' && fu ? N / fu : 0;
  add('조성', [['원자 수', `${N}개`], ...Object.entries(C).map(([e, n]) => [e, `${n}개, ${(100 * n / N).toFixed(1)}%`])]);
  if (Object.keys(P).length) {
    const eh = P.energy_above_hull != null ? Math.round(P.energy_above_hull * 1000) : null;
    add('계산값', [
      P.density != null ? ['밀도', `${fmt(P.density, 2)} g/cm³`] : null,
      P.band_gap != null ? ['밴드갭', P.is_metal || P.band_gap === 0 ? '금속' : `${fmt(P.band_gap, 2)} eV, ${P.is_gap_direct ? '직접' : '간접'}`] : null,
      eh != null ? ['안정성', eh === 0 ? '안정' : `준안정, +${eh} meV/원자`] : null,
      P.formation_energy_per_atom != null && Object.keys(C).length > 1 ? ['생성 에너지', `${fmt(P.formation_energy_per_atom, 2)} eV/원자`] : null,
      ORD[P.ordering] ? ['자성', ORD[P.ordering]] : null,
      P.bulk_modulus_vrh ? ['체적탄성률', `${fmt(P.bulk_modulus_vrh, 0)} GPa`] : null,
    ]);
    notes.push('DFT 계산값입니다. 밴드갭은 실제보다 작게 나옵니다.');
  }
  if (d.analysis) {
    const a = d.analysis;
    if (a.too_close_pairs?.length) notes.unshift(`너무 가까운 원자 쌍이 ${a.too_close_pairs.length}개 있습니다. 파일을 확인하세요.`);
    add('분석', [a.shortest_distance ? ['최단 거리', `${fmt(a.shortest_distance, 3)} Å`] : null,
      a.coordination ? ['배위수', Object.entries(a.coordination).map(([e, v]) => `${e} ${v.join(', ')}`).join(', ')] : null,
      a.density && P.density == null ? ['밀도', `${fmt(a.density, 3)} g/cm³`] : null]);
  }
  return finish(d, sec, notes, legend);
}
function molFacts(d, add, sec, notes, legend) {
  const P = d.props || {}, a = d.analysis || {}, N = d.species.length, C = composition(d);
  const xyz = d.xyz, span = [0, 1, 2].map(k => Math.max(...xyz.map(p => p[k])) - Math.min(...xyz.map(p => p[k])));
  add('분자', [['원자 수', `${N}개`], P.mw ? ['분자량', `${fmt(+P.mw, 2)} g/mol`] : null,
    d.pointgroup && d.pointgroup !== '?' ? ['점군', schText(d.pointgroup), schHTML(d.pointgroup)] : null,
    ['크기', (() => { const w = span.filter(v => v > 0.05);      // 평면·직선 분자는 0인 방향을 빼고 모양을 적는다
      return w.length ? w.map(v => fmt(v, 1)).join(' × ') + ' Å' : '원자 하나'; })()],
    ['모양', (() => { const w = span.filter(v => v > 0.05).length; return w === 3 ? '입체' : w === 2 ? '평면' : w === 1 ? '직선' : '점'; })()],
    hasSymmetry(d) ? ['회전축', `${d.axes.length}개`] : null, hasSymmetry(d) ? ['거울면', `${d.mirrors.length}개`] : null,
    hasSymmetry(d) ? ['반전 중심', d.inversion ? '있음' : '없음'] : null]);
  const bt = {}; const SYM = ['–', '=', '≡'];
  for (const [i, j, o] of d.bonds || []) { const [x, y] = [d.species[i], d.species[j]].sort(); const key = `${x}${SYM[(o || 1) - 1]}${y}`; bt[key] = (bt[key] || 0) + 1; }
  add('결합', Object.entries(bt).map(([k, n]) => [k, `${n}개`]));
  if (d.hyb_text) add('혼성', [['혼성', d.hyb_text]]);
  add('조성', Object.entries(C).map(([e, n]) => [e, `${n}개, ${(100 * n / N).toFixed(1)}%`]));
  if (a.too_close_pairs?.length) notes.unshift(`너무 가까운 원자 쌍이 ${a.too_close_pairs.length}개 있습니다. 파일을 확인하세요.`);
  if (a.fragments > 1) notes.push(`서로 떨어진 조각이 ${a.fragments}개 있습니다.`);
  if (a.bonds_guessed) notes.push('결합은 원자 사이 거리로 추정했습니다.');
  return finish(d, sec, notes, legend);
}
function finish(d, sec, notes, legend) {
  const L = label(d), k = kindOf(d);
  const src = d.extra?.edit ? '직접 편집' : /^mp-[0-9a-z]+$/.test(d.mp || '') ? d.mp : k === 'upload' || d.source?.startsWith('업로드') ? '내 파일' : d.source === 'PubChem' ? 'PubChem' : d.preset && d.demo ? '예시' : d.preset ? '' : 'AI가 만듦';
  const rows = sec.flatMap(s => s.rows.map(r => [r[0], r[1]]));
  return { title: L.f, titleHTML: L.fHTML, sub: L.sub, subHTML: L.subHTML, src, sections: sec, rows, notes, legend,
    badges: [KIND[k]?.label || k], desc: d.desc || '', topics: d.topics || [] };
}

// 지금 고른 Miller 면 정보 (XRD 패널·VR 공통)
export function planeView(d = cur()) {
  if (!hasPlanes(d)) return null;
  const I = planeInfo(d, S.hkl);
  return {
    hkl: hklText(S.hkl, d), info: I,
    line: !I ? '(0 0 0)은 면이 아닙니다' : `d = ${I.d.toFixed(3)} Å   2θ = ${I.tth ? I.tth.toFixed(2) + '°' : '없음'}`,
    F: !I ? '' : I.extinct ? '소멸' : `|F| = ${I.F.toFixed(1)}`,
  };
}
