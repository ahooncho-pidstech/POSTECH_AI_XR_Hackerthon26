// Quest 앱 패널 (Meta Immersive Web SDK 위). Meta Horizon 디자인 시스템 부품(@pmndrs/uikit-horizon)과 Meta 배치 규칙을 따른다.
// 기능은 웹 VR 화면(xr/web/js/ui-vr.js)과 같다: 도구 막대, 구조 수치, 면, 측정(XRD·TEM·EELS·SEM), 계산(셀 분석·배치·위치 풀기·포논),
// 원자 편집, 오비탈, 꼬임각, 공정, 물질 고르기, AI(말하기·흘려 쓰기·스크롤·이어 묻기·소리), 패널 옮기기, 컨트롤러 안내.
// 다른 점은 생김새와 자리:
//  - 크기 단위: 1 = 1 mm. 패널을 약 0.8 m에 두므로 1 = 약 1.25 dp (Meta: 1 dp = 1 m 거리에서 1 mm).
//    Horizon 부품은 기본 크기 그대로 (버튼 높이 44 → 약 55 dp, 최소 48 dp 충족). 본문 16 (약 20 dp), 제목 24 (약 30 dp), 작은 글 13 (약 16 dp).
//  - 색: Horizon 어두운 테마. 고른 버튼 = 흰 알약(primary), 나머지 = secondary. 순백 대신 90% 흰색.
//  - 자리: 결정은 0.9 m 앞 눈보다 조금 아래, 양옆 창은 0.87 m에서 눈을 향해 ±32°, 도구 막대는 결정 아래 눈을 향해 기울임 (약 30° 아래).
//    창마다 아래 가운데 손잡이(Meta 창 규칙)로 잡아 옮긴다. 옮긴 자리는 기기에 기억하고 제자리 버튼으로 되돌린다.
//  - 왼쪽 창은 탭(구조 | 면 | 측정 | 계산 | 오비탈)으로 무엇을 볼지 고른다. 원자를 고르거나 모아레·공정이면 그 내용이 먼저 나온다.
//  - 오른쪽 AI 창에 소리 켜기를 둔다. 도구 막대는 보기 켜고 끄기만 (숨긴 메뉴 없음).
import * as THREE from 'three';
import { UI, H, createRayPointer, Mic, Square, Volume2, VolumeX, RotateCcw, ChartColumn, ChevronUp, ChevronDown, ChevronRight, ChevronLeft, Box, Link, Axis3d, Layers, Rotate3d,
  Play, Pause, LoaderCircle, TriangleAlert, Hexagon, Orbit, Diamond, X, Check, ArrowLeftRight, Ellipsis, Trash2, Move3d, FlaskConical, Minus, Plus, Waves, Eye } from './uikit-bridge.js';
import { S, A, DATA, ANAL, PHON, CFGS, cur, on, select, toggle, setPlane, setTwist, kindOf, hasXRD, xrdBefore, hasPlanes, hasSymmetry, hasPoly, facts, planeView, label } from '../../web/js/state.js';
import { EXAMPLES } from '../../web/js/content.js';
import { hklText, moirePeriod, isHex, ghostReflections } from '../../web/js/science.js';
import * as agent from '../../web/js/agent.js';
import * as calc from '../../web/js/calc.js';
import { suggest } from '../../web/js/elements.js';
import { MEAS, emit } from '../../web/js/state.js';
import { hasOrb, ORB_NOTE, moLabel, moLevels } from '../../web/js/orbitals.js';
import { MEAS_KINDS, canvasChart, measCaption } from '../../web/js/measure.js';
const isMP = d => /^mp-[0-9a-z]+$/.test(d?.mp || '');
const hasMeas = d => hasXRD(d) || (isMP(d) && ['bulk', 'upload'].includes(kindOf(d)));
const emitView = () => emit('view');

const ACC = '#e5246d', ACC_H = '#f0407f', T2 = 'rgba(255,255,255,0.64)', T3 = 'rgba(255,255,255,0.55)', S2 = 'rgba(255,255,255,0.06)';
const OK = '#7fe0a8', BAD = '#ff8ab4', DARK = 'rgba(5,5,5,0.85)';   // DARK = Horizon primary 버튼 글자색
const PX = 0.001;                      // uikit 1단위 = 1 mm (약 0.8 m 거리에서 약 1.25 dp)
// 글자 크기 (단위 = mm). Meta 글자 표(dp)를 약 0.8 m 거리로 옮긴 값
const FS = { title: 24, h: 16, body: 16, small: 13, big: 30 };
const vrText = s => String(s ?? '').replace(/−/g, '-').replace(/[\u{1F300}-\u{1FAFF}]/gu, '');

const spinners = new Set(), renderMs = {};
const spinner = (o = {}) => { const i = new LoaderCircle(o); spinners.add(i); return i; };
let scene3d, root, pointers = [], panels = {}, groups = {}, built = false, base;
let tab = 'struct', picking = false, pickTab = null, hintOn = false, hintT = 0;
let vrCalc = false;   // 왼쪽 창이 계산 탭인지 (펼친 카드는 S.calc, 웹과 같다)
let seen = { xrd: false, plane: false, orb: 'off' };   // AI가 새로 켠 것을 알아채 그 탭으로 넘어가려고

export function initVR(api) {
  scene3d = api;
  UI.setPreferredColorScheme('dark');
  api.renderer.setTransparentSort(UI.reversePainterSortStable);
  root = new THREE.Group(); root.name = 'vr-ui'; root.visible = false; api.scene.add(root);
  // 한글·UI = Pretendard, 화학식·공간군 = STIX Two (웹과 같은 짝)
  const F = (api.fontBase || '') + 'fonts/';     // Quest 앱(/quest/)은 '../'
  const fontFamilies = { pretendard: { normal: F + 'pretendard-regular.json', 'semi-bold': F + 'pretendard-semibold.json' },
    stix: { normal: F + 'stix-regular.json', 'semi-bold': F + 'stix-semibold.json' }, stixi: { normal: F + 'stix-italic.json' } };
  base = { pixelSize: PX, fontFamilies, fontFamily: 'pretendard', color: 'rgba(255,255,255,0.93)', flexDirection: 'column' };
  // 자리 (바닥 기준, 눈 높이 약 1.6 m, 앞 = -z). 모든 창은 눈을 향한다 (좌우는 ry, 위아래는 rx)
  // 양옆: 0.87 m, ±32°, 눈보다 16 cm 아래 (Meta: 혼합현실 창은 약 1 m 이내, 시선보다 조금 아래)
  panels.left = place('left', new H.Panel({ ...base, width: 460, maxHeight: 540, padding: 20, gap: 14 }), [-0.46, 1.74, -0.74], -0.18, 0.556, 12, 'top', false);
  panels.right = place('right', new H.Panel({ ...base, width: 420, height: 560, padding: 20, gap: 12 }), [0.46, 1.46, -0.74], -0.18, -0.556, 12);
  // 도구 막대: 결정 바로 아래, 위 가장자리 기준. 약 0.83 m, 눈에서 약 35° 아래를 향해 기울임
  panels.strip = place('strip', new H.Panel({ ...base, width: 780, padding: 16, gap: 12 }), [0, 1.19, -0.68], -0.6, 0, 10, 'top');
  // 물질 고르기: 누를 때만 결정 자리보다 조금 앞에 (결정은 그동안 감춘다). 양옆 창보다 앞이라 겹쳐도 이 창이 보인다
  panels.picker = place('picker', new H.Panel({ ...base, width: 640, padding: 24, gap: 14 }), [0, 1.565, -0.66], -0.1, 0, 12);
  // 처음 들어왔을 때 컨트롤러 사용법 (잡거나 스틱을 쓰면, 또는 30초 뒤 사라짐). 오른손 가까이, 도구 막대 오른쪽 아래
  panels.hint = place('hint', new H.Panel({ ...base, width: 220, padding: 16, gap: 8, anchorY: 'top' }), [0.5, 1.02, -0.5], -0.8, -0.75);
  for (const c of api.ctrls) {
    // clickThresholdMs: 기본 300 ms면 트리거를 조금만 천천히 눌러도 '누르기'로 안 쳐진다 → 넉넉히
    const p = createRayPointer(() => api.camera, { current: c }, {}, { minDistance: 0, clickThresholdMs: 1200 });
    pointers.push({ p, c });
    c.addEventListener('selectstart', () => { if (!c.userData.atomFirst) p.down({ button: 0, timeStamp: performance.now() }); });
    c.addEventListener('selectend', () => { p.up({ button: 0, timeStamp: performance.now() }); if (drag?.c === c) endDrag(); });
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
      // 광선 길이: 닿은 패널·원자까지, 아무것도 없으면 2 m
      if (c.userData.line) { const L = at ? at.hit.distance : hit?.object ? hit.distance : 2; c.userData.line.scale.z = L > 0.02 && L < 4 ? L : 2; }   // 포인터는 아무 데도 안 닿으면 아주 먼 거리를 준다
      const sc = c.userData.uiHit ? scrollerOf(hit.object) : null;
      c.userData.uiScroll = !!sc;
      const ay = c.userData.gp?.axes?.[3] || 0;
      if (sc && Math.abs(ay) > .15) scrollBy(sc, ay * dt * 600);
      if (at && !atom) atom = at;
      // 광선은 닿은 곳(원자 또는 패널)까지만 그린다
      c.userData.line && (c.userData.line.scale.z = at ? Math.max(.05, at.hit.distance) : hit?.object ? Math.max(.05, hit.distance) : 2);
    }
    hover(atom, dt);
    if (hintOn && (ts - hintT > 30000 || api.ctrls.some(c => c.userData.grab || (c.userData.gp?.axes || []).some(v => Math.abs(v) > .5)))) showHint(false);
    dragFrame();
    // 기다림 표시(LoaderCircle)를 돌린다. 창에서 빠진 것은 목록에서 지운다
    for (const sp of spinners) { if (!sp.parent) { spinners.delete(sp); continue; } sp.rotation.z -= dt * 5; }
    for (const k in frames) if (groups[k].parent) frames[k].update(dt * 1000);
  });
  api.onXR('xrstart', () => {
    root.visible = true;
    // VR은 아무것도 켜지 않은 화면에서 시작 (왼쪽 = 구조 수치). 웹의 측정 서랍 상태는 따르지 않는다
    if (!S.msel) { S.xrd = false; S.mtab = 'xrd'; }
    tab = 'struct'; picking = false; vrCalc = false; seen = { xrd: S.xrd, plane: S.plane, orb: S.orb }; showHint(true); renderAll();
  });
  api.onXR('xrend', () => { root.visible = false; hover(null, 0); if (picking) openPicker(false); });
  // 다시 그리기는 모아서 한 번에: 한 동작에서 알림이 여러 번 와도(답 적용 = agent + struct + view …) 창마다 한 번만 새로 만든다.
  // AI 알림(글자가 올 때마다 80 ms마다 온다)은 AI 창만 고치고, 왼쪽 창과 도구 막대는 그쪽이 쓰는 상태가 바뀔 때만 (예전엔 매번
  // 왼쪽 창 전체를 새로 만들어서 답을 쓰는 동안 버벅이고, 답을 적용할 때 화면이 멈췄다)
  let dirty = null, agentKey = '';
  const flush = () => { const d = dirty; dirty = null; if (!d || (!built && !root.visible)) return;
    const t = (k, f) => { const t0 = performance.now(); f(); renderMs[k] = Math.round(performance.now() - t0); };   // 시험용 (vrDebug().renderMs)
    // AI 창은 구조와 상관없다: 구조가 바뀌어도(struct, data) 다시 만들지 않는다
    if (d.all) { t('left', renderLeft); t('strip', renderStrip); if (picking) t('picker', renderPicker); if (d.ai) t('ai', renderAI); built = true; return; }
    if (d.ai) t('ai', renderAI); if (d.left) t('left', renderLeft); if (d.strip) t('strip', renderStrip); };
  const mark = (...ks) => { if (!dirty) { dirty = {}; queueMicrotask(flush); } for (const k of ks) dirty[k] = true; };
  on(kind => {
    if (!built && !root.visible) return;
    if (kind === 'agent') {
      mark('ai');
      const k = JSON.stringify([A.editing, A.relaxing, A.online, A.relax, !!A.busy, A.rec, A.err, A.thread.length]);
      if (k !== agentKey) { agentKey = k; mark('left', 'strip'); }
      return;
    }
    if (kind === 'twist-live' || kind === 'twist') return updateTwist();
    if (kind === 'view' || kind === 'pick' || kind === 'measure' || kind === 'proc' || kind === 'relax'
      || kind === 'calc' || kind === 'anal' || kind === 'sel' || kind === 'cfg' || kind === 'phonon') return mark('left', 'strip');
    mark('all');
  });
  if (root.visible) renderAll();
}
// 패널 하나 = 무리(group) + uikit 뿌리(frame). gap을 주면 창 아래 가운데에 잡는 막대(Meta 창 규칙의 Control Bar)를 단다.
// 돌려주는 것은 창 안의 내용 칸이다 (render 함수들이 비우고 다시 채우는 곳). 옮긴 자리는 기기에 기억한다.
const HOME_POS = {}, frames = {}, POS_KEY = 'cx.questpos';
const savedPos = (() => { try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch { return {}; } })();
// fill: 내용이 창 높이에 맞춰 줄어든다 (AI 창처럼 높이가 정해진 창). 아니면 내용은 제 키대로 두고 창이 스크롤한다
function place(key, panel, pos, rx, ry, gap, anchorY, fill = true) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(rx, ry, 0, 'YXZ'); root.add(g); groups[key] = g;
  HOME_POS[key] = [pos, rx, ry];
  const sp = savedPos[key]; if (sp) { g.position.set(sp[0], sp[1], sp[2]); g.rotation.set(rx, sp[3], 0, 'YXZ'); }
  if (gap == null) { g.add(panel); frames[key] = panel; return panel; }
  const frame = new UI.Container({ ...base, alignItems: 'center', gap: 10, ...(anchorY ? { anchorY } : {}) });
  const content = new UI.Container({ flexDirection: 'column', gap, alignSelf: 'stretch', flexGrow: 1, flexShrink: 1, minHeight: 0 });
  panel.add(content);
  // 스크롤 창: 바깥 칸(창 높이까지만, 스크롤)이 안쪽 칸(제 키대로, 줄지 않음)을 담는다. 안쪽을 돌려준다
  let inner = content;
  if (!fill) {
    // 머리칸: 스크롤해도 늘 보이는 줄 (왼쪽 패널의 탭). 비어 있으면 숨긴다
    const head = new UI.Container({ flexDirection: 'column', alignSelf: 'stretch', flexShrink: 0, display: 'none', marginRight: 14 });
    panel.remove(content); panel.add(head, content);
    content.setProperties({ overflow: 'scroll', scrollbarWidth: 8, scrollbarColor: 'rgba(255,255,255,0.35)', scrollbarBorderRadius: 4, gap: 0 });
    inner = new UI.Container({ flexDirection: 'column', gap, flexShrink: 0, marginRight: 14 });
    content.add(inner); scrollers.add(content); inner.scrollBox = content; inner.head = head;
  }
  // 막대는 가늘게 보이지만 누를 곳은 48 높이 (Meta 최소 누를 곳)
  const bar = new UI.Container({ width: 140, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.35)', pointerEvents: 'none' });
  const hit = new UI.Container({ width: 200, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: -10, cursor: 'grab',
    onPointerDown: e => startDrag(key, hit, e), onPointerEnter: () => bar.setProperties({ backgroundColor: 'rgba(255,255,255,0.8)', width: 180 }),
    onPointerLeave: () => bar.setProperties({ backgroundColor: 'rgba(255,255,255,0.35)', width: 140 }) }).add(bar);
  frame.add(panel, hit); g.add(frame); frames[key] = frame;
  return inner;
}
// ---------- 패널 끌어 옮기기: 손잡이를 트리거로 잡고 움직이면 따라오고, 늘 머리 쪽을 본다 ----------
let drag = null;
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _h = new THREE.Vector3(), _q = new THREE.Quaternion();
function startDrag(key, bar, e) {
  const hit = pointers.find(({ p }) => { for (let o = p.getIntersection()?.object; o; o = o.parent) if (o === bar) return true; return false; });
  if (!hit) return;
  const c = hit.c, g = groups[key];
  c.getWorldPosition(_o);
  const point = e.point ? e.point.clone() : g.getWorldPosition(new THREE.Vector3());
  drag = { key, c, dist: _o.distanceTo(point), off: g.getWorldPosition(new THREE.Vector3()).sub(point) };
  scene3d.haptic?.(.3, 20);
}
function dragFrame() {
  if (!drag) return;
  const { c, key, dist, off } = drag, g = groups[key];
  c.getWorldPosition(_o); c.getWorldQuaternion(_q); _d.set(0, 0, -1).applyQuaternion(_q);
  const w = _o.clone().addScaledVector(_d, dist).add(off);
  g.position.copy(root.worldToLocal(w));
  scene3d.camera.getWorldPosition(_h); root.worldToLocal(_h);
  g.rotation.set(HOME_POS[key][1], Math.atan2(_h.x - g.position.x, _h.z - g.position.z), 0, 'YXZ');
}
function endDrag() {
  const g = groups[drag.key]; savedPos[drag.key] = [g.position.x, g.position.y, g.position.z, g.rotation.y];
  try { localStorage.setItem(POS_KEY, JSON.stringify(savedPos)); } catch { }
  drag = null;
}
// 제자리 버튼: 결정과 함께 패널도 처음 자리로
function resetPanels() {
  for (const k in HOME_POS) { const [p, rx, ry] = HOME_POS[k]; groups[k].position.set(...p); groups[k].rotation.set(rx, ry, 0, 'YXZ'); delete savedPos[k]; }
  try { localStorage.removeItem(POS_KEY); } catch { }
}
// 숨긴 패널은 무리에서 떼어 낸다 (보이지 않는 패널이 광선을 받지 않게)
const show = (key, v) => { const g = groups[key]; if (v && !g.parent) root.add(g); if (!v && g.parent) root.remove(g); };
function renderAll() { built = true; renderLeft(); renderAI(); renderStrip(); renderPicker(); }
function showHint(v) { hintOn = v; hintT = performance.now(); show('hint', v); if (v) renderHint(); }

