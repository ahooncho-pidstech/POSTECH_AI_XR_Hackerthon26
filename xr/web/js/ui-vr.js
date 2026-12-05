// VR 패널: Meta Horizon 디자인 시스템(pmndrs uikit-horizon) + 한글 Pretendard MSDF 글꼴.
// 왼쪽 = 구조·보기·정보, 오른쪽 = AI 조교, 아래(책상처럼 기울임) = XRD·Miller 면 / 모아레 꼬임각.
// 컨트롤러 광선은 @pmndrs/pointer-events (트리거 = 누르기, 패널 안에서 끌면 스크롤).
import * as THREE from 'three';
import { UI, H, createRayPointer, Mic, Square, Volume2, VolumeX, RotateCcw, Sparkles, GraduationCap, FlaskConical, ChartColumn,
  ChevronUp, ChevronDown, ChevronRight, Box, Link, Grid3x3, Axis3d, FlipHorizontal2, Layers, Play, Pause, LoaderCircle, TriangleAlert, Blend, RefreshCw } from '../vendor/uikit.js';
import { S, A, DATA, cur, on, select, setMode, toggle, setPlane, setTwist, kindOf, KIND, hasXRD, hasPlanes, hasSymmetry, facts, planeView, displayName, label, sgText } from './state.js';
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
  const fontFamilies = { pretendard: { normal: 'fonts/pretendard-regular.json', 'semi-bold': 'fonts/pretendard-semibold.json' } };
  const base = { pixelSize: PX, fontFamilies, fontFamily: 'pretendard', color: 'rgba(255,255,255,0.93)', flexDirection: 'column' };
  // 패널 배경은 Horizon OS 다크 패널 그대로 (회색 그라데이션). 결정(가운데 1.35 m 높이)을 가리지 않게 양옆·아래에 둔다.
  panels.left = place(new H.Panel({ ...base, width: 580, padding: 28, gap: 18 }), [-0.7, 1.42, -0.5], 0, 0.66);
  panels.right = place(new H.Panel({ ...base, width: 580, padding: 28, gap: 16 }), [0.7, 1.42, -0.5], 0, -0.66);
  panels.bottom = place(new H.Panel({ ...base, width: 860, padding: 24, gap: 12 }), [0, 0.9, -0.45], -0.7, 0);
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
    if (kind === 'view') { renderLeft(); renderBottom(); return; }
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

