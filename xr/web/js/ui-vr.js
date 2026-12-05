// VR 패널: Meta Horizon 디자인 시스템(pmndrs uikit-horizon) + 한글 Pretendard MSDF 글꼴.
// 왼쪽 = 구조·보기·정보, 오른쪽 = AI 조교, 아래(책상처럼 기울임) = XRD·Miller 면 / 모아레 꼬임각.
// 컨트롤러 광선은 @pmndrs/pointer-events (트리거 = 누르기, 패널 안에서 끌면 스크롤).
import * as THREE from 'three';
import { UI, H, createRayPointer, Mic, Square, Volume2, VolumeX, RotateCcw, Sparkles, GraduationCap, FlaskConical, ChartColumn,
  ChevronUp, ChevronDown, ChevronRight, Box, Link, Grid3x3, Axis3d, FlipHorizontal2, Layers, Play, Pause, LoaderCircle, TriangleAlert, Blend, RefreshCw } from '../vendor/uikit.js';
import { S, A, DATA, cur, on, select, setMode, toggle, setPlane, setTwist, kindOf, KIND, hasXRD, hasPlanes, hasSymmetry, hasPoly, facts, planeView, displayName, label, sgText } from './state.js';
import { EXAMPLES, WELCOME } from './content.js';
import { hklText, moirePeriod } from './science.js';
import * as agent from './agent.js';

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
  // 왼쪽 = 구조 고르기 · 오른쪽 = AI 조교 · 아래(결정 바로 밑, 책상처럼 기울임) = 지금 구조의 정보와 보기 조작
  panels.left = place(new H.Panel({ ...base, width: 480, padding: 24, gap: 14 }), [-0.68, 1.42, -0.52], 0, 0.62);
  panels.right = place(new H.Panel({ ...base, width: 560, padding: 24, gap: 14 }), [0.7, 1.42, -0.5], 0, -0.64);
  panels.bottom = place(new H.Panel({ ...base, width: 940, padding: 24, gap: 14 }), [0, 0.92, -0.46], -0.62, 0);
  for (const c of api.ctrls) {
    const p = createRayPointer(() => api.camera, { current: c }, {}, { minDistance: 0 });
    pointers.push({ p, c });
    c.addEventListener('selectstart', () => p.down({ button: 0, timeStamp: performance.now() }));
    c.addEventListener('selectend', () => p.up({ button: 0, timeStamp: performance.now() }));
  }
  api.onFrame(dt => {
    if (!root.visible) return;
    const ts = performance.now();
    for (const { p, c } of pointers) {
      p.move(root, { timeStamp: ts });
      const hit = p.getIntersection(); c.userData.line && (c.userData.line.scale.z = hit?.object ? Math.max(.05, hit.distance) : 2);
    }
    for (const k in panels) panels[k].update(dt * 1000);
  });
  api.onXR('xrstart', () => { root.visible = true; if (!built) renderAll(); });
  api.onXR('xrend', () => { root.visible = false; });
  on(kind => {
    if (!built && !root.visible) return;
    if (kind === 'agent') return renderAI();
    if (kind === 'twist-live' || kind === 'twist') return updateTwist();
    if (kind === 'view') { renderBottom(); return; }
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
    ? [['결정', idx.filter(([x]) => x.preset && kindOf(x) === 'bulk')], ['2차원', idx.filter(([x]) => kindOf(x) === 'moire')], ['AI가 띄운 구조', idx.filter(([x]) => !x.preset)]]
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
      if (x.spacegroup && x.spacegroup !== '-') it.add(sgVR(x.spacegroup, 20, fg2));
      list.add(it);
    }
  }
  P.add(list);
}
const shortName = x => { const k = kindOf(x), s = x.extra?.slab;
  const t = k === 'slab' && s ? `${(x.name || '').split('(')[0].trim()}(${s.miller.join('')})${s.adsorbate ? '+' + s.adsorbate : ''}` : k === 'moire' ? '그래핀 이중층' : label(x).f;
  return vrText(t); };