// ---------- 작은 부품 ----------
// 스크롤 칸: 광선이 닿은 채 스틱을 위아래로 밀면 이 칸이 움직인다 (결정 확대 대신)
const scrollers = new Set();
const scroller = (o = {}) => { const c = new UI.Container({ overflow: 'scroll', flexShrink: 0, flexDirection: 'column', scrollbarWidth: 8, scrollbarColor: 'rgba(255,255,255,0.35)', scrollbarBorderRadius: 4, ...o }); scrollers.add(c); return c; };
function scrollerOf(o) { for (; o; o = o.parent) if (scrollers.has(o)) return o; return null; }
function scrollBy(c, dy) {
  if (dy < 0 && c === ai.liveSc) ai.follow = false;     // 쓰는 중에 위로 올리면 따라 내려가지 않는다
  const max = c.maxScrollPosition?.peek?.()?.[1] || 0, cur_ = c.scrollPosition.peek() || [0, 0];
  c.scrollPosition.value = [cur_[0], Math.max(0, Math.min(max, (cur_[1] || 0) + dy))];
}
const clear = c => { for (const ch of [...c.children]) if (ch instanceof UI.Component) { c.remove(ch); ch.traverse?.(o => scrollers.delete(o)); ch.dispose(); } };
// ---------- 글자: 기준선 맞추기 ----------
// uikit은 줄 상자 안에 글꼴 파일의 기준선을 그대로 쓴다. 그래서 같은 상자에서 Pretendard는 글자 크기의 0.11배,
// STIX는 0.36배 위로 떠 보이고, 두 글꼴을 한 줄에 놓으면 STIX가 더 뜬다 (글꼴 json의 common.base와 lineHeight로 잰 값).
// T()는 모든 글자를 같은 규칙으로 놓는다: 기준선 = 줄 상자 가운데 + 0.37 × 글자 크기 (대문자와 한글이 상자 가운데에 온다).
// 아래 여백을 같은 만큼 빼서 자리 크기는 그대로다.
const BASE_K = { pretendard: 0.7588, stix: 0.512, stixi: 0.512 };   // (base - lineHeight + size) / size
const BASE_AT = 0.37, CAP = { pretendard: 0.722, stix: 0.666, stixi: 0.666 };
const shiftOf = (fam, fs) => (BASE_AT - ((BASE_K[fam] ?? BASE_K.pretendard) - 0.5)) * fs;
function T(o = {}, extra = 0) {
  const fs = o.fontSize ?? FS.body, fam = o.fontFamily ?? 'pretendard', m = shiftOf(fam, fs) + extra;
  return new UI.Text({ lineHeight: 1.2, ...o, marginTop: (o.marginTop ?? 0) + m, marginBottom: (o.marginBottom ?? 0) - m });
}
// 한 줄에 크기와 글꼴이 다른 조각들: 기준선을 계산해 맞춘다 (CSS의 baseline 정렬).
// 조각 = { t, f: 'pretendard'|'stix'|'stixi', fs, w, color, dy: 기준선 아래로(아래첨자), bar: 위에 줄(3̄) }
// 상자 위에서 기준선까지 = 줄 높이/2 + 0.37 × 크기 (T 규칙) + dy. 가장 깊은 것에 맞춰 나머지를 내린다.
function line(parts, o = {}) {
  const lh = 1.2, ps = parts.filter(p => p && (p.spacer || (p.t !== '' && p.t != null)));
  // 각 조각의 자연 기준선(줄 상자 위에서). 아래첨자 dy는 기준선을 공통선 B보다 dy만큼 내린다
  const bl = ps.map(p => p.spacer ? 0 : (lh * p.fs) / 2 + BASE_AT * p.fs);
  const B = Math.max(...bl, 0);
  const sub = Math.max(0, ...ps.map(p => p.dy || 0));
  const r = new UI.Container({ flexDirection: 'row', alignItems: 'flex-start', ...(sub ? { paddingBottom: Math.ceil(sub) } : {}), ...o });
  ps.forEach((p, i) => {
    if (p.spacer) { r.add(new UI.Container({ flexGrow: 1, flexShrink: 1 })); return; }
    const shift = B - bl[i] + (p.dy || 0);
    const t = T({ text: vrText(p.t), fontFamily: p.f || 'pretendard', fontSize: p.fs, lineHeight: lh, ...(p.w ? { fontWeight: p.w } : {}), ...(p.color ? { color: p.color } : {}),
      ...(p.ml ? { marginLeft: p.ml } : {}), ...(p.width ? { width: p.width } : {}), wordBreak: 'keep-all', flexShrink: p.shrink ? 1 : 0 }, p.bar ? 0 : shift);
    if (!p.bar) { r.add(t); return; }
    // 위에 줄: 숫자 윗면(기준선 - 대문자 높이) 위로 0.08 × 크기 띄워 그린다
    const top = bl[i] - (CAP[p.f || 'stix'] + 0.08) * p.fs - Math.max(1.4, p.fs * 0.06);
    const w = p.fs * 0.42;
    r.add(new UI.Container({ positionType: 'relative', flexShrink: 0, marginTop: shift, marginBottom: -shift }).add(t,
      new UI.Container({ positionType: 'absolute', positionTop: top, positionLeft: '50%', marginLeft: -w / 2, width: w, height: Math.max(1.4, p.fs * 0.06), backgroundColor: p.color || 'rgba(255,255,255,0.93)' })));
  });
  return r;
}
const txt = (text, o = {}) => T({ text: vrText(text), fontSize: FS.body, lineHeight: 1.5, ...o });
const row = (o = {}, ...kids) => { const r = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 8, ...o }); kids.forEach(k => k && r.add(k)); return r; };
const col = (o = {}, ...kids) => { const r = new UI.Container({ flexDirection: 'column', gap: 8, ...o }); kids.forEach(k => k && r.add(k)); return r; };
// Horizon 버튼: 크기(lg 44, sm 32), 글자(14, 12), 아이콘 칸(24, 16), 둥근 알약, 색은 부품 기본값 그대로.
// 고른 것 = primary(흰 알약), 나머지 = secondary. 라벨은 ButtonLabel, 아이콘은 ButtonIcon 칸에 넣는다 (Horizon 구조)
const bIcon = Icon => new H.ButtonIcon().add(Icon === LoaderCircle ? spinner() : new Icon());
const BTN_FS = { lg: [14, 20], sm: [12, 16] };   // Horizon 버튼 글자 크기와 줄 높이(px)
const bLabel = (t, o = {}, size = 'lg') => new H.ButtonLabel().add(T({ text: vrText(t), fontSize: BTN_FS[size][0], lineHeight: BTN_FS[size][1] / BTN_FS[size][0], fontWeight: 'semi-bold', wordBreak: 'keep-all', ...o }));
function btn(label, onClick, { on = false, Icon = null, size = 'lg', grow = false, width, disabled = false, variant, ...rest } = {}) {
  const b = new H.Button({ ...rest, variant: variant || (on ? 'primary' : 'secondary'), size, disabled, onClick: disabled ? undefined : onClick,
    ...(grow ? { flexGrow: 1, flexBasis: 0 } : {}), ...(width ? { width } : {}) });
  if (Icon) b.add(bIcon(Icon));
  if (label) b.add(bLabel(label, {}, size));
  return b;
}
const iconBtn = (Icon, onClick, on = false) => new H.Button({ variant: on ? 'primary' : 'tertiary', size: 'lg', icon: true, onClick }).add(bIcon(Icon));
const sec = t => txt(t, { fontSize: FS.small, color: T3, fontWeight: 'semi-bold', marginTop: 4 });
const vsep = () => new H.Divider({ orientation: 'vertical', height: 28, marginX: 2 });
// 키 모양 표시 (A 버튼)
const keycap = (k, color = '#ffffff') => new UI.Container({ borderWidth: 1.5, borderColor: color, borderRadius: 6, paddingX: 6, height: 22, minWidth: 22, alignItems: 'center', justifyContent: 'center' })
  .add(txt(k, { fontSize: 12, fontWeight: 'semi-bold', color, lineHeight: 1 }));
