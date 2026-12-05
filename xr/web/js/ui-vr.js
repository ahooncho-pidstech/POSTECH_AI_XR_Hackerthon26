// VR 패널: Meta Horizon 디자인 시스템(pmndrs uikit-horizon) + 한글 Pretendard MSDF 글꼴.
// 왼쪽 = 구조·보기·정보, 오른쪽 = AI, 아래(책상처럼 기울임) = XRD·Miller 면 / 모아레 꼬임각.
// 컨트롤러 광선은 @pmndrs/pointer-events (트리거 = 누르기, 패널 안에서 끌면 스크롤).
import * as THREE from 'three';
import { UI, H, createRayPointer, Mic, Square, Volume2, VolumeX, RotateCcw, Sparkles, GraduationCap, FlaskConical, ChartColumn,
  ChevronUp, ChevronDown, ChevronRight, Box, Link, Grid3x3, Axis3d, FlipHorizontal2, Layers, Play, Pause, LoaderCircle, TriangleAlert, Blend, RefreshCw, Hexagon, Orbit, Diamond, X } from '../vendor/uikit.js';
import { S, A, DATA, cur, on, select, setMode, toggle, setPlane, setTwist, kindOf, KIND, hasXRD, hasPlanes, hasSymmetry, hasPoly, facts, planeView, displayName, label, sgText } from './state.js';
import { EXAMPLES, WELCOME } from './content.js';
import { hklText, moirePeriod } from './science.js';
import * as agent from './agent.js';
import { suggest } from './elements.js';
import { MEAS, emit } from './state.js';
import { hasOrb, ORB_NOTE, moLabel, moLevels } from './orbitals.js';
import { MEAS_KINDS, canvasChart, measCaption } from './measure.js';
import { isHex } from './science.js';
const isMP = d => /^mp-\d+$/.test(d?.mp || '');
const hasMeas = d => hasXRD(d) || (isMP(d) && ['bulk', 'upload'].includes(kindOf(d)));
const emitView = () => emit('view');

const ACC = '#e5246d', ACC_H = '#f0407f', T2 = 'rgba(255,255,255,0.64)', T3 = 'rgba(255,255,255,0.55)', S2 = 'rgba(255,255,255,0.06)';
const PX = 0.0009;                     // uikit 1단위 = 0.9 mm (폭 560 → 약 0.5 m)
const vrText = s => String(s ?? '').replace(/−/g, '-').replace(/[\u{1F300}-\u{1FAFF}]/gu, '');

let scene3d, root, pointers = [], panels = {}, built = false;