// ---------- 오른쪽: AI 조교 ----------
let ai = {};
function renderAI() {
  const P = panels.right;
  if (!ai.built) {
    clear(P);
    ai.tts = iconBtn(A.tts ? Volume2 : VolumeX, () => agent.toggleTTS(), A.tts);
    P.add(row({ justifyContent: 'space-between' },
      txt('AI 조교', { fontSize: 22, fontWeight: 'semi-bold' }),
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

// ---------- 아래: 지금 구조 (이름·핵심 수치·보기 조작) + XRD·면 / 모아레 ----------
let tw = {};
function renderBottom() {
  const P = panels.bottom; clear(P); tw = {};
  const d = cur(), k = kindOf(d), F = facts(d);
  // 1줄: 이름 · 공간군 · 설명 | 보기 조작
  const title = row({ gap: 14, alignItems: 'flex-end', flexGrow: 1, flexShrink: 1 },
    k === 'moire' ? txt('그래핀 이중층', { fontSize: 32, fontWeight: 'semi-bold' }) : chem(k === 'slab' ? shortName(d) : d.formula, 38, 'semi-bold'),
    d.spacegroup && d.spacegroup !== '-' ? sgVR(d.spacegroup, 26) : null,
    txt(k === 'bulk' ? F.sub : k === 'moire' ? '' : F.sub.split(' · ').slice(1).join(' · '), { fontSize: 20, color: T3, flexShrink: 0, marginBottom: 5, wordBreak: 'keep-all' }));
  const tools = row({ gap: 6 });
  const tg = (label, Icon, key, dis) => tools.add(btn(label, () => { if (key === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(key); }, { on: S[key], size: 'sm', disabled: dis }));
  if (k !== 'moire') {
    tg('셀', Box, 'cell', k === 'slab'); tg('결합', Link, 'bonds');
    if (hasPoly(d)) tg('다면체', null, 'poly');
    if (hasSymmetry(d)) { tg('회전축', Axis3d, 'axes'); tg('거울면', FlipHorizontal2, 'mirrors'); }
    if (hasPlanes(d)) tg('면', Layers, 'plane');
    if (hasXRD(d)) tg('XRD', ChartColumn, 'xrd');
  }
  tools.add(iconBtnTer(S.spin ? Pause : Play, () => toggle('spin')));
  P.add(row({ justifyContent: 'space-between', alignItems: 'center', gap: 16 }, title, tools));
  if (k === 'moire') {
    tw.val = txt('', { fontSize: 40, fontWeight: 'semi-bold', width: 150 });
    tw.slider = new H.Slider({ min: 0, max: 30, step: 0.1, value: S.twist, size: 'lg', flexGrow: 1, onValueChange: v => setTwist(+v) });
    tw.period = txt('', { fontSize: 20, color: T2, width: 230 });
    P.add(row({ gap: 20 }, tw.val, tw.slider, tw.period));
    P.add(row({ gap: 8 }, ...[[1.08, '매직각 1.08°'], [5, '5°'], [21.79, '21.79°']].map(([v, t]) => btn(t, () => setTwist(v), { size: 'sm', on: Math.abs(S.twist - v) < .01 })),
      txt('오른쪽 스틱 좌우로도 돌릴 수 있습니다', { fontSize: 16, color: T3, marginLeft: 12 })));
    updateTwist(); return;
  }
  // 2줄: 핵심 수치 (왼쪽) | Miller 면·XRD (오른쪽)
  const keyRows = F.rows.filter(r => /^(a, b, c|α, β, γ|원자 수|밴드갭|치환|공공|표면|흡착|농도)$/.test(r[0])).slice(0, 5);
  // 같은 값이 반복되면 줄인다 (입방정 a = b = c, 직각)
  for (const r of keyRows) { const v = r[1].replace(/ Å$/, '').split(', ');
    if (r[0] === 'a, b, c' && v.every(x => x === v[0])) r[1] = `a = ${v[0]} Å`;
    if (r[0] === 'α, β, γ' && v.every(x => x === '90.00°')) r[1] = '모두 90°'; }
  const facts1 = col({ gap: 8, width: 330, flexShrink: 0 });
  for (const [a, b] of keyRows) facts1.add(row({ gap: 12, alignItems: 'flex-start' }, txt(a, { width: 96, flexShrink: 0, fontSize: 19, color: T3 }), txt(b, { flexShrink: 1, fontSize: 19 })));
  const warn = F.notes.find(n => /모델|짧은/.test(n));
  if (warn) facts1.add(txt('※ ' + warn, { fontSize: 17, color: '#ffd98a', marginTop: 4 }));
  const right = col({ gap: 8, flexGrow: 1 });
  if (hasPlanes(d) && (S.plane || (hasXRD(d) && S.xrd))) {
    const pv = planeView(d), I = pv.info;
    const stepper = row({ gap: 2, backgroundColor: S2, borderRadius: 12, paddingX: 6, paddingY: 2 }, txt('(', { fontSize: 24, color: T3, fontFamily: 'stix' }),
      ...[0, 1, 2].map(j => col({ gap: 0, alignItems: 'center' },
        iconBtnSm(ChevronUp, () => { const h = [...S.hkl]; h[j] = Math.min(6, h[j] + 1); setPlane(h); }),
        txt(S.hkl[j] < 0 ? '-' + -S.hkl[j] : String(S.hkl[j]), { fontSize: 24, fontFamily: 'stix' }),
        iconBtnSm(ChevronDown, () => { const h = [...S.hkl]; h[j] = Math.max(-6, h[j] - 1); setPlane(h); }))),
      txt(')', { fontSize: 24, color: T3, fontFamily: 'stix' }));
    right.add(row({ gap: 18 }, stepper, col({ gap: 2, flexShrink: 1 },
      txt(I ? `d = ${I.d.toFixed(4)} Å   2θ = ${I.tth ? I.tth.toFixed(2) + '°' : '—'}` : pv.line, { fontSize: 21 }),
      txt(I ? (I.extinct ? '소멸 (|F| ≈ 0)' : `|F| = ${I.F.toFixed(1)} · 회절 허용`) : '', { fontSize: 19, color: I?.extinct ? '#ff8ab4' : '#7fe0a8' }))));
    if (hasXRD(d) && S.xrd) right.add(xrdChart(d, I));
  }
  P.add(row({ gap: 28, alignItems: 'flex-start' }, facts1, right));
}
const iconBtnTer = (Icon, onClick) => { const b = new H.Button({ variant: 'tertiary', size: 'sm', icon: true, onClick }); b.add(new Icon({ width: 18, height: 18 })); return b; };
const iconBtnSm = (Icon, onClick) => { const b = new UI.Container({ width: 44, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', hover: { backgroundColor: 'rgba(255,255,255,0.12)' }, onClick, cursor: 'pointer' }); b.add(new Icon({ width: 20, height: 20, color: T2 })); return b; };

function xrdChart(d, I) {
  const W = 520, H = 200, base = 28, X = t => (t - 10) / 80 * (W - 40) + 20;
  const chart = new UI.Container({ width: W, height: H, positionType: 'relative', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14 });
  for (let t = 10; t <= 90; t += 20) chart.add(new UI.Text({ text: `${t}`, fontSize: 17, color: T3, positionType: 'absolute', positionLeft: X(t) - 14, positionBottom: 4 }));
  chart.add(new UI.Container({ positionType: 'absolute', positionLeft: 20, positionBottom: base, width: W - 40, height: 2, backgroundColor: 'rgba(255,255,255,0.25)' }));
  const top = [...d.extra.xrd.peaks].sort((a, b) => b.intensity - a.intensity).slice(0, 5).map(p => p.two_theta);
  for (const p of d.extra.xrd.peaks) {
    const on = S.plane && I && Math.abs(p.d - I.d) < 2e-3, h = Math.max(6, p.intensity / 100 * (H - base - 46));
    const hit = new UI.Container({ positionType: 'absolute', positionLeft: X(p.two_theta) - 13, positionBottom: base, width: 26, height: H - base - 6,
      flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 4, borderRadius: 8, hover: { backgroundColor: 'rgba(255,255,255,0.08)' },
      onClick: () => setPlane(p.hkl), cursor: 'pointer' });
    if (top.includes(p.two_theta) || on) hit.add(new UI.Text({ text: vrText(hklText(p.hkl, d).replace(/[() ]/g, '')), fontFamily: 'stix', fontSize: 19, fontWeight: on ? 'semi-bold' : 'normal', color: on ? '#ff8ab4' : T2, wordBreak: 'keep-all' }));
    hit.add(new UI.Container({ width: on ? 9 : 6, height: h, borderRadius: 3, backgroundColor: on ? ACC : 'rgba(255,255,255,0.85)' }));
    chart.add(hit);
  }
  if (S.plane && I?.extinct && I.tth) chart.add(new UI.Container({ positionType: 'absolute', positionLeft: X(I.tth) - 1, positionBottom: base, width: 3, height: H - base - 10, backgroundColor: 'rgba(229,36,109,0.6)' }));
  return col({ gap: 4 }, chart, txt('피크를 누르면 그 면이 결정에 표시됩니다', { fontSize: 17, color: T3 }));
}
function updateTwist() {
  if (!tw.val) return;
  const L = moirePeriod(cur().extra?.moire?.a || 2.46, S.twist);
  tw.val.setProperties({ text: S.twist.toFixed(2) + '°' });
  tw.period.setProperties({ text: isFinite(L) ? `주기 L = ${L.toFixed(1)} Å` : '주기 없음 (θ = 0)' });
  if (tw.slider && Math.abs(+tw.slider.currentSignal?.peek?.() - S.twist) > 0.05) tw.slider.setProperties({ value: S.twist });
}
export const vrDebug = () => ({ root, panels, pointers });
