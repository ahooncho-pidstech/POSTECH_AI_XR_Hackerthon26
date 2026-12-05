// VR 패널: Meta Horizon 디자인 시스템(pmndrs uikit-horizon) + 한글 Pretendard MSDF 글꼴.
// 배치: 결정은 가운데. 아래 = 도구 막대(이름·다른 물질·제자리 / 보기 버튼, 크기 고정),
// 왼쪽 = 지금 켠 것의 내용(구조 수치 · 측정 · 면 · 원자 편집 · 오비탈 · 꼬임각 · 공정), 오른쪽 = AI.
// 물질 목록은 "다른 물질"을 누를 때만 결정 앞에 뜬다. 컨트롤러 광선은 @pmndrs/pointer-events (트리거 = 누르기).
import * as THREE from 'three';
import { UI, H, createRayPointer, Mic, Square, Volume2, VolumeX, RotateCcw, ChartColumn, ChevronUp, ChevronDown, ChevronRight, Box, Link, Axis3d, Layers,
  Play, Pause, LoaderCircle, TriangleAlert, Hexagon, Orbit, Diamond, X, Check, ArrowLeftRight, Ellipsis, Trash2, Move3d } from '../vendor/uikit.js';
import { S, A, DATA, ANAL, PHON, CFGS, cur, on, select, setLevel, toggle, setPlane, setTwist, kindOf, hasXRD, hasPlanes, hasSymmetry, hasPoly, facts, planeView, label } from './state.js';
import { EXAMPLES } from './content.js';
import { hklText, moirePeriod, isHex } from './science.js';
import * as agent from './agent.js';
import { suggest } from './elements.js';
import { MEAS, emit } from './state.js';
import { hasOrb, ORB_NOTE, moLabel, moLevels } from './orbitals.js';
import { MEAS_KINDS, canvasChart, measCaption } from './measure.js';
const isMP = d => /^mp-[0-9a-z]+$/.test(d?.mp || '');
const hasMeas = d => hasXRD(d) || (isMP(d) && ['bulk', 'upload'].includes(kindOf(d)));
const emitView = () => emit('view');

const ACC = '#e5246d', ACC_H = '#f0407f', T2 = 'rgba(255,255,255,0.64)', T3 = 'rgba(255,255,255,0.55)', S2 = 'rgba(255,255,255,0.06)';
const OK = '#7fe0a8', BAD = '#ff8ab4';
const PX = 0.0009;                     // uikit 1단위 = 0.9 mm (폭 600 → 약 0.54 m)
const vrText = s => String(s ?? '').replace(/−/g, '-').replace(/[\u{1F300}-\u{1FAFF}]/gu, '');

let scene3d, root, pointers = [], panels = {}, groups = {}, built = false, base;
let more = false, picking = false, pickTab = null, hintOn = false, hintT = 0;
let vrMode = null; // null | 'anal' | 'batch' | 'phonon'
let vrBatch = { mp: '', wy: '', el: '', op: 'sub', to: '', n: 2, scale: 1 };

export function initVR(api) {
  scene3d = api;
  UI.setPreferredColorScheme('dark');
  api.renderer.setTransparentSort(UI.reversePainterSortStable);
  root = new THREE.Group(); root.name = 'vr-ui'; root.visible = false; api.scene.add(root);
  // 한글·UI = Pretendard, 화학식·공간군 = STIX Two (웹과 같은 짝)
  const fontFamilies = { pretendard: { normal: 'fonts/pretendard-regular.json', 'semi-bold': 'fonts/pretendard-semibold.json' },
    stix: { normal: 'fonts/stix-regular.json', 'semi-bold': 'fonts/stix-semibold.json' }, stixi: { normal: 'fonts/stix-italic.json' } };
  base = { pixelSize: PX, fontFamilies, fontFamily: 'pretendard', color: 'rgba(255,255,255,0.93)', flexDirection: 'column' };
  // 양옆 패널은 눈(약 1.6 m)을 향해 돌려 둔다: 비스듬히 읽지 않게. 결정(가운데, 0.78 m 앞)을 가리지 않는 만큼만 바깥으로.
  panels.left = place('left', new H.Panel({ ...base, width: 600, padding: 24, gap: 16 }), [-0.62, 1.44, -0.64], 0, 0.77);
  panels.right = place('right', new H.Panel({ ...base, width: 540, padding: 24, gap: 14 }), [0.62, 1.44, -0.64], 0, -0.77);
  // 도구 막대: 결정 바로 아래, 책상처럼 기울임. 내용이 늘 같아 크기가 변하지 않는다 (더 보기만 한 줄 늘어남)
  panels.strip = place('strip', new H.Panel({ ...base, width: 820, padding: 20, gap: 14, anchorY: 'top' }), [0, 1.1, -0.5], -0.5, 0);
  // 물질 고르기: 누를 때만 결정 앞에
  panels.picker = place('picker', new H.Panel({ ...base, width: 900, padding: 26, gap: 16 }), [0, 1.43, -0.62], 0, 0);
  // 처음 들어왔을 때 컨트롤러 사용법 (잡거나 스틱을 쓰면, 또는 30초 뒤 사라짐)
  panels.hint = place('hint', new H.Panel({ ...base, width: 250, padding: 16, gap: 8, anchorY: 'top' }), [0.5, 1.08, -0.47], -0.5, -0.45);
  for (const c of api.ctrls) {
    // clickThresholdMs: 기본 300 ms면 트리거를 조금만 천천히 눌러도 '누르기'로 안 쳐진다 → 넉넉히
    const p = createRayPointer(() => api.camera, { current: c }, {}, { minDistance: 0, clickThresholdMs: 1200 });
    pointers.push({ p, c });
    c.addEventListener('selectstart', () => { if (!c.userData.atomFirst) p.down({ button: 0, timeStamp: performance.now() }); });
    c.addEventListener('selectend', () => p.up({ button: 0, timeStamp: performance.now() }));
  }
  initHover(api);
  api.onFrame(dt => {
    if (!root.visible) return;
    const ts = performance.now();
    let atom = null;
    for (const { p, c } of pointers) {
      p.move(root, { timeStamp: ts });
      const hit = p.getIntersection();
      // 원자가 패널보다 가까우면 원자가 먼저다 (결정 뒤에 패널이 있어도 원자를 고를 수 있게)
      const at0 = picking ? null : scene3d.atomUnderRay?.(c);
      const at = at0 && (!hit?.object || at0.hit.distance < hit.distance) ? at0 : null;
      c.userData.uiHit = !!hit?.object && !at; c.userData.atomFirst = !!at;
      if (at && !atom) atom = at;
      // 광선은 닿은 곳(원자 또는 패널)까지만 그린다
      c.userData.line && (c.userData.line.scale.z = at ? Math.max(.05, at.hit.distance) : hit?.object ? Math.max(.05, hit.distance) : 2);
    }
    hover(atom, dt);
    if (hintOn && (ts - hintT > 30000 || api.ctrls.some(c => c.userData.grab || (c.userData.gp?.axes || []).some(v => Math.abs(v) > .5)))) showHint(false);
    for (const k in panels) if (groups[k].parent) panels[k].update(dt * 1000);
  });
  api.onXR('xrstart', () => {
    root.visible = true;
    // VR은 아무것도 켜지 않은 화면에서 시작 (왼쪽 = 구조 수치). 웹의 측정 서랍 상태는 따르지 않는다
    if (!S.msel) { S.xrd = false; S.mtab = 'xrd'; }
    more = false; picking = false; vrMode = null; showHint(true); renderAll();
  });
  api.onXR('xrend', () => { root.visible = false; hover(null, 0); if (picking) openPicker(false); });
  on(kind => {
    if (!built && !root.visible) return;
    if (kind === 'agent') { renderAI(); renderStrip(); renderLeft(); return; }
    if (kind === 'twist-live' || kind === 'twist') return updateTwist();
    if (kind === 'view' || kind === 'pick' || kind === 'measure' || kind === 'proc' || kind === 'relax'
      || kind === 'anal' || kind === 'sel' || kind === 'cfg' || kind === 'phonon') { renderLeft(); renderStrip(); return; }
    vrMode = null;
    renderAll();
  });
  if (root.visible) renderAll();
}
function place(key, panel, pos, rx, ry) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(rx, ry, 0, 'YXZ'); g.add(panel); root.add(g); groups[key] = g; return panel;
}
// 숨긴 패널은 무리에서 떼어 낸다 (보이지 않는 패널이 광선을 받지 않게)
const show = (key, v) => { const g = groups[key]; if (v && !g.parent) root.add(g); if (!v && g.parent) root.remove(g); };
function renderAll() { built = true; renderLeft(); renderAI(); renderStrip(); renderPicker(); }
function showHint(v) { hintOn = v; hintT = performance.now(); show('hint', v); if (v) renderHint(); }