export function initVR(api) {
  scene3d = api;
  UI.setPreferredColorScheme('dark');
  api.renderer.setTransparentSort(UI.reversePainterSortStable);
  root = new THREE.Group(); root.name = 'vr-ui'; root.visible = false; api.scene.add(root);
  // 한글·UI = Pretendard, 화학식·공간군 = STIX Two (웹과 같은 짝)
  const fontFamilies = { pretendard: { normal: 'fonts/pretendard-regular.json', 'semi-bold': 'fonts/pretendard-semibold.json' },
    stix: { normal: 'fonts/stix-regular.json', 'semi-bold': 'fonts/stix-semibold.json' }, stixi: { normal: 'fonts/stix-italic.json' } };
  const base = { pixelSize: PX, fontFamilies, fontFamily: 'pretendard', color: 'rgba(255,255,255,0.93)', flexDirection: 'column' };
  // 패널 배경은 Horizon OS 다크 패널 그대로 (회색 그라데이션). 결정(가운데 1.35 m 높이)을 가리지 않게 양옆·아래에 둔다.
  // 왼쪽 = 구조 고르기 · 오른쪽 = AI · 아래(결정 바로 밑, 책상처럼 기울임) = 지금 구조의 정보와 보기 조작
  panels.left = place(new H.Panel({ ...base, width: 480, padding: 24, gap: 14 }), [-0.68, 1.42, -0.52], 0, 0.62);
  panels.right = place(new H.Panel({ ...base, width: 560, padding: 24, gap: 14 }), [0.7, 1.42, -0.5], 0, -0.64);
  panels.bottom = place(new H.Panel({ ...base, width: 920, padding: 24, gap: 16, anchorY: 'top' }), [0, 1.1, -0.5], -0.55, 0);   // 위 가장자리 고정: 내용이 늘면 아래로 자란다 (결정을 가리지 않게)
  for (const c of api.ctrls) {
    // clickThresholdMs: 기본 300 ms면 트리거를 조금만 천천히 눌러도 '누르기'로 안 쳐진다 → 넉넉히
    const p = createRayPointer(() => api.camera, { current: c }, {}, { minDistance: 0, clickThresholdMs: 1200 });
    pointers.push({ p, c });
    c.addEventListener('selectstart', () => p.down({ button: 0, timeStamp: performance.now() }));
    c.addEventListener('selectend', () => p.up({ button: 0, timeStamp: performance.now() }));
  }
  api.onFrame(dt => {
    if (!root.visible) return;
    const ts = performance.now();
    for (const { p, c } of pointers) {
      p.move(root, { timeStamp: ts });
      const hit = p.getIntersection(); c.userData.uiHit = !!hit?.object;
      // 패널 위가 아니면 원자에 닿는 곳까지만 광선을 그린다 (어느 원자를 고를지 보이게)
      const at = hit?.object ? null : scene3d.atomUnderRay?.(c);
      c.userData.line && (c.userData.line.scale.z = hit?.object ? Math.max(.05, hit.distance) : at ? Math.max(.05, at.hit.distance) : 2);
    }
    for (const k in panels) panels[k].update(dt * 1000);
  });
  api.onXR('xrstart', () => { root.visible = true; if (!built) renderAll(); });
  api.onXR('xrend', () => { root.visible = false; });
  on(kind => {
    if (!built && !root.visible) return;
    if (kind === 'agent') return renderAI();
    if (kind === 'twist-live' || kind === 'twist') return updateTwist();
    if (kind === 'view' || kind === 'pick' || kind === 'measure' || kind === 'proc') { renderBottom(); return; }
    renderAll();
  });
  if (root.visible) renderAll();
}
function place(panel, pos, rx, ry) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(rx, ry, 0, 'YXZ'); g.add(panel); root.add(g); return panel;
}
function renderAll() { built = true; renderLeft(); renderAI(); renderBottom(); }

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
const iconBtn = (Icon, onClick, on = false) => { const b = new H.Button({ variant: on ? 'primary' : 'tertiary', size: 'lg', icon: true, onClick, width: 56, height: 56, paddingX: 0 }); b.add(new Icon({ width: 24, height: 24 })); return b; };
const sec = t => txt(t, { fontSize: 17, color: T3, fontWeight: 'semi-bold', marginTop: 4 });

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
const formulaOf = x => { const k = kindOf(x); return k === 'moire' ? null : x.formula; };

// ---------- 왼쪽: 구조 고르기 ----------
function renderLeft() {
  const P = panels.left; clear(P);
  P.add(row({ justifyContent: 'space-between' },
    txt('Crystal XR', { fontSize: 22, fontWeight: 'semi-bold' }),
    row({ gap: 4, backgroundColor: S2, borderRadius: 999, padding: 4 },
      btn('수업', () => setMode('class'), { on: S.mode === 'class', size: 'sm' }),
      btn('연구', () => setMode('research'), { on: S.mode === 'research', size: 'sm' }))));
  const idx = DATA.map((x, i) => [x, i]);
  const groups = S.mode === 'class'
    ? [['결정', idx.filter(([x]) => x.preset && kindOf(x) === 'bulk')], ['2차원', idx.filter(([x]) => kindOf(x) === 'moire')], ['작업', idx.filter(([x]) => !x.preset)]]
    : [['작업', idx.filter(([x]) => !x.preset)], ['예시 모델', idx.filter(([x]) => x.preset && kindOf(x) !== 'bulk')], ['결정', idx.filter(([x]) => x.preset && kindOf(x) === 'bulk')]];
  const list = new UI.Container({ height: 620, overflow: 'scroll', flexDirection: 'column', gap: 2, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 });
  for (const [g, items] of groups) {
    if (!items.length) continue;
    list.add(sec(g));
    for (const [x, i] of items) {
      const on = S.i === i, L = label(x), k = kindOf(x);
      const it = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingX: 16, height: 58, borderRadius: 14, flexShrink: 0,
        backgroundColor: on ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0)', hover: { backgroundColor: on ? '#ffffff' : 'rgba(255,255,255,0.08)' }, onClick: () => select(i), cursor: 'pointer' });
      const fg = on ? '#15181d' : 'rgba(255,255,255,0.93)', fg2 = on ? 'rgba(21,24,29,0.6)' : T3;
      const f = formulaOf(x);
      it.add(f ? chem(k === 'slab' ? shortName(x) : f, 26, 'normal', fg) : txt('그래핀 이중층', { fontSize: 20, color: fg }));
      it.add(txt(k === 'bulk' ? L.sub : k === 'moire' ? '' : L.sub.split(' · ').slice(-1)[0], { fontSize: 16, color: fg2, flexGrow: 1, flexShrink: 1, wordBreak: 'keep-all' }));
      const sy = symVR(x, 20, fg2); if (sy) it.add(sy);
      list.add(it);
    }
  }
  P.add(list);
}
const shortName = x => { const k = kindOf(x), s = x.extra?.slab;
  const t = k === 'slab' && s ? `${(x.name || '').split('(')[0].trim()}(${s.miller.join('')})${s.adsorbate ? '+' + s.adsorbate : ''}` : k === 'moire' ? '그래핀 이중층' : label(x).f;
  return vrText(t); };