// ---------- 왼쪽: 모드·구조·보기·정보 ----------
function renderLeft() {
  const P = panels.left; clear(P);
  const d = cur(), k = kindOf(d), F = facts(d);
  P.add(row({ justifyContent: 'space-between' },
    txt('Crystal XR', { fontSize: 26, fontWeight: 'semi-bold' }),
    row({ gap: 6, backgroundColor: S2, borderRadius: 999, padding: 4 },
      btn('수업', () => setMode('class'), { on: S.mode === 'class', size: 'sm', Icon: GraduationCap }),
      btn('연구', () => setMode('research'), { on: S.mode === 'research', size: 'sm', Icon: FlaskConical }))));
  P.add(col({ gap: 2 },
    txt([sgText(d.spacegroup), F.src].filter(Boolean).join(' · ') || ' ', { fontSize: 17, color: T2 }),
    txt(vrText(F.title), { fontSize: 32, fontWeight: 'semi-bold', lineHeight: 1.25 }),
    txt(vrText(F.sub), { fontSize: 17, color: T3 })));
  // 구조 고르기: 모드에 맞는 것부터
  const list = DATA.map((x, i) => [x, i]).filter(([x]) => S.mode === 'class' ? (x.preset ? kindOf(x) === 'bulk' || kindOf(x) === 'moire' : true) : (!x.preset || kindOf(x) !== 'bulk' || ['Si', 'TiO2', 'Cu', 'SrTiO3'].includes(x.key)));
  P.add(sec(S.mode === 'class' ? '결정 고르기' : '구조 고르기'));
  const grid = row({ flexWrap: 'wrap', gap: 8 });
  for (const [x, i] of list.slice(-20)) grid.add(btn(shortName(x), () => select(i), { on: S.i === i, size: 'sm', width: 125 }));
  P.add(grid);
  if (k !== 'moire') {
    P.add(sec('보기'));
    const v = row({ flexWrap: 'wrap', gap: 8 });
    v.add(btn('단위격자', () => toggle('cell'), { on: S.cell, size: 'sm', Icon: Box, disabled: k === 'slab' }));
    v.add(btn('결합', () => toggle('bonds'), { on: S.bonds, size: 'sm', Icon: Link }));
    if (k === 'bulk' || k === 'upload') v.add(btn('2×2×2', () => toggle('sup'), { on: S.sup, size: 'sm', Icon: Grid3x3 }));
    if (hasSymmetry(d)) { v.add(btn('회전축', () => toggle('axes'), { on: S.axes, size: 'sm', Icon: Axis3d })); v.add(btn('거울면', () => toggle('mirrors'), { on: S.mirrors, size: 'sm', Icon: FlipHorizontal2 })); }
    if (hasPlanes(d)) v.add(btn('Miller 면', () => { if (!S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle('plane'); }, { on: S.plane, size: 'sm', Icon: Layers }));
    if (hasXRD(d)) v.add(btn('XRD', () => toggle('xrd'), { on: S.xrd, size: 'sm', Icon: ChartColumn }));
    v.add(btn(S.spin ? '회전 멈춤' : '자동 회전', () => toggle('spin'), { size: 'sm', Icon: S.spin ? Pause : Play }));
    P.add(v);
  }
  // 정보 표: 라벨 열 너비 고정 (예전 VR 패널의 줄 어긋남 해결)
  const tbl = col({ gap: 6, backgroundColor: S2, borderRadius: 16, padding: 16 });
  for (const [a, b] of F.rows.slice(0, 8)) tbl.add(row({ alignItems: 'flex-start', gap: 12 }, txt(a, { width: 128, flexShrink: 0, fontSize: 18, color: T3 }), txt(b, { flexGrow: 1, flexShrink: 1, fontSize: 18 })));
  P.add(tbl);
  if (F.legend.length) P.add(row({ gap: 16, flexWrap: 'wrap' }, ...F.legend.map(([c, t]) => row({ gap: 8 }, new UI.Container({ width: 16, height: 16, borderRadius: 8, backgroundColor: c }), txt(t, { fontSize: 17, color: T2 })))));
  const warn = F.notes.find(n => /모델|가까운/.test(n));
  if (warn) P.add(row({ gap: 10, alignItems: 'flex-start', backgroundColor: 'rgba(255,176,32,0.12)', borderRadius: 12, padding: 12 }, new TriangleAlert({ width: 20, height: 20, color: '#ffb020' }), txt(warn, { fontSize: 17, color: '#ffd98a', flexShrink: 1 })));
}
const shortName = x => { const k = kindOf(x), s = x.extra?.slab;
  const t = k === 'slab' && s ? `${(x.name || '').split('(')[0].trim()}(${s.miller.join('')})${s.adsorbate ? '+' + s.adsorbate : ''}` : k === 'moire' ? '그래핀 이중층' : label(x).f;
  return vrText(t).slice(0, 12); };

// ---------- 오른쪽: AI 조교 ----------
let ai = {};
function renderAI() {
  const P = panels.right;
  if (!ai.built) {
    clear(P);
    ai.tts = iconBtn(A.tts ? Volume2 : VolumeX, () => agent.toggleTTS(), A.tts);
    P.add(row({ justifyContent: 'space-between' },
      row({ gap: 10 }, new Sparkles({ width: 26, height: 26, color: ACC }), txt('AI 조교', { fontSize: 26, fontWeight: 'semi-bold' })),
      row({ gap: 4 }, ai.ttsWrap = row({ gap: 0 }, ai.tts), iconBtn(RotateCcw, () => agent.resetChat()))));
    // 말하기: 강조색은 이 버튼에만
    ai.mic = new UI.Container({ height: 92, borderRadius: 24, backgroundColor: ACC, hover: { backgroundColor: ACC_H }, active: { backgroundColor: '#c81d5e' },
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, onClick: () => agent.micToggle(), cursor: 'pointer' });
    ai.micIcon = row({ gap: 0 });
    ai.micLabel = col({ gap: 0, alignItems: 'flex-start' });
    ai.mic.add(ai.micIcon, ai.micLabel);
    P.add(ai.mic);
    ai.status = col({ gap: 4 });
    P.add(ai.status);
    ai.scroll = new UI.Container({ height: 320, overflow: 'scroll', flexDirection: 'column', gap: 14, padding: 18, backgroundColor: S2, borderRadius: 18, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 });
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
  ai.micLabel.add(txt(A.rec ? '듣고 있어요 — 누르면 보내기' : busy ? A.busy : '말로 묻기', { fontSize: 24, fontWeight: 'semi-bold', color: fg }));
  ai.micLabel.add(txt(A.rec ? 'A·X 버튼으로 말했다면 떼면 됩니다' : busy ? '잠시만 기다려 주세요' : 'A 또는 X 버튼을 누른 채 말해도 돼요', { fontSize: 16, color: A.rec ? ACC : 'rgba(255,255,255,0.75)' }));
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
    ai.fups.add(sec(A.followups.length ? '이어서 물어보기' : '이렇게 물어보세요'));
    for (const f of items) {
      const b = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingX: 18, paddingY: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)',
        hover: { backgroundColor: 'rgba(255,255,255,0.16)' }, onClick: () => agent.ask(f), cursor: 'pointer' });
      b.add(txt(f, { fontSize: 19, flexGrow: 1, flexShrink: 1 }), new ChevronRight({ width: 20, height: 20, color: T2 }));
      ai.fups.add(b);
    }
  }
}
const bubble = q => row({ justifyContent: 'flex-end' }, new UI.Container({ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingX: 14, paddingY: 8, maxWidth: 440 }).add(txt(q, { fontSize: 18, color: T2 })) );