// 창 머리: 제목 + (닫기)
const head = (title, onClose) => row({ justifyContent: 'space-between' }, txt(title, { fontSize: FS.title, fontWeight: 'semi-bold', lineHeight: 1.3 }), onClose ? iconBtn(X, onClose) : null);
const box = (o = {}, ...kids) => col({ backgroundColor: S2, borderRadius: 16, padding: 14, ...o }, ...kids);
const firstName = x => (label(x).sub || '').trim();

// ---------- 과학 표기 (STIX Two) ----------
const SUBD = '₀₁₂₃₄₅₆₇₈₉';
// 화학식: 원소 기호 + 아래첨자 숫자 (Si₆₃P)
const chemParts = (f, size = 30, w, color) => {
  const out = [];
  for (const [, el, n] of String(f).matchAll(/([A-Z][a-z]?|[^A-Z\d]+)(\d*)/g)) {
    out.push({ t: el, f: 'stix', fs: size, w, color });
    if (n && n !== '1') out.push({ t: n, f: 'stix', fs: size * .66, w, color, dy: size * .2 });
  }
  return out;
};
const chem = (f, size = 30, weight, color) => line(chemParts(f, size, weight, color));
// 쇤플리스 점군(분자): 첫 글자 이탤릭 + 아래첨자 (∞는 STIX 글자판에 없어 Pretendard)
const schParts = (pg, size = 24, color = T2) => {
  const m = /^([A-Z])(.*)$/.exec(String(pg || '').replace('*', '∞')); if (!m) return [];
  return [{ t: m[1], f: 'stixi', fs: size, color }, ...[...m[2]].map(ch => ({ t: ch, f: ch === '∞' ? 'pretendard' : 'stix', fs: size * .66, color, dy: size * .2 }))];
};
// 공간군 (Hermann–Mauguin): 문자는 이탤릭, 숫자는 바로, -3 은 3 위에 줄, 4_2 는 4 + 아래첨자 2
const sgParts = (sg, size = 24, color = T2) => {
  const out = [];
  for (const [, bar, a, b, L, o] of String(sg || '').matchAll(/-(\d)|(\d)_(\d)|([A-Za-z])|(.)/g)) {
    if (bar) out.push({ t: bar, f: 'stix', fs: size, color, bar: true });
    else if (a) out.push({ t: a, f: 'stix', fs: size, color }, { t: b, f: 'stix', fs: size * .66, color, dy: size * .2 });
    else out.push({ t: L || o, f: L ? 'stixi' : 'stix', fs: size, color });
  }
  return out;
};
const symParts = (x, size, color) => kindOf(x) === 'molecule' ? (x.pointgroup && x.pointgroup !== '?' ? schParts(x.pointgroup, size, color) : [])
  : x.spacegroup && x.spacegroup !== '-' ? sgParts(x.spacegroup, size, color) : [];
const symVR = (x, size, color) => { const p = symParts(x, size, color); return p.length ? line(p) : null; };

// ---------- 아래: 도구 막대 ----------
// 1줄: 화학식 · 공간군 · 이름 | 다른 물질 · 제자리   2줄: 보기 켜고 끄기 (모양 | 대칭 | 면 | 역격자 · 자동 회전)
// 숨긴 메뉴는 없다. 무엇을 볼지(면 고르기, 측정, 계산, 오비탈)는 왼쪽 창 탭, 답 수준과 소리는 AI 창.
// AI가 켜거나 끈 버튼에는 강조색 테를 두른다 (사용자가 막대를 한 번 누르면 사라짐)
function renderStrip() {
  const P = panels.strip; clear(P);
  const d = cur(); if (!d) return;
  const k = kindOf(d), name = k === 'bulk' ? firstName(d) : k === 'moire' ? '' : label(d).sub;
  P.add(row({ justifyContent: 'space-between', gap: 12, paddingX: 4 },
    line([...(k === 'moire' ? [{ t: '그래핀 이중층', fs: 22, w: 'semi-bold' }] : chemParts(k === 'slab' ? shortName(d) : d.formula, 30, 'semi-bold')),
      ...symParts(d, 20).map((p, i) => i ? p : { ...p, ml: 12 }), name ? { t: name, fs: FS.body, color: T3, ml: 10, shrink: true } : null], { flexShrink: 1 }),
    row({ gap: 4 }, btn('다른 물질', () => openPicker(true), { Icon: ArrowLeftRight }), iconBtn(RotateCcw, () => { scene3d.recenter?.(); resetPanels(); }, false))));
  const pulse = new Set(A.changed?.keys || []);
  const user = f => () => { A.changed = null; f(); };
  const tool = (label, Icon, key, on, f) => new UI.Container({ borderWidth: 2, borderRadius: 999, padding: 1, borderColor: pulse.has(key) ? ACC : 'rgba(0,0,0,0)' })
    .add(btn(label, user(f), { Icon, on }));
  const tg = (label, Icon, key) => tool(label, Icon, key, !!S[key], () => { if (key === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(key); if (key === 'plane' && S.plane) setTab('plane'); });
  const groupsOut = [
    [k !== 'molecule' && k !== 'moire' && k !== 'slab' ? tg('셀', Box, 'cell') : null, k !== 'moire' ? tg('결합', Link, 'bonds') : null, hasPoly(d) ? tg('다면체', Hexagon, 'poly') : null],
    [hasSymmetry(d) ? tool('대칭', Axis3d, 'sym', S.axes || S.mirrors, () => { const v = !(S.axes || S.mirrors); S.axes = v; S.mirrors = v; emitView(); }) : null,
      hasPlanes(d) ? tg('면', Layers, 'plane') : null],
    [Array.isArray(d.lattice) && k !== 'molecule' ? tool('역격자', Diamond, 'recip', S.recip, () => { S.recip = !S.recip; if (S.recip) S.cmp = null; emitView(); }) : null,
      tool('회전', Rotate3d, 'spin', S.spin, () => toggle('spin'))],
  ];
  const tools = row({ gap: 4, flexWrap: 'wrap', justifyContent: 'center' });
  groupsOut.map(g => g.filter(Boolean)).filter(g => g.length).forEach((g, i) => { if (i) tools.add(vsep()); g.forEach(b => tools.add(b)); });
  P.add(tools);
}

// ---------- 왼쪽: 탭 (구조 | 면 | 측정 | 계산 | 오비탈) ----------
// 원자를 고르면 원자 편집, 모아레면 꼬임각, 공정이면 공정이 탭보다 먼저 나온다 (닫으면 탭으로)
const TABS = [['struct', '구조'], ['plane', '면'], ['meas', '측정'], ['calc', '계산'], ['orb', '오비탈']];
function tabsFor(d) {
  const k = kindOf(d);
  return TABS.filter(([t]) => t === 'struct' || (t === 'plane' && hasPlanes(d)) || (t === 'meas' && hasMeas(d))
    || (t === 'calc' && calc.crystal(d)) || (t === 'orb' && hasOrb(d) && k !== 'moire'));
}
// 탭을 고르면 그 내용이 결정에도 켜진다: 면 → 면 표시, 측정 → 측정(XRD부터), 오비탈 → 오비탈
function setTab(t) {
  const d = cur(); if (!d) return;
  if (tab === 'meas' && t !== 'meas') { if (S.msel?.hkl) S.plane = false; S.xrd = false; S.msel = null; S.hlEl = null; }
  tab = t; vrCalc = t === 'calc';
  if (t === 'plane' && !S.plane) { if (!S.hkl.some(x => x)) S.hkl = [1, 1, 1]; S.plane = true; }
  if (t === 'meas' && !S.xrd) { S.xrd = true; if (S.mtab !== 'xrd') agent.measure(d.mp, S.mtab, S.zone); }
  if (t === 'orb' && S.orb === 'off') S.orb = d.huckel ? 'mo' : 'hybrid';
  if (t === 'calc') { scene3d.unpick?.(); }
  seen = { xrd: S.xrd, plane: S.plane, orb: S.orb };
  emitView();
}
// AI(또는 다른 곳)가 새로 켠 것이 있으면 그 탭으로. 지금 탭이 이 구조에 없으면 구조 탭으로
function syncTab(d) {
  if (S.xrd && !seen.xrd) tab = 'meas';
  else if (S.plane && !seen.plane && tab !== 'meas') tab = 'plane';
  else if (S.orb !== 'off' && seen.orb === 'off') tab = 'orb';
  if (tab === 'meas' && !S.xrd) tab = 'struct';
  if (!tabsFor(d).some(([t]) => t === tab)) tab = 'struct';
  vrCalc = tab === 'calc';
  seen = { xrd: S.xrd, plane: S.plane, orb: S.orb };
}
const tabBar = d => row({ gap: 2, backgroundColor: S2, borderRadius: 999, padding: 2, alignSelf: 'stretch' },
  ...tabsFor(d).map(([t, l]) => btn(l, () => setTab(t), { on: tab === t, grow: true, variant: tab === t ? 'primary' : 'tertiary', paddingX: 6, minWidth: 0 })));
let planeDial = false;   // 면 탭의 지수 다이얼을 펼쳤는지
function renderLeft() {
  const P = panels.left; clear(P); clear(P.head); P.head.setProperties({ display: 'none' }); tw = {};
  const d = cur(); if (!d) return;
  const k = kindOf(d), pk = scene3d.picked?.() || [];
  if (S.proc) return renderProc(P);
  if (k === 'moire') return renderMoire(P);
  if (pk.length === 1) return atomCard(P, d, pk[0]);
  syncTab(d);
  P.head.add(tabBar(d)); P.head.setProperties({ display: 'flex' });
  if (tab === 'calc') return calcCard(P, d);
  if (tab === 'meas') return measDetail(P, d);
  if (tab === 'plane') {
    P.add(row({ justifyContent: 'space-between' }, txt('결정에 보이기', { color: T2 }),
      new H.Toggle({ checked: !!S.plane, onCheckedChange: v => { S.plane = v; seen.plane = v; emitView(); } })));
    // 자주 보는 면(XRD 센 피크 순)을 버튼으로, 고른 면의 값 한 줄. 다이얼은 '직접 고르기'를 눌렀을 때만
    const tops = hasXRD(d) ? [...d.extra.xrd.peaks].sort((a, b) => b.intensity - a.intensity).slice(0, 6).map(p => p.hkl)
      : [[1, 0, 0], [1, 1, 0], [1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1]];
    const curK = S.hkl.join();
    P.add(row({ gap: 8, flexWrap: 'wrap' }, ...tops.map(h => { const on = S.plane && h.join() === curK;
      const b = new H.Button({ variant: on ? 'primary' : 'secondary', size: 'lg', paddingX: 16, onClick: () => { setPlane(h); planeDial = false; } });
      b.add(T({ text: vrText(hklText(h, d)), fontFamily: 'stix', fontSize: 18, lineHeight: 1.2 })); return b; }),
      btn('직접 고르기', () => { planeDial = !planeDial; renderLeft(); }, { variant: planeDial ? 'primary' : 'tertiary' })));
    if (planeDial) P.add(planeBox(d));
    else P.add(peakInfo(d, planeView(d).info));
    return;
  }
  if (tab === 'orb') return orbCard(P, d);
  structCard(P, d);
}
let openSec = new Set();   // 구조 탭에서 펼친 묶음 (격자/대칭/자리/계산값)
function secRow(key, title, aside, body) {
  const on = openSec.has(key);
  const head = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingLeft: 16, paddingRight: 14, cursor: 'pointer', borderRadius: 16,
    hover: { backgroundColor: 'rgba(255,255,255,0.05)' }, onClick: () => { on ? openSec.delete(key) : openSec.add(key); renderLeft(); } });
  head.add(txt(title, { fontSize: 16, fontWeight: 'semi-bold', lineHeight: 1.2 }), new UI.Container({ flexGrow: 1 }),
    ...(Array.isArray(aside) ? [line(aside)] : [txt(aside, { fontSize: 14, color: T3, lineHeight: 1.2 })]),
    new (on ? ChevronDown : ChevronRight)({ width: 18, height: 18, color: T3 }));
  const c = col({ gap: 0, borderRadius: 16, backgroundColor: on ? S2 : 'rgba(255,255,255,0.035)' }, head);
  if (on && body) c.add(body);
  return c;
}
// 이름-값 줄들 (펼친 묶음 안). r = [이름, 값, 오른쪽 부품?]
const kvRows = rows => col({ gap: 10, paddingX: 16, paddingBottom: 16 }, ...rows.filter(Boolean).map(([a, v, extra]) =>
  row({ gap: 8, alignItems: 'center', minHeight: 26 }, txt(a, { fontSize: 14, color: T3, width: 96, lineHeight: 1.3 }),
    typeof v === 'string' ? txt(v, { fontSize: 16, lineHeight: 1.3, flexShrink: 1 }) : v, extra ? new UI.Container({ flexGrow: 1 }) : null, extra || null)));