// ---------- 작은 부품 ----------
const clear = c => { for (const ch of [...c.children]) if (ch instanceof UI.Component) { c.remove(ch); ch.dispose(); } };
const txt = (text, o = {}) => new UI.Text({ text: vrText(text), fontSize: 20, lineHeight: 1.45, ...o });
const row = (o = {}, ...kids) => { const r = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, ...o }); kids.forEach(k => k && r.add(k)); return r; };
const col = (o = {}, ...kids) => { const r = new UI.Container({ flexDirection: 'column', gap: 8, ...o }); kids.forEach(k => k && r.add(k)); return r; };
function btn(label, onClick, { on = false, Icon = null, size = 'lg', grow = false, width, disabled = false } = {}) {
  const b = new H.Button({ variant: on ? 'primary' : 'secondary', size, disabled, onClick: disabled ? undefined : onClick, gap: 8, paddingX: 18, ...(grow ? { flexGrow: 1, flexBasis: 0 } : {}), ...(width ? { width } : {}) });
  if (Icon) b.add(new Icon({ width: size === 'lg' ? 22 : 18, height: size === 'lg' ? 22 : 18 }));
  if (label) b.add(txt(label, { fontSize: size === 'lg' ? 19 : 17, fontWeight: 'semi-bold', lineHeight: 1.2, wordBreak: 'keep-all' }));
  return b;
}
const iconBtn = (Icon, onClick, on = false, sz = 56) => { const b = new H.Button({ variant: on ? 'primary' : 'tertiary', size: 'lg', icon: true, onClick, width: sz, height: sz, paddingX: 0 }); b.add(new Icon({ width: 24, height: 24 })); return b; };
const sec = t => txt(t, { fontSize: 17, color: T3, fontWeight: 'semi-bold', marginTop: 4 });
const vsep = () => new UI.Container({ width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.14)', marginX: 4 });
// 키 모양 표시 (A 버튼)
const keycap = (k, color = '#ffffff') => new UI.Container({ borderWidth: 2, borderColor: color, borderRadius: 8, paddingX: 8, height: 30, minWidth: 30, alignItems: 'center', justifyContent: 'center' })
  .add(txt(k, { fontSize: 16, fontWeight: 'semi-bold', color, lineHeight: 1 }));
// 패널 머리: 제목 + (닫기)
const head = (title, onClose) => row({ justifyContent: 'space-between' }, txt(title, { fontSize: 24, fontWeight: 'semi-bold' }), onClose ? iconBtn(X, onClose, false, 48) : null);
const box = (o = {}, ...kids) => col({ backgroundColor: S2, borderRadius: 16, padding: 16, ...o }, ...kids);
const firstName = x => (label(x).sub || '').trim();

// ---------- 과학 표기 (STIX Two) ----------
const SUBD = '₀₁₂₃₄₅₆₇₈₉';
// 화학식: 원소 기호 + 아래첨자 숫자 (Si₆₃P)
function chem(f, size = 30, weight = 'normal', color) {
  const r = row({ gap: 0, alignItems: 'flex-end' });
  for (const [, el, n] of String(f).matchAll(/([A-Z][a-z]?|[^A-Z\d]+)(\d*)/g)) {
    r.add(new UI.Text({ text: el, fontFamily: 'stix', fontWeight: weight, fontSize: size, lineHeight: 1.2, ...(color ? { color } : {}) }));
    if (n && n !== '1') r.add(new UI.Text({ text: n, fontFamily: 'stix', fontWeight: weight, fontSize: size * .66, lineHeight: 1.2, marginBottom: -size * .14, ...(color ? { color } : {}) }));
  }
  return r;
}
// 공간군: 글자는 이탤릭, -3 은 3 위에 줄, 4_2 는 4₂
// 쇤플리스 점군(분자): 첫 글자 STIX 이탤릭 + 아래첨자 (∞는 STIX 글자판에 없어 Pretendard)
function schVR(pg, size = 24, color = T2) {
  const m = /^([A-Z])(.*)$/.exec(String(pg || '').replace('*', '∞')); if (!m) return null;
  const r = row({ gap: 0, alignItems: 'flex-end' }, new UI.Text({ text: m[1], fontFamily: 'stixi', fontSize: size, color, lineHeight: 1.2 }));
  for (const ch of m[2]) r.add(new UI.Text({ text: ch, fontFamily: ch === '∞' ? 'pretendard' : 'stix', fontSize: size * .66, color, lineHeight: 1.2, marginBottom: -size * .14 }));
  return r;
}
const symVR = (x, size, color) => kindOf(x) === 'molecule' ? (x.pointgroup && x.pointgroup !== '?' ? schVR(x.pointgroup, size, color) : null)
  : x.spacegroup && x.spacegroup !== '-' ? sgVR(x.spacegroup, size, color) : null;
function sgVR(sg, size = 24, color = T2) {
  const r = row({ gap: 0, alignItems: 'flex-end' });
  for (const [, bar, a, b, L, o] of String(sg || '').matchAll(/-(\d)|(\d)_(\d)|([A-Za-z])|(.)/g)) {
    if (bar) r.add(col({ gap: 0, alignItems: 'center' }, new UI.Container({ width: size * .42, height: 2, backgroundColor: color, marginBottom: -size * .12 }), new UI.Text({ text: bar, fontFamily: 'stix', fontSize: size, color, lineHeight: 1.2 })));
    else if (a) { r.add(new UI.Text({ text: a, fontFamily: 'stix', fontSize: size, color, lineHeight: 1.2 })); r.add(new UI.Text({ text: b, fontFamily: 'stix', fontSize: size * .66, color, lineHeight: 1.2, marginBottom: -size * .14 })); }
    else r.add(new UI.Text({ text: L || o, fontFamily: L ? 'stixi' : 'stix', fontSize: size, color, lineHeight: 1.2 }));
  }
  return r;
}


// ---------- 아래: 도구 막대 ----------
// 1줄: 화학식 · 공간군 · 이름 | 다른 물질 · 제자리   2줄: 보기 버튼 (모양 | 대칭 | 면·측정 | 더 보기)
// AI가 켜거나 끈 버튼에는 강조색 테를 두른다 (사용자가 막대를 한 번 누르면 사라짐)
function renderStrip() {
  const P = panels.strip; clear(P);
  const d = cur(); if (!d) return;
  const k = kindOf(d), name = k === 'bulk' ? firstName(d) : k === 'moire' ? '' : label(d).sub;
  P.add(row({ justifyContent: 'space-between', gap: 16 },
    row({ gap: 14, alignItems: 'flex-end', flexShrink: 1 },
      k === 'moire' ? txt('그래핀 이중층', { fontSize: 32, fontWeight: 'semi-bold' }) : chem(k === 'slab' ? shortName(d) : d.formula, 40, 'semi-bold'),
      symVR(d, 26), name ? txt(name, { fontSize: 20, color: T3, marginBottom: 6, wordBreak: 'keep-all', flexShrink: 1 }) : null),
    row({ gap: 8 }, btn('다른 물질', () => openPicker(true), { Icon: ArrowLeftRight }), iconBtn(RotateCcw, () => scene3d.recenter?.(), false))));
  const pulse = new Set(A.changed?.keys || []);
  const user = f => () => { A.changed = null; f(); };
  const tool = (label, Icon, key, on, f) => new UI.Container({ borderWidth: 3, borderRadius: 999, borderColor: pulse.has(key) ? ACC : 'rgba(0,0,0,0)' })
    .add(btn(label, user(f), { Icon, on, size: 'lg' }));
  const tg = (label, Icon, key) => tool(label, Icon, key, !!S[key], () => { if (key === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(key); });
  const groupsOut = [];
  const g1 = [k !== 'molecule' && k !== 'moire' && k !== 'slab' ? tg('셀', Box, 'cell') : null, k !== 'moire' ? tg('결합', Link, 'bonds') : null, hasPoly(d) ? tg('다면체', Hexagon, 'poly') : null];
  groupsOut.push(g1);
  if (hasSymmetry(d)) groupsOut.push([tool('대칭', Axis3d, 'sym', S.axes || S.mirrors, () => { const v = !(S.axes || S.mirrors); S.axes = v; S.mirrors = v; emitView(); })]);
  groupsOut.push([hasPlanes(d) ? tg('면', Layers, 'plane') : null,
    hasMeas(d) ? tool('측정', ChartColumn, 'meas', !!S.xrd, () => { S.xrd = !S.xrd; if (S.xrd && S.mtab !== 'xrd') agent.measure(d.mp, S.mtab, S.zone); emitView(); }) : null]);
  const extra = [hasOrb(d), Array.isArray(d.lattice) && k !== 'molecule'].some(Boolean);
  groupsOut.push([tool('더 보기', Ellipsis, 'more', more, () => { more = !more; renderStrip(); })]);
  const tools = row({ gap: 6 });
  groupsOut.map(g => g.filter(Boolean)).filter(g => g.length).forEach((g, i) => { if (i) tools.add(vsep()); g.forEach(b => tools.add(b)); });
  P.add(tools);
  if (more) {
    const r = row({ gap: 6, flexWrap: 'wrap' });
    if (agent.editable(d)) {
      r.add(tool('배치 비교', Layers, 'batch', vrMode === 'batch', () => openVrMode('batch')));
      r.add(tool('셀 분석', Hexagon, 'anal', vrMode === 'anal', () => openVrMode('anal')));
      if (A.phonon && d.species.length <= 48) r.add(tool('포논', Move3d, 'phonon', vrMode === 'phonon', () => openVrMode('phonon')));
    }
    if (hasOrb(d)) r.add(tool('오비탈', Orbit, 'orb', S.orb !== 'off', () => { S.orb = S.orb === 'off' ? (d.huckel ? 'mo' : 'hybrid') : 'off'; emitView(); }));
    if (Array.isArray(d.lattice) && k !== 'molecule') r.add(tool('역격자', Diamond, 'recip', S.recip, () => { S.recip = !S.recip; if (S.recip) S.cmp = null; emitView(); }));
    r.add(tool('자동 회전', S.spin ? Pause : Play, 'spin', S.spin, () => toggle('spin')));
    if (extra) r.add(vsep());
    r.add(row({ gap: 4, backgroundColor: S2, borderRadius: 999, padding: 4 },
      btn('쉽게', user(() => setLevel('easy')), { on: S.level === 'easy', size: 'sm' }),
      btn('자세히', user(() => setLevel('deep')), { on: S.level === 'deep', size: 'sm' })));
    r.add(tool(A.tts ? '소리 켬' : '소리 끔', A.tts ? Volume2 : VolumeX, 'tts', A.tts, () => agent.toggleTTS()));
    P.add(r);
  }
}

function openVrMode(m) {
  vrMode = vrMode === m ? null : m;
  const d = cur();
  if (vrMode === 'anal' && d && !ANAL[d.mp]) agent.analyzeStructure(d);
  if (vrMode === 'phonon' && d && !PHON[d.mp] && A.phonon) agent.computePhonon(d);
  renderLeft(); renderStrip();
}

// ---------- 왼쪽: 지금 켠 것의 내용 ----------
// 우선순위: 공정 > 꼬임각 > 고른 원자 > 연구 패널(배치/분석/포논) > 측정 > 면 > 오비탈 > 구조 수치
function renderLeft() {
  const P = panels.left; clear(P); tw = {};
  const d = cur(); if (!d) return;
  const k = kindOf(d), pk = scene3d.picked?.() || [];
  if (S.proc) return renderProc(P);
  if (k === 'moire') return renderMoire(P);
  if (pk.length === 1) return atomCard(P, d, pk[0]);
  if (vrMode === 'anal' && agent.editable(d)) return vrAnalCard(P, d);
  if (vrMode === 'batch' && agent.editable(d)) return vrBatchCard(P, d);
  if (vrMode === 'phonon' && agent.editable(d)) return vrPhononCard(P, d);
  if (S.xrd && hasMeas(d)) return measDetail(P, d);
  if (S.plane && hasPlanes(d)) { P.add(head('면', () => { S.plane = false; emitView(); })); P.add(planeBox(d)); return; }
  if (S.orb !== 'off' && hasOrb(d)) { P.add(head('오비탈', () => { S.orb = 'off'; emitView(); })); P.add(orbCard(d)); return; }
  structCard(P, d);
}
function structCard(P, d) {
  const F = facts(d), k = kindOf(d);
  P.add(head(k === 'molecule' ? '분자' : '구조'));
  // 핵심 수치 4개: 작은 이름 위, 큰 값 아래. 입방정은 a 하나, 직각이면 90°
  const keyRows = F.rows.filter(r => /^(a, b, c|α, β, γ|원자 수|분자량|크기|밴드갭|치환|공공|표면|흡착|농도)$/.test(r[0])).slice(0, 4).map(r => [...r]);
  for (const r of keyRows) { const v = r[1].replace(/ Å$/, '').split(', ');
    if (r[0] === 'a, b, c' && v.every(x => x === v[0])) { r[0] = 'a'; r[1] = `${v[0]} Å`; }
    if (r[0] === 'α, β, γ' && v.every(x => x === '90.00°')) r[1] = '90°';
    if (r[0] === '밴드갭') r[0] = '밴드갭 (DFT)'; }
  const grid = row({ gap: 12, flexWrap: 'wrap' });
  for (const [a, b] of keyRows) grid.add(box({ gap: 2, width: 270 },
    txt(a, { fontSize: 16, color: T3, ...(/^[a-zαβγ, ]+$/.test(a) ? { fontFamily: /^[a-z]/.test(a) ? 'stixi' : 'pretendard' } : {}) }),
    txt(b, { fontSize: 26, fontWeight: 'semi-bold', lineHeight: 1.3 })));
  P.add(grid);
  const warn = F.notes.find(n => /모델|짧은/.test(n));
  if (warn) P.add(txt(warn, { fontSize: 17, color: '#ffd98a' }));
  // 바뀐 점 (결함 모델): 도핑 종류, 운반자 농도, 원자 위치를 풀었으면 이동, 거리, 에너지
  const ch = ['바뀐 점', '원자 위치 풀기'].flatMap(h => F.sections.find(x => x.h === h)?.rows || [])
    .filter(r => /^(종류|운반자 농도|최대 이동|에너지|격자 변화|부피 변화)$|거리$/.test(r[0]));
  if (ch.length) P.add(col({ gap: 6 }, ...ch.map(r => row({ gap: 12, alignItems: 'flex-end' },
    txt(r[0], { fontSize: 17, color: T3, width: 150 }), txt(r[1], { fontSize: 20, fontWeight: 'semi-bold', lineHeight: 1.25 })))));
  if (agent.editable(d)) {
    P.add(row({ gap: 8, flexWrap: 'wrap' },
      btn('배치 비교', () => openVrMode('batch'), { size: 'sm', grow: true }),
      btn('셀 분석', () => openVrMode('anal'), { size: 'sm', grow: true }),
      A.phonon && d.species.length <= 48 ? btn('포논 진동', () => openVrMode('phonon'), { size: 'sm', grow: true }) : null));
  }
  if (agent.relaxable(d) || A.relaxing === d.mp) P.add(row({ gap: 8, flexWrap: 'wrap' },
    btn(A.relaxing === d.mp ? '계산 중…' : '위치 완화', () => agent.relaxStructure(d, false), { Icon: A.relaxing === d.mp ? LoaderCircle : Move3d, size: 'sm' }),
    btn('셀까지 완화', () => agent.relaxStructure(d, true), { Icon: Box, size: 'sm', disabled: !!A.relaxing }),
    A.relaxErr ? txt(A.relaxErr, { fontSize: 16, color: '#ffb3b6', flexShrink: 1 }) : null));
  if (agent.edited(d)) P.add(row({ gap: 10 }, btn('되돌리기', () => agent.undoEdit(d), { Icon: RotateCcw }),
    txt(`편집 ${d.extra.edit.ops.filter(o => o.op !== 'supercell').length}개`, { fontSize: 17, color: T3 })));
  // 나란히 보기: 무엇이 어느 쪽인지 + 끄기
  const c2 = S.cmp && DATA.find(x => x.mp === S.cmp);
  if (c2) P.add(box({ gap: 10 }, row({ gap: 10 }, txt('왼쪽', { fontSize: 17, color: T3 }), chem(d.formula, 24), txt('오른쪽', { fontSize: 17, color: T3, marginLeft: 10 }), chem(c2.formula, 24)),
    btn('비교 끄기', () => { S.cmp = null; emitView(); }, { Icon: X, size: 'sm' })));
  else if (S.recip && Array.isArray(d.lattice)) P.add(box({ gap: 4 }, txt('오른쪽은 역격자입니다.', { fontSize: 18 }),
    txt('점 하나가 (hkl) 면 한 묶음이고, 클수록 반사가 강합니다. 회색은 소멸입니다.', { fontSize: 16, color: T3 })));
}

// ---------- VR 연구 패널 1: 셀 정밀 분석 및 원자 색칠 ----------
function vrAnalCard(P, d) {
  P.add(head('셀 정밀 분석', () => { vrMode = null; renderLeft(); renderStrip(); }));
  const an = ANAL[d.mp];
  if (!an) { P.add(btn('분석 실행', () => agent.analyzeStructure(d, true))); return; }
  if (an === 'loading') { P.add(row({ gap: 10 }, new LoaderCircle({ width: 22, height: 22, color: T2 }), txt('분석 계산 중…', { fontSize: 19, color: T2 }))); return; }
  if (an.error) { P.add(txt(an.error, { fontSize: 18, color: BAD })); return; }
  const hasOx = Array.isArray(an.per_site?.ox);
  const cModes = [['el', '원소'], ['wyckoff', '와이코프'], ['cn', '배위수'], ['baur', '뒤틀림'], ...(hasOx ? [['ox', '산화수']] : [])];
  P.add(sec('원자 색칠'));
  P.add(row({ gap: 6, flexWrap: 'wrap' }, ...cModes.map(([k, t]) => btn(t, () => { S.colorBy = k; emit('anal'); }, { on: S.colorBy === k, size: 'sm' }))));
  const dimT = (an.units?.label || '').replace(/·/g, ' ') + (an.units?.layers ? `, ${an.units.layers.axis}축 간격 ${an.units.layers.gap} Å` : '');
  if (dimT) P.add(txt(`차원: ${dimT}`, { fontSize: 18, color: T2 }));
  if (an.sites?.length) {
    P.add(sec('와이코프 자리 (누르면 3D 강조)'));
    const list = col({ gap: 6, maxHeight: 200, overflow: 'scroll' });
    for (const s of an.sites.slice(0, 6)) {
      list.add(btn(`${s.el} ${s.wyckoff} (${s.n})  CN ${s.cn} ${s.shape || ''}  ${s.bond ? s.bond.toFixed(2) + 'Å' : ''}`,
        () => agent.selectAtoms(d, { wyckoff: s.wyckoff, el: s.el }), { size: 'sm' }));
    }
    P.add(list);
  }
  if (an.bonds?.length) {
    P.add(sec('결합 길이'));
    P.add(box({ gap: 4, padding: 12 }, ...an.bonds.slice(0, 4).map(b =>
      txt(`${b.pair}${b.homo ? ' (동종)' : ''}: 평균 ${b.mean.toFixed(3)} Å (${b.n}개)`, { fontSize: 17, color: b.homo ? '#ffd98a' : T2 }))));
  }
}

// ---------- VR 연구 패널 2: 와이코프 일괄 편집 및 대칭 배치 비교 ----------
function vrBatchCard(P, d) {
  P.add(head('와이코프 배치 비교', () => { vrMode = null; renderLeft(); renderStrip(); }));
  const an = ANAL[d.mp] && ANAL[d.mp] !== 'loading' && !ANAL[d.mp].error ? ANAL[d.mp] : null;
  const wyList = an?.sites?.length ? an.sites.map(s => ({ w: s.wyckoff, el: s.el, n: s.n })) : (d.sites || []).map(s => ({ w: s.w, el: s.el, n: s.n }));
  const els = [...new Set(d.species)];
  if (vrBatch.mp !== d.mp) {
    vrBatch = { mp: d.mp, wy: wyList[0]?.w || '', el: wyList[0]?.el || els[0] || '', op: 'sub', to: suggest(wyList[0]?.el || els[0] || 'Si', 1)[0] || 'P', n: 2, scale: agent.defaultScale(d) };
  }
  const sel = vrBatch.wy ? { wyckoff: vrBatch.wy, el: vrBatch.el } : { el: vrBatch.el };
  P.add(sec(wyList.length ? '와이코프 자리' : '원소'));
  P.add(row({ gap: 6, flexWrap: 'wrap' }, ...(wyList.length
    ? wyList.slice(0, 6).map(w => btn(`${w.el} ${w.w}`, () => { vrBatch.wy = w.w; vrBatch.el = w.el; vrBatch.to = suggest(w.el, 1)[0] || vrBatch.to; agent.selectAtoms(d, { wyckoff: w.w, el: w.el }); renderLeft(); }, { on: vrBatch.wy === w.w && vrBatch.el === w.el, size: 'sm' }))
    : els.map(e => btn(e, () => { vrBatch.wy = ''; vrBatch.el = e; vrBatch.to = suggest(e, 1)[0] || vrBatch.to; agent.selectAtoms(d, { el: e }); renderLeft(); }, { on: vrBatch.el === e, size: 'sm' })))));
  P.add(row({ gap: 6 },
    btn('치환', () => { vrBatch.op = 'sub'; renderLeft(); }, { on: vrBatch.op === 'sub', size: 'sm' }),
    btn('공공', () => { vrBatch.op = 'vac'; renderLeft(); }, { on: vrBatch.op === 'vac', size: 'sm' }),
    ...[1, 2, 3].map(n => btn(`${n}개`, () => { vrBatch.n = n; renderLeft(); }, { on: vrBatch.n === n, size: 'sm' }))));
  if (vrBatch.op === 'sub') {
    P.add(row({ gap: 6, flexWrap: 'wrap' }, ...suggest(vrBatch.el || 'Si', 5).map(e => btn(e, () => { vrBatch.to = e; renderLeft(); }, { on: vrBatch.to === e, size: 'sm' }))));
  }
  const cf = CFGS[d.mp];
  P.add(row({ gap: 8 },
    btn(cf?.loading ? '계산 중…' : '대칭 배치 나열', () => agent.enumerateConfigs(d, { sel, op: vrBatch.op, to: vrBatch.to, n: vrBatch.n, scale: vrBatch.scale, rank: false }), { on: true, size: 'sm', disabled: !!cf?.loading }),
    A.relax && cf?.configs?.length && cf.configs.length <= 20
      ? btn(cf.ranking ? '순위 중…' : '에너지 순위', () => agent.enumerateConfigs(d, { sel, op: vrBatch.op, to: vrBatch.to, n: vrBatch.n, scale: vrBatch.scale, rank: true }), { size: 'sm', disabled: !!cf.loading })
      : null));
  if (cf?.error) P.add(txt(cf.error, { fontSize: 17, color: BAD }));
  else if (cf?.configs?.length) {
    P.add(txt(`고유 배치 ${cf.distinct}개 (전체 ${cf.total}개 중)`, { fontSize: 17, color: T2 }));
    const list = col({ gap: 6, maxHeight: 210, overflow: 'scroll' });
    cf.configs.slice(0, 6).forEach((c, idx) => {
      const dist = c.distances?.length ? `${c.distances[0].toFixed(2)}Å` : '-';
      const eTxt = cf.rank ? `  ${c.e_meV_cell === 0 ? '0' : '+' + c.e_meV_cell}meV (${Math.round((c.boltzmann || 0) * 100)}%)` : '';
      list.add(btn(`#${idx + 1}  ${dist}  ×${c.count}${eTxt}`, () => agent.openConfig(d, c, cf), { size: 'sm' }));
    });
    P.add(list);
  }
}

// ---------- VR 연구 패널 3: 포논 진동 ----------
function vrPhononCard(P, d) {
  P.add(head('포논 진동', () => { vrMode = null; S.phMode = -1; emit('phonon'); renderLeft(); renderStrip(); }));
  const ph = PHON[d.mp];
  if (!ph) { P.add(btn('포논 계산', () => agent.computePhonon(d))); return; }
  if (ph === 'loading') { P.add(row({ gap: 10 }, new LoaderCircle({ width: 22, height: 22, color: T2 }), txt('포논 계산 중…', { fontSize: 19, color: T2 }))); return; }
  if (ph.error) { P.add(txt(ph.error, { fontSize: 18, color: BAD })); return; }
  P.add(row({ gap: 10 },
    txt(ph.stable ? '동역학적 안정' : `허수 모드 ${ph.imaginary_count}개 경고`, { fontSize: 19, fontWeight: 'semi-bold', color: ph.stable ? OK : BAD }),
    txt(`${ph.supercell.join('×')} 셀`, { fontSize: 17, color: T3 })));
  P.add(row({ gap: 8 },
    btn(S.phPlay && S.phMode >= 0 ? '멈춤' : '진동 재생', () => { S.phPlay = !S.phPlay; emit('phonon'); }, { Icon: S.phPlay && S.phMode >= 0 ? Pause : Play, size: 'sm', on: S.phPlay && S.phMode >= 0 }),
    btn('정지', () => { S.phMode = -1; S.phPlay = false; emit('phonon'); }, { size: 'sm' })));
  const modes = ph.modes.filter(m => !m.acoustic);
  const list = col({ gap: 6, maxHeight: 240, overflow: 'scroll' });
  for (const m of modes.slice(0, 12)) {
    list.add(btn(`${m.freq_thz.toFixed(2)} THz  (${m.freq_cm1.toFixed(0)} cm⁻¹)${m.imaginary ? '  허수' : ''}`,
      () => { S.phMode = m.i; S.phPlay = true; S.spin = false; emit('phonon'); }, { on: S.phMode === m.i, size: 'sm' }));
  }
  P.add(list);
}
// 측정: XRD · TEM 회절 · EELS · SEM. XRD는 면 고르기 + 피크 그래프 (피크를 누르면 그 면)
function measDetail(P, d) {
  P.add(head('측정', () => { if (S.msel?.hkl) S.plane = false; S.xrd = false; S.msel = null; S.hlEl = null; emitView(); }));
  if (isMP(d)) P.add(row({ gap: 6, backgroundColor: S2, borderRadius: 16, padding: 4 },
    ...MEAS_KINDS.map(([mk, t]) => btn(t.replace(' 회절', ''), () => setTab(d, mk), { on: S.mtab === mk, size: 'lg', grow: true }))));
  if (S.mtab !== 'xrd' && isMP(d)) { P.add(measCard(d)); return; }
  if (hasPlanes(d)) P.add(planeBox(d, true));
  if (hasXRD(d)) P.add(xrdChart(d, planeView(d).info));
}
// Miller 면: 지수 올리고 내리기 + 허용/소멸 · d · 2θ
function planeBox(d, compact = false) {
  const pv = planeView(d), I = pv.info;
  const step = j => col({ gap: 4, alignItems: 'center' },
    stepBtn(ChevronUp, () => { const h = [...S.hkl]; h[j] = Math.min(6, h[j] + 1); setPlane(h); }),
    txt(S.hkl[j] < 0 ? '-' + -S.hkl[j] : String(S.hkl[j]), { fontSize: 40, fontFamily: 'stix', lineHeight: 1.1, color: S.plane ? BAD : 'rgba(255,255,255,0.93)' }),
    stepBtn(ChevronDown, () => { const h = [...S.hkl]; h[j] = Math.max(-6, h[j] - 1); setPlane(h); }));
  const paren = c => txt(c, { fontSize: 40, color: T3, fontFamily: 'stix', lineHeight: 1.1 });
  const vals = col({ gap: 8, flexGrow: 1 });
  if (I) {
    vals.add(row({ gap: 0 }, new UI.Container({ borderRadius: 10, paddingX: 12, height: 34, alignItems: 'center', flexDirection: 'row', gap: 6,
      backgroundColor: I.extinct ? 'rgba(255,92,147,0.16)' : 'rgba(81,207,102,0.16)' }).add(
      ...(I.extinct ? [] : [new Check({ width: 18, height: 18, color: OK })]), txt(I.extinct ? '소멸' : '허용 반사', { fontSize: 17, fontWeight: 'semi-bold', color: I.extinct ? BAD : OK, lineHeight: 1.2 }))));
    vals.add(kv('d', `${I.d.toFixed(3)} Å`)); vals.add(kv('2θ', I.tth ? `${I.tth.toFixed(2)}°` : '—'));
  } else vals.add(txt(pv.line, { fontSize: 18, color: T2 }));
  return row({ gap: 24, alignItems: 'center', ...(compact ? {} : { backgroundColor: S2, borderRadius: 16, padding: 16 }) },
    row({ gap: 6 }, paren('('), step(0), step(1), step(2), paren(')')), vals);
}
// 고른 원자: 원소 기호 · 번호 · 좌표, 편집할 수 있으면 치환·삭제
function atomCard(P, d, a) {
  const ed = agent.edited(d), off = A.online === false, can = agent.editable(d);
  P.add(head(can ? '원자 편집' : '원자', () => scene3d.unpick?.()));
  P.add(row({ gap: 12, alignItems: 'flex-end' }, chem(a.el, 40, 'semi-bold'), txt(`${a.j + 1}번 원자`, { fontSize: 18, color: T3, marginBottom: 6, flexGrow: 1 }),
    txt(`(${a.f.map(x => ((x % 1 + 1) % 1).toFixed(3)).join(', ')})`, { fontSize: 18, color: T3, marginBottom: 6, fontFamily: 'stix' })));
  if (!can) return;
  if (off) { P.add(txt('서버에 연결되어야 편집할 수 있습니다.', { fontSize: 18, color: T2 })); return; }
  if (A.editing) { P.add(row({ gap: 10 }, new LoaderCircle({ width: 22, height: 22, color: T2 }), txt('만드는 중…', { fontSize: 18, color: T2 }))); return; }
  const sc = ed ? 1 : agent.defaultScale(d), go = op => agent.editAtom(d, op, sc);
  P.add(sec('치환'));
  P.add(row({ gap: 8, flexWrap: 'wrap' },
    ...suggest(a.el, 7).map(el => { const b = new H.Button({ variant: 'secondary', size: 'lg', onClick: () => go({ op: 'sub', site: a.j, to: el }), paddingX: 0, width: 78 });
      b.add(new UI.Text({ text: el, fontFamily: 'stix', fontSize: 26, lineHeight: 1.2 })); return b; }),
    btn('삭제', () => go({ op: 'vac', site: a.j }), { Icon: Trash2 })));
  if (!ed && sc > 1) P.add(box({ padding: 14 }, txt(`편집하면 ${sc}×${sc}×${sc} 슈퍼셀 사본이 만들어집니다. 원본은 그대로입니다.`, { fontSize: 17, color: T2 })));
  if (ed) P.add(row({ gap: 10 }, btn('되돌리기', () => agent.undoEdit(d), { Icon: RotateCcw }), txt(`편집 ${d.extra.edit.ops.filter(o => o.op !== 'supercell').length}개`, { fontSize: 17, color: T3 })));
}
const kv = (a, b) => row({ gap: 12, alignItems: 'flex-end' }, txt(a, { fontSize: 19, color: T3, width: 34, ...(/^[A-Za-z]+$/.test(a) ? { fontFamily: 'stixi' } : {}) }), txt(b, { fontSize: 26, fontWeight: 'semi-bold', lineHeight: 1.2 }));
const stepBtn = (Icon, onClick) => { const b = new UI.Container({ width: 60, height: 42, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
  hover: { backgroundColor: 'rgba(255,255,255,0.2)' }, active: { backgroundColor: 'rgba(255,255,255,0.3)' }, onClick, cursor: 'pointer' }); b.add(new Icon({ width: 24, height: 24, color: 'rgba(255,255,255,0.9)' })); return b; };

// 모아레: 꼬임각 (스틱 좌우로도 조절)
let tw = {};
function renderMoire(P) {
  P.add(head('꼬임각'));
  tw.val = txt('', { fontSize: 44, fontWeight: 'semi-bold' });
  tw.period = txt('', { fontSize: 20, color: T2 });
  tw.slider = new H.Slider({ min: 0, max: 30, step: 0.1, value: S.twist, size: 'lg', valueFormat: v => `${(+v).toFixed(1)}°`, onValueChange: v => setTwist(+v) });
  P.add(row({ gap: 16, alignItems: 'flex-end' }, tw.val, tw.period));
  P.add(tw.slider);
  P.add(row({ gap: 8 }, ...[[1.08, '매직각 1.08°'], [5, '5°'], [21.79, '21.79°']].map(([v, t]) => btn(t, () => setTwist(v), { size: 'lg', on: Math.abs(S.twist - v) < .01 }))));
  updateTwist();
}
function updateTwist() {
  if (!tw.val) return;
  const L = moirePeriod(cur().extra?.moire?.a || 2.46, S.twist);
  tw.val.setProperties({ text: S.twist.toFixed(2) + '°' });
  tw.period.setProperties({ text: isFinite(L) ? `주기 ${L.toFixed(1)} Å` : '주기 없음' });
  if (tw.slider && Math.abs(+tw.slider.currentSignal?.peek?.() - S.twist) > 0.05) tw.slider.setProperties({ value: S.twist });
}
// 공정 애니메이션 (ALD·스퍼터링): 제목, 단계, 지금 단계 설명, 재생 조작
function renderProc(P) {
  const st = scene3d.procState?.() || {}, pv = st.view;
  P.add(head(pv?.title || '공정', () => { S.proc = null; emitView(); }));
  if (pv?.sub) P.add(txt(pv.sub, { fontSize: 18, color: T3 }));
  if (!pv) { P.add(row({ gap: 10 }, new LoaderCircle({ width: 24, height: 24, color: T2 }), txt('그리는 중…', { fontSize: 19, color: T2 }))); return; }
  const i = Math.max(0, st.phase);
  P.add(col({ gap: 6 }, ...(pv.phases || []).map((p, j) => new UI.Container({ borderRadius: 12, paddingX: 14, paddingY: 8, backgroundColor: j === i ? 'rgba(255,255,255,0.9)' : S2 })
    .add(txt(`${j + 1}  ${p.name}`, { fontSize: 18, fontWeight: 'semi-bold', color: j === i ? '#15181d' : T2, wordBreak: 'keep-all' })))));
  P.add(txt(pv.phases?.[i]?.text || '', { fontSize: 19 }));
  P.add(row({ gap: 8 }, btn(st.paused ? '재생' : '멈춤', () => scene3d.procPlay(st.paused), { Icon: st.paused ? Play : Pause }),
    btn('처음부터', () => scene3d.procRestart(), { Icon: RotateCcw })));
  const src = [pv.source, pv.note].filter(Boolean);
  if (src.length) P.add(txt(src.join('. '), { fontSize: 15, color: T3 }));
}
// 오비탈: 종류 고르기 + (분자 π MO면) 준위 앞뒤
function orbCard(d) {
  const modes = [['hybrid', '혼성'], ...(d.orb.some(o => o?.p?.length) ? [['pi', 'π (p)']] : []), ...(d.huckel ? [['mo', 'π MO']] : [])];
  const card = col({ gap: 12 }, row({ gap: 8 }, ...modes.map(([m, t]) => btn(t, () => { S.orb = m; emitView(); }, { on: S.orb === m, grow: true }))));
  if (S.orb === 'mo' && d.huckel) {
    const n = moLevels(d).length;
    card.add(row({ gap: 10 }, iconBtn(ChevronDown, () => { S.mo = Math.max(0, S.mo - 1); emitView(); }),
      txt(moLabel(d, S.mo), { fontSize: 20, fontWeight: 'semi-bold', flexGrow: 1, textAlign: 'center' }),
      iconBtn(ChevronUp, () => { S.mo = Math.min(n - 1, S.mo + 1); emitView(); })));
  }
  if (ORB_NOTE[S.orb]) card.add(txt(ORB_NOTE[S.orb], { fontSize: 16, color: T3 }));
  return card;
}

// ---------- 오른쪽: AI ----------
// 말하기(A 버튼과 같음) → 질문 · 답 · 화면에서 바뀐 것 · 이어서 물어볼 것
let ai = {};
function renderAI() {
  const P = panels.right;
  // 뼈대(제목·말하기 버튼·본문 칸)는 한 번만 만들고, 상태에 따라 글자·아이콘·본문만 바꾼다
  // (패널 전체를 매번 지우고 새로 만들면 uikit 글자 배치가 어긋나는 일이 있다)
  if (!ai.body) {
    clear(P);
    P.add(row({ justifyContent: 'space-between' }, txt('AI', { fontSize: 24, fontWeight: 'semi-bold' }), iconBtn(RotateCcw, () => agent.resetChat(), false, 48)));
    ai.mic = new UI.Container({ height: 76, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, cursor: 'pointer', onClick: () => agent.micToggle() });
    ai.icon = row({ gap: 0 }); ai.label = txt('', { fontSize: 22, fontWeight: 'semi-bold' }); ai.key = keycap('A');
    ai.mic.add(ai.icon, ai.label, ai.key); P.add(ai.mic);
    ai.body = col({ gap: 14 }); P.add(ai.body);
  }
  const busy = !!A.busy && !A.rec, fg = A.rec ? ACC : '#ffffff';
  ai.mic.setProperties({ backgroundColor: A.rec ? '#ffffff' : busy ? 'rgba(255,255,255,0.1)' : ACC, hover: { backgroundColor: A.rec ? '#f2f2f2' : busy ? 'rgba(255,255,255,0.1)' : ACC_H } });
  clear(ai.icon); ai.icon.add(new (A.rec ? Square : busy ? LoaderCircle : Mic)({ width: 28, height: 28, color: fg }));
  ai.label.setProperties({ text: A.rec ? '듣는 중' : busy ? vrText(A.busy) : '말하기', color: fg });
  ai.key.setProperties({ display: A.rec || busy ? 'none' : 'flex' });
  const B = ai.body; clear(B);
  if (A.online === false) B.add(txt('AI에 연결되지 않았습니다.', { fontSize: 17, color: '#ffd98a' }));
  if (A.err) B.add(row({ gap: 8, alignItems: 'flex-start' }, new TriangleAlert({ width: 20, height: 20, color: '#ff5a5f' }), txt(A.err, { fontSize: 17, color: '#ffb3b6', flexShrink: 1 })));
  const last = A.thread[A.thread.length - 1];
  if (A.busy && A.heard) { B.add(bubble(A.heard)); return; }
  if (!last) {
    B.add(sec('제안'));
    for (const f of EXAMPLES.slice(0, 3)) B.add(chip(f));
    return;
  }
  B.add(bubble(last.q));
  B.add(new UI.Container({ maxHeight: 330, overflow: 'scroll', flexDirection: 'column', scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 })
    .add(txt(last.a, { fontSize: 21, lineHeight: 1.6 })));
  if (last.changes?.length) B.add(box({ gap: 6, padding: 14 }, ...last.changes.slice(0, 4).map(c => row({ gap: 10 }, new Check({ width: 20, height: 20, color: OK }), txt(c, { fontSize: 18, color: 'rgba(255,255,255,0.8)' })))));
  for (const f of A.followups) B.add(chip(f));
}
const chip = f => new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingX: 18, paddingY: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)',
  hover: { backgroundColor: 'rgba(255,255,255,0.16)' }, onClick: () => agent.ask(f), cursor: 'pointer' })
  .add(txt(f, { fontSize: 19, flexGrow: 1, flexShrink: 1 }), new ChevronRight({ width: 20, height: 20, color: T2 }));
