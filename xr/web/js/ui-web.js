// 웹 화면 (PC·태블릿·휴대폰). 상태(state.js)를 그려 주고, 누르면 상태를 바꾼다.
// 영역마다 할 일 하나: 왼쪽 = 구조 고르기, 가운데 = 결정과 그 조작, 오른쪽 = AI / 속성.
import ICONS from '../vendor/icons.js';
import { S, A, DATA, ANAL, PHON, CFGS, cur, on, emit, select, toggle, setPlane, setTwist, kindOf, hasXRD, xrdBefore, hasPlanes, hasSymmetry, hasPoly,
  facts, planeView, label, sgHTML, ORD, vol, composition, parts, isMol, schHTML, formulaHTML } from './state.js';
import { EXAMPLES, WELCOME } from './content.js';
import { hklText, moirePeriod, isHex, fmt, ghostReflections } from './science.js';
import * as agent from './agent.js';
import { suggest, isElement, normSym } from './elements.js';
import * as lib from './library.js';
import { ORB_MODES, hasOrb, orbLegend, ORB_NOTE, moLevels, moEnergy, moLabel } from './orbitals.js';
import { MEAS_KINDS, svgSAED, svgEELS, svgSEM, measCaption } from './measure.js';
import { recipInfo } from './recip.js';
import { MEAS } from './state.js';
import * as sc3 from './scene.js';
import * as calc from './calc.js';
const isMP = d => /^mp-[0-9a-z]+$/.test(d?.mp || '');
const hasMeas = d => hasXRD(d) || (isMP(d) && ['bulk', 'upload'].includes(kindOf(d)));
const canRecip = d => Array.isArray(d?.lattice) && kindOf(d) !== 'moire';