const eyeBtn = (on, f) => btn(on ? '켜짐' : '보이기', f, { Icon: Eye, size: 'sm', on, variant: on ? 'primary' : 'secondary' });
function structCard(P, d) {
  const F = facts(d), k = kindOf(d), Fx = Object.fromEntries(F.rows);
  const crystal = Array.isArray(d.lattice) && k !== 'molecule';
  // 머리: 화학식 + 이름 / 공간군 · 번호 · 결정계 · 출처
  if (crystal) {
    const name = k === 'bulk' ? firstName(d) : label(d).sub;
    P.add(line([...chemParts(k === 'slab' ? shortName(d) : d.formula, 34, 'semi-bold'), name ? { t: name, fs: 17, color: T2, ml: 12, shrink: true } : null].filter(Boolean)));
    P.add(line([...symParts(d, 18, 'rgba(255,255,255,0.93)'), d.sg_number ? { t: `${d.sg_number}번`, fs: 14, color: T3, ml: 12 } : null, d.system ? { t: `${d.system}계`, fs: 14, color: T3, ml: 12 } : null,
      F.src ? { t: F.src, fs: 14, color: T3, ml: 12 } : null].filter(Boolean)));
    // 원소 범례 + 조성 막대 (색 = 결정 속 원자 색)
    const C = {}; for (const e of d.species) C[e] = (C[e] || 0) + 1;
    const els = Object.entries(C), colr = e => d.colors?.[e] || '#aaaaaa';
    P.add(row({ gap: 14 }, ...els.map(([e, n]) => row({ gap: 6 }, new UI.Container({ width: 12, height: 12, borderRadius: 6, backgroundColor: colr(e) }),
      line([{ t: e, f: 'stix', fs: 18, w: 'semi-bold' }, { t: `${n}개`, fs: 14, color: T2, ml: 6 }]))),
      row({ flexGrow: 1, gap: 2, height: 8 }, ...els.map(([e, n]) => new UI.Container({ flexGrow: n, flexBasis: 0, height: 8, borderRadius: 4, backgroundColor: colr(e) })))));
  }
  // 핵심 수치 4개: 격자 상수(서로 다른 것만), 밴드갭, 밀도. 없으면 원자 수 등
  const keyRows = [];
  if (crystal) {
    const [a, b, c] = d.abc.map(v => v.toFixed(3)), names = a === b && b === c ? [['a', a]] : a === b ? [['a', a], ['c', c]] : [['a', a], ['b', b], ['c', c]];
    if (names.length === 3) keyRows.push(['a, b, c', `${a}, ${b}, ${c} Å`]); else names.forEach(([n, v]) => keyRows.push([n, `${v} Å`]));
    if (!d.angles.every(x => Math.abs(x - 90) < 0.01)) keyRows.push(['α, β, γ', Fx['α, β, γ'].split(', ').every(x => x === '90.00°') ? '90°' : Fx['α, β, γ']]);
    if (d.props?.band_gap != null) keyRows.push(['밴드갭 (DFT)', d.props.band_gap > 0 ? `${d.props.band_gap.toFixed(2)} eV` : '0 (금속)']);
    if (d.props?.density != null) keyRows.push(['밀도', `${d.props.density.toFixed(2)} g/cm³`]);
    if (keyRows.length < 4) keyRows.push(['원자 수', `${d.species.length}개`]);
    for (const r of F.rows) if (keyRows.length < 4 && /^(치환|공공|표면|흡착|농도)$/.test(r[0])) keyRows.push([...r]);
  } else keyRows.push(...F.rows.filter(r => /^(원자 수|분자량|크기|모양)$/.test(r[0])).map(r => [...r]));
  const tiles = keyRows.slice(0, 4);
  const tile = ([a, b]) => box({ gap: 2, flexGrow: 1, flexBasis: 0 },
    txt(a, { fontSize: 14, color: T3, ...(/^[a-zαβγ, ]+$/.test(a) ? { fontFamily: /^[a-z]/.test(a) ? 'stixi' : 'pretendard' } : {}) }),
    txt(b, { fontSize: 22, fontWeight: 'semi-bold', lineHeight: 1.3 }));
  for (let j = 0; j < tiles.length; j += 2)
    P.add(row({ gap: 10, alignItems: 'stretch', alignSelf: 'stretch' }, tile(tiles[j]), tiles[j + 1] ? tile(tiles[j + 1]) : box({ flexGrow: 1, flexBasis: 0, backgroundColor: 'rgba(0,0,0,0)' })));
  // 접히는 묶음: 처음엔 접혀 있고 오른쪽에 요약, 누르면 펼친다
  if (crystal) {
    const L = F.sections.find(x => x.h === '격자'), V = Fx['부피'];
    P.add(secRow('latt', '격자', `부피 ${V}, 원자 ${d.species.length}개`, kvRows(L.rows.map(r => [r[0], r[1]]))));
    if (hasSymmetry(d)) {
      const nAx = {}; for (const x of d.axes) nAx[x.n] = (nAx[x.n] || 0) + 1;
      const rot = Object.entries(nAx).sort((a, b) => b[0] - a[0]).map(([n, c]) => `${n}회 ${c}개`).join(', ') || '없음';
      const pg = d.pointgroup && d.pointgroup !== '-' ? line(sgParts(d.pointgroup, 17, 'rgba(255,255,255,0.93)')) : '-';
      P.add(secRow('sym', '대칭', [...(d.pointgroup ? sgParts(d.pointgroup, 16, T3) : []), { t: `, 거울면 ${d.mirrors.length}개`, fs: 14, color: T3 }],
        kvRows([['점군', pg], ['회전축', rot, d.axes.length ? eyeBtn(!!S.axes, () => { S.axes = !S.axes; emitView(); }) : null],
          ['거울면', `${d.mirrors.length}개`, d.mirrors.length ? eyeBtn(!!S.mirrors, () => { S.mirrors = !S.mirrors; emitView(); }) : null],
          ['반전 중심', d.inversion ? '있음' : '없음']])));
    }
    if (d.sites?.length) {
      const an = ANAL[d.mp] && ANAL[d.mp] !== 'loading' ? ANAL[d.mp] : null;
      const siteRows = col({ gap: 6, paddingX: 10, paddingBottom: 12 }, ...d.sites.slice(0, 6).map(s => {
        const a = an?.sites?.find(x => x.el === s.el && x.wyckoff === s.w) || an?.sites?.find(x => x.el === s.el);
        const xyz = d.frac[s.idx?.[0] ?? s.i]?.map(v => +v.toFixed(3)).join(', ');
        return row({ gap: 10, height: 46, paddingX: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)' },
          new UI.Container({ width: 12, height: 12, borderRadius: 6, backgroundColor: d.colors?.[s.el] || '#aaa' }),
          line([{ t: s.el, f: 'stix', fs: 19, w: 'semi-bold' }, { t: s.w.slice(0, -1), f: 'stix', fs: 17, ml: 8 }, { t: s.w.slice(-1), f: 'stixi', fs: 17 }]),
          new UI.Container({ flexGrow: 1 }), txt(xyz ? `(${xyz})` : '', { fontSize: 14, color: T3 }),
          a ? txt(`${a.shape || ''}${a.shape ? ', ' : ''}${a.cn}배위`, { fontSize: 14, color: T2 }) : null);
      }));
      P.add(secRow('site', '원자 자리', d.sites.slice(0, 4).map(s => `${s.el} ${s.w}`).join(', '), siteRows));
    }
    const cv = F.sections.find(x => x.h === '계산값');
    if (cv) P.add(secRow('calc', '계산값', 'Materials Project', col({ gap: 0 }, kvRows(cv.rows.map(r => [r[0], r[1]])),
      txt('DFT 값, 밴드갭은 실제보다 작음', { fontSize: 14, color: T3, paddingX: 16, paddingBottom: 14 }))));
  }
  const warn = F.notes.find(n => /모델|짧은/.test(n));
  if (warn) P.add(txt(warn, { fontSize: 14, color: '#ffd98a' }));
  // 바뀐 점 (결함 모델): 도핑 종류, 운반자 농도, 원자 위치를 풀었으면 이동, 거리, 에너지
  const ch = ['바뀐 점', '원자 위치 풀기'].flatMap(h => F.sections.find(x => x.h === h)?.rows || [])
    .filter(r => /^(종류|운반자 농도|최대 이동|에너지|격자 변화|부피 변화)$|거리$/.test(r[0]));
  if (ch.length) P.add(col({ gap: 6 }, ...ch.map(r => line([{ t: r[0], fs: 14, color: T3, width: 150 }, { t: r[1], fs: 16, w: 'semi-bold', shrink: true }]))));
  if (agent.edited(d)) P.add(row({ gap: 10 }, btn('되돌리기', () => agent.undoEdit(d), { Icon: RotateCcw }),
    txt(`편집 ${d.extra.edit.ops.filter(o => o.op !== 'supercell').length}개`, { fontSize: 14, color: T3 })));
  // 나란히 보기: 무엇이 어느 쪽인지 + 끄기
  const c2 = S.cmp && DATA.find(x => x.mp === S.cmp);
  if (c2) P.add(box({ gap: 10 }, line([{ t: '왼쪽', fs: 14, color: T3 }, ...chemParts(d.formula, 24).map((p, i) => i ? p : { ...p, ml: 8 }), { t: '오른쪽', fs: 14, color: T3, ml: 20 }, ...chemParts(c2.formula, 24).map((p, i) => i ? p : { ...p, ml: 8 })]),
    btn('비교 끄기', () => { S.cmp = null; emitView(); }, { Icon: X, size: 'sm' })));
  else if (S.recip && Array.isArray(d.lattice)) P.add(box({ gap: 4 }, txt('오른쪽은 역격자', { fontSize: 15 }),
    txt('점 하나가 면 하나, 크기는 세기, 회색은 소멸', { fontSize: 13, color: T3 })));
}