// ---------- 아래: XRD·면 / 모아레 ----------
let tw = {};
function renderBottom() {
  const P = panels.bottom; clear(P); tw = {};
  const d = cur(), k = kindOf(d);
  P.parent.visible = true;
  if (k === 'moire') {
    P.add(row({ justifyContent: 'space-between' }, row({ gap: 10 }, new Blend({ width: 24, height: 24, color: T2 }), txt('꼬임각 θ', { fontSize: 24, fontWeight: 'semi-bold' })),
      txt('오른쪽 스틱 좌우로도 돌릴 수 있어요', { fontSize: 17, color: T3 })));
    tw.val = txt('', { fontSize: 44, fontWeight: 'semi-bold', width: 170 });
    tw.slider = new H.Slider({ min: 0, max: 30, step: 0.1, value: S.twist, size: 'lg', flexGrow: 1, onValueChange: v => setTwist(+v) });
    tw.period = txt('', { fontSize: 20, color: T2, width: 260 });
    P.add(row({ gap: 20 }, tw.val, tw.slider, tw.period));
    P.add(row({ gap: 8, flexWrap: 'wrap' }, ...[[0, '0°'], [1.08, '1.08° 매직각'], [2, '2°'], [5, '5°'], [10, '10°'], [21.8, '21.8°']].map(([v, t]) => btn(t, () => setTwist(v), { size: 'sm', on: Math.abs(S.twist - v) < .01 }))));
    updateTwist(); return;
  }
  if (!hasPlanes(d)) { P.parent.visible = false; return; }
  const pv = planeView(d);
  const stepper = row({ gap: 4, backgroundColor: S2, borderRadius: 14, padding: 4 }, txt('(', { fontSize: 28, color: T3 }),
    ...[0, 1, 2].map(j => col({ gap: 0, alignItems: 'center' },
      iconBtnSm(ChevronUp, () => { const h = [...S.hkl]; h[j] = Math.min(6, h[j] + 1); setPlane(h); }),
      txt(S.hkl[j] < 0 ? '-' + -S.hkl[j] : String(S.hkl[j]), { fontSize: 26, fontWeight: 'semi-bold' }),
      iconBtnSm(ChevronDown, () => { const h = [...S.hkl]; h[j] = Math.max(-6, h[j] - 1); setPlane(h); }))),
    txt(')', { fontSize: 28, color: T3 }));
  const I = pv.info;
  P.add(row({ gap: 18 },
    row({ gap: 10 }, new (hasXRD(d) ? ChartColumn : Layers)({ width: 24, height: 24, color: T2 }), txt(hasXRD(d) && S.xrd ? 'XRD · Cu Kα' : 'Miller 면', { fontSize: 24, fontWeight: 'semi-bold' })),
    stepper,
    col({ gap: 2, flexGrow: 1 },
      txt(I ? `${vrText(pv.hkl)}  d = ${I.d.toFixed(3)} Å · 2θ = ${I.tth ? I.tth.toFixed(2) + '°' : '관측 불가'}` : pv.line, { fontSize: 20 }),
      txt(I ? (I.extinct ? '|F| ≈ 0 → 소멸 (회절 안 됨)' : `|F| = ${I.F.toFixed(1)} → 회절 허용`) : '', { fontSize: 19, color: I?.extinct ? '#ff8ab4' : '#7fe0a8', fontWeight: 'semi-bold' })),
    btn(S.plane ? '면 숨기기' : '면 보이기', () => toggle('plane'), { size: 'sm', on: S.plane, Icon: Layers })));
  if (hasXRD(d) && S.xrd) P.add(xrdChart(d, I));
}
const iconBtnSm = (Icon, onClick) => { const b = new UI.Container({ width: 44, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', hover: { backgroundColor: 'rgba(255,255,255,0.12)' }, onClick, cursor: 'pointer' }); b.add(new Icon({ width: 20, height: 20, color: T2 })); return b; };

function xrdChart(d, I) {
  const W = 812, H = 210, base = 28, X = t => (t - 10) / 80 * (W - 40) + 20;
  const chart = new UI.Container({ width: W, height: H, positionType: 'relative', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14 });
  for (let t = 10; t <= 90; t += 20) chart.add(new UI.Text({ text: `${t}°`, fontSize: 16, color: T3, positionType: 'absolute', positionLeft: X(t) - 14, positionBottom: 4 }));
  chart.add(new UI.Container({ positionType: 'absolute', positionLeft: 20, positionBottom: base, width: W - 40, height: 2, backgroundColor: 'rgba(255,255,255,0.25)' }));
  const top = [...d.extra.xrd.peaks].sort((a, b) => b.intensity - a.intensity).slice(0, 6).map(p => p.two_theta);
  for (const p of d.extra.xrd.peaks) {
    const on = S.plane && I && Math.abs(p.d - I.d) < 2e-3, h = Math.max(6, p.intensity / 100 * (H - base - 46));
    const hit = new UI.Container({ positionType: 'absolute', positionLeft: X(p.two_theta) - 16, positionBottom: base, width: 32, height: H - base - 6,
      flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 4, borderRadius: 8, hover: { backgroundColor: 'rgba(255,255,255,0.08)' },
      onClick: () => setPlane(p.hkl), cursor: 'pointer' });
    if (top.includes(p.two_theta) || on) hit.add(new UI.Text({ text: vrText(hklText(p.hkl, d).replace(/[() ]/g, '')), fontSize: 17, fontWeight: on ? 'semi-bold' : 'normal', color: on ? '#ff8ab4' : T2, wordBreak: 'keep-all' }));
    hit.add(new UI.Container({ width: on ? 9 : 6, height: h, borderRadius: 3, backgroundColor: on ? ACC : 'rgba(255,255,255,0.85)' }));
    chart.add(hit);
  }
  if (S.plane && I?.extinct && I.tth) chart.add(new UI.Container({ positionType: 'absolute', positionLeft: X(I.tth) - 1, positionBottom: base, width: 3, height: H - base - 10, backgroundColor: 'rgba(229,36,109,0.6)' }));
  const wrap = col({ gap: 6 }, chart, txt('피크를 트리거로 누르면 그 면이 결정에 표시됩니다', { fontSize: 16, color: T3 }));
  return wrap;
}
function updateTwist() {
  if (!tw.val) return;
  const L = moirePeriod(cur().extra?.moire?.a || 2.46, S.twist);
  tw.val.setProperties({ text: S.twist.toFixed(2) + '°' });
  tw.period.setProperties({ text: isFinite(L) ? `주기 L = ${L.toFixed(1)} Å` : '주기 없음 (θ = 0)' });
  if (tw.slider && Math.abs(+tw.slider.currentSignal?.peek?.() - S.twist) > 0.05) tw.slider.setProperties({ value: S.twist });
}
export const vrDebug = () => ({ root, panels, pointers });