const bubble = q => row({ justifyContent: 'flex-end' }, new UI.Container({ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingX: 14, paddingY: 8, maxWidth: 440 }).add(txt(q, { fontSize: 18, color: T2 })));

// ---------- 물질 고르기 (다른 물질) ----------
// 물질 창이 떠 있는 동안 결정은 감춘다 (가까이 있는 원자가 창을 뚫고 보이지 않게)
function openPicker(v) { picking = v; if (v) pickTab = null; if (scene3d.root) scene3d.root.visible = !v; if (v && hintOn) showHint(false); renderPicker(); }
function renderPicker() {
  show('picker', picking);
  const P = panels.picker; clear(P);
  if (!picking) return;
  const idx = DATA.map((x, i) => [x, i]);
  const tabs = [['결정', idx.filter(([x]) => x.preset && kindOf(x) === 'bulk')], ['2차원', idx.filter(([x]) => kindOf(x) === 'moire')],
    ['예제', idx.filter(([x]) => x.preset && !['bulk', 'moire'].includes(kindOf(x)))], ['내 모델', idx.filter(([x]) => !x.preset)]].filter(t => t[1].length);
  if (!pickTab || !tabs.some(t => t[0] === pickTab)) pickTab = (tabs.find(t => t[1].some(([, i]) => i === S.i)) || tabs[0])[0];
  P.add(row({ justifyContent: 'space-between' }, txt('물질', { fontSize: 28, fontWeight: 'semi-bold' }),
    row({ gap: 8 }, btn('말하기', () => { openPicker(false); agent.micToggle(); }, { Icon: Mic }), iconBtn(X, () => openPicker(false)))));
  P.add(row({ gap: 4, backgroundColor: S2, borderRadius: 16, padding: 4, alignSelf: 'flex-start' },
    ...tabs.map(([t]) => btn(t, () => { pickTab = t; renderPicker(); }, { on: t === pickTab, width: 140 }))));
  const list = new UI.Container({ maxHeight: 460, overflow: 'scroll', flexDirection: 'row', flexWrap: 'wrap', gap: 10, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 });
  for (const [x, i] of tabs.find(t => t[0] === pickTab)[1]) {
    const on = S.i === i, k = kindOf(x), fg = on ? '#15181d' : 'rgba(255,255,255,0.93)', fg2 = on ? 'rgba(21,24,29,0.6)' : T3;
    const it = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingX: 20, width: 418, height: 72, borderRadius: 16, flexShrink: 0, cursor: 'pointer',
      backgroundColor: on ? 'rgba(255,255,255,0.92)' : S2, hover: { backgroundColor: on ? '#ffffff' : 'rgba(255,255,255,0.12)' }, onClick: () => { A.changed = null; openPicker(false); select(i); } });
    const f = formulaOf(x);
    it.add(f ? chem(k === 'slab' ? shortName(x) : f, 28, 'normal', fg) : txt('그래핀 이중층', { fontSize: 20, color: fg }));
    it.add(txt(k === 'bulk' ? firstName(x) : k === 'moire' ? '' : label(x).sub, { fontSize: 17, color: fg2, flexGrow: 1, flexShrink: 1, wordBreak: 'keep-all' }));
    const sy = symVR(x, 20, fg2); if (sy) it.add(sy);
    list.add(it);
  }
  P.add(list);
}
const formulaOf = x => kindOf(x) === 'moire' ? null : x.formula;
const shortName = x => { const k = kindOf(x), s = x.extra?.slab;
  const t = k === 'slab' && s ? `${(x.name || '').split('(')[0].trim()}(${s.miller.join('')})${s.adsorbate ? '+' + s.adsorbate : ''}` : k === 'moire' ? '그래핀 이중층' : label(x).f;
  return vrText(t); };