export const ic = (n, s = 18, cls = '') => `<svg class="i ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
// 화학식·공간군·Miller 지수는 STIX Two(학술지 조판 글꼴)로
const F = h => `<span class="f">${h}</span>`, SG = sg => sg && sg !== '-' ? `<span class="sg">${sgHTML(sg)}</span>` : '';
const HKL = (hkl, d) => `<span class="f">${esc(hklText(hkl, d)).replace(/[-−](\d)/g, '<span class="ob">$1</span>')}</span>`;
let scene3d, ui = {
  right: 'ai', menu: false, more: false, exp: false, edit: null, rm: null, fq: '',
  rdfPair: 'total',
};
const phone = matchMedia('(max-width: 760px)'), narrow = matchMedia('(max-width: 1180px)');

export function initWeb(sceneApi) {
  scene3d = sceneApi;
  $('send').innerHTML = ic('arrow-up', 16);
  // 물질 찾기: 치는 대로 기본 결정에서 바로 찾고, 잠깐 멈추거나 Enter면 Materials Project에서 찾는다
  document.querySelector('#sForm .ic').innerHTML = ic('search', 15);
  let ft = 0;
  $('sq').addEventListener('input', e => { const q = e.target.value.trim(); ui.fq = q; clearTimeout(ft);
    if (!q) { agent.clearFind(); return; } renderLib(); if (A.online !== false && q.length >= 2) ft = setTimeout(() => agent.findMP(q), 550); });
  $('sForm').addEventListener('submit', e => { e.preventDefault(); clearTimeout(ft); const q = $('sq').value.trim(); ui.fq = q; if (q) agent.findMP(q); });
  document.querySelector('#sForm .clr').innerHTML = ic('x', 14);
  $('sq').addEventListener('keydown', e => { if (e.key === 'Escape') { $('sq').value = ''; ui.fq = ''; agent.clearFind(); $('sq').blur(); } });
  $('bvr').querySelector('.ic').innerHTML = ic('glasses', 15);
  $('bar').querySelector('.ic').innerHTML = ic('scan-eye', 15);
  document.addEventListener('click', onClick);
  // 계산 탭 입력: 고르는 칸은 calc.setForm이 늘 유효한 값으로 맞춘다
  $('pg-calc').addEventListener('change', e => { const k = e.target.dataset?.calc; if (k) calc.setForm({ [k]: k === 'n' ? +e.target.value : e.target.value }); });
  $('pg-calc').addEventListener('input', e => { if (e.target.id === 'phAmp') S.phAmp = Math.min(0.6, Math.max(0.08, +e.target.value || 0.32)); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (ui.menu || ui.more || ui.exp)) { ui.menu = ui.more = ui.exp = false; renderTools(); }
    if (e.key === 'Escape' && ui.edit) { closeEdit(); }
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (phone.matches || narrow.matches) { document.body.dataset.sheet = 'lib'; renderPanes(); } $('sq').focus(); return; }
    // 연구자용 단축키: Delete = 고른 원자 지우기(공공), Ctrl/Cmd+Z = 편집 되돌리기
    const p = scene3d.picked?.() || [], d = cur();
    if ((e.key === 'Delete' || e.key === 'Backspace') && p.length === 1 && agent.editable(d) && A.online) { e.preventDefault(); doEdit({ op: 'vac', site: p[0].j }); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && agent.edited(d)) { e.preventDefault(); agent.undoEdit(d); }
  });
  $('askForm').addEventListener('submit', e => { e.preventDefault(); const q = $('q'); if (q.value.trim()) agent.ask(q.value); q.value = ''; });
  setupMic(); setupUpload();
  phone.addEventListener('change', renderAll); narrow.addEventListener('change', renderAll);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(renderDrawer, 120); });
  on(kind => {
    if (kind === 'pick') { renderInfo(); return renderStatus(); }
    if (kind === 'relax') { renderInfo(); renderCalc(); return renderStatus(); }
    if (kind === 'calc' || kind === 'anal' || kind === 'sel' || kind === 'cfg' || kind === 'phonon') { renderCalc(); renderLegend(); return; }
    if (kind === 'agent') { renderAI(); renderServer(); renderCalc(); if (A.busy && narrow.matches && document.body.dataset.sheet !== 'ai') { document.body.dataset.sheet = 'ai'; renderPanes(); } return; }
    if (kind === 'twist' || kind === 'twist-live') return updateTwist();
    if (kind === 'view') { renderTools(); renderDrawer(); renderLegend(); renderInfo(); return; }
    if (kind === 'measure') { renderDrawer(); renderLegend(); return; }
    if (kind === 'proc') { renderTitle(); renderTools(); renderDrawer(); renderLegend(); renderStatus(); renderPanes(); return; }
    renderAll();
  });
  renderAll();
}
function renderAll() {
  renderPanes(); renderLib(); renderInfo(); renderCalc(); renderTitle(); renderTools(); renderLegend(); renderDrawer(); renderAI(); renderServer(); renderStatus();
}

// ---------- 상단 ----------
function renderServer() {
  const el = $('srv'); el.className = 'srv ' + (A.online ? 'on' : A.online === false ? 'off' : '');
  el.querySelector('.txt').textContent = A.online ? 'AI 연결됨' : A.online === false ? 'AI 연결 안 됨' : '';
  el.title = A.online === false ? '구조는 계속 볼 수 있습니다.' : '';
}
export function setXRButtons({ vr, ar }) {
  // Quest는 AR(패스스루)이 기본: 현실 공간에 결정을 띄운다. VR 버튼은 AR이 안 되는 기기에서만 (어두운 가상 공간보다 읽기 쉽다)
  $('bvr').disabled = !vr; $('bar').disabled = !ar;
  $('bvr').hidden = !!ar;
  $('bar').classList.toggle('primary', !!ar);
  if (ar) $('bar').title = '내 공간에 결정 띄우기 (Meta Quest)';
  if (!vr && !ar) $('bvr').title = 'Meta Quest 브라우저에서 사용할 수 있습니다.';
}

// ---------- 패널 전환 (넓은 화면: 오른쪽 탭 / 좁은 화면: 아래·옆 시트 탭) ----------
function sheetPages() {
  const d = cur(), p = [['ai', 'AI'], ['lib', '구조'], ['info', '속성'], ['calc', '계산']];
  if (phone.matches) { if (S.proc) p.push(['xrd', '공정']); else if (kindOf(d) === 'moire') p.push(['xrd', '꼬임각']); else if (hasMeas(d)) p.push(['xrd', '측정']); else if (hasPlanes(d)) p.push(['xrd', '면']); }
  return p;
}
function renderPanes() {
  let sheet = document.body.dataset.sheet;
  const pages = sheetPages();
  if (!pages.some(p => p[0] === sheet)) sheet = document.body.dataset.sheet = 'ai';
  $('sheetTabs').innerHTML = pages.map(([k, t]) => `<button class="${sheet === k ? 'on' : ''}" data-act="sheet:${k}">${t}</button>`).join('');
  const pane = narrow.matches ? (sheet === 'lib' ? 'ai' : sheet) : ui.right;
  const tools = pane === 'ai' ? `<span class="spacer"></span><button class="ib sm" data-act="reset-chat" title="새 대화" aria-label="새 대화">${ic('rotate-ccw', 15)}</button>` : '';
  $('rightTabs').innerHTML = [['ai', 'AI'], ['info', '속성'], ['calc', '계산']].map(([k, t]) => `<button class="${ui.right === k ? 'on' : ''}" data-act="right:${k}">${t}</button>`).join('') + tools;
  $('pane-ai').hidden = pane !== 'ai'; $('pane-info').hidden = pane !== 'info'; $('pane-calc').hidden = pane !== 'calc'; $('pane-xrd').hidden = pane !== 'xrd';
  const dr = $('drawer');
  if (phone.matches) { if (dr.parentElement.id !== 'pg-xrd') $('pg-xrd').appendChild(dr); dr.classList.add('in-sheet'); }
  else if (dr.parentElement.id !== 'viewport') { $('viewport').insertBefore(dr, $('status')); dr.classList.remove('in-sheet'); }
}

// ---------- 왼쪽: 구조 목록 ----------
// 한 줄 = 화학식 · 이름(회색) · 공간군. 고른 줄만 설명이 펼쳐진다.
const item = (d, i) => {
  const L = label(d), k = kindOf(d), on = S.i === i;
  const r = k === 'moire' ? `<span class="f">θ</span> ${d.extra.moire.angle}°` : k === 'molecule' ? (d.pointgroup && d.pointgroup !== '?' ? `<span class="sg">${schHTML(d.pointgroup)}</span>` : '') : SG(d.spacegroup);
  const name = k === 'bulk' ? esc(L.sub) : '';
  const cmp = !on && k !== 'moire' && cur() && kindOf(cur()) !== 'moire' && !S.proc
    ? `<button class="cmpb ${S.cmp === d.mp ? 'on' : ''}" data-act="cmp:${esc(d.mp)}" title="${S.cmp === d.mp ? '비교 끄기' : '나란히 비교'}">${S.cmp === d.mp ? '비교 중' : '비교'}</button>` : '';
  return `<div class="lr">${cmp}<button class="li ${on ? 'on' : ''}" data-act="sel:${i}"><b>${F(L.fHTML)}</b><span class="nm">${name}</span><span class="r">${r}</span>${on && k !== 'bulk' ? `<small>${L.subHTML}</small>` : ''}</button></div>`;
};
const group = (title, rows, extra = '') => rows ? `<div class="grp"><div class="sec">${title}${extra}</div>${rows}</div>` : '';
function renderLib() {
  const idx = DATA.map((d, i) => [d, i]);
  const bulk = idx.filter(([d]) => d.preset && kindOf(d) === 'bulk').map(([d, i]) => item(d, i)).join('');
  const demos = idx.filter(([d]) => d.preset && !['bulk', 'moire'].includes(kindOf(d))).map(([d, i]) => item(d, i)).join('');
  const moire = idx.filter(([d]) => kindOf(d) === 'moire').map(([d, i]) => item(d, i)).join('');
  const rmRow = d => `<button class="ask-link rm ${ui.rm === d.mp ? 'sure' : ''}" data-act="rm:${esc(d.mp)}">${ic('trash-2', 13)}${ui.rm === d.mp ? '한 번 더 눌러 삭제' : '목록에서 삭제'}</button>`;
  const mine = idx.filter(([d]) => !d.preset).map(([d, i]) => item(d, i) + (S.i === i ? rmRow(d) : '')).join('');
  $('libHead').innerHTML = `<h2>구조</h2><button class="btn sm" data-act="upload" title="CIF, POSCAR, XYZ">${ic('file-up', 14)}파일 열기</button>`;
  let h = findGroup();
  h += group('내 구조', mine || `<p class="empty">열거나 만든 구조가 여기에 표시됩니다.</p>`);
  h += group('결정', bulk);
  h += group('예시', demos + moire);
  $('pg-lib').innerHTML = h;
}

// 찾기 결과: 기본 결정에서 맞는 것(바로) + Materials Project 후보(E_hull 순: 안정한 상이 위)
function findGroup() {
  const q = ui.fq; if (!q) return '';
  const low = q.toLowerCase().replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]);
  const local = DATA.map((d, i) => [d, i]).filter(([d]) => d.preset && kindOf(d) !== 'moire' &&
    [d.key, d.name, d.formula, d.mp].some(t => String(t || '').toLowerCase().replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]).includes(low)));
  const Fd = A.find?.q === q ? A.find : null, R = Fd?.res;
  let rows = local.map(([d, i]) => item(d, i)).join('');
  const shown = new Set(local.map(([d]) => d.mp));
  if (R) rows += R.candidates.filter(c => !shown.has(c.mp_id)).map(c => {
    const j = DATA.findIndex(d => d.mp === c.mp_id), on = j >= 0 && S.i === j, busy = A.opening === c.mp_id;
    const eh = c.e_hull == null ? '' : Math.round(c.e_hull * 1000) === 0 ? '<span class="st">안정</span>' : `+${Math.round(c.e_hull * 1000)} meV`;
    const gap = c.band_gap == null ? '' : c.band_gap < 0.01 ? '금속' : `갭 ${fmt(c.band_gap, 2)} eV`;
    const meta = [eh, gap].filter(Boolean).map(x => `<span>${x}</span>`).join('');
    return `<button class="li fr ${on ? 'on' : ''} ${busy ? 'busy' : ''}" data-act="open:${esc(c.mp_id)}" title="${esc(c.mp_id)}, 원자 ${c.nsites}개${c.theoretical ? ', 계산으로만 알려진 구조' : ''}"><b>${F(formulaHTML(c.formula))}</b><span class="nm">${meta}</span><span class="r">${busy ? ic('loader-circle', 13, 'spin') : SG(c.spacegroup)}</span></button>`;
  }).join('');
  let foot = '';
  if (Fd?.busy) foot = `<div class="find-wait">${ic('loader-circle', 13, 'spin')}검색 중…</div>`;
  else if (Fd?.err) foot = `<p class="find-note ${local.length ? '' : 'err'}">${esc(Fd.err)}</p>`;
  else if (R) foot = R.total > R.candidates.length ? `<p class="find-note">안정한 순서로 ${R.candidates.length}개를 표시합니다.</p>` : '';
  else if (A.online === false) foot = `<p class="find-note">오프라인에서는 기본 결정만 검색합니다.</p>`;
  else if (q.length < 2) foot = '';
  else foot = `<p class="find-note">Enter 키를 누르면 Materials Project에서 검색합니다.</p>`;
  if (!rows && !foot) foot = `<p class="find-note">Enter 키를 누르면 Materials Project에서 검색합니다.</p>`;
  const tag = R?.query.via ? esc(R.query.value) : '';
  return `<div class="grp find"><div class="sec"><span>검색 결과</span><span>${tag}</span></div>${rows}${foot}</div>`;
}

// ---------- 속성 ----------
// 구조 보고서 한 장: 이름 → (모델 정보) → 단위격자 → 대칭 → 조성 → 원자 위치 → 계산 물성 → 설명.
// 표·숫자 위주, 같은 값은 한 번만, 접는 칸은 길어지는 원자 위치 하나만.
function renderInfo() {
  const d = cur(), Fx = facts(d), k = kindOf(d), P = d.props || {};
  const sec = (h, body, aside = '') => `<section class="is"><h3>${h}${aside ? `<span>${aside}</span>` : ''}</h3>${body}</section>`;
  const kv = rows => `<dl class="kv">${rows.map(r => `<dt>${r[3] || esc(r[0])}</dt><dd>${r[2] ? r[2].replace(/<i>/g, '<i class="f">') : esc(r[1])}</dd>`).join('')}</dl>`;
  const I = (x, v) => `<i class="f">${x}</i> = ${v}`;
  // 머리: 화학식, 이름, 공간군과 번호, 결정계, 출처
  const src = /^mp-[0-9a-z]+$/.test(d.mp || '') ? `<a href="https://next-gen.materialsproject.org/materials/${encodeURIComponent(d.mp)}" target="_blank" rel="noopener">${esc(d.mp)} ↗</a>` : Fx.src ? `<span>${esc(Fx.src)}</span>` : '';
  const sg = isMol(d) ? (d.pointgroup && d.pointgroup !== '?' ? `<span class="sg">${schHTML(d.pointgroup)}</span><span>점군</span>` : '')
    : d.spacegroup && d.spacegroup !== '-' ? `${SG(d.spacegroup)}<span>${d.sg_number}번</span>` : '';
  let h = `<header class="ih"><h2>${F(Fx.titleHTML)}</h2>${Fx.subHTML ? `<p>${Fx.subHTML}</p>` : ''}
    <p class="meta">${sg}${d.system && !isMol(d) && k !== 'moire' ? `<span>${esc(d.system)}</span>` : ''}${src ? `<span class="src">${src}</span>` : ''}</p></header>`;
  const warn = k === 'moire' ? [] : Fx.notes.filter(n => /모델|가까운|조각/.test(n));
  if (warn.length) h += `<p class="note">${warn.map(esc).join(' ')}</p>`;
  for (const s of Fx.sections.filter(s => /^(모델|슬랩|모아레)$/.test(s.h))) h += sec(s.h, kv(s.rows));
  // 바뀐 점 + 원자 위치 풀기 (결함 모델): 편집이 무엇을 바꿨는지 숫자로
  const chg = Fx.sections.find(s => s.h === '바뀐 점'), rlx = Fx.sections.find(s => s.h === '원자 위치 풀기');
  if (chg) h += sec('바뀐 점', kv(chg.rows));
  if (rlx) h += sec('원자 위치 풀기', kv(rlx.rows), d.extra?.relax?.model || A.mlip || 'MLIP');
  if (k === 'molecule') { $('pg-info').innerHTML = h + molInfo(d, Fx, sec, kv); return; }
  if (k === 'moire') {
    const info = Fx.notes.filter(n => !warn.includes(n));
    if (info.length) h += `<p class="foot is">${info.map(esc).join(' ')}</p>`;
    $('pg-info').innerHTML = h; return;
  }
  // 고른 면: 서랍에는 2θ와 d만, 나머지는 여기
  const PV = S.plane && hasPlanes(d) ? planeView(d) : null;
  if (PV?.info) {
    const pk = d.extra?.xrd?.peaks?.find(p => Math.abs(p.d - PV.info.d) < 2e-3);
    h += `<section class="is sel"><h3><span class="hk">${HKL(S.hkl, d)} 면</span></h3>${kv([
      ['면간 거리', '', I('d', `${PV.info.d.toFixed(3)} Å`)],
      ['회절각', '', PV.info.tth ? I('2<i>θ</i>', `${PV.info.tth.toFixed(2)}°`).replace('<i class="f">2<i>θ</i></i>', '<span class="f">2<i>θ</i></span>') : '관측 안 됨'],
      ['구조인자', '', PV.info.extinct ? '0 <span class="dim">소멸</span>' : `|<i class="f">F</i>| = ${PV.info.F.toFixed(1)}`],
      pk?.multiplicity ? ['다중도', `${pk.multiplicity}`] : null].filter(Boolean))}</section>`;
  }
  // 격자: 결정계가 정하지 않는 값만
  const N = d.species.length, fu = parts(d.formula).reduce((a, [, n]) => a + (+n || 1), 0);
  const rho = P.density ?? d.analysis?.density, [a, b, c] = d.abc, [al, be, ga] = d.angles;
  const L3 = v => `${v.toFixed(3)} Å`, A2 = v => `${v.toFixed(2)}°`, eq = (x, y) => Math.abs(x - y) < 1e-3, r = (x, v) => Math.abs(x - v) < .01;
  const rect = r(al, 90) && r(be, 90) && r(ga, 90), hexa = r(al, 90) && r(be, 90) && r(ga, 120) && eq(a, b);
  const abc = (...xs) => [['격자 상수', '', xs.map(([x, v]) => I(x, L3(v))).join('<br>')]];
  const lat = rect && eq(a, b) && eq(b, c) ? abc(['a', a]) : (rect && eq(a, b)) || hexa ? abc(['a', a], ['c', c]) : rect ? abc(['a', a], ['b', b], ['c', c])
    : [...abc(['a', a], ['b', b], ['c', c]), ['각도', '', [['α', al], ['β', be], ['γ', ga]].filter(([, v]) => !r(v, 90)).map(([x, v]) => I(x, A2(v))).join('<br>')]];
  const cellKind = { conventional: '관용 셀', primitive: '기본 셀' }[d.cell_kind] || '';
  h += sec('격자', kv([...lat, ['부피', `${fmt(vol(d), 1)} Å³`], ['원자 수', `${N}개`], rho != null ? ['밀도', `${fmt(rho, 2)} g/cm³`] : null].filter(Boolean)), cellKind);
  // 대칭: 점군과 대칭 요소
  if (hasSymmetry(d)) {
    const ord = {}; d.axes.forEach(x => ord[x.n] = (ord[x.n] || 0) + 1);
    const ax = Object.keys(ord).sort((x, y) => y - x).map(n => `${n}회 ${ord[n]}개`).join(', ') || '없음';
    h += sec('대칭', kv([d.pointgroup && d.pointgroup !== '-' ? ['점군', '', SG(d.pointgroup)] : null, ['회전축', ax],
      ['거울면', d.mirrors.length ? `${d.mirrors.length}개` : '없음'], ['반전 중심', d.inversion ? '있음' : '없음']].filter(Boolean)));
  }
  // 조성: 원소가 둘 이상일 때만
  const C = composition(d), els = Object.keys(C);
  if (els.length > 1) h += sec('조성', `<div class="cbar">${els.map(e => `<i style="flex:${C[e]};background:${esc(d.colors?.[e] || '#adb5bd')}"></i>`).join('')}</div>
    <ul class="clist">${els.map(e => `<li><i style="background:${esc(d.colors?.[e] || '#adb5bd')}"></i><span class="f">${esc(e)}</span><b>${C[e]}</b><span class="dim">${(100 * C[e] / N).toFixed(1)}%</span></li>`).join('')}</ul>`);
  // 원자 자리: 대칭으로 같은 자리는 한 줄. 모든 좌표는 펼쳐서
  const hl = new Set(d.highlight || []);
  const rows = d.species.map((e, i) => `<tr${hl.has(i) ? ' class="hl"' : ''}><td><span class="f">${esc(e)}</span><sub>${i + 1}</sub></td>${d.frac[i].map(v => `<td>${(((v % 1) + 1) % 1).toFixed(4)}</td>`).join('')}</tr>`).join('');
  const all = `<table class="pos"><thead><tr><th></th><th><i class="f">x</i></th><th><i class="f">y</i></th><th><i class="f">z</i></th></tr></thead><tbody>${rows}</tbody></table>`;
  if (d.sites?.length) {
    const ws = `<table class="ws">${d.sites.map(w => `<tr><td><i style="background:${esc(d.colors?.[w.el] || '#adb5bd')}"></i><span class="f">${esc(w.el)}</span></td>`
      + `<td class="w">${esc(w.w).replace(/([a-z]+)$/, '<i class="f">$1</i>')}</td><td>${d.frac[w.i].map(fracText).join(', ')}</td></tr>`).join('')}</table>`;
    h += sec('원자 자리', `${ws}<details class="all"><summary>${N}개 모두 보기 ${ic('chevron-down', 13)}</summary>${all}</details>`, '분수 좌표');
  } else h += N <= 16 ? sec('원자 위치', all, '분수 좌표') : `<section class="is"><details><summary><h3>원자 위치<span>${N}개 ${ic('chevron-down', 13)}</span></h3></summary>${all}</details></section>`;
  // 계산값 (MP, DFT)
  if (Object.keys(P).length) {
    const eh = P.energy_above_hull != null ? Math.round(P.energy_above_hull * 1000) : null;
    const pr = [P.band_gap != null ? ['밴드갭', '', P.is_metal || P.band_gap === 0 ? '금속' : `${fmt(P.band_gap, 2)} eV <span class="dim">${P.is_gap_direct ? '직접' : '간접'}</span>`] : null,
      eh != null ? ['안정성', '', eh === 0 ? '안정' : `준안정 <span class="dim">+${eh} meV/원자</span>`] : null,
      P.formation_energy_per_atom != null && els.length > 1 ? ['생성 에너지', `${fmt(P.formation_energy_per_atom, 2)} eV/원자`] : null,
      ORD[P.ordering] ? ['자성', ORD[P.ordering]] : null,
      P.bulk_modulus_vrh ? ['체적탄성률', `${fmt(P.bulk_modulus_vrh, 0)} GPa`] : null].filter(Boolean);
    if (pr.length) h += sec('계산값', kv(pr) + `<p class="foot">DFT 계산값입니다. 밴드갭은 실제보다 작게 나옵니다.</p>`, 'Materials Project');
  }
  const an = Fx.sections.find(s => s.h === '분석');
  if (an) h += sec('분석', kv(an.rows.filter(r => r[0] !== '밀도')));
  $('pg-info').innerHTML = h;
}

// ---------- 계산 탭: 카드 넷 중 하나만 펼친다. 무엇을 할 수 있는지와 입력 규칙은 calc.js ----------
function renderCalc() {
  const el = $('pg-calc'); if (!el) return;
  const d = cur();
  if (!d || !calc.crystal(d)) { el.innerHTML = `<p class="calc-empty">결정 구조에서 계산할 수 있습니다.</p>`; return; }
  if (S.calc === 'anal' && !ANAL[d.mp] && (A.online === true || agent.offlineHas('analyze', d.mp))) queueMicrotask(() => agent.analyzeStructure(cur()));
  const sy = el.parentElement.scrollTop;
  el.innerHTML = calc.tools(d).map(t => {
    const open = S.calc === t.key && t.ok;
    return `<section class="ct${open ? ' open' : ''}${t.ok ? '' : ' off'}">`
      + `<button class="ct-h" data-act="calc:${t.key}" ${t.ok ? '' : 'disabled'} aria-expanded="${open}"><span><b>${t.title}</b><small>${esc(t.ok ? t.sub : t.why)}</small></span>${t.ok ? ic('chevron-down', 15) : ''}</button>`
      + (open ? `<div class="ct-b">${CALC_BODY[t.key](d)}</div>` : '') + `</section>`;
  }).join('');
  el.parentElement.scrollTop = sy;
}
const spin = t => `<p class="busy-line">${ic('loader-circle', 13, 'spin')}${t}</p>`;
const wyHTML = w => esc(w).replace(/([a-z]+)$/, '<i class="f">$1</i>');
const CALC_BODY = {
  anal(d) {
    const an = ANAL[d.mp];
    if (!an || an === 'loading') return spin('계산 중…');
    if (an.error) return `<p class="err">${esc(an.error)}</p><button class="btn sm" data-act="anal-run">다시 계산</button>`;
    let h = `<div class="r-row"><span class="rl">색</span><span class="seg">${calc.colorModes(an).map(([k, t]) => `<button class="${S.colorBy === k ? 'on' : ''}" data-act="color:${k}">${t}</button>`).join('')}</span></div>`;
    const rows = [];
    if (an.units?.label) rows.push(['차원', esc(an.units.label.replace(/·/g, ' '))]);
    if (an.units?.layers) rows.push(['층', `${esc(an.units.layers.axis)}축, 층 사이 ${an.units.layers.gap} Å`]);
    const sc = calc.symScan(an);
    if (sc.length) rows.push(['허용 오차별 대칭', sc.map(x => `<span class="sg">${sgHTML(x.symbol)}</span> <small class="dim">${x.symprec}</small>`).join(' → ')]);
    if (rows.length) h += `<dl class="kv r-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    if (an.note) h += `<p class="foot">${esc(an.note)}</p>`;
    if (an.sites?.length) {
      const baur = an.sites.some(s => (s.baur || 0) > 0.001);
      h += `<h4 class="ct-sub">자리<span>누르면 3D에 표시</span></h4><table class="rtbl pick"><thead><tr><th>자리</th><th>배위</th><th>모양</th><th>결합 Å</th>${baur ? '<th>뒤틀림</th>' : ''}</tr></thead><tbody>`
        + an.sites.map((s, i) => `<tr class="${S.analRow === i ? 'on' : ''}" data-act="arow:${i}"><td><span class="f">${esc(s.el)}</span> ${wyHTML(s.wyckoff || '')}</td>`
          + `<td>${s.cn ?? '—'}</td><td>${esc(s.shape || '—')}</td><td>${s.bond != null ? s.bond.toFixed(3) : '—'}</td>${baur ? `<td>${s.baur != null ? s.baur.toFixed(3) : '—'}</td>` : ''}</tr>`).join('')
        + `</tbody></table>`;
    }
    if (an.bonds?.length) {
      h += `<h4 class="ct-sub">결합</h4><table class="rtbl"><thead><tr><th>쌍</th><th>수</th><th>평균 Å</th><th>범위</th></tr></thead><tbody>`
        + an.bonds.map(b => `<tr><td><span class="f">${esc(b.pair)}</span>${b.homo ? ' <small>같은 원소</small>' : ''}</td><td>${b.n}</td><td>${b.mean.toFixed(3)}</td>`
          + `<td>${b.max - b.min < 0.0005 ? '—' : `${b.min.toFixed(3)}–${b.max.toFixed(3)}`}</td></tr>`).join('')
        + `</tbody></table>`;
    }
    if (an.rdf?.r?.length) h += rdfSVG(an.rdf);
    return h;
  },
  cfg(d) {
    const b = calc.batch(d);
    if (!b.ok) return `<p class="err">${esc(b.why)}</p>`;
    const r = calc.result(d), busy = !!r?.loading, m3 = b.scale ** 3;
    const o = (v, l, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${l}</option>`;
    const grp = g => b.toOpts.filter(x => x.group === g).map(x => o(x.v, x.label, x.v === b.to)).join('');
    const siteSel = `<select class="cs" data-calc="site" aria-label="바꿀 자리">${b.sites.map(s => o(s.key, `${esc(s.name)} (${s.idx.length * m3})`, s.key === b.site.key)).join('')}</select>`;
    const nSel = `<select class="cs" data-calc="n" aria-label="개수">${b.nOpts.map(n => o(n, n, n === b.n)).join('')}</select>`;
    const toSel = `<select class="cs f" data-calc="to" aria-label="바꿀 원소">${o('vac', '빈자리', b.to === 'vac')}<optgroup label="추천">${grp('추천')}</optgroup><optgroup label="모든 원소">${grp('모든 원소')}</optgroup></select>`;
    let h = `<div class="sent"><span class="w">${siteSel}중</span><span class="w">${nSel}개를</span><span class="w">${toSel}로</span></div>`
      + `<div class="r-row"><span class="foot grow">${b.scale > 1 ? `${b.scale}×${b.scale}×${b.scale} 초격자, ` : ''}원자 ${b.Ntot}개, 경우의 수 ${b.combos.toLocaleString()}</span>`
      + `<button class="btn sm primary" data-act="cfg-run" ${busy || A.online !== true ? 'disabled' : ''}>${busy && !r.ranking ? ic('loader-circle', 13, 'spin') + '나열 중…' : '나열'}</button></div>`;
    if (!r) return h;
    if (r.error) return h + `<p class="err">${esc(r.error)}</p>`;
    if (!r.configs?.length) return h + (busy ? spin('나열 중…') : '');
    const rk = r.rank, two = b.n >= 2, prev = b.scale === 1;
    h += `<h4 class="ct-sub">서로 다른 배치 ${r.distinct}개<span>${r.total.toLocaleString()}가지 중${r.truncated ? `, 앞 ${r.configs.length}개` : ''}</span></h4>`
      + `<table class="rtbl${prev ? ' pick' : ''}"><thead><tr><th>#</th>${two ? '<th>가장 가까운 Å</th>' : ''}<th>같은 배치</th>${rk ? '<th>ΔE meV</th><th>300 K</th>' : ''}<th></th></tr></thead><tbody>`
      + r.configs.map((c, i) => `<tr class="${prev && S.cfgPrev === i ? 'on' : ''}"${prev ? ` data-act="cprev:${i}"` : ''}><td>${i + 1}</td>`
        + (two ? `<td>${c.distances?.length ? Math.min(...c.distances).toFixed(2) : '—'}</td>` : '') + `<td>${c.count}</td>`
        + (rk ? `<td>${c.e_meV_cell == null ? '—' : c.e_meV_cell === 0 ? '0' : '+' + c.e_meV_cell}</td><td>${c.boltzmann != null ? Math.round(c.boltzmann * 100) + '%' : '—'}</td>` : '')
        + `<td><button class="btn xs" data-act="copen:${i}" ${busy || A.editing ? 'disabled' : ''}>열기</button></td></tr>`).join('')
      + `</tbody></table>`;
    if (rk) h += `<p class="foot">${esc(rk.model)}로 셀을 고정하고 완화한 셀당 에너지 차이입니다 (${rk.seconds}초).</p>`;
    else if (A.relax && r.distinct <= calc.LIMIT.rank) h += `<button class="btn sm" data-act="cfg-rank" ${busy ? 'disabled' : ''}>${busy && r.ranking ? ic('loader-circle', 13, 'spin') + '순위 매기는 중…' : '에너지 순위 매기기'}</button>`;
    else if (A.relax) h += `<p class="foot">배치가 ${calc.LIMIT.rank}개 이하일 때 에너지 순위를 매길 수 있습니다.</p>`;
    h += `<p class="foot">${prev ? '줄을 누르면 3D에 표시됩니다. ' : ''}열기를 누르면 새 구조로 만듭니다.</p>`;
    return h;
  },
  relax(d) {
    if (d.extra?.relax) return `<p class="lead">이미 푼 구조입니다. 결과는 속성 탭에 있습니다.</p>`;
    const on = A.relaxing === d.mp;
    return `<p class="lead">원자를 힘이 0에 가까운 자리로 옮기고 새 구조로 저장합니다.</p>`
      + `<div class="r-row"><span class="seg"><button class="${S.relaxCell ? '' : 'on'}" data-act="rcell:0">셀 고정</button><button class="${S.relaxCell ? 'on' : ''}" data-act="rcell:1">셀도 함께</button></span>`
      + `<button class="btn sm primary" data-act="relax-run" ${A.relaxing ? 'disabled' : ''}>${on ? ic('loader-circle', 13, 'spin') + '계산 중…' : '시작'}</button></div>`
      + (A.relaxErr ? `<p class="err">${esc(A.relaxErr)}</p>` : '');
  },
  phonon(d) {
    const ph = PHON[d.mp];
    const warn = d.kind === 'defect' && !d.extra?.relax ? `<p class="foot">풀지 않은 결함 구조는 허수 모드가 나올 수 있습니다.</p>` : '';
    if (!ph) return `<p class="lead">원자를 조금씩 밀어 감마점 진동 모드를 구합니다. 수십 초 걸립니다.</p>${warn}<button class="btn sm primary" data-act="ph-run">계산</button>`;
    if (ph === 'loading') return spin('계산 중…');
    if (ph.error) return `<p class="err">${esc(ph.error)}</p><button class="btn sm" data-act="ph-run">다시 계산</button>`;
    const modes = (ph.modes || []).filter(m => !m.acoustic), th = ph.thermal;
    const rows = [['결과', ((v) => `<b class="${v.ok ? 'okc' : 'badc'}">${v.text}</b>`)(calc.phVerdict(ph))],
      ['초격자', esc((ph.supercell || []).join('×'))],
      ...(th ? [['자유 에너지', `${th.free_energy_kj_mol} kJ/mol`], ['엔트로피', `${th.entropy_j_k_mol} J/(mol K)`], ['열용량', `${th.cv_j_k_mol} J/(mol K)`]] : [])];
    let h = `<dl class="kv r-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    if (th) h += `<p class="foot">열역학 값은 300 K 기준입니다.</p>`;
    if (ph.dos?.freq?.length) h += dosSVG(ph.dos);
    if (!modes.length) return h + `<p class="foot">광학 모드가 없습니다.</p>`;
    const playing = S.phMode >= 0 && S.phPlay;
    h += `<h4 class="ct-sub">광학 모드 ${modes.length}개<span>누르면 3D에서 진동</span></h4>`
      + `<div class="r-row"><button class="btn sm" data-act="ph-play">${ic(playing ? 'pause' : 'play', 13)}${playing ? '멈춤' : '재생'}</button>`
      + `<label class="ph-amp">진폭 <input id="phAmp" type="range" min="0.08" max="0.6" step="0.04" value="${S.phAmp}"></label></div>`
      + `<div class="ph-list">${modes.map(m => `<button class="ph-m ${S.phMode === m.i ? 'on' : ''} ${m.imaginary ? 'imag' : ''}" data-act="ph-mode:${m.i}">`
        + `<b>${m.imaginary ? 'i' : ''}${Math.abs(m.freq_thz).toFixed(2)} THz</b><span class="dim">${Math.abs(m.freq_cm1).toFixed(0)} cm⁻¹</span></button>`).join('')}</div>`
      + `<p class="foot">${esc(ph.model || A.mlip || 'MLIP')} 계산값입니다. DFT가 아닙니다.</p>`;
    return h;
  },
};
function rdfSVG(rdf) {
  const pairs = ['total', ...Object.keys(rdf.partial || {})];
  const k = pairs.includes(ui.rdfPair) ? ui.rdfPair : 'total', ys = k === 'total' ? rdf.g : rdf.partial[k];
  const W = 310, H = 104, x0 = 26, x1 = W - 8, y0 = H - 20, y1 = 10;
  const maxR = rdf.r[rdf.r.length - 1] || 8, maxY = Math.max(2, ...ys.filter(Number.isFinite)) * 1.08;
  const X = r => x0 + (r / maxR) * (x1 - x0), Y = v => y0 - ((Number.isFinite(v) ? v : 0) / maxY) * (y0 - y1);
  const pts = rdf.r.map((r, i) => `${X(r).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join(' ');
  const ticks = [2, 4, 6, 8, 10, 12].filter(r => r <= maxR);
  return `<h4 class="ct-sub">g(r)</h4>${pairs.length > 1 ? `<div class="seg wrap sm-seg">${pairs.map(p => `<button class="${k === p ? 'on' : ''}" data-act="rdf:${esc(p)}">${p === 'total' ? '전체' : `<span class="f">${esc(p)}</span>`}</button>`).join('')}</div>` : ''}`
    + `<svg class="mini-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="쌍 분포 함수 g(r)"><path d="M${x0} ${y1}V${y0}H${x1}" fill="none" stroke="#adb5bd"/>`
    + ticks.map(r => `<text x="${X(r)}" y="${H - 5}" text-anchor="middle" font-size="9.5" fill="#868e99">${r} Å</text>`).join('')
    + `<polyline fill="none" stroke="#15181d" stroke-width="1.5" points="${pts}"/></svg>`;
}
function dosSVG(dos) {
  const W = 310, H = 74, x0 = 18, x1 = W - 8, y0 = H - 16, y1 = 8;
  const lo = Math.min(0, ...dos.freq), hi = Math.max(lo + 1, ...dos.freq), maxV = Math.max(0.1, ...dos.val) * 1.1;
  const X = f => x0 + ((f - lo) / (hi - lo)) * (x1 - x0), Y = v => y0 - (v / maxV) * (y0 - y1);
  const pts = dos.freq.map((f, i) => `${X(f).toFixed(1)},${Y(dos.val[i]).toFixed(1)}`).join(' ');
  return `<h4 class="ct-sub">상태 밀도</h4><svg class="mini-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="포논 상태 밀도"><path d="M${x0} ${y0}H${x1}" fill="none" stroke="#adb5bd"/>`
    + (lo < -0.2 ? `<line x1="${X(0)}" x2="${X(0)}" y1="${y1}" y2="${y0}" stroke="#c92a2a" stroke-dasharray="2 2"/>` : '')
    + `<polyline fill="none" stroke="#15181d" stroke-width="1.5" points="${pts}"/><text x="${x1}" y="${H - 3}" text-anchor="end" font-size="9.5" fill="#868e99">진동수 THz</text></svg>`;
}

// 분수 좌표를 흔한 분수로: 0.25 → 1/4, 0.3333 → 1/3. 아니면 소수 셋째 자리
function fracText(v) {
  v = ((v % 1) + 1) % 1; if (v > 1 - 1e-3) v = 0;
  if (v < 1e-3) return '0';
  for (const n of [2, 3, 4, 6, 8]) { const m = Math.round(v * n); if (Math.abs(v - m / n) < 2e-3) { const g = (x, y) => y ? g(y, x % y) : x, k = g(m, n); return `${m / k}/${n / k}`; } }
  return v.toFixed(3);
}

// 분자 보고서: 분자(원자 수·분자량·점군·크기) → 결합 → 혼성 → 조성 → 원자 위치(데카르트, Å) → 출처 안내
function molInfo(d, Fx, sec, kv) {
  const get = h => Fx.sections.find(s => s.h === h);
  let h = '';
  const M = get('분자'); if (M) h += sec('분자', kv(M.rows));
  const B = get('결합'); if (B) h += sec('결합', `<dl class="kv">${B.rows.map(r => `<dt><span class="f">${esc(r[0])}</span></dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`, `${(d.bonds || []).length}개`);
  if (d.hyb_text) h += sec('혼성', `<p class="desc">${esc(d.hyb_text)}</p>`);
  const C = composition(d), els = Object.keys(C), N = d.species.length;
  h += sec('조성', `<div class="cbar">${els.map(e => `<i style="flex:${C[e]};background:${esc(d.colors?.[e] || '#adb5bd')}" title="${esc(e)} ${(100 * C[e] / N).toFixed(1)} at.%"></i>`).join('')}</div>
    <ul class="clist">${els.map(e => `<li><i style="background:${esc(d.colors?.[e] || '#adb5bd')}"></i><span class="f">${esc(e)}</span><b>${C[e]}</b><span class="dim">${(100 * C[e] / N).toFixed(1)}%</span></li>`).join('')}</ul>`, `원자 ${N}개`);
  const rows = d.species.map((e, i) => `<tr><td><span class="f">${esc(e)}</span><sub>${i + 1}</sub></td>${d.xyz[i].map(v => `<td>${v.toFixed(3)}</td>`).join('')}</tr>`).join('');
  const tbl = `<table class="pos"><thead><tr><th></th><th><i class="f">x</i></th><th><i class="f">y</i></th><th><i class="f">z</i></th></tr></thead><tbody>${rows}</tbody></table>`;
  h += N <= 16 ? sec('원자 위치', tbl, 'Å') : `<section class="is"><details><summary><h3>원자 위치<span>${N}개 ${ic('chevron-down', 13)}</span></h3></summary>${tbl}</details></section>`;
  const info = Fx.notes.filter(n => /추정/.test(n));
  if (info.length) h += `<p class="foot is">${info.map(esc).join(' ')}</p>`;
  return h;
}

// ---------- 가운데 위: 제목 + 도구 ----------
function renderTitle() {
  const d = cur(), k = kindOf(d), L = label(d);
  if (S.proc) {
    const pv = sc3.procState().view, t = pv?.title || (S.proc.method === 'ald' ? 'ALD' : '스퍼터링');
    $('title').innerHTML = `<h1><span class="ko">${esc(t)}</span></h1><span class="meta">${esc(pv?.sub || '')}</span><button class="btn sm ghost" data-act="proc-close">${ic('x', 13)}닫기</button>`;
    document.title = `${t} — Crystal XR`; return;
  }
  const meta = k === 'molecule' ? [d.pointgroup && d.pointgroup !== '?' ? `<span class="sg">${schHTML(d.pointgroup)}</span>` : '', d.props?.mw ? `${fmt(+d.props.mw, 2)} g/mol` : ''].filter(Boolean).join('<i class="gap"></i>') : k === 'moire' ? `<span class="f">θ</span> = ${S.twist.toFixed(2)}°` : k === 'bulk' ? esc(L.sub) : L.subHTML;
  $('title').innerHTML = `<h1>${F(L.fHTML)}</h1>${k === 'molecule' ? '' : SG(d.spacegroup)}<span class="meta">${meta}</span>`;
  document.title = `${L.f} — Crystal XR`;
}
function renderTools() {
  const d = cur(), k = kindOf(d), sym = hasSymmetry(d);
  const tg = (act, icon, text, on, dis = false) => `<button class="tb ${on ? 'on' : ''}" data-act="${act}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}>${ic(icon, 15)}<span>${text}</span></button>`;
  const chk = (key, text, dis = false) => `<button class="mi" role="menuitemcheckbox" aria-checked="${!!S[key]}" data-act="t:${key}" ${dis ? 'disabled' : ''}><span class="box">${S[key] ? ic('check', 13) : ''}</span>${text}</button>`;
  let h = '';
  if (S.proc) {
    const st = sc3.procState();
    $('tools').innerHTML = `<button class="tb" data-act="proc-play">${ic(st.paused ? 'play' : 'pause', 15)}<span>${st.paused ? '재생' : '멈춤'}</span></button><button class="tb" data-act="proc-restart">${ic('rotate-ccw', 15)}<span>처음부터</span></button>`
      + `<button class="ib" data-act="reset-view" title="시점 초기화" aria-label="시점 초기화">${ic('refresh-cw', 15)}</button>`;
    return;
  }
  // 도구 순서와 이름은 VR 도구 막대와 같다: 표시 | 대칭 | 면, 측정 | 더 보기. AI가 바꾼 버튼은 테두리로 잠깐 알려 준다
  const pl = new Set(A.changed?.keys || []), P = (...ks) => ks.some(x => pl.has(x)) ? ' pl' : '';
  const sep = '<i class="vsep"></i>';
  if (k !== 'moire') {
    h += `<div class="menu-wrap"><button class="tb${ui.menu ? ' on' : ''}${P('cell', 'bonds', 'poly')}" data-act="menu" aria-haspopup="true" aria-expanded="${ui.menu}">${ic('box', 15)}<span>표시</span>${ic('chevron-down', 13)}</button>`;
    if (ui.menu) h += `<div class="menu" role="menu">${(k === 'molecule' ? '' : chk('cell', '단위 셀', k === 'slab'))}${chk('bonds', '결합')}${hasPoly(d) ? chk('poly', '다면체') : ''}${chk('sup', '2×2×2 반복', !(k === 'bulk' || k === 'upload'))}</div>`;
    h += `</div>`;
    if (sym) h += sep + `<button class="tb${S.axes || S.mirrors ? ' on' : ''}${P('sym')}" data-act="sym" aria-pressed="${!!(S.axes || S.mirrors)}">${ic('sparkles', 15)}<span>대칭</span></button>`;
    if (hasPlanes(d) || hasMeas(d)) h += sep;
    if (hasPlanes(d)) h += tg('t:plane', 'layers', '면', S.plane).replace('class="tb ', `class="tb${P('plane')} `);
    if (hasMeas(d)) h += tg('t:xrd', 'chart-column', '측정', S.xrd).replace('class="tb ', `class="tb${P('meas')} `);
    h += sep + `<div class="menu-wrap"><button class="tb${ui.more ? ' on' : ''}${P('orb', 'recip')}" data-act="more" aria-haspopup="true" aria-expanded="${ui.more}">${ic('ellipsis', 15)}<span>더 보기</span></button>`;
    if (ui.more) h += `<div class="menu" role="menu">`
      + (hasOrb(d) ? `<div class="mrow"><span>오비탈</span><span class="seg">${ORB_MODES(d).map(([m, t]) => `<button class="${S.orb === m ? 'on' : ''}" data-act="orb:${m}">${t}</button>`).join('')}</span></div><hr>` : '')
      + (canRecip(d) ? chk('recip', '역격자') : '')
      + chk('spin', '자동 회전')
      + `<button class="mi" role="menuitemcheckbox" aria-checked="${!!A.tts}" data-act="tts"><span class="box">${A.tts ? ic('check', 13) : ''}</span>답 소리로 읽기</button></div>`;
    h += `</div>` + sep;
  } else h += tg('t:spin', 'rotate-3d', '자동 회전', S.spin);
  if (lib.exportable(d)) {
    const ed = agent.edited(d) || d.extra?.changes?.length;
    h += `<div class="menu-wrap"><button class="ib ${ui.exp ? 'on' : ''}" data-act="exp" title="내보내기" aria-label="내보내기" aria-haspopup="true" aria-expanded="${ui.exp}">${ic('download', 15)}</button>`;
    if (ui.exp) h += `<div class="menu exp" role="menu"><div class="mh">내보내기</div>`
      + (lib.isMolecule(d)
        ? `<button class="mi" role="menuitem" data-act="save:xyz">${ic('file-down', 14)}<span><b>XYZ</b></span></button>`
          + `<p class="mf">결합 정보는 저장되지 않습니다.</p></div>`
        : `<button class="mi" role="menuitem" data-act="save:cif">${ic('file-down', 14)}<span><b>CIF</b></span></button>`
          + `<button class="mi" role="menuitem" data-act="save:poscar">${ic('file-down', 14)}<span><b>POSCAR</b></span></button>`
          + `<p class="mf">${ed ? '편집 기록도 함께 저장됩니다.' : '보이는 셀 그대로 저장합니다.'}</p></div>`);
    h += `</div>`;
  }
  h += `<button class="ib" data-act="reset-view" title="시점 초기화" aria-label="시점 초기화">${ic('refresh-cw', 15)}</button>`;
  $('tools').innerHTML = h;
}
function renderLegend() {
  const d = cur(), Fx = facts(d);
  const cSpec = sc3.siteColorSpec?.(d);
  const els = kindOf(d) === 'moire' ? [] : cSpec
    ? cSpec.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`)
    : [...new Set(d.species)].map(e => `<span><i style="background:${d.colors?.[e] || '#ccc'}"></i>${esc(e)}</span>`);
  if (S.proc) { const pv = sc3.procState().view; $('legend').innerHTML = (pv?.legend || []).map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join(''); $('sidecap').hidden = true; return; }
  const orb = S.orb !== 'off' && hasOrb(d) ? orbLegend(d, S.orb).map(([c, t]) => `<span class="ob"><i style="background:${c}"></i>${esc(t)}</span>`).join('') : '';
  const pln = S.plane && hasPlanes(d) && kindOf(d) !== 'moire' ? `<span class="lp"><i></i>${HKL(S.hkl, d)} 면</span>` : '';
  const sel = S.selSites.length ? `<span><i style="background:#0ca678"></i>선택 ${S.selSites.length}개</span>` : '';
  $('legend').innerHTML = pln + els.join('') + sel + Fx.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') + orb;
  // 좌우로 나눠 그릴 때: 무엇이 어느 쪽인지
  const mode = sc3.sideMode(d), cap = $('sidecap'), c2 = S.cmp && DATA.find(x => x.mp === S.cmp);
  cap.hidden = !mode;
  if (mode === 'compare') cap.innerHTML = `<span><b class="nb">1</b>${F(label(d).fHTML)}</span><span><b class="nb">2</b>${F(label(c2).fHTML)} </span><button class="ib sm" data-act="cmp:${esc(S.cmp)}" title="비교 끄기" aria-label="비교 끄기">${ic('x', 13)}</button>`;
  else if (mode === 'recip') cap.innerHTML = `<span>실공간</span><span>역공간</span><button class="ib sm" data-act="t:recip" title="역격자 끄기" aria-label="역격자 끄기">${ic('x', 13)}</button>`;
  else if (mode === 'wulff') cap.innerHTML = `<span>결정</span><span>입자 모양</span>`;
}
// 상태줄: 고른 원자 → 좌표·거리·각도
function renderStatus() {
  const p = scene3d.picked?.() || [], d = cur(), at = a => `<b>${esc(a.el)}${a.j + 1}</b>`;
  let h = '';
  if (S.proc) h = '';
  else if (kindOf(d) === 'moire') { const L = moirePeriod(d.extra.moire.a, S.twist); h = `<span>모아레 주기 <b>${isFinite(L) ? L.toFixed(1) + ' Å' : '—'}</b></span>`; }
  else if (!p.length) h = '';
  else {
    if (p.length === 1) h = `<span>${at(p[0])}</span><span>${p[0].cart ? `(${p[0].f.map(x => x.toFixed(3)).join(', ')}) Å` : `(${p[0].f.map(x => (((x % 1) + 1) % 1).toFixed(4)).join(', ')})`}</span>`;
    if (p.length === 2) h = `<span>${at(p[0])}–${at(p[1])}</span><span class="m">${p[0].p.distanceTo(p[1].p).toFixed(3)} Å</span>`;
    if (p.length === 3) { const v1 = p[0].p.clone().sub(p[1].p), v2 = p[2].p.clone().sub(p[1].p); h = `<span>${at(p[0])}–${at(p[1])}–${at(p[2])}</span><span class="m">${(v1.angleTo(v2) * 180 / Math.PI).toFixed(2)}°</span>`; }
    h += `<button class="lnk" data-act="unpick">선택 해제</button>`;
  }
  // 오른쪽: 편집 (원자 하나를 골랐을 때) · 편집 이력·되돌리기
  let r = '';
  if (A.editing) r += `<span class="busy">${ic('loader-circle', 13, 'spin')}만드는 중</span>`;
  else {
    if (agent.edited(d)) { const n = d.extra.edit.ops.filter(o => o.op !== 'supercell').length;
      r += `<span class="dim">편집 ${n}회</span><button class="tb sm" data-act="undo" title="되돌리기 (Ctrl+Z)">${ic('rotate-ccw', 13)}<span>되돌리기</span></button>`; }
    if (p.length === 1 && agent.editable(d)) {
      const off = A.online === false;
      r += `<button class="tb sm ${ui.edit ? 'on' : ''}" data-act="edit" ${off ? 'disabled title="서버에 연결되어야 편집할 수 있습니다."' : ''}>${ic('pencil', 13)}<span>편집</span></button>`;
    }
  }
  if (r) h += `<span class="r">${r}</span>`;
  $('status').innerHTML = h; $('status').hidden = !h;
  // 아무것도 고르지 않았을 때는 상태줄 대신 3D 화면 구석에 한 줄만
  const vh = $('vhint'), fine = matchMedia('(pointer:fine)').matches;
  vh.textContent = S.proc ? (fine ? '끌어서 돌려 보기' : '밀어서 돌려 보기') : kindOf(d) === 'moire' || p.length ? '' : fine ? '원자를 클릭해 선택' : '원자를 눌러 선택';
  vh.hidden = !vh.textContent;
  if (p.length !== 1 && ui.edit) closeEdit(); else renderEdit();
  if (A.editErr) { toast(A.editErr); A.editErr = ''; }
}
function toast(msg, ok = false) { const t = $('toast'); t.textContent = msg; t.classList.toggle('ok', ok); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 5000); }
// 편집 창: 원자 하나 → 다른 원소로(치환) 또는 지우기(공공). 처음 편집이면 만들 셀(초격자) 크기도 고른다
function renderEdit() {
  const pop = $('editPop'), p = scene3d.picked?.() || [], d = cur();
  if (!ui.edit || p.length !== 1 || !agent.editable(d)) { pop.hidden = true; return; }
  const a = p[0], first = !agent.edited(d), N = d.species.length, sc = ui.edit.scale;
  const sites = N * sc ** 3, sub = suggest(a.el, 8);
  const seg = first ? `<div class="ep-row"><span class="ep-l">크기</span><span class="seg">${[1, 2, 3].map(n => {
      const dis = N * n ** 3 > 400;
      return `<button class="${sc === n ? 'on' : ''}" data-act="escale:${n}" ${dis ? 'disabled title="원자가 너무 많습니다."' : ''}>${n === 1 ? '1×1×1' : `${n}×${n}×${n}`}</button>`; }).join('')}</span>
      <span class="dim">농도 ${(100 / sites).toFixed(2)}%</span></div>` : '';
  pop.innerHTML = `<div class="ep-h"><b>${F(esc(a.el))}<sub>${a.j + 1}</sub> 편집</b><span class="dim">${first ? '원본은 그대로 두고 사본을 만듭니다.' : ''}</span>${closeBtn('edit-close')}</div>
    ${seg}
    <div class="ep-row"><span class="ep-l">치환</span><span class="chips">${sub.map(s => `<button data-act="esub:${s}" class="f">${esc(s)}</button>`).join('')}</span>
      <input id="epEl" class="f" placeholder="원소" maxlength="2" spellcheck="false" aria-label="바꿀 원소 기호" autocomplete="off"></div>
    <div class="ep-row"><span class="ep-l">공공</span><button class="tb sm" data-act="evac">${ic('trash-2', 13)}<span>삭제</span></button><span class="dim kbd">Delete</span></div>
    <p class="ep-foot">구조 완화 전 모델입니다.</p>`;
  pop.hidden = false;
  const inp = $('epEl');
  inp.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const s = normSym(inp.value);
    if (!isElement(s)) { inp.classList.add('bad'); inp.select(); return; }
    doEdit({ op: 'sub', site: a.j, to: s });
  });
  inp.addEventListener('input', () => inp.classList.remove('bad'));
}
function openEdit() { ui.edit = { scale: agent.defaultScale(cur()) }; renderStatus(); setTimeout(() => $('epEl')?.focus(), 0); }
function closeEdit() { ui.edit = null; $('editPop').hidden = true; renderStatus(); }
function doEdit(op) {
  const d = cur(), sc = ui.edit?.scale ?? agent.defaultScale(d);
  ui.edit = null; $('editPop').hidden = true;
  agent.editAtom(d, op, agent.edited(d) ? 1 : sc);
}

// ---------- 가운데 아래: XRD · Miller 면 · 꼬임각 ----------
function hklField() {
  const v = S.hkl.map(x => x < 0 ? '−' + -x : x).join(' ');
  return `<label class="hklf" title="Miller 지수"><span class="f">(</span><input id="hkl" class="f" value="${v}" inputmode="text" spellcheck="false" aria-label="Miller 지수"><span class="f">)</span></label>`;
}
function readout() {
  const P = planeView(); if (!P) return '';
  const I = P.info;
  if (!I) return `<span class="readout">${esc(P.line)}</span>`;
  // 면 하나 = 2θ와 d 두 값. 구조인자·다중도는 속성 탭에
  return `<span class="readout">${I.extinct ? '<span class="ext">소멸</span>' : ''}<span><span class="f">2<i>θ</i></span> ${I.tth ? I.tth.toFixed(2) + '°' : '—'}</span><span><span class="f"><i>d</i></span> ${I.d.toFixed(3)} Å</span></span>`;
}
const closeBtn = act => `<button class="ib sm close" data-act="${act}" aria-label="닫기" title="닫기">${ic('x', 14)}</button>`;
function renderDrawer() {
  const d = cur(), k = kindOf(d), dr = $('drawer');
  let show = false, h = '';
  if (S.proc) { show = true; h = procDrawer(); }
  else if (k === 'molecule' && S.orb === 'mo' && d.huckel) { show = true; h = moDrawer(d); }
  else if (hasMeas(d) && S.xrd && S.mtab !== 'xrd' && isMP(d)) { show = true; h = measDrawer(d); }
  else if (k === 'moire') {
    show = true;
    h = `<div class="dh"><h3>꼬임각 <span class="f"><i>θ</i></span></h3><span class="big" id="twv"></span><input type="range" id="twr" min="0" max="30" step="0.05" aria-label="꼬임각"><span class="presets">${[[1.08, '매직각 1.08°'], [5, '5°'], [21.79, '21.79°']].map(([v, t]) => `<button data-act="twist:${v}" data-tw="${v}">${t}</button>`).join('')}</span></div>`;
  } else if (hasXRD(d) && S.xrd) {
    show = true;
    h = `<div class="dh">${isMP(d) ? mtabs() : '<h3>XRD</h3>'}${hklField()}${readout()}${closeBtn('t:xrd')}</div>${xrdSVG(d)}`;
  } else if (hasPlanes(d) && (S.plane || phone.matches)) {
    show = true;
    h = `<div class="dh"><h3>면</h3>${hklField()}${readout()}${S.plane ? closeBtn('t:plane') : ''}</div>`;
  }
  dr.hidden = !show; dr.innerHTML = h;
  const svg = dr.querySelector('#xrd');   // 실제 폭으로 다시 그려 글자가 늘어나지 않게
  if (svg && svg.clientWidth && Math.abs(svg.clientWidth - +svg.dataset.w) > 4) svg.outerHTML = xrdSVG(d, svg.clientWidth);
  scene3d.setViewShift(0);
  if (k === 'moire') { const r = $('twr'); r.addEventListener('input', () => setTwist(+r.value)); updateTwist(); }
  const hk = $('hkl');
  if (hk) {
    const apply = () => { const v = parseHKL(hk.value); if (v) setPlane(v); else hk.classList.add('bad'); };
    hk.addEventListener('change', apply); hk.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); hk.blur(); } });
  }
  const ms = dr.querySelector('.msvg[data-kind]');   // 측정 차트도 실제 폭으로
  if (ms && ms.clientWidth && Math.abs(ms.clientWidth - +ms.dataset.w) > 4) ms.innerHTML = measSVG(d, ms.dataset.kind, ms.clientWidth);
  dr.querySelectorAll('.pk').forEach(p => p.addEventListener('click', () => setPlane(p.dataset.hkl.split(',').map(Number))));
}
// ---------- 측정 (TEM 회절 · EELS · SEM): 서버 /api/measure, MP 결정만 ----------
const mtabs = () => `<span class="seg mtabs" role="tablist">${MEAS_KINDS.map(([k, t]) => `<button role="tab" aria-selected="${S.mtab === k}" class="${S.mtab === k ? 'on' : ''}" data-act="mtab:${k}">${t}</button>`).join('')}</span>`;
const mdata = (d, kind) => MEAS[agent.measKey(d.mp, kind, S.zone)];
const chartH = () => phone.matches ? 190 : innerHeight < 800 ? 170 : 210;
function measSVG(d, kind, w) {
  const m = mdata(d, kind); if (!m || m === 'loading' || m.error) return '';
  const o = { w: Math.round(w), h: chartH(), hex: isHex(d) };
  return kind === 'saed' ? svgSAED(m, S.msel, o) : kind === 'eels' ? svgEELS(m, S.msel, o) : svgSEM(m, S.msel, o) || `<p class="mnote">${esc(m.note || '표면 에너지 데이터가 없습니다.')}</p>`;
}
function measDrawer(d) {
  const kind = S.mtab, m = mdata(d, kind);
  if (!m && (A.online !== false || agent.offlineHas('measure', agent.measKey(d.mp, kind, S.zone)))) agent.measure(d.mp, kind, S.zone);
  let zones = '';
  if (kind === 'saed') {
    const Z = (m && m !== 'loading' && m.zones) || [[0, 0, 1], [0, 1, 1], [1, 1, 1]], z = S.zone || [0, 0, 1];
    zones = `<span class="seg zones" title="정대축">${Z.map(v => `<button class="${v.join() === z.join() ? 'on' : ''}" data-act="zone:${v.join(',')}"><span class="f">[${v.map(x => x < 0 ? `<span class="ob">${-x}</span>` : x).join('')}]</span></button>`).join('')}</span>`;
  }
  const pick = S.msel?.hkl ? `<span class="readout"><b>${HKL(S.msel.hkl, d)}</b></span>` : S.msel?.el ? `<span class="readout"><b class="f">${esc(S.msel.el)}</b></span>` : `<span class="readout dim">${kind === 'eels' ? '흡수단을 선택하세요' : kind === 'sem' ? '면을 선택하세요' : '회절점을 선택하세요'}</span>`;
  const head = `<div class="dh">${mtabs()}${zones}${pick}${closeBtn('t:xrd')}</div>`;
  if (A.online === false && (!m || m.error)) return head + `<p class="mnote">서버에 연결되면 표시됩니다.</p>`;
  if (!m || m === 'loading') return head + `<p class="mnote busy"><span class="spin"></span>계산 중…</p>`;
  if (m.error) return head + `<p class="mnote bad">${esc(m.error)} <button class="ask-link" data-act="mretry">다시 시도</button></p>`;
  return head + `<div class="msvg" data-kind="${kind}" data-w="900">${measSVG(d, kind, 900)}</div>${kind === 'sem' && !m.wulff ? '' : `<p class="mcap">${esc(measCaption(kind, m))}</p>`}`;   // 표면 에너지가 없으면 위에 이미 쓴 안내를 되풀이하지 않는다
}
// 분자 π MO 에너지 준위 (Hückel): 아래 = 낮은 에너지(β < 0 이라 x가 클수록 아래), 누르면 그 ψ를 3D에
function moDrawer(d) {
  const L = moLevels(d), W = 520, H = chartH() - 30, x0 = 70, y0 = 14, y1 = H - 16;
  const xs = L.map(l => l.x), hi = Math.max(...xs), lo = Math.min(...xs), Y = x => hi === lo ? (y0 + y1) / 2 : y0 + (hi - x) / (hi - lo) * (y1 - y0);
  const groups = []; L.forEach(l => { const g = groups.find(g => Math.abs(g.x - l.x) < 1e-3); if (g) g.ls.push(l); else groups.push({ x: l.x, ls: [l] }); });
  let s = `<svg class="mo" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="π 분자오비탈 에너지 준위">`;
  s += `<line x1="${x0 - 18}" y1="${y0}" x2="${x0 - 18}" y2="${y1}" stroke="#868e99"/><text x="${x0 - 24}" y="${y0 + 4}" text-anchor="end" font-size="11" fill="#868e99">E</text>`;
  for (const g of groups) {
    const y = Y(g.x), n = g.ls.length, w = 54, gap = 10, tot = n * w + (n - 1) * gap, xa = 200 - tot / 2;
    s += `<text x="${x0 - 26}" y="${y + 4}" text-anchor="end" font-size="11" fill="#4b525c" font-family="'STIX Two Text', serif">${moEnergy(g.x).replace('α ', 'α').replace(/β$/, 'β')}</text>`;
    g.ls.forEach((l, i) => {
      const xa1 = xa + i * (w + gap), on = S.mo === l.k, col = on ? '#d6336c' : l.occ ? '#15181d' : '#868e99';
      s += `<g class="lv" data-act="mo:${l.k}"><rect x="${xa1 - 4}" y="${y - 12}" width="${w + 8}" height="22" fill="transparent"/><line x1="${xa1}" y1="${y}" x2="${xa1 + w}" y2="${y}" stroke="${col}" stroke-width="${on ? 3 : 2}"/>`
        + (l.occ ? `<text x="${xa1 + w / 2}" y="${y - 3}" text-anchor="middle" font-size="12" fill="${col}">↑↓</text>` : '') + `</g>`;
      if (l.tag) s += `<text x="${xa + tot + 10}" y="${y + 4}" font-size="11" font-weight="700" fill="${on ? '#d6336c' : '#4b525c'}">${l.tag}</text>`;
    });
  }
  s += `</svg>`;
  const k = S.mo, n = L.length;
  return `<div class="dh"><h3>π 오비탈</h3><span class="sub">Hückel</span><span class="readout"><b>${esc(moLabel(d, k))}</b></span>`
    + `<span class="seg"><button data-act="mo:${Math.max(0, k - 1)}" ${k ? '' : 'disabled'} aria-label="아래 준위">${ic('chevron-down', 13)}</button><button data-act="mo:${Math.min(n - 1, k + 1)}" ${k < n - 1 ? '' : 'disabled'} aria-label="위 준위">${ic('chevron-up', 13)}</button></span>${closeBtn('orb:off')}</div>`
    + `<div class="mo-wrap">${s}<p class="mcap">${esc(ORB_NOTE.mo)}</p></div>`;
}
// 공정 애니메이션: 단계 띠(지금 단계 강조) + 한 줄 설명 + 출처
function procDrawer() {
  const st = sc3.procState(), pv = st.view;
  if (!pv) return `<div class="dh"><h3>공정</h3><p class="mnote busy"><span class="spin"></span>그리는 중…</p>${closeBtn('proc-close')}</div>`;
  const ph = pv.phases || [], i = Math.max(0, st.phase);
  return `<div class="dh"><h3>단계</h3><span class="steps">${ph.map((p, j) => `<span class="${j === i ? 'on' : ''}"><b>${j + 1}</b>${esc(p.name)}</span>`).join('')}</span>${closeBtn('proc-close')}</div>`
    + `<p class="pnow">${esc(ph[i]?.text || '')}</p>${[pv.note, pv.source].filter(Boolean).map(t => `<p class="mcap">${esc(t)}</p>`).join('')}`;
}

// "1 1 0", "110", "2-20", "(1,-1,0)", "1 1 -2 0"(4지수: i 생략) 모두 받기
function parseHKL(s) {
  s = s.replace(/[()]/g, '').replace(/−/g, '-').trim();
  let n = /[\s,]/.test(s) ? s.split(/[\s,]+/).map(Number) : (s.match(/-?\d/g) || []).map(Number);
  if (n.length === 4) n = [n[0], n[1], n[3]];
  return n.length === 3 && n.every(Number.isFinite) && n.some(x => x) ? n : null;
}
function updateTwist() {
  const d = cur(); if (kindOf(d) !== 'moire' || !$('twv')) return;
  $('twv').textContent = S.twist.toFixed(2) + '°';
  if (document.activeElement !== $('twr')) $('twr').value = S.twist;
  document.querySelectorAll('[data-tw]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.tw - S.twist) < .01));
  renderTitle(); renderStatus(); renderInfo();
}
// 막대 그래프 (Origin 형식): 축·눈금·축 이름, 센 피크 위에 (hkl)
function xrdSVG(d, W = 900) {
  W = Math.round(W); const H = phone.matches ? 150 : innerHeight < 800 ? 140 : 172, P = d.extra.xrd.peaks, x0 = 40, x1 = W - 12, y0 = H - 30, y1 = 18;
  const X = t => x0 + (t - 10) / 80 * (x1 - x0), Y = I => y0 - I / 100 * (y0 - y1);
  const cur2 = planeView(d)?.info, ink = '#15181d', grey = '#868e99', acc = '#d6336c', sci = `font-family="'STIX Two Text', serif"`;
  const same = p => S.plane && cur2 && Math.abs(p.d - cur2.d) < 2e-3;   // 같은 면간거리 = 같은 피크 (등가 면 포함)
  let s = `<svg id="xrd" data-w="${W}" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="XRD 패턴">`;
  const step = W < 640 ? 20 : 10;
  for (let t = 10; t <= 90; t += 5) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${y0}" y2="${y0 + (t % step ? 3 : 5)}" stroke="${ink}"/>`;
  for (let t = 10; t <= 90; t += step) s += `<text x="${X(t)}" y="${y0 + 17}" fill="${grey}" font-size="11" text-anchor="middle">${t}</text>`;
  s += `<path d="M${x0} ${y1 - 8}V${y0}H${x1}" fill="none" stroke="${ink}"/>`;
  s += `<text x="${x1}" y="${H - 2}" fill="${grey}" font-size="12" text-anchor="end" ${sci}>2<tspan font-style="italic">θ</tspan> (°)</text><text x="${x0 + 6}" y="${y1 - 4}" fill="${grey}" font-size="12" ${sci}><tspan font-style="italic">I</tspan> (상대)</text>`;
  s += `<text x="${x1}" y="${y1 - 4}" fill="${grey}" font-size="11" text-anchor="end">Cu Kα<tspan font-size="8" dy="2">1</tspan></text>`;
  if (S.plane && cur2?.tth && cur2.extinct) s += `<line x1="${X(cur2.tth)}" x2="${X(cur2.tth)}" y1="${y1 - 8}" y2="${y0}" stroke="${acc}" stroke-width="1" stroke-dasharray="${cur2.extinct ? '3 3' : '0'}"/>` + (cur2.extinct ? `<text x="${X(cur2.tth) + 5}" y="${y1 + 6}" fill="${acc}" font-size="12" ${sci}>${esc(hklText(S.hkl, d))} 소멸</text>` : '');
  // 라벨 자리: 고른 피크 → 센 피크 순으로 놓는다. 다른 라벨이나 더 높은 막대와 겹치면 한 줄씩 위로, 세 번 안에 자리가 없으면 생략
  const placed = [], labY = new Map(), lw = p => hklText(p.hkl, d).replace(/ /g, '').length * 6.4 + 6;
  const hitsStick = (x, y, w, self) => P.some(q => q !== self && Math.abs(X(q.two_theta) - x) < w / 2 + 2 && Y(q.intensity) < y + 3);
  for (const p of [...P].sort((a, b) => same(b) - same(a) || b.intensity - a.intensity)) {
    const x = X(p.two_theta), w = lw(p);
    for (let y = Math.max(Y(p.intensity) - 5, y1 - 2), tries = 0; tries < 4; tries++, y -= 12) {
      if (y < 9) break;
      if (!placed.some(q => Math.abs(q.x - x) < (q.w + w) / 2 + 2 && Math.abs(q.y - y) < 12) && !hitsStick(x, y, w, p)) { placed.push({ x, y, w }); labY.set(p, y); break; }
    }
    if (placed.length >= (W < 640 ? 6 : 12)) break;
  }
  // 소멸 반사: 격자로는 있어야 하지만 원자 배치 때문에 사라진 자리 (흐린 점선)
  const selT = S.plane && cur2?.extinct ? cur2.tth : null;
  const gLab = (g, x) => {   // 다른 라벨과 겹치면 선만
    const t = hklText(g.hkl, d).replace(/[() ]/g, ''), w = t.length * 6.4 + 30, y = y0 - 42;
    if (placed.some(q => q.x + q.w / 2 > x && q.x - q.w / 2 < x + w && Math.abs(q.y - y) < 13)) return '';
    placed.push({ x: x + w / 2, y, w });
    return `<text x="${x + 4}" y="${y}" fill="${grey}" font-size="11"><tspan ${sci}>${esc(t)}</tspan> 소멸</text>`;
  };
  if (kindOf(d) === 'bulk') for (const g of ghostReflections(d, P)) {
    if (selT && Math.abs(selT - g.two_theta) < 0.15) continue;
    const x = X(g.two_theta);
    s += `<g class="pk ghost" data-hkl="${g.hkl.join(',')}"><title>${esc(hklText(g.hkl, d))} 소멸  2θ ${g.two_theta.toFixed(2)}°</title><rect x="${x - 6}" y="${y0 - 60}" width="12" height="60" fill="transparent"/>`
      + `<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0 - 52}" stroke="${grey}" stroke-dasharray="2 3"/>${gLab(g, x)}</g>`;
  }
  // 바꾸기 전 패턴: 굵은 회색 막대를 뒤에 깔아 세기와 새로 생긴 피크를 견준다
  const B = xrdBefore(d);
  if (B) {
    for (const q of B.peaks) s += `<line x1="${X(q.two_theta)}" x2="${X(q.two_theta)}" y1="${y0}" y2="${Y(q.intensity)}" stroke="#cfd4db" stroke-width="6"/>`;
    s += `<line x1="${x1 - 150}" x2="${x1 - 150}" y1="${y1 - 13}" y2="${y1 - 3}" stroke="#cfd4db" stroke-width="6"/><text x="${x1 - 143}" y="${y1 - 4}" fill="${grey}" font-size="11">${B.name}</text>`
      + `<line x1="${x1 - 95}" x2="${x1 - 95}" y1="${y1 - 13}" y2="${y1 - 3}" stroke="${ink}" stroke-width="1.5"/><text x="${x1 - 89}" y="${y1 - 4}" fill="${grey}" font-size="11">지금</text>`;
  }
  for (const p of P) {
    const on = same(p), x = X(p.two_theta), lab = hklText(p.hkl, d).replace(/[() ]/g, '');
    s += `<g class="pk" data-hkl="${p.hkl.join(',')}"><title>${esc(hklText(p.hkl, d))}  2θ ${p.two_theta.toFixed(2)}°  d ${p.d.toFixed(4)} Å  I ${p.intensity.toFixed(1)}</title>
      <rect x="${x - 8}" y="${y1 - 8}" width="16" height="${y0 - y1 + 8}" fill="transparent"/>
      <line class="stick" x1="${x}" x2="${x}" y1="${y0}" y2="${Y(p.intensity)}" stroke="${on ? acc : ink}" stroke-width="${on ? 3 : 1.5}"/>
      ${labY.has(p) ? `<text x="${x}" y="${labY.get(p)}" fill="${on ? acc : '#4b525c'}" font-size="12" font-weight="${on ? 600 : 400}" text-anchor="middle" ${sci}>${esc(lab)}</text>` : ''}</g>`;
  }
  return s + '</svg>';
}

// ---------- 오른쪽: AI ----------
function renderAI() {
  let h = '';
  if (A.online === false) h += `<p class="note">AI에 연결되지 않았습니다. 구조는 계속 볼 수 있습니다.</p>`;
  h += `<div class="thread">`;
  if (!A.thread.length && !A.busy) h += `<p class="intro">${esc(WELCOME)}</p>`;
  for (const m of A.thread) h += `<div class="msg-q">${esc(m.q)}</div><div class="msg-a">${esc(m.a)}</div>`
    + (m.changes?.length ? `<ul class="rcpt">${m.changes.map(c => `<li>${ic('check', 14)}${esc(c)}</li>`).join('')}</ul>` : '');
  if (A.busy) h += (A.heard && !A.thread.some(m => m.q === A.heard && m === A.thread[A.thread.length - 1]) ? `<div class="msg-q">${esc(A.heard)}</div>` : '') +
    (agent.liveText() ? `<div class="msg-a">${esc(agent.liveText())}</div>` : '') +
    `<div class="busy-line">${ic('loader-circle', 14, 'spin')}${esc(A.busy)}</div>`;
  if (A.err) h += `<p class="err">${esc(A.err)}</p>`;
  h += `</div>`;
  const qs = A.followups.length && !A.busy ? A.followups : !A.thread.length && !A.busy ? EXAMPLES.slice(0, 3) : [];
  if (qs.length) h += `<div class="qlist">${qs.map((f, j) => `<button data-act="${A.followups.length ? 'fup' : 'ex'}:${j}">${esc(f)}</button>`).join('')}</div>`;
  const sc0 = $('aiScroll'), stick = !A.live || sc0.scrollHeight - sc0.scrollTop - sc0.clientHeight < 60;   // 쓰는 중에 위로 올려 읽고 있으면 끌어내리지 않는다
  $('aiBody').innerHTML = h;
  const sc = $('aiScroll'); if (!stick) { } else if (A.thread.length || A.busy || A.err) sc.scrollTop = sc.scrollHeight; else sc.scrollTop = 0;
  const mic = $('mic');
  mic.classList.toggle('rec', !!A.rec);
  mic.disabled = !!A.busy && !A.rec;
  mic.innerHTML = ic(A.rec ? 'square' : 'mic', 16);
  mic.title = A.rec ? '보내기' : '말하기';
  $('askForm').classList.toggle('rec', !!A.rec);
  $('q').placeholder = A.rec ? '듣는 중…' : '질문하기';
  $('send').disabled = !!A.busy;
  renderPanes();
  const t = $('toast');
  if (A.err && document.body.dataset.sheet !== 'ai' && narrow.matches) { t.classList.remove('ok'); t.textContent = A.err; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 5000); }
}

// 마이크: 짧게 누르면 켜고/끄기, 길게 누르면 떼는 순간 보냄 (무전기처럼)
function setupMic() {
  const m = $('mic'); let downAt = 0, startedHere = false;
  m.addEventListener('pointerdown', e => { if (m.disabled) return; e.preventDefault(); downAt = performance.now(); startedHere = !A.rec; if (!A.rec) agent.micStart(); });
  m.addEventListener('pointerup', () => { if (!downAt) return; const held = performance.now() - downAt; downAt = 0; if (!startedHere || held > 600) agent.micStop(); });
  m.addEventListener('pointercancel', () => { downAt = 0; });
}
function setupUpload() {
  const f = $('file');
  f.addEventListener('change', () => { if (f.files[0]) agent.upload(f.files[0]); f.value = ''; });
  const drag = v => document.body.classList.toggle('dragging', v);
  document.addEventListener('dragover', e => { e.preventDefault(); drag(true); });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) drag(false); });
  document.addEventListener('drop', e => { drag(false); const file = e.dataTransfer?.files?.[0]; if (file) { e.preventDefault(); agent.upload(file); } });
}