// ---------- 오른쪽: AI ----------
let ai = {};
function renderAI() {
  const P = panels.right;
  if (!ai.built) {
    clear(P);
    ai.tts = iconBtn(A.tts ? Volume2 : VolumeX, () => agent.toggleTTS(), A.tts);
    P.add(row({ justifyContent: 'space-between' },
      txt('AI', { fontSize: 22, fontWeight: 'semi-bold' }),
      row({ gap: 4 }, ai.ttsWrap = row({ gap: 0 }, ai.tts), iconBtn(RotateCcw, () => agent.resetChat()))));
    // 말하기: 강조색은 이 버튼에만
    ai.mic = new UI.Container({ height: 76, borderRadius: 24, backgroundColor: ACC, hover: { backgroundColor: ACC_H }, active: { backgroundColor: '#c81d5e' },
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, onClick: () => agent.micToggle(), cursor: 'pointer' });
    ai.micIcon = row({ gap: 0 });
    ai.micLabel = col({ gap: 0, alignItems: 'flex-start' });
    ai.mic.add(ai.micIcon, ai.micLabel);
    P.add(ai.mic);
    ai.status = col({ gap: 4 });
    P.add(ai.status);
    ai.scroll = new UI.Container({ height: 380, overflow: 'scroll', flexDirection: 'column', gap: 14, padding: 18, backgroundColor: S2, borderRadius: 18, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 });
    P.add(ai.scroll);
    ai.fups = col({ gap: 8 });
    P.add(ai.fups);
    ai.built = true;
  }
  // 버튼 상태
  clear(ai.ttsWrap); ai.ttsWrap.add(iconBtn(A.tts ? Volume2 : VolumeX, () => agent.toggleTTS(), A.tts));
  clear(ai.micIcon); clear(ai.micLabel);
  const busy = !!A.busy && !A.rec;
  ai.mic.setProperties({ backgroundColor: A.rec ? '#ffffff' : busy ? 'rgba(255,255,255,0.1)' : ACC, hover: { backgroundColor: A.rec ? '#f2f2f2' : busy ? 'rgba(255,255,255,0.1)' : ACC_H } });
  const fg = A.rec ? ACC : '#ffffff';
  ai.micIcon.add(new (A.rec ? Square : busy ? LoaderCircle : Mic)({ width: 30, height: 30, color: fg }));
  ai.micLabel.add(txt(A.rec ? '듣는 중 — 누르면 보내기' : busy ? A.busy : '말로 묻기', { fontSize: 22, fontWeight: 'semi-bold', color: fg }));
  ai.micLabel.add(txt(A.rec ? 'A·X 버튼이면 떼기' : busy ? '' : 'A 또는 X 버튼을 누른 채 말해도 됩니다', { fontSize: 15, color: A.rec ? ACC : 'rgba(255,255,255,0.75)' }));
  clear(ai.status);
  if (A.online === false) ai.status.add(txt('AI 서버에 연결되지 않았습니다. 구조 보기는 그대로 됩니다.', { fontSize: 17, color: '#ffd98a' }));
  if (A.err) ai.status.add(row({ gap: 8, alignItems: 'flex-start' }, new TriangleAlert({ width: 20, height: 20, color: '#ff5a5f' }), txt(A.err, { fontSize: 17, color: '#ffb3b6', flexShrink: 1 })));
  clear(ai.scroll);
  const last = A.thread[A.thread.length - 1];
  if (A.busy && A.heard) ai.scroll.add(bubble(A.heard));
  else if (last) { ai.scroll.add(bubble(last.q)); ai.scroll.add(txt(last.a, { fontSize: 21, lineHeight: 1.6 })); }
  else ai.scroll.add(txt(WELCOME[S.mode], { fontSize: 20, color: T2, lineHeight: 1.6 }));
  clear(ai.fups);
  const items = A.followups.length ? A.followups : (!last ? EXAMPLES[S.mode].slice(0, 3) : []);
  if (items.length && !A.busy) {
    ai.fups.add(sec(A.followups.length ? '이어서' : '예시'));
    for (const f of items) {
      const b = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingX: 18, paddingY: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)',
        hover: { backgroundColor: 'rgba(255,255,255,0.16)' }, onClick: () => agent.ask(f), cursor: 'pointer' });
      b.add(txt(f, { fontSize: 19, flexGrow: 1, flexShrink: 1 }), new ChevronRight({ width: 20, height: 20, color: T2 }));
      ai.fups.add(b);
    }
  }
}
const bubble = q => row({ justifyContent: 'flex-end' }, new UI.Container({ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingX: 14, paddingY: 8, maxWidth: 440 }).add(txt(q, { fontSize: 18, color: T2 })) );