// ---------- 계산 (웹 계산 탭과 같은 규칙: calc.js) ----------
// 목록 → 카드 하나. 카드를 닫으면 목록으로, 목록을 닫으면 구조 수치로
function rowBtn(title, sub, onClick, ok) {
  const b = new H.Button({ variant: 'secondary', size: 'lg', disabled: !ok, onClick: ok ? onClick : undefined, height: 'auto', minHeight: 64, paddingY: 10, paddingX: 18, borderRadius: 16, alignSelf: 'stretch', justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center' });
  b.add(col({ gap: 2, flexShrink: 1 }, txt(title, { fontSize: 17, fontWeight: 'semi-bold', lineHeight: 1.2, color: ok ? '#ffffff' : T3 }), txt(sub, { fontSize: 13, color: T3, lineHeight: 1.3 })));
  if (ok) b.add(bIcon(ChevronRight));
  return b;
}
function stepper(name, value, opts, cur_, set) {
  const i = Math.max(0, opts.indexOf(cur_)), n = opts.length;
  return row({ gap: 10 }, txt(name, { fontSize: 14, color: T3, width: 70 }),
    iconBtn(Minus, () => set(opts[(i - 1 + n) % n]), false, 52),
    box({ padding: 10, width: 170, alignItems: 'center' }, txt(value, { fontSize: 17, fontWeight: 'semi-bold', lineHeight: 1.2 })),
    iconBtn(Plus, () => set(opts[(i + 1) % n]), false, 52));
}
const busyRow = t => row({ gap: 10 }, spinner({ width: 18, height: 18, color: T2 }), txt(t, { fontSize: 16, color: T2 }));
function calcCard(P, d) {
  if (!calc.crystal(d)) { P.add(txt('결정 구조에서만 계산', { color: T2 })); return; }
  const list = calc.tools(d), t = list.find(x => x.key === S.calc && x.ok);
  if (!t) {
    P.add(col({ gap: 8 }, ...list.map(x => rowBtn(x.title, x.ok ? x.sub : x.why, () => calc.setCalc(x.key), x.ok))));
    return;
  }
  // 뒤로: 꺾쇠와 제목을 한 버튼으로 (Horizon tertiary, 왼쪽 정렬)
  P.add(btn(t.title, () => calc.setCalc(null), { Icon: ChevronLeft, variant: 'tertiary', alignSelf: 'flex-start', paddingLeft: 0 }));
  VR_BODY[t.key](P, d);
}
// 선 그래프 하나 (캔버스 그림): 바닥선 하나, 눈금 글자 14, 선 2, 고른 점·눈금은 분홍. 계산 탭 g(r)·포논 상태밀도
// o = { xs, ys, x0, x1, step, H, mark: {x, y, label}, ticks: [{x, on}], fill, vlines: [{x, label, on}] } (vlines: 위까지 세로선과 이름, on이면 분홍)
function lineChart(o) {
  const W = CW, H = o.H || 150, K = 2, cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K;
  const g = cv.getContext('2d'); g.scale(K, K);
  const L = 18, R = W - 18, base = H - (o.ticks ? 48 : 30), top = o.vlines ? 44 : 26;   // 세로선 이름은 곡선 위 따로 한 줄
  const X = v => L + (v - o.x0) / (o.x1 - o.x0) * (R - L), m = Math.max(...o.ys.filter((_, i) => o.xs[i] <= o.x1)) || 1, Y = v => base - v / m * (base - top);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, base + .5); g.lineTo(R, base + .5); g.stroke();
  const pts = o.xs.map((x, i) => [x, o.ys[i]]).filter(([x]) => x >= o.x0 && x <= o.x1);
  if (o.fill) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(X(pts[0][0]), base); pts.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.lineTo(X(pts[pts.length - 1][0]), base); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke();
  g.font = '14px Pretendard, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.55)'; g.textAlign = 'center';
  for (let v = Math.ceil(o.x0 / o.step) * o.step; v <= o.x1 + 1e-9; v += o.step) g.fillText(String(+v.toFixed(2)), X(v), H - 8);
  for (const t of o.ticks || []) { g.fillStyle = t.on ? '#ff8ab4' : 'rgba(255,255,255,0.6)'; g.fillRect(X(t.x) - (t.on ? 2 : 1.5), base + 7, t.on ? 4 : 3, 12); }
  for (const v of o.vlines || []) {
    const vx = Math.round(X(v.x)) + .5, right = vx > W * .62;
    g.strokeStyle = v.on ? '#ff8ab4' : 'rgba(255,255,255,0.4)'; g.lineWidth = v.on ? 2 : 1.5; g.beginPath(); g.moveTo(vx, base); g.lineTo(vx, 10); g.stroke();
    g.font = `${v.on ? '600 ' : ''}14px Pretendard, sans-serif`; g.fillStyle = v.on ? '#ff8ab4' : 'rgba(255,255,255,0.55)'; g.textAlign = right ? 'right' : 'left';
    g.fillText(v.label, vx + (right ? -7 : 7), 22);
  }
  if (o.mark) { const mx = X(o.mark.x), my = Y(o.mark.y); g.fillStyle = '#ff8ab4'; g.beginPath(); g.arc(mx, my, 5, 0, 7); g.fill();
    g.font = '600 14px Pretendard, sans-serif'; g.textAlign = mx > W * .6 ? 'right' : 'left'; g.fillText(o.mark.label, mx + (mx > W * .6 ? -10 : 10), my + 5); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new UI.Container({ width: W, height: H, flexShrink: 0 }).add(new UI.Image({ src: tex, width: W, height: H }));
}
const axTitle = t => txt(t, { fontSize: 14, color: T3, alignSelf: 'flex-end', marginTop: -6, paddingRight: 18 });
let grPair = {};   // 물질별로 고른 g(r) 짝
const VR_BODY = {
  anal(P, d) {
    const an = ANAL[d.mp];
    if (!an || an === 'loading') { if (!an && (A.online === true || agent.offlineHas('analyze', d.mp))) queueMicrotask(() => agent.analyzeStructure(cur())); P.add(busyRow('계산 중…')); return; }
    if (an.error) { P.add(txt(an.error, { fontSize: 15, color: BAD })); P.add(btn('다시 계산', () => agent.analyzeStructure(d, true), { size: 'sm' })); return; }
    P.add(row({ gap: 6, flexWrap: 'wrap' }, ...calc.colorModes(an).map(([k, l]) => btn(l, () => calc.setColor(k), { on: S.colorBy === k, size: 'sm' }))));
    const dim = (an.units?.label || '').replace(/·/g, ' ') + (an.units?.layers ? `, ${an.units.layers.axis}축 층 사이 ${an.units.layers.gap} Å` : '');
    if (dim) P.add(txt(dim, { fontSize: 15, color: T2 }));
    // 짝 거리 분포 g(r): 선 여러 개를 겹치지 않고 칩으로 한 쌍씩
    const rdf = an.rdf;
    if (rdf?.r?.length) {
      const pairs = Object.keys(rdf.partial || {}), pk = pairs.includes(grPair[d.mp]) ? grPair[d.mp] : (an.bonds?.[0]?.pair && pairs.includes(an.bonds[0].pair) ? an.bonds[0].pair : 'all');
      P.add(row({ gap: 6, flexWrap: 'wrap' }, txt('g(r)', { fontSize: 15, fontFamily: 'stixi', color: T2, marginRight: 4 }),
        ...['all', ...pairs].map(k => { const on = k === pk, b = btn(null, () => { grPair[d.mp] = k; renderLeft(); }, { on, size: 'sm', variant: on ? 'primary' : 'secondary' });
          b.add(k === 'all' ? bLabel('전체', {}, 'sm') : line(k.split('-').flatMap((e, i) => [i ? { t: '–', fs: 16, w: 'semi-bold' } : null, { t: e, f: 'stix', fs: 16, w: 'semi-bold' }]))   /* STIX 글꼴에 – 가 없어 Pretendard로 */); return b; })));
      const ys = pk === 'all' ? rdf.g : rdf.partial[pk], bd = an.bonds?.find(b => b.pair === pk) || (pk === 'all' ? an.bonds?.[0] : null);
      let mark = null;
      if (bd) { let i = rdf.r.findIndex(r => r >= bd.mean - 0.05); const lo = Math.max(0, i - 2); i = lo + ys.slice(lo, i + 3).indexOf(Math.max(...ys.slice(lo, i + 3))); mark = { x: rdf.r[i], y: ys[i], label: `최근접 ${bd.mean.toFixed(3)} Å` }; }
      P.add(lineChart({ xs: rdf.r, ys, x0: 0, x1: 6, step: 1, H: 140, mark }));
      P.add(axTitle('거리 r (Å)'));
    }
    if (an.sites?.length) {
      P.add(sec('자리'));
      P.add(col({ gap: 6 }, ...an.sites.slice(0, 6).map((s, i) => btn([`${s.el} ${s.wyckoff || ''}`.trim(), `배위 ${s.cn ?? '-'}${s.shape ? ' ' + s.shape : ''}`, s.bond != null ? s.bond.toFixed(2) + ' Å' : ''].filter(Boolean).join(', '),
        () => { S.analRow = S.analRow === i ? -1 : i; emit('calc'); }, { on: S.analRow === i, size: 'sm', justifyContent: 'flex-start' }))));
    }
    if (an.bonds?.length) {
      P.add(sec('결합'));
      P.add(box({ gap: 4, padding: 12 }, ...an.bonds.slice(0, 4).map(b => txt(`${b.pair}: 평균 ${b.mean.toFixed(3)} Å, ${b.n}개${b.homo ? ', 같은 원소끼리' : ''}`, { fontSize: 14, color: T2 }))));
    }
  },
  cfg(P, d) {
    const b = calc.batch(d);
    if (!b.ok) { P.add(txt(b.why, { fontSize: 15, color: BAD })); return; }
    const m3 = b.scale ** 3, r = calc.result(d), busy = !!r?.loading;
    // VR은 버튼으로 고르니 원소는 빈자리 + 추천만 (지금 값이 다른 원소면 그것도 넣는다)
    const toList = b.toOpts.filter(o => o.v === 'vac' || o.group === '추천' || o.v === b.to).map(o => o.v);
    P.add(col({ gap: 8 },
      stepper('자리', `${b.site.name} (${b.site.idx.length * m3})`, b.sites.map(s => s.key), b.site.key, v => calc.setForm({ site: v })),
      stepper('개수', `${b.n}개`, b.nOpts, b.n, v => calc.setForm({ n: v })),
      stepper('바꿀 원소', b.to === 'vac' ? '빈자리' : b.to, toList, b.to, v => calc.setForm({ to: v }))));
    P.add(row({ gap: 12 }, txt(`${b.scale > 1 ? `${b.scale}×${b.scale}×${b.scale} 초격자, ` : ''}경우의 수 ${b.combos.toLocaleString()}가지`, { fontSize: 13, color: T3, flexGrow: 1, flexShrink: 1 }),
      btn(busy && !r.ranking ? '나열 중…' : '나열', () => calc.runConfigs(d), { on: true, size: 'sm', disabled: busy || A.online !== true })));
    if (!r) return;
    if (r.error) { P.add(txt(r.error, { fontSize: 14, color: BAD })); return; }
    if (!r.configs?.length) return;
    P.add(sec(`서로 다른 배치 ${r.distinct}개 (전체 ${r.total.toLocaleString()}가지)`));
    P.add(col({ gap: 6 }, ...r.configs.slice(0, 6).map((c, i) => {
      const dist = b.n >= 2 && c.distances?.length ? `최단 ${Math.min(...c.distances).toFixed(2)} Å, ` : '';
      const e = r.rank && c.e_meV_cell != null ? `, ${c.e_meV_cell === 0 ? '0' : '+' + c.e_meV_cell} meV` : '';
      return btn(`${i + 1}. ${dist}같은 배치 ${c.count}개${e}`, () => calc.openConfig(d, i), { size: 'sm', disabled: busy || !!A.editing, justifyContent: 'flex-start' });
    })));
    if (!r.rank && A.relax && r.distinct <= calc.LIMIT.rank) P.add(btn(busy && r.ranking ? '순위 매기는 중…' : '에너지 순위 매기기', () => calc.runConfigs(d, true), { size: 'sm', disabled: busy }));
  },
  relax(P, d) {
    if (d.extra?.relax) { P.add(txt('이미 푼 구조', { fontSize: 16, color: T2 })); return; }
    const on = A.relaxing === d.mp;
    P.add(txt('힘이 0인 자리로 옮긴 새 구조를 만듭니다', { fontSize: 15, color: T2 }));
    P.add(row({ gap: 6 }, btn('셀 고정', () => { S.relaxCell = false; renderLeft(); }, { on: !S.relaxCell, size: 'sm' }), btn('셀도 함께', () => { S.relaxCell = true; renderLeft(); }, { on: S.relaxCell, size: 'sm' })));
    P.add(btn(on ? '계산 중…' : '시작', () => agent.relaxStructure(d, S.relaxCell), { Icon: on ? LoaderCircle : Move3d, disabled: !!A.relaxing, on: true }));
    if (A.relaxErr) P.add(txt(A.relaxErr, { fontSize: 13, color: BAD }));
  },
  phonon(P, d) {
    const ph = PHON[d.mp];
    if (!ph) { P.add(txt('Γ점 진동 모드, 수십 초 걸림', { fontSize: 15, color: T2 })); P.add(btn('계산', () => agent.computePhonon(d), { Icon: Waves, on: true })); return; }
    if (ph === 'loading') { P.add(busyRow('계산 중…')); return; }
    if (ph.error) { P.add(txt(ph.error, { fontSize: 15, color: BAD })); P.add(btn('다시 계산', () => agent.computePhonon(d), { size: 'sm' })); return; }
    P.add(row({ gap: 12 }, txt(calc.phVerdict(ph).text, { fontSize: 16, fontWeight: 'semi-bold', color: ph.stable ? OK : BAD }),
      txt(`${(ph.supercell || []).join('×')} 초격자`, { fontSize: 14, color: T3 })));
    // 300 K 열역학 값: 원자 1 mol당 (phonopy 값은 셀 1 mol당이라 원자 수로 나눈다)
    const th = ph.thermal, na = d.species.length;
    if (th) {
      const tl = (a, v, u) => box({ gap: 2, flexGrow: 1, flexBasis: 0, padding: 12 }, txt(a, { fontSize: 14, color: T3 }), txt(v, { fontSize: 21, fontWeight: 'semi-bold', lineHeight: 1.25 }), txt(u, { fontSize: 14, color: T3 }));
      P.add(row({ gap: 8, alignItems: 'stretch', alignSelf: 'stretch' }, tl('자유 에너지', (th.free_energy_kj_mol / na).toFixed(2), 'kJ/mol'),
        tl('엔트로피', (th.entropy_j_k_mol / na).toFixed(1), 'J/(mol·K)'), tl('열용량', (th.cv_j_k_mol / na).toFixed(1), 'J/(mol·K)')));
      P.add(txt(`300 K, 원자 1 mol당 · 열용량 = 고전 한계 3R의 ${Math.round(th.cv_j_k_mol / na / 24.943 * 100)}%`, { fontSize: 14, color: T3 }));
    }
    const modes = (ph.modes || []).filter(m => !m.acoustic);
    if (ph.dos?.freq?.length) {
      const sel = (ph.modes || []).find(m => m.i === S.phMode), fmax = Math.max(...ph.dos.freq);
      P.add(lineChart({ xs: ph.dos.freq, ys: ph.dos.val, x0: Math.min(0, ...ph.dos.freq), x1: fmax, step: fmax > 20 ? 5 : 2, H: 150, fill: true,
        ticks: modes.filter(m => !m.imaginary).map(m => ({ x: m.freq_thz, on: !!sel && Math.abs(sel.freq_thz - m.freq_thz) < 0.01 })) }));
      P.add(axTitle('상태밀도, 진동수 (THz) · 눈금 = Γ점 모드'));
    }
    if (!modes.length) { P.add(txt('광학 모드가 없습니다.', { fontSize: 14, color: T3 })); return; }
    const playing = S.phMode >= 0 && S.phPlay;
    P.add(btn(playing ? '멈춤' : '재생', () => { if (S.phMode < 0) { S.phMode = modes[modes.length - 1].i; S.phPlay = true; S.spin = false; } else S.phPlay = !S.phPlay; emit('phonon'); },
      { Icon: playing ? Pause : Play, size: 'sm', on: playing }));
    const groups = [];
    for (const m of modes) { const g = groups.find(g => Math.abs(g[0].freq_thz - m.freq_thz) < 0.01 && g[0].imaginary === m.imaginary); g ? g.push(m) : groups.push([m]); }
    P.add(col({ gap: 6 }, ...groups.slice(0, 8).map(g => { const m = g[0], on = g.some(x => x.i === S.phMode);
      const b = btn(null, () => { S.phMode = on ? g[(g.findIndex(x => x.i === S.phMode) + 1) % g.length].i : m.i; S.phPlay = true; S.spin = false; emit('phonon'); }, { on, size: 'sm', justifyContent: 'space-between' });
      b.add(bLabel(`${m.imaginary ? 'i' : ''}${Math.abs(m.freq_thz).toFixed(2)} THz (${Math.abs(m.freq_cm1).toFixed(0)} cm⁻¹)`, {}, 'sm'), bLabel(g.length > 1 ? `모드 ${g.length}개` : '', { fontWeight: 'normal' }, 'sm'));
      return b; })));
    P.add(txt(`${ph.model || A.mlip || 'MLIP'} 계산값`, { fontSize: 14, color: T3 }));
  },
};
// 측정: 종류(XRD/TEM/EELS/SEM)는 위 탭보다 가벼운 버튼 줄, 아래는 차트만. 면 지수 다이얼은 면 탭에만 있다
function measDetail(P, d) {
  if (isMP(d)) P.add(row({ gap: 4 },
    ...MEAS_KINDS.map(([mk, t]) => btn(t.replace(' 회절', ''), () => setMeasTab(d, mk), { on: S.mtab === mk, variant: S.mtab === mk ? 'primary' : 'tertiary' }))));
  if (S.mtab !== 'xrd' && isMP(d)) { P.add(measCard(d)); return; }
  if (!hasXRD(d)) { if (hasPlanes(d)) P.add(planeBox(d)); return; }
  const I = S.plane ? planeView(d).info : null;
  P.add(peakInfo(d, I)); P.add(xrdChart(d, I, 230)); P.add(axTitle('2θ (°), Cu Kα₁'));
  if (kindOf(d) === 'bulk' && ghostReflections(d, d.extra.xrd.peaks).length) P.add(txt('○ 소멸 반사 (구조인자 0)', { fontSize: 14, color: T3, paddingX: 4 }));
}
// 고른 피크 한 줄: (hkl)  d  2θ  허용/소멸. 고르지 않았으면 안내 한 줄
function peakInfo(d, I) {
  if (!I) return txt('피크를 누르면 결정에 표시', { fontSize: 14, color: T3, paddingX: 4 });
  return line([{ t: vrText(hklText(S.hkl, d)), f: 'stix', fs: 20, w: 'semi-bold', color: '#ff8ab4' },
    { t: 'd', f: 'stixi', fs: 16, color: T3, ml: 16 }, { t: `${I.d.toFixed(3)} Å`, fs: 16, ml: 6 },
    { t: '2θ', fs: 16, color: T3, ml: 16 }, { t: I.tth ? `${I.tth.toFixed(2)}°` : '없음', fs: 16, ml: 6 }, { spacer: true },
    { t: I.extinct ? '소멸' : '허용 반사', fs: 14, w: 'semi-bold', color: I.extinct ? BAD : OK }], { paddingX: 4 });
}
// Miller 면: 지수 올리고 내리기 + 허용/소멸 · d · 2θ
function planeBox(d, compact = false) {
  const pv = planeView(d), I = pv.info;
  const step = j => col({ gap: 4, alignItems: 'center' },
    stepBtn(ChevronUp, () => { const h = [...S.hkl]; h[j] = Math.min(6, h[j] + 1); setPlane(h); }),
    // 숫자는 기준선 맞춤으로 아래로 조금 내려가므로 칸에 담는다 (아래 버튼과 겹치지 않게)
    new UI.Container({ height: 40, alignItems: 'center', justifyContent: 'center' }).add(
      txt(S.hkl[j] < 0 ? '-' + -S.hkl[j] : String(S.hkl[j]), { fontSize: 32, fontFamily: 'stix', lineHeight: 1.1, color: S.plane ? BAD : 'rgba(255,255,255,0.93)' })),
    stepBtn(ChevronDown, () => { const h = [...S.hkl]; h[j] = Math.max(-6, h[j] - 1); setPlane(h); }));
  const paren = c => txt(c, { fontSize: 32, color: T3, fontFamily: 'stix', lineHeight: 1.1 });
  const vals = col({ gap: 8, flexGrow: 1 });
  if (I) {
    vals.add(row({ gap: 0 }, new UI.Container({ borderRadius: 10, paddingX: 12, height: 34, alignItems: 'center', flexDirection: 'row', gap: 6,
      backgroundColor: I.extinct ? 'rgba(255,92,147,0.16)' : 'rgba(81,207,102,0.16)' }).add(
      ...(I.extinct ? [] : [new Check({ width: 18, height: 18, color: OK })]), txt(I.extinct ? '소멸' : '허용 반사', { fontSize: 14, fontWeight: 'semi-bold', color: I.extinct ? BAD : OK, lineHeight: 1.2 }))));
    vals.add(kv('d', `${I.d.toFixed(3)} Å`)); vals.add(kv('2θ', I.tth ? `${I.tth.toFixed(2)}°` : '—'));
  } else vals.add(txt(pv.line, { fontSize: 15, color: T2 }));
  return row({ gap: 24, alignItems: 'center', ...(compact ? {} : { backgroundColor: S2, borderRadius: 16, padding: 16 }) },
    row({ gap: 6 }, paren('('), step(0), step(1), step(2), paren(')')), vals);
}
// 고른 원자: 원소 기호 · 번호 · 좌표, 편집할 수 있으면 치환·삭제
function atomCard(P, d, a) {
  const ed = agent.edited(d), off = A.online === false, can = agent.editable(d);
  P.add(head(can ? '원자 편집' : '원자', () => scene3d.unpick?.()));
  P.add(line([...chemParts(a.el, 36, 'semi-bold'), { t: `${a.j + 1}번 원자`, fs: 15, color: T3, ml: 12 }, { spacer: true },
    { t: `(${a.f.map(x => ((x % 1 + 1) % 1).toFixed(3)).join(', ')})`, f: 'stix', fs: 16, color: T3 }]));
  if (!can) return;
  if (off) { P.add(txt('서버 연결 필요', { fontSize: 15, color: T2 })); return; }
  if (A.editing) { P.add(row({ gap: 10 }, spinner({ width: 18, height: 18, color: T2 }), txt('만드는 중…', { fontSize: 15, color: T2 }))); return; }
  const sc = ed ? 1 : agent.defaultScale(d), go = op => agent.editAtom(d, op, sc);
  P.add(sec('치환'));
  P.add(row({ gap: 8, flexWrap: 'wrap' },
    ...suggest(a.el, 7).map(el => { const b = new H.Button({ variant: 'secondary', size: 'lg', onClick: () => go({ op: 'sub', site: a.j, to: el }), paddingX: 0, width: 60 });
      b.add(T({ text: el, fontFamily: 'stix', fontSize: 22, lineHeight: 1.2 })); return b; }),
    btn('삭제', () => go({ op: 'vac', site: a.j }), { Icon: Trash2 })));
  if (!ed && sc > 1) P.add(box({ padding: 14 }, txt(`${sc}×${sc}×${sc} 사본에서 편집, 원본은 그대로`, { fontSize: 14, color: T2 })));
  if (ed) P.add(row({ gap: 10 }, btn('되돌리기', () => agent.undoEdit(d), { Icon: RotateCcw }), txt(`편집 ${d.extra.edit.ops.filter(o => o.op !== 'supercell').length}개`, { fontSize: 14, color: T3 })));
}
const kv = (a, b) => line([{ t: a, f: /^[A-Za-z]+$/.test(a) ? 'stixi' : 'pretendard', fs: 16, color: T3 }, { t: b, fs: 22, w: 'semi-bold', ml: a.length > 1 ? 10 : 18 }]);
const stepBtn = (Icon, onClick) => { const b = new UI.Container({ width: 56, height: 44, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
  hover: { backgroundColor: 'rgba(255,255,255,0.2)' }, active: { backgroundColor: 'rgba(255,255,255,0.3)' }, onClick, cursor: 'pointer' }); b.add(new Icon({ width: 20, height: 20, color: 'rgba(255,255,255,0.9)' })); return b; };

// 모아레: 꼬임각 (스틱 좌우로도 조절)
let tw = {};
function renderMoire(P) {
  P.add(head('꼬임각'));
  // 값 | − + (0.1°씩, 스틱 ←→로도 바뀐다). 큰 숫자와 주기는 같은 기준선
  const L = moirePeriod(cur().extra?.moire?.a || 2.46, S.twist);
  P.add(row({ gap: 8 }, line([{ t: S.twist.toFixed(2) + '°', fs: 36, w: 'semi-bold' }, { t: isFinite(L) ? `주기 ${L.toFixed(1)} Å` : '주기 없음', fs: 16, color: T2, ml: 14 }], { flexGrow: 1 }),
    row({ gap: 4, backgroundColor: S2, borderRadius: 999, padding: 2 }, iconBtn(Minus, () => setTwist(S.twist - 0.1)), iconBtn(Plus, () => setTwist(S.twist + 0.1)))));
  P.add(row({ gap: 8 }, ...[[1.08, '매직각 1.08°'], [5, '5°'], [21.79, '21.79°']].map(([v, t]) => btn(t, () => setTwist(v), { size: 'lg', on: Math.abs(S.twist - v) < .01 }))));
}
function updateTwist() { if (built && kindOf(cur() || {}) === 'moire') renderLeft(); }
// 공정 애니메이션 (ALD·스퍼터링): 제목, 단계, 지금 단계 설명, 재생 조작
function renderProc(P) {
  const st = scene3d.procState?.() || {}, pv = st.view;
  P.add(head(pv?.title || '공정', () => { S.proc = null; emitView(); }));
  if (pv?.sub) P.add(txt(pv.sub, { fontSize: 15, color: T3 }));
  if (!pv) { P.add(row({ gap: 10 }, spinner({ width: 18, height: 18, color: T2 }), txt('그리는 중…', { fontSize: 16, color: T2 }))); return; }
  const i = Math.max(0, st.phase);
  P.add(col({ gap: 6 }, ...(pv.phases || []).map((p, j) => new UI.Container({ borderRadius: 12, paddingX: 14, paddingY: 8, backgroundColor: j === i ? 'rgba(255,255,255,0.9)' : S2 })
    .add(txt(`${j + 1}  ${p.name}`, { fontSize: 15, fontWeight: 'semi-bold', color: j === i ? '#15181d' : T2, wordBreak: 'keep-all' })))));
  P.add(txt(pv.phases?.[i]?.text || '', { fontSize: 16 }));
  P.add(row({ gap: 8 }, btn(st.paused ? '재생' : '멈춤', () => scene3d.procPlay(st.paused), { Icon: st.paused ? Play : Pause }),
    btn('처음부터', () => scene3d.procRestart(), { Icon: RotateCcw })));
  const src = [pv.source, pv.note].filter(Boolean);
  if (src.length) P.add(txt(src.join('. '), { fontSize: 13, color: T3 }));
}
// 오비탈: 종류 고르기 + (분자 π MO면) 준위 앞뒤
function orbCard(P, d) {
  P.add(row({ justifyContent: 'space-between' }, txt('결정에 보이기', { color: T2 }),
    new H.Toggle({ checked: S.orb !== 'off', onCheckedChange: v => { S.orb = v ? (d.huckel ? 'mo' : 'hybrid') : 'off'; seen.orb = S.orb; emitView(); } })));
  const modes = [['hybrid', '혼성'], ...(d.orb.some(o => o?.p?.length) ? [['pi', 'π (p)']] : []), ...(d.huckel ? [['mo', 'π MO']] : [])];
  const card = col({ gap: 12 }, modes.length < 2 ? null : row({ gap: 8 }, ...modes.map(([m, t]) => btn(t, () => { S.orb = m; emitView(); }, { on: S.orb === m, grow: true }))));
  if (S.orb === 'mo' && d.huckel) {
    const n = moLevels(d).length;
    card.add(row({ gap: 10 }, iconBtn(ChevronDown, () => { S.mo = Math.max(0, S.mo - 1); emitView(); }),
      txt(moLabel(d, S.mo), { fontSize: 16, fontWeight: 'semi-bold', flexGrow: 1, textAlign: 'center' }),
      iconBtn(ChevronUp, () => { S.mo = Math.min(n - 1, S.mo + 1); emitView(); })));
  }
  if (ORB_NOTE[S.orb]) card.add(txt(ORB_NOTE[S.orb], { fontSize: FS.small, color: T3 }));
  P.add(card);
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
    // 창 높이는 고정: 머리 | 본문(남는 자리 전부, 질문과 답이 함께 넘어간다) | 말하기 버튼(맨 아래, 입력칸 자리)
    ai.head = row({ justifyContent: 'space-between', flexShrink: 0 }); P.add(ai.head);
    ai.body = col({ gap: 10, flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 }); P.add(ai.body);
    ai.mic = new H.Button({ variant: 'primary', size: 'lg', alignSelf: 'stretch', flexShrink: 0, onClick: () => agent.micToggle() });
    ai.icon = new H.ButtonIcon(); ai.label = T({ text: '', fontSize: 14, lineHeight: 20 / 14, fontWeight: 'semi-bold' }); ai.key = keycap('A', DARK);
    ai.mic.add(ai.icon, new H.ButtonLabel().add(ai.label), ai.key); P.add(ai.mic);
  }
  // 머리: 제목 | 소리 · 새 대화
  const hk = String(A.tts);
  if (ai.hk !== hk) { ai.hk = hk; clear(ai.head);
  ai.head.add(txt('AI', { fontSize: FS.title, fontWeight: 'semi-bold', lineHeight: 1.3 }),
    row({ gap: 4 },
      iconBtn(A.tts ? Volume2 : VolumeX, () => agent.toggleTTS(), A.tts),
      iconBtn(RotateCcw, () => agent.resetChat()))); }
  const busy = !!A.busy && !A.rec;
  ai.mic.setProperties({ variant: A.rec ? 'negative' : busy ? 'secondary' : 'primary' });
  const ik = A.rec ? 'rec' : busy ? 'busy' : 'mic';
  if (ai.iconKind !== ik) { ai.iconKind = ik; clear(ai.icon); ai.icon.add(A.rec ? new Square() : busy ? spinner() : new Mic()); }
  ai.label.setProperties({ text: A.rec ? '듣는 중' : busy ? vrText(A.busy) : '말하기' });
  ai.key.setProperties({ display: A.rec || busy ? 'none' : 'flex' });
  // 쓰는 중인 답: 글자만 바꾼다 (매번 새로 만들면 깜빡이고 스크롤이 처음으로 돌아간다)
  const live = A.busy ? agent.liveText() : '';
  if (live && ai.liveTxt && ai.liveQ === A.live?.q) {
    ai.liveTxt.setProperties({ text: vrText(live) }); ai.liveSay.setProperties({ text: vrText(A.busy) });
    // 맨 아래 따라가기: 글자 배치는 다음 프레임에 끝나므로 그때 끝으로 (위로 올려 읽고 있으면 그대로)
    requestAnimationFrame(() => { const sc = ai.liveSc; if (!sc) return;
      const max = sc.maxScrollPosition?.peek?.()?.[1] || 0, y = sc.scrollPosition.peek()?.[1] || 0;
      if (ai.follow) sc.scrollPosition.value = [0, max]; else if (max - y < 30) ai.follow = true; });
    return;
  }
  ai.liveTxt = null;
  const B = ai.body; clear(B);
  if (A.online === false) B.add(txt('AI 연결 안 됨', { fontSize: 14, color: '#ffd98a' }));
  if (A.err) B.add(row({ gap: 8, alignItems: 'flex-start' }, new TriangleAlert({ width: 16, height: 16, color: '#ff5a5f' }), txt(A.err, { fontSize: 14, color: '#ffb3b6', flexShrink: 1 })));
  const last = A.thread[A.thread.length - 1];
  if (A.busy && A.heard) {
    B.add(bubble(A.heard));
    if (live) {
      ai.liveQ = A.live?.q; ai.follow = true;
      ai.liveTxt = answerText(live);
      ai.liveSay = txt(A.busy, { fontSize: 14, color: T3, flexShrink: 0 });
      ai.liveSc = scroller({ ...FILL, onScroll: (x, y, pos, e) => { if (e || y < (pos.peek()?.[1] ?? 0)) ai.follow = false; } }).add(ai.liveTxt);
      B.add(ai.liveSc); B.add(ai.liveSay);
    }
    return;
  }
  if (!last) {
    B.add(sec('추천 질문'));
    for (const f of EXAMPLES) B.add(chip(f));
    return;
  }
  // 질문, 답, 화면에서 바뀐 것을 한 스크롤 칸에 (답이 본문 자리를 거의 다 쓴다)
  const sc = scroller({ ...FILL, gap: 12 });
  sc.add(bubble(last.q), answerText(last.a));
  if (last.changes?.length) sc.add(row({ gap: 14, flexWrap: 'wrap', flexShrink: 0 }, ...last.changes.slice(0, 4).map(c =>
    row({ gap: 6 }, new Check({ width: 14, height: 14, color: OK }), txt(c, { fontSize: 13, color: T3, lineHeight: 1.3 })))));
  B.add(sc);
  // 이어 물을 것: 짧은 알약 버튼을 줄바꿈으로
  // 짧은 것은 알약으로 한 줄에 여럿, 긴 것(창 폭의 절반을 넘을 만한 것)은 창 폭 목록 줄로 (글이 그 안에서 줄을 바꿔 창을 넘지 않는다)
  const fs = A.followups || [], short = fs.filter(f => f.length <= 16), long = fs.filter(f => f.length > 16);
  if (short.length) B.add(row({ gap: 8, flexWrap: 'wrap', flexShrink: 0 }, ...short.map(pill)));
  for (const f of long) B.add(chip(f));
}
const FILL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0, paddingRight: 10 };
const answerText = t => txt(t, { fontSize: 15, lineHeight: 1.6, textAlign: 'left', flexShrink: 0 });
// 알약: 짧은 이어 물을 것 (16자 이하라 창 폭을 넘지 않는다)
const pill = f => new H.Button({ variant: 'secondary', size: 'lg', borderRadius: 22, onClick: () => agent.ask(f) })
  .add(new H.ButtonLabel().add(T({ text: vrText(f), fontSize: 14 })));