// ---------- 컨트롤러 사용법 ----------
function renderHint() {
  const P = panels.hint; clear(P);
  const moire = kindOf(cur() || {}) === 'moire';
  for (const [k, v] of [['그립', '잡기'], ['스틱 ←→', moire ? '꼬임각' : '돌리기'], ['스틱 ↑↓', '확대'], ['A', '말하기']])
    P.add(row({ gap: 12 }, txt(k, { fontSize: 17, fontWeight: 'semi-bold', width: 92 }), txt(v, { fontSize: 17, color: T2 })));
}

// ---------- 광선이 닿은 원자: 강조 테 + 이름표 ----------
let ring, tip, tipEl, tipAct, tipKey = '';
function initHover(api) {
  ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.16, 48), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .95, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  ring.renderOrder = 20; ring.visible = false; api.scene.add(ring);
  tip = new THREE.Group(); tip.visible = false; api.scene.add(tip);
  tipEl = new UI.Text({ text: '', fontFamily: 'stix', fontSize: 22, fontWeight: 'semi-bold', color: '#15181d', lineHeight: 1.2 });
  tipAct = new UI.Text({ text: '', fontSize: 17, color: '#4b5260', lineHeight: 1.2 });
  tip.ui = new UI.Container({ ...base, flexDirection: 'row', alignItems: 'center', gap: 10, paddingX: 14, paddingY: 8, borderRadius: 14, backgroundColor: '#ffffff', anchorX: 'left', pointerEvents: 'none' });
  tip.ui.add(tipEl, tipAct); tip.add(tip.ui);
}
const _cam = new THREE.Vector3(), _right = new THREE.Vector3();
function hover(at, dt) {
  if (!ring) return;
  const on = !!at && root.visible && !picking;
  ring.visible = tip.visible = on;
  if (!on) { tipKey = ''; return; }
  const w = scene3d.atomWorld(at), cam = scene3d.camera.getWorldPosition(_cam);
  ring.position.copy(w.p); ring.scale.setScalar(w.r * 1.3); ring.lookAt(cam);
  _right.set(1, 0, 0).applyQuaternion(ring.quaternion);
  tip.position.copy(w.p).addScaledVector(_right, w.r * 1.5 + .012); tip.quaternion.copy(ring.quaternion);
  const key = at.a.el + agent.editable(cur());
  if (key !== tipKey) { tipKey = key; tipEl.setProperties({ text: at.a.el }); tipAct.setProperties({ text: agent.editable(cur()) ? '트리거로 편집' : '트리거로 선택' }); }
  tip.ui.update(dt * 1000);
}