// ---------- 가운데 아래: 지금 구조 (이름 → 보기 버튼 → 핵심 수치 → Miller 면·XRD) / 모아레 ----------
// 결정 바로 아래, 책상처럼 살짝 기울인 판. 광선으로 누르기 쉽게 버튼은 모두 높이 56 이상(약 5 cm), 한 줄에 한 가지 일만.
let tw = {};
function renderBottom() {
  const P = panels.bottom; clear(P); tw = {};
  const d = cur(), k = kindOf(d), F = facts(d);
  if (S.proc) return renderProc(P);
  // 1) 이름 줄: 화학식 · 공간군 · 이름 | 자동 회전
  const name = k === 'bulk' ? F.sub : k === 'moire' ? '' : F.sub.split(' · ').slice(1).join(' · ');
  P.add(row({ justifyContent: 'space-between', alignItems: 'center', gap: 16 },
    row({ gap: 16, alignItems: 'flex-end', flexShrink: 1 },
      k === 'moire' ? txt('그래핀 이중층', { fontSize: 34, fontWeight: 'semi-bold' }) : chem(k === 'slab' ? shortName(d) : d.formula, 42, 'semi-bold'),
      symVR(d, 28),
      name ? txt(name, { fontSize: 21, color: T3, marginBottom: 6, wordBreak: 'keep-all', flexShrink: 1 }) : null),
    btn(S.spin ? '회전 멈춤' : '자동 회전', () => toggle('spin'), { Icon: S.spin ? Pause : Play, on: false, size: 'lg' })));
  if (k === 'moire') return renderMoire(P);
  // 2) 보기 버튼: 같은 크기, 아이콘 + 이름. 켜진 것만 흰색
  const tools = row({ gap: 8, flexWrap: 'wrap' });
  const tg = (label, Icon, key, dis) => tools.add(btn(label, () => { if (key === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(key); },
    { Icon, on: !!S[key], size: 'lg', disabled: dis }));
  if (k !== 'molecule') tg('셀', Box, 'cell', k === 'slab'); tg('결합', Link, 'bonds');
  if (hasPoly(d)) tg('다면체', Hexagon, 'poly');
  if (hasSymmetry(d)) { tg('회전축', Axis3d, 'axes'); tg('거울면', FlipHorizontal2, 'mirrors'); }
  if (hasPlanes(d)) tg('면', Layers, 'plane');
  if (hasMeas(d)) tg(isMP(d) ? '측정' : 'XRD', ChartColumn, 'xrd');
  if (hasOrb(d)) tools.add(btn('오비탈', () => { S.orb = S.orb === 'off' ? (d.huckel ? 'mo' : 'hybrid') : 'off'; emitView(); }, { Icon: Orbit, on: S.orb !== 'off', size: 'lg' }));
  if (Array.isArray(d.lattice) && k !== 'molecule') tools.add(btn('역격자', () => { S.recip = !S.recip; if (S.recip) S.cmp = null; emitView(); }, { Icon: Diamond, on: S.recip, size: 'lg' }));
  P.add(tools);
  // 좌우로 나눠 그릴 때 무엇이 어느 쪽인지 + 끄기
  const c2 = S.cmp && DATA.find(x => x.mp === S.cmp);
  if (c2) P.add(row({ gap: 12, backgroundColor: S2, borderRadius: 16, paddingX: 16, paddingY: 8 }, txt('왼쪽', { fontSize: 18, color: T3 }), chem(d.formula, 26), txt('오른쪽', { fontSize: 18, color: T3, marginLeft: 12 }), chem(c2.formula, 26),
    txt('같은 축척', { fontSize: 17, color: T3, flexGrow: 1 }), btn('비교 끄기', () => { S.cmp = null; emitView(); }, { Icon: X, size: 'sm' })));
  else if (S.recip && Array.isArray(d.lattice)) P.add(txt('왼쪽 = 실공간 결정, 오른쪽 = 역공간(k). 점 하나 = (hkl) 면 한 묶음, 크기 = |F|, 회색 = 소멸', { fontSize: 17, color: T3 }));
  if (S.orb !== 'off' && hasOrb(d)) P.add(orbCard(d));
  // 3) 핵심 수치: 작은 이름 위, 큰 값 아래 (계측기 판처럼). 입방정은 a 하나, 직각이면 "90°"
  const keyRows = F.rows.filter(r => /^(a, b, c|α, β, γ|원자 수|분자량|크기|밴드갭|치환|공공|표면|흡착|농도)$/.test(r[0])).slice(0, 4).map(r => [...r]);
  for (const r of keyRows) { const v = r[1].replace(/ Å$/, '').split(', ');
    if (r[0] === 'a, b, c' && v.every(x => x === v[0])) { r[0] = 'a'; r[1] = `${v[0]} Å`; }
    if (r[0] === 'α, β, γ' && v.every(x => x === '90.00°')) r[1] = '90°'; }
  const measuring = S.xrd && isMP(d) && hasMeas(d) && S.mtab !== 'xrd';   // 측정 차트를 볼 때는 수치·편집 칸을 접어 판을 짧게
  const stats = row({ gap: 0, backgroundColor: S2, borderRadius: 16, paddingY: 12 });
  keyRows.forEach(([a, b], n) => stats.add(col({ gap: 2, flexGrow: 1, flexBasis: 0, paddingX: 20, ...(n ? { borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.1)' } : {}) },
    txt(a, { fontSize: 16, color: T3 }), txt(b, { fontSize: 22, fontWeight: 'semi-bold', lineHeight: 1.3 }))));
  if (!measuring) P.add(stats);
  const warn = F.notes.find(n => /모델|짧은/.test(n));
  if (warn) P.add(txt('※ ' + warn, { fontSize: 17, color: '#ffd98a' }));
  // 원자 편집: 트리거로 원자를 고르면 바꿀 원소·지우기·되돌리기 (AI 없이, 서버만 있으면 됨)
  if (agent.editable(d) && !measuring) P.add(editCard(d));
  // 측정 탭 (MP 결정): XRD · TEM 회절 · EELS · SEM
  if (S.xrd && isMP(d) && hasMeas(d)) {
    P.add(row({ gap: 8 }, ...MEAS_KINDS.map(([mk, t]) => btn(t, () => setTab(d, mk), { on: S.mtab === mk, size: 'lg', grow: true }))));
    if (S.mtab !== 'xrd') { P.add(measCard(d)); return; }
  }
  // 4) Miller 면·XRD: 켰을 때만. 왼쪽 = 지수 고르기와 계산값, 오른쪽 = XRD (피크 누르면 그 면)
  if (hasPlanes(d) && (S.plane || (hasXRD(d) && S.xrd))) {
    const pv = planeView(d), I = pv.info;
    const step = j => col({ gap: 4, alignItems: 'center' },
      stepBtn(ChevronUp, () => { const h = [...S.hkl]; h[j] = Math.min(6, h[j] + 1); setPlane(h); }),
      txt(S.hkl[j] < 0 ? '-' + -S.hkl[j] : String(S.hkl[j]), { fontSize: 34, fontFamily: 'stix', lineHeight: 1.1 }),
      stepBtn(ChevronDown, () => { const h = [...S.hkl]; h[j] = Math.max(-6, h[j] - 1); setPlane(h); }));
    const paren = c => txt(c, { fontSize: 34, color: T3, fontFamily: 'stix', lineHeight: 1.1 });
    const left = col({ gap: 14, width: 290, flexShrink: 0, backgroundColor: S2, borderRadius: 16, padding: 16, alignItems: 'center' },
      txt('Miller 면', { fontSize: 16, color: T3, alignSelf: 'flex-start' }),
      row({ gap: 6 }, paren('('), step(0), step(1), step(2), paren(')')));
    if (I) left.add(col({ gap: 4, alignSelf: 'stretch' },
      kv('d', `${I.d.toFixed(4)} Å`), kv('2θ', I.tth ? `${I.tth.toFixed(2)}°` : '—'),
      txt(I.extinct ? '소멸 (|F| ≈ 0)' : `회절 허용 · |F| = ${I.F.toFixed(1)}`, { fontSize: 18, color: I.extinct ? '#ff8ab4' : '#7fe0a8', marginTop: 4 })));
    else left.add(txt(pv.line, { fontSize: 18, color: T2 }));
    const body = row({ gap: 16, alignItems: 'stretch' }, left);
    if (hasXRD(d) && S.xrd) body.add(xrdChart(d, I));
    P.add(body);
  }
}
// 기호 이름: 라틴 글자는 STIX 이탤릭, 그리스 글자(θ)는 STIX 글자판에 없어 Pretendard
function editCard(d) {
  const pk = scene3d.picked?.() || [], a = pk.length === 1 ? pk[0] : null, ed = agent.edited(d), off = A.online === false;
  const card = col({ gap: 10, backgroundColor: S2, borderRadius: 16, padding: 16 });
  const head = row({ justifyContent: 'space-between', gap: 12 });
  if (a) head.add(row({ gap: 10, alignItems: 'flex-end' }, chem(a.el, 30, 'semi-bold'), txt(`${a.j + 1}번 원자`, { fontSize: 18, color: T3, marginBottom: 4 }),
    txt(`(${a.f.map(x => ((x % 1 + 1) % 1).toFixed(3)).join(', ')})`, { fontSize: 18, color: T3, marginBottom: 4 })));
  else head.add(txt(off ? '원자 편집은 서버가 켜져 있어야 합니다' : '원자를 트리거로 누르면 다른 원소로 바꾸거나 지울 수 있습니다', { fontSize: 18, color: T3, flexShrink: 1 }));
  if (A.editing) head.add(row({ gap: 8 }, new LoaderCircle({ width: 22, height: 22, color: T2 }), txt('만드는 중…', { fontSize: 18, color: T2 })));
  else if (ed) head.add(btn(`되돌리기 · 편집 ${d.extra.edit.ops.filter(o => o.op !== 'supercell').length}`, () => agent.undoEdit(d), { Icon: RotateCcw, size: 'lg' }));
  card.add(head);
  if (a && !off && !A.editing) {
    const sc = ed ? 1 : agent.defaultScale(d), go = op => agent.editAtom(d, op, sc);
    card.add(row({ gap: 8, flexWrap: 'wrap' },
      ...suggest(a.el, 7).map(el => { const b = new H.Button({ variant: 'secondary', size: 'lg', onClick: () => go({ op: 'sub', site: a.j, to: el }), paddingX: 0, width: 72 });
        b.add(new UI.Text({ text: el, fontFamily: 'stix', fontSize: 26, lineHeight: 1.2 })); return b; }),
      btn('지우기', () => go({ op: 'vac', site: a.j }), { size: 'lg' })));
    if (!ed && sc > 1) card.add(txt(`처음 편집은 ${sc}×${sc}×${sc} 초격자(${d.species.length * sc ** 3}자리)로 새 모델을 만듭니다. 구조 완화 없는 기하학적 모델.`, { fontSize: 16, color: T3 }));
  }
  return card;
}
const kv = (a, b) => row({ justifyContent: 'space-between' }, txt(a, { fontSize: 19, color: T3, ...(/^[A-Za-z]+$/.test(a) ? { fontFamily: 'stixi' } : {}) }), txt(b, { fontSize: 21, fontWeight: 'semi-bold' }));
const stepBtn = (Icon, onClick) => { const b = new UI.Container({ width: 56, height: 40, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
  hover: { backgroundColor: 'rgba(255,255,255,0.2)' }, active: { backgroundColor: 'rgba(255,255,255,0.3)' }, onClick, cursor: 'pointer' }); b.add(new Icon({ width: 24, height: 24, color: 'rgba(255,255,255,0.9)' })); return b; };
function renderMoire(P) {
  tw.val = txt('', { fontSize: 44, fontWeight: 'semi-bold', width: 160 });
  tw.slider = new H.Slider({ min: 0, max: 30, step: 0.1, value: S.twist, size: 'lg', flexGrow: 1, valueFormat: v => `${(+v).toFixed(1)}°`, onValueChange: v => setTwist(+v) });
  tw.period = txt('', { fontSize: 21, color: T2, width: 230 });
  P.add(col({ gap: 14, backgroundColor: S2, borderRadius: 16, padding: 20 },
    txt('꼬임각', { fontSize: 16, color: T3 }),
    row({ gap: 20 }, tw.val, tw.slider, tw.period),
    row({ gap: 8 }, ...[[1.08, '매직각 1.08°'], [5, '5°'], [21.79, '21.79°']].map(([v, t]) => btn(t, () => setTwist(v), { size: 'lg', on: Math.abs(S.twist - v) < .01 })),
      txt('오른쪽 스틱 좌우로도 돌릴 수 있습니다', { fontSize: 17, color: T3, marginLeft: 12 }))));
  updateTwist();
}

function xrdChart(d, I) {
  const W = 562, H = 290, base = 30, X = t => (t - 10) / 80 * (W - 40) + 20;
  const chart = new UI.Container({ width: W, height: H, positionType: 'relative', backgroundColor: S2, borderRadius: 16 });
  chart.add(new UI.Text({ text: 'XRD · Cu Kα', fontSize: 16, color: T3, positionType: 'absolute', positionLeft: 16, positionTop: 12 }));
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
const CW = 872, CH = 330, CS = 2;
function measCard(d) {
  const kind = S.mtab, m = MEAS[agent.measKey(d.mp, kind, S.zone)], card = col({ gap: 10, backgroundColor: S2, borderRadius: 16, padding: 0 });
  if (!m && A.online !== false) agent.measure(d.mp, kind, S.zone);
  if (kind === 'saed') {
    const Z = (m && m !== 'loading' && m.zones) || [[0, 0, 1], [0, 1, 1], [1, 1, 1]], z = (S.zone || [0, 0, 1]).join();
    card.add(row({ gap: 8, padding: 12, paddingBottom: 0 }, txt('정대축 (빔 방향)', { fontSize: 17, color: T3 }),
      ...Z.map(v => { const b = btn(null, () => { S.zone = v; S.msel = null; agent.measure(d.mp, 'saed', v); emitView(); }, { on: v.join() === z, size: 'sm' });
        b.add(new UI.Text({ text: `[${v.map(x => x < 0 ? '-' + -x : x).join('')}]`, fontFamily: 'stix', fontSize: 20, lineHeight: 1.2 })); return b; })));
  }
  if (A.online === false && !(m && m !== 'loading' && !m.error)) { card.add(txt('이 계산은 서버(Materials Project)가 있어야 합니다.', { fontSize: 19, color: T2, padding: 20 })); return card; }
  if (!m || m === 'loading') { card.add(row({ gap: 10, padding: 20 }, new LoaderCircle({ width: 24, height: 24, color: T2 }), txt('계산 중… (처음 한 번만 몇 초)', { fontSize: 19, color: T2 }))); return card; }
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
  const sel = S.msel?.hkl ? `고른 면 (${S.msel.hkl.join(' ')}) · 결정에 표시` : S.msel?.el ? `고른 원소 ${S.msel.el} · 결정에 표시` : kind === 'eels' ? '흡수단을 누르면 그 원소 원자를 결정에 표시' : '점·면을 누르면 결정에 그 면을 표시';
  card.add(txt(`${sel}  ·  ${measCaption(kind, m)}`, { fontSize: 16, color: T3, paddingX: 16, paddingBottom: 12 }));
  return card;
}
function pickMeas(a, v) {
  if (a === 'hkl') { const h = v.split(',').map(Number), again = S.msel?.hkl?.join() === h.join(); S.msel = again ? null : { hkl: h }; S.hlEl = null; if (!again) { S.hkl = h; S.plane = true; } else S.plane = false; }
  else { const again = S.msel?.el === v; S.msel = again ? null : { el: v }; S.hlEl = again ? null : v; }
  emitView();
}
// 오비탈: 종류 고르기 + (분자 π MO면) 준위 앞뒤
function orbCard(d) {
  const modes = [['hybrid', '혼성'], ...(d.orb.some(o => o?.p?.length) ? [['pi', 'π (p)']] : []), ...(d.huckel ? [['mo', 'π MO']] : [])];
  const card = col({ gap: 8, backgroundColor: S2, borderRadius: 16, padding: 14 },
    row({ gap: 8 }, txt('오비탈', { fontSize: 17, color: T3, width: 80 }), ...modes.map(([m, t]) => btn(t, () => { S.orb = m; emitView(); }, { on: S.orb === m, size: 'sm' }))));
  if (S.orb === 'mo' && d.huckel) {
    const n = moLevels(d).length;
    card.add(row({ gap: 10 }, btn('낮은 준위', () => { S.mo = Math.max(0, S.mo - 1); emitView(); }, { Icon: ChevronDown, size: 'sm', disabled: S.mo <= 0 }),
      txt(moLabel(d, S.mo), { fontSize: 20, fontWeight: 'semi-bold', flexGrow: 1 }),
      btn('높은 준위', () => { S.mo = Math.min(n - 1, S.mo + 1); emitView(); }, { Icon: ChevronUp, size: 'sm', disabled: S.mo >= n - 1 })));
  }
  card.add(txt(ORB_NOTE[S.orb] || '', { fontSize: 16, color: T3 }));
  return card;
}
// 공정 애니메이션 (ALD·스퍼터링): 제목, 단계 띠, 지금 단계 설명, 재생 조작
function renderProc(P) {
  const st = scene3d.procState?.() || {}, pv = st.view;
  P.add(row({ justifyContent: 'space-between', gap: 16 },
    col({ gap: 2, flexShrink: 1 }, txt(pv?.title || '공정', { fontSize: 34, fontWeight: 'semi-bold' }), pv?.sub ? txt(pv.sub, { fontSize: 19, color: T3 }) : null),
    row({ gap: 8 }, btn(st.paused ? '재생' : '멈춤', () => scene3d.procPlay(st.paused), { Icon: st.paused ? Play : Pause, size: 'lg' }),
      btn('처음부터', () => scene3d.procRestart(), { Icon: RotateCcw, size: 'lg' }),
      btn('구조로', () => { S.proc = null; emitView(); }, { Icon: X, size: 'lg' }))));
  if (!pv) { P.add(row({ gap: 10 }, new LoaderCircle({ width: 24, height: 24, color: T2 }), txt('그리는 중…', { fontSize: 19, color: T2 }))); return; }
  const i = Math.max(0, st.phase);
  P.add(row({ gap: 8 }, ...(pv.phases || []).map((p, j) => new UI.Container({ flexGrow: 1, flexBasis: 0, borderRadius: 12, paddingX: 12, paddingY: 8, backgroundColor: j === i ? 'rgba(255,255,255,0.9)' : S2 })
    .add(txt(`${j + 1}  ${p.name}`, { fontSize: 18, fontWeight: 'semi-bold', color: j === i ? '#15181d' : T2, wordBreak: 'keep-all' })))));
  P.add(txt(pv.phases?.[i]?.text || '', { fontSize: 20, color: 'rgba(255,255,255,0.93)' }));
  P.add(txt([pv.source, pv.note].filter(Boolean).join(' · '), { fontSize: 15, color: T3 }));
}
function updateTwist() {
  if (!tw.val) return;
  const L = moirePeriod(cur().extra?.moire?.a || 2.46, S.twist);
  tw.val.setProperties({ text: S.twist.toFixed(2) + '°' });
  tw.period.setProperties({ text: isFinite(L) ? `주기 L = ${L.toFixed(1)} Å` : '주기 없음 (θ = 0)' });
  if (tw.slider && Math.abs(+tw.slider.currentSignal?.peek?.() - S.twist) > 0.05) tw.slider.setProperties({ value: S.twist });
}
export const vrDebug = () => ({ root, panels, pointers });