// 이어 물을 것: Horizon secondary 버튼을 목록 줄처럼 (글은 왼쪽, 꺾쇠는 오른쪽, 길면 두 줄)
const chip = f => new H.Button({ variant: 'secondary', size: 'lg', alignSelf: 'stretch', justifyContent: 'space-between', borderRadius: 16, flexShrink: 0,
  height: 'auto', minHeight: 44, paddingY: 10, onClick: () => agent.ask(f) })
  .add(new H.ButtonLabel({ flexShrink: 1 }).add(T({ text: vrText(f), fontSize: 14, lineHeight: 1.4, textAlign: 'left' })), bIcon(ChevronRight));
const bubble = q => row({ justifyContent: 'flex-end', flexShrink: 0 }, new UI.Container({ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingX: 14, paddingY: 8, maxWidth: 340 }).add(txt(q, { fontSize: 14, color: T2 })));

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
  P.add(row({ justifyContent: 'space-between' }, txt('물질', { fontSize: 22, fontWeight: 'semi-bold' }),
    iconBtn(X, () => openPicker(false))));
  P.add(row({ gap: 4, backgroundColor: S2, borderRadius: 16, padding: 4, alignSelf: 'flex-start' },
    ...tabs.map(([t]) => btn(t, () => { pickTab = t; renderPicker(); }, { on: t === pickTab, variant: t === pickTab ? 'primary' : 'tertiary', width: 110 }))));
  const list = scroller({ maxHeight: 460, flexDirection: 'row', flexWrap: 'wrap', gap: 10 });
  for (const [x, i] of tabs.find(t => t[0] === pickTab)[1]) {
    const on = S.i === i, k = kindOf(x), fg = on ? '#15181d' : 'rgba(255,255,255,0.93)', fg2 = on ? 'rgba(21,24,29,0.6)' : T3;
    const it = new UI.Container({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingX: 14, width: 291, height: 56, borderRadius: 16, flexShrink: 0, cursor: 'pointer',
      backgroundColor: on ? 'rgba(255,255,255,0.92)' : S2, hover: { backgroundColor: on ? '#ffffff' : 'rgba(255,255,255,0.12)' }, onClick: () => { A.changed = null; openPicker(false); select(i); } });
    const f = formulaOf(x), ft = f ? (k === 'slab' ? shortName(x) : f) : '';
    // 긴 화학식(내 모델 등)은 글자를 줄이고 옆 설명을 뺀다: 칸(291)보다 넓으면 옆 글자와 겹쳤다
    const long = ft.replace(/[\d.]/g, '').length + ft.replace(/[^\d.]/g, '').length * 0.6 > 11;
    it.add(line([...(f ? chemParts(ft, long ? 20 : 26, undefined, fg) : [{ t: '그래핀 이중층', fs: 16, color: fg }]),
      ...(long ? [] : [{ t: k === 'bulk' ? firstName(x) : k === 'moire' ? '' : label(x).sub, fs: 13, color: fg2, ml: 10, shrink: true }]), { spacer: true },
      ...symParts(x, 18, fg2)], { flexGrow: 1, flexShrink: 1 }));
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
  for (const [k, v] of [['그립', '잡기'], ['스틱 ←→', moire ? '꼬임각' : '돌리기'], ['스틱 ↑↓', '확대, 글 넘기기'], ['A', '말하기']])
    P.add(row({ gap: 12 }, txt(k, { fontSize: 14, fontWeight: 'semi-bold', width: 80 }), txt(v, { fontSize: 14, color: T2 })));
}