// ---------- 누르기 ----------
function onClick(e) {
  if ((ui.menu || ui.more || ui.exp) && !e.target.closest('.menu-wrap')) { ui.menu = ui.more = ui.exp = false; renderTools(); }
  if (ui.rm && !e.target.closest('[data-act^="rm"]')) { ui.rm = null; renderLib(); }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const [a, b, c] = el.dataset.act.split(':');
  if (A.changed && el.closest('#tools, #drawer')) { A.changed = null; setTimeout(renderTools); }
  switch (a) {
    case 'sel': A.changed = null; select(+b); break;
    case 'right': ui.right = b; renderPanes(); break;
    case 'sheet': document.body.dataset.sheet = b; renderPanes(); renderDrawer(); break;
    case 'menu': ui.menu = !ui.menu; ui.more = ui.exp = false; renderTools(); break;
    case 'more': ui.more = !ui.more; ui.menu = ui.exp = false; renderTools(); break;
    case 'sym': { const v = !(S.axes || S.mirrors); S.axes = S.mirrors = v; emit('view'); break; }
    case 'exp': ui.exp = !ui.exp; ui.menu = ui.more = false; renderTools(); break;
    case 'save': { ui.exp = false; renderTools(); const n = lib.download(cur(), b); toast(`${n} 내려받음`, true); break; }
    case 'open': agent.openMP(b); break;
    case 'sclear': $('sq').value = ''; ui.fq = ''; agent.clearFind(); $('sq').focus(); break;
    case 'rm': if (ui.rm === b) { ui.rm = null; lib.remove(DATA.find(d => d.mp === b)); } else { ui.rm = b; renderLib(); } break;
    case 't': if (b === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; if (b === 'recip' && !S.recip) S.cmp = null; if (b === 'xrd' && S.xrd) { S.msel = null; S.hlEl = null; } toggle(b); if (b === 'recip') renderLib(); break;
    case 'twist': setTwist(+b); break;
    case 'orb': S.orb = b; if (b === 'mo' && cur().huckel && S.mo == null) S.mo = cur().huckel.homo; emit('view'); break;
    case 'mo': S.mo = +b; S.orb = 'mo'; emit('view'); break;
    case 'cmp': S.cmp = S.cmp === b ? null : b; if (S.cmp) S.recip = false; emit('view'); renderLib(); break;
    case 'mtab': if (S.msel?.hkl) S.plane = false; S.mtab = b; S.xrd = true; S.msel = null; S.hlEl = null; S.zone = b === 'saed' ? (S.zone || [0, 0, 1]) : null; if (b !== 'xrd') agent.measure(cur().mp, b, S.zone); emit('view'); break;
    case 'zone': S.zone = b.split(',').map(Number); S.msel = null; agent.measure(cur().mp, 'saed', S.zone); emit('view'); break;
    case 'mretry': { const k = agent.measKey(cur().mp, S.mtab, S.zone); delete MEAS[k]; agent.measure(cur().mp, S.mtab, S.zone); break; }
    case 'mpick': {
      if (b === 'hkl') { const v = c.split(',').map(Number); const again = S.msel?.hkl?.join() === v.join(); S.msel = again ? null : { hkl: v }; S.hlEl = null; if (!again) { S.hkl = v; S.plane = true; } else S.plane = false; }
      else { const again = S.msel?.el === c; S.msel = again ? null : { el: c }; S.hlEl = again ? null : c; }
      emit('view'); break;
    }
    case 'proc-close': S.proc = null; emit('view'); renderAll(); break;
    case 'proc-play': sc3.procPlay(sc3.procState().paused); break;
    case 'proc-restart': sc3.procRestart(); break;
    case 'reset-view': scene3d.resetView(); break;
    case 'unpick': scene3d.unpick?.(); break;
    case 'edit': ui.edit ? closeEdit() : openEdit(); break;
    case 'edit-close': closeEdit(); break;
    case 'escale': ui.edit.scale = +b; renderEdit(); break;
    case 'esub': doEdit({ op: 'sub', site: scene3d.picked()[0].j, to: b }); break;
    case 'evac': doEdit({ op: 'vac', site: scene3d.picked()[0].j }); break;
    case 'undo': agent.undoEdit(cur()); break;
    case 'ex': agent.ask(EXAMPLES[+b]); break;
    case 'fup': agent.ask(A.followups[+b]); break;
    case 'upload': e.preventDefault(); $('file').click(); break;
    case 'tts': agent.toggleTTS(); renderTools(); break;
    case 'calc': calc.setCalc(b); break;
    case 'anal-run': agent.analyzeStructure(cur(), true); break;
    case 'color': calc.setColor(b); break;
    case 'rdf': ui.rdfPair = b; renderCalc(); break;
    case 'arow': S.analRow = S.analRow === +b ? -1 : +b; emit('calc'); break;
    case 'cfg-run': calc.runConfigs(cur(), false); break;
    case 'cfg-rank': calc.runConfigs(cur(), true); break;
    case 'cprev': S.cfgPrev = S.cfgPrev === +b ? -1 : +b; emit('calc'); break;
    case 'copen': calc.openConfig(cur(), +b); break;
    case 'rcell': S.relaxCell = b === '1'; renderCalc(); break;
    case 'relax-run': agent.relaxStructure(cur(), S.relaxCell); break;
    case 'ph-run': agent.computePhonon(cur()); break;
    case 'ph-mode': if (PHON[cur()?.mp]?.modes?.[+b]) { S.phMode = +b; S.phPlay = true; S.spin = false; emit('phonon'); } break;
    case 'ph-play': {
      const ph = PHON[cur()?.mp];
      if (S.phMode < 0) { const m = [...(ph?.modes || [])].reverse().find(x => !x.acoustic); if (!m) break; S.phMode = m.i; S.phPlay = true; S.spin = false; }
      else S.phPlay = !S.phPlay;
      emit('phonon'); break;
    }
    case 'reset-chat': agent.resetChat(); break;
    case 'vr': scene3d.toggleXR('immersive-vr'); break;
    // Quest의 AR은 Meta IWSDK로 만든 Quest 앱(/quest/)에서. 옛 AR 화면은 주소에 ?oldxr=1 (시험용)
    case 'ar': if (new URLSearchParams(location.search).has('oldxr')) scene3d.toggleXR('immersive-ar'); else location.href = 'quest/' + location.search; break;
  }
}