// ---------- 측정 차트 ----------
function xrdChart(d, I) {
  const W = 552, H = 260, base = 30, X = t => (t - 10) / 80 * (W - 40) + 20;
  const chart = new UI.Container({ width: W, height: H, positionType: 'relative', backgroundColor: S2, borderRadius: 16 });
  chart.add(new UI.Text({ text: 'Cu Kα', fontSize: 16, color: T3, positionType: 'absolute', positionLeft: 16, positionTop: 12 }));
  chart.add(new UI.Text({ text: '2θ (°)', fontSize: 15, color: T3, positionType: 'absolute', positionRight: 14, positionTop: 12 }));
  for (let t = 10; t <= 90; t += 20) chart.add(new UI.Text({ text: `${t}`, fontSize: 17, color: T3, positionType: 'absolute', positionLeft: X(t) - 14, positionBottom: 4 }));
  chart.add(new UI.Container({ positionType: 'absolute', positionLeft: 20, positionBottom: base, width: W - 40, height: 2, backgroundColor: 'rgba(255,255,255,0.25)' }));
  const top = [...d.extra.xrd.peaks].sort((a, b) => b.intensity - a.intensity).slice(0, 5).map(p => p.two_theta);
  for (const p of d.extra.xrd.peaks) {
    const on = S.plane && I && Math.abs(p.d - I.d) < 2e-3, h = Math.max(6, p.intensity / 100 * (H - base - 74));
    const hit = new UI.Container({ positionType: 'absolute', positionLeft: X(p.two_theta) - 17, positionBottom: base, width: 34, height: H - base - 6,
      flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 4, borderRadius: 8, hover: { backgroundColor: 'rgba(255,255,255,0.08)' },
      onClick: () => setPlane(p.hkl), cursor: 'pointer' });
    if (top.includes(p.two_theta) || on) hit.add(new UI.Text({ text: vrText(hklText(p.hkl, d).replace(/[() ]/g, '')), fontFamily: 'stix', fontSize: 19, fontWeight: on ? 'semi-bold' : 'normal', color: on ? '#ff8ab4' : T2, wordBreak: 'keep-all' }));
    hit.add(new UI.Container({ width: on ? 9 : 6, height: h, borderRadius: 3, backgroundColor: on ? ACC : 'rgba(255,255,255,0.85)' }));
    chart.add(hit);
  }
  if (S.plane && I?.extinct && I.tth) chart.add(new UI.Container({ positionType: 'absolute', positionLeft: X(I.tth) - 1, positionBottom: base, width: 3, height: H - base - 10, backgroundColor: 'rgba(229,36,109,0.6)' }));
  return chart;
}
function setTab(d, mk) {
  if (S.msel?.hkl) S.plane = false;
  S.mtab = mk; S.msel = null; S.hlEl = null; S.zone = mk === 'saed' ? (S.zone || [0, 0, 1]) : null;
  if (mk !== 'xrd') agent.measure(d.mp, mk, S.zone); emitView();
}
// 측정 차트: measure.js가 다크 캔버스로 그린 그림 + 누를 곳(hits)마다 투명 버튼
const CW = 552, CH = 340, CS = 2;
function measCard(d) {
  const kind = S.mtab, m = MEAS[agent.measKey(d.mp, kind, S.zone)], card = col({ gap: 10, backgroundColor: S2, borderRadius: 16, padding: 0 });
  if (!m && A.online !== false) agent.measure(d.mp, kind, S.zone);
  if (kind === 'saed') {
    const Z = (m && m !== 'loading' && m.zones) || [[0, 0, 1], [0, 1, 1], [1, 1, 1]], z = (S.zone || [0, 0, 1]).join();
    card.add(row({ gap: 8, padding: 12, paddingBottom: 0 }, txt('빔 방향', { fontSize: 17, color: T3 }),
      ...Z.map(v => { const b = btn(null, () => { S.zone = v; S.msel = null; agent.measure(d.mp, 'saed', v); emitView(); }, { on: v.join() === z, size: 'sm' });
        b.add(new UI.Text({ text: `[${v.map(x => x < 0 ? '-' + -x : x).join('')}]`, fontFamily: 'stix', fontSize: 20, lineHeight: 1.2 })); return b; })));
  }
  if (A.online === false && !(m && m !== 'loading' && !m.error)) { card.add(txt('서버에 연결되어야 계산할 수 있습니다.', { fontSize: 19, color: T2, padding: 20 })); return card; }
  if (!m || m === 'loading') { card.add(row({ gap: 10, padding: 20 }, new LoaderCircle({ width: 24, height: 24, color: T2 }), txt('계산하는 중…', { fontSize: 19, color: T2 }))); return card; }
  if (m.error) { card.add(txt(m.error, { fontSize: 18, color: '#ff8ab4', padding: 20 })); return card; }
  const { canvas, hits } = canvasChart(kind, m, S.msel, CW * CS, CH * CS, { hex: isHex(d) });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const box = new UI.Container({ width: CW, height: CH, positionType: 'relative', borderRadius: 16, overflow: 'hidden' });
  box.add(new UI.Image({ src: tex, width: CW, height: CH, positionType: 'absolute', positionLeft: 0, positionTop: 0 }));
  for (const h of hits || []) {
    const [, a, v] = h.act.split(':');
    box.add(new UI.Container({ positionType: 'absolute', positionLeft: h.x / CS, positionTop: h.y / CS, width: Math.max(28, h.w / CS), height: Math.max(28, h.h / CS), borderRadius: 8,
      hover: { backgroundColor: 'rgba(255,255,255,0.12)' }, cursor: 'pointer', onClick: () => pickMeas(a, v) }));
  }
  card.add(box);
  card.add(txt(S.msel?.hkl ? `(${S.msel.hkl.join(' ')}) 면을 결정에 표시합니다.` : S.msel?.el ? `${S.msel.el} 원자를 결정에 표시합니다.` : measCaption(kind, m), { fontSize: 16, color: T3, paddingX: 16, paddingBottom: 12 }));
  return card;
}
function pickMeas(a, v) {
  if (a === 'hkl') { const h = v.split(',').map(Number), again = S.msel?.hkl?.join() === h.join(); S.msel = again ? null : { hkl: h }; S.hlEl = null; if (!again) { S.hkl = h; S.plane = true; } else S.plane = false; }
  else { const again = S.msel?.el === v; S.msel = again ? null : { el: v }; S.hlEl = again ? null : v; }
  emitView();
}
export const vrDebug = () => ({ root, panels, groups, pointers, openPicker, openVrMode });