// ---------- 광선이 닿은 원자: 강조 테 + 이름표 ----------
let ring, tip, tipEl, tipAct, tipKey = '';
function initHover(api) {
  ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.16, 48), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .95, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  ring.renderOrder = 20; ring.visible = false; api.scene.add(ring);
  tip = new THREE.Group(); tip.visible = false; api.scene.add(tip);
  tipEl = T({ text: '', fontFamily: 'stix', fontSize: 18, fontWeight: 'semi-bold', color: '#15181d' });
  tipAct = T({ text: '', fontSize: 14, color: '#4b5260' }, (0.6 + BASE_AT) * (18 - 14));   // 기준선을 원소 기호에 맞춤
  tip.ui = new UI.Container({ ...base, flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingX: 14, paddingY: 8, borderRadius: 14, backgroundColor: '#ffffff', anchorX: 'left', pointerEvents: 'none' });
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
function xrdChart(d, I, H = 210) {
  const W = CW, base = 28, X = t => (t - 10) / 80 * (W - 40) + 20;
  const chart = new UI.Container({ width: W, height: H, flexShrink: 0, positionType: 'relative' });
  for (let t = 10; t <= 90; t += 20) chart.add(T({ text: `${t}`, fontSize: 14, color: T3, positionType: 'absolute', positionLeft: X(t) - 14, positionBottom: 4 }));
  chart.add(new UI.Container({ positionType: 'absolute', positionLeft: 20, positionBottom: base, width: W - 40, height: 2, backgroundColor: 'rgba(255,255,255,0.25)' }));
  // 이름표: 센 피크부터 최대 5개, 이미 붙인 이름표와 겹치면 건너뛴다 (육방정 4지수 이름표가 길어 이웃끼리 겹쳤다). 고른 피크는 늘 붙인다
  const barH = p => Math.max(6, p.intensity / 100 * (H - base - 40)), lw = p => vrText(hklText(p.hkl, d).replace(/[() ]/g, '')).length * 8.6 + 6;
  const isOn = p => S.plane && I && Math.abs(p.d - I.d) < 2e-3;
  const top = [], boxes = [];
  for (const p of [...d.extra.xrd.peaks].sort((a, b) => isOn(b) - isOn(a) || b.intensity - a.intensity)) {
    if (top.length >= 5 && !isOn(p)) break;
    const bx = [X(p.two_theta) - lw(p) / 2, X(p.two_theta) + lw(p) / 2, barH(p)];
    if (!isOn(p) && boxes.some(b => bx[0] < b[1] + 4 && b[0] < bx[1] + 4 && Math.abs(b[2] - bx[2]) < 22)) continue;
    boxes.push(bx); top.push(p.two_theta);
  }
  // 바꾸기 전 패턴 (편집·완화한 구조): 흐린 굵은 막대를 뒤에 깐다
  const B = xrdBefore(d);
  if (B) {
    for (const q of B.peaks) chart.add(new UI.Container({ positionType: 'absolute', positionLeft: X(q.two_theta) - 5, positionBottom: base, width: 10, height: barH(q), borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' }));
    chart.add(T({ text: `흐린 막대: ${B.name}`, fontSize: 13, color: T3, positionType: 'absolute', positionLeft: 76, positionTop: 12 }));
  }
  for (const p of d.extra.xrd.peaks) {
    const on = isOn(p), h = barH(p), named = top.includes(p.two_theta) || on, cw = Math.max(28, named ? Math.ceil(lw(p)) : 0);
    // 끝의 피크는 칸을 그래프 안으로 당기고, 막대만 제 자리(2θ)로 옮긴다
    const left = Math.min(W - cw, Math.max(0, X(p.two_theta) - cw / 2)), off = X(p.two_theta) - (left + cw / 2);
    const hit = new UI.Container({ positionType: 'absolute', positionLeft: left, positionBottom: base, width: cw, height: H - base - 6,
      flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 9, borderRadius: 8, hover: { backgroundColor: 'rgba(255,255,255,0.08)' },
      onClick: () => (on ? setPlane(S.hkl, false) : setPlane(p.hkl)), cursor: 'pointer' });
    if (named) hit.add(T({ text: vrText(hklText(p.hkl, d).replace(/[() ]/g, '')), fontFamily: 'stix', fontSize: 16, fontWeight: on ? 'semi-bold' : 'normal', color: on ? '#ff8ab4' : T2, wordBreak: 'keep-all' }));
    hit.add(new UI.Container({ width: on ? 5 : 3, height: h, marginLeft: 2 * off, borderRadius: 1.5, backgroundColor: on ? '#ff8ab4' : 'rgba(255,255,255,0.9)' }));
    chart.add(hit);
  }
  // 소멸 반사 (격자는 허용, 구조인자 0): 바닥선 위 빈 동그라미. 누르면 그 면과 '소멸'을 보여 준다
  if (kindOf(d) === 'bulk') for (const g of ghostReflections(d, d.extra.xrd.peaks)) {
    const on = S.plane && I && Math.abs(g.d - I.d) < 2e-3;
    const gl = Math.min(W - 28, Math.max(0, X(g.two_theta) - 14)), goff = X(g.two_theta) - (gl + 14);
    chart.add(new UI.Container({ positionType: 'absolute', positionLeft: gl, positionBottom: base - 14, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', paddingLeft: Math.max(0, 2 * goff), paddingRight: Math.max(0, -2 * goff),
      borderRadius: 14, hover: { backgroundColor: 'rgba(255,255,255,0.08)' }, cursor: 'pointer', onClick: () => (on ? setPlane(S.hkl, false) : setPlane(g.hkl)) })
      .add(new UI.Container({ width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: on ? '#ff8ab4' : 'rgba(255,255,255,0.6)', backgroundColor: '#2b2d31' })));
  }
  if (S.plane && I?.extinct && I.tth >= 10 && I.tth <= 90) chart.add(new UI.Container({ positionType: 'absolute', positionLeft: X(I.tth) - 1, positionBottom: base, width: 3, height: H - base - 10, backgroundColor: 'rgba(229,36,109,0.6)' }));
  return chart;
}
function setMeasTab(d, mk) {
  if (S.msel?.hkl) S.plane = false;
  S.mtab = mk; S.msel = null; S.hlEl = null; S.zone = mk === 'saed' ? (S.zone || [0, 0, 1]) : null;
  if (mk !== 'xrd') agent.measure(d.mp, mk, S.zone); emitView();
}
// 측정 차트: measure.js가 다크 캔버스로 그린 그림 + 누를 곳(hits)마다 투명 버튼
// 그림 폭: 왼쪽 창 안쪽 폭(460 - 여백 40 - 스크롤 막대 자리 14 = 406)보다 작게 (넘치면 가로 스크롤 막대가 생긴다)
const CW = 400, CH = 250, CS = 2;
const eelsOne = {};   // 물질별로 고른 EELS 그래프 ('O K' | 'low')
function measCard(d) {
  const kind = S.mtab, m = MEAS[agent.measKey(d.mp, kind, S.zone)], card = col({ gap: 10, padding: 0, flexShrink: 0, width: CW });
  if (!m && (A.online !== false || agent.offlineHas('measure', agent.measKey(d.mp, kind, S.zone)))) agent.measure(d.mp, kind, S.zone);
  if (kind === 'saed') {
    const Z = (m && m !== 'loading' && m.zones) || [[0, 0, 1], [0, 1, 1], [1, 1, 1]], z = (S.zone || [0, 0, 1]).join();
    card.add(row({ gap: 6, flexWrap: 'wrap', flexShrink: 0 }, txt('빔', { fontSize: 15, color: T2, marginRight: 2 }),
      ...Z.map(v => { const b = btn(null, () => { S.zone = v; S.msel = null; agent.measure(d.mp, 'saed', v); emitView(); }, { on: v.join() === z, size: 'sm' });
        b.add(T({ text: `[${v.map(x => x < 0 ? '-' + -x : x).join('')}]`, fontFamily: 'stix', fontSize: 16, lineHeight: 1.2 })); return b; })));
  }
  if (A.online === false && (!m || m.error)) { card.add(txt('서버 연결 필요', { fontSize: 16, color: T2, padding: 20 })); return card; }
  if (!m || m === 'loading') { card.add(row({ gap: 10, padding: 20 }, spinner({ width: 18, height: 18, color: T2 }), txt('계산하는 중…', { fontSize: 16, color: T2 }))); return card; }
  if (m.error) { card.add(txt(m.error, { fontSize: 15, color: '#ff8ab4', padding: 20 })); return card; }
  // 데이터가 없으면(SEM 표면 에너지 없음 등) 그림 없이 안내 한 줄만
  if (kind === 'sem' && !m.wulff) { card.add(txt(m.note || '', { fontSize: 15, color: T2, padding: 20 })); return card; }
  // EELS: 그래프를 나란히 두지 않고 칩으로 하나씩 (저손실 | 흡수단마다). 고른 값은 큰 글씨 한 줄, 그래프는 g(r)·포논과 같은 lineChart
  if (kind === 'eels') { eelsBody(card, d, m); return card; }
  // 논리 폭 305 = 표시 폭 400의 0.76배 → 그림 속 글자가 1.3배 커진다
  const ch = CH;
  const { canvas, hits } = canvasChart(kind, m, S.msel, CW * CS, ch * CS, { hex: isHex(d), lw: 305 });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const box = new UI.Container({ width: CW, height: ch, flexShrink: 0, positionType: 'relative', borderRadius: 16, overflow: 'hidden' });
  box.add(new UI.Image({ src: tex, width: CW, height: ch, positionType: 'absolute', positionLeft: 0, positionTop: 0 }));
  for (const h of hits || []) {
    const [, a, v] = h.act.split(':');
    box.add(new UI.Container({ positionType: 'absolute', positionLeft: h.x / CS, positionTop: h.y / CS, width: Math.max(28, h.w / CS), height: Math.max(28, h.h / CS), borderRadius: 8,
      hover: { backgroundColor: 'rgba(255,255,255,0.12)' }, cursor: 'pointer', onClick: () => pickMeas(a, v) }));
  }
  card.add(box);
  const cap = S.msel?.hkl ? `(${S.msel.hkl.join(' ')}) 면 표시 중` : S.msel?.el ? `${S.msel.el} 원자 표시 중` : measCaption(kind, m);
  card.add(txt(cap, { fontSize: 14, color: T3, paddingX: 4 }));
  return card;
}
const niceStep = (span, n) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
function eelsBody(card, d, m) {
  const keys = ['low', ...(m.edges || []).map(e => `${e.el} ${e.edge}`)];
  const only = keys.includes(eelsOne[d.mp]) ? eelsOne[d.mp] : (keys[1] || 'low');
  card.add(row({ gap: 6, flexWrap: 'wrap' }, ...keys.map(k => {
    const on = k === only, b = btn(null, () => { eelsOne[d.mp] = k; const el = k === 'low' ? null : k.split(' ')[0]; S.msel = el ? { el } : null; S.hlEl = el; emitView(); }, { on, size: 'sm', variant: on ? 'primary' : 'secondary' });
    if (k === 'low') b.add(bLabel('저손실', {}, 'sm')); else { const [el, ed] = k.split(' '); b.add(line([{ t: el, f: 'stix', fs: 16, w: 'semi-bold' }, { t: ed, fs: 14, ml: 4 }])); }
    return b; })));
  const e = (m.edges || []).find(x => `${x.el} ${x.edge}` === only);
  if (e) {
    card.add(line([{ t: `${e.onset_eV.toFixed(1)} eV`, fs: 24, w: 'semi-bold', color: '#ff8ab4' }, { t: e.el, f: 'stix', fs: 16, color: T2, ml: 12 }, { t: `${e.edge} 흡수단`, fs: 15, color: T2, ml: 4 }], { paddingX: 4 }));
    const lo = e.x[0], hi = e.x[e.x.length - 1];
    card.add(lineChart({ xs: e.x, ys: e.y, x0: lo, x1: hi, step: niceStep(hi - lo, 4), H: 170, fill: true, vlines: [{ x: e.onset_eV, label: `흡수단 ${e.onset_eV.toFixed(1)} eV`, on: true }] }));
    card.add(axTitle('에너지 손실 (eV)'));
    card.add(txt('계산 스펙트럼, 실험과 수 eV 차이', { fontSize: 14, color: T3, paddingX: 4 }));
  } else {
    // 저손실: 자유전자(Drude) 플라즈몬 모양. 0 eV의 세로선은 투과 빔(영손실 피크)
    const Ep = m.plasmon?.E_eV || 15, hi = Math.ceil(Math.max(30, Ep * 2.2) / 10) * 10, G = Ep * .3, xs = [], ys = [];
    for (let i = 1; i <= 160; i++) { const x = 0.4 + (hi - 0.4) * i / 160; xs.push(x); ys.push(x * Ep * Ep * G / ((x * x - Ep * Ep) ** 2 + x * x * G * G)); }
    card.add(line([{ t: `${m.plasmon?.E_eV ?? '-'} eV`, fs: 24, w: 'semi-bold', color: '#ff8ab4' }, { t: '플라즈몬 (자유전자 근사)', fs: 15, color: T2, ml: 12 }], { paddingX: 4 }));
    card.add(lineChart({ xs, ys, x0: 0, x1: hi, step: niceStep(hi, 5), H: 170, fill: true,
      vlines: [{ x: 0, label: '투과 빔' }, { x: Ep, label: `플라즈몬 ${Ep} eV`, on: true }] }));
    card.add(axTitle('에너지 손실 (eV)'));
    card.add(txt('자유전자 근사, 산화물은 오차 큼', { fontSize: 14, color: T3, paddingX: 4 }));
  }
  if (m.missing?.length) card.add(txt(`흡수단 데이터 없음: ${m.missing.join(', ')}`, { fontSize: 14, color: T3, paddingX: 4 }));
}
function pickMeas(a, v) {
  if (a === 'hkl') { const h = v.split(',').map(Number), again = S.msel?.hkl?.join() === h.join(); S.msel = again ? null : { hkl: h }; S.hlEl = null; if (!again) { S.hkl = h; S.plane = true; } else S.plane = false; }
  else { const again = S.msel?.el === v; S.msel = again ? null : { el: v }; S.hlEl = again ? null : v; }
  emitView();
}
// aiState: AI 창 글(쓰는 중이면 그 글, 아니면 마지막 답)과 그 스크롤 위치 (tests/xr/quest_iwsdk.js)
const aiScroller = () => { let f = null; panels.right?.traverse(o => { if (!f && scrollers.has(o)) f = o; }); return ai.liveSc || f; };
export const vrDebug = () => ({ eels: k => { eelsOne[cur().mp] = k; renderLeft(); },
  aiState: () => { const sc = aiScroller(); return { text: A.busy ? agent.liveText() : (A.thread[A.thread.length - 1]?.a || ''), busy: !!A.busy,
    y: sc?.scrollPosition.peek()?.[1] || 0, max: sc?.maxScrollPosition?.peek?.()?.[1] || 0, rec: !!A.rec }; }, renderMs, root, panels, groups, pointers, ai, openPicker, showHint, setTab, tab: () => tab, calc, agent, openSec: (...k) => { openSec = new Set(k); renderLeft(); }, planeDial: v => { planeDial = v; renderLeft(); }, setCalc: calc.setCalc, openCalc: v => { vrCalc = v !== false; renderLeft(); renderStrip(); } });
