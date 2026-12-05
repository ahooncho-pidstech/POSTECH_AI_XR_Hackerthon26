// Quest 패널: 모두 Meta Horizon 디자인 시스템 부품(@pmndrs/uikit-horizon: Panel, Button, Toggle, Divider)으로.
// 크기 단위는 1 = 1.2 mm (pixelSize 0.0012): 0.9 m 앞 패널에서 Meta 기준 dp(1 m에서 1 mm)보다 조금 크게.
// Meta 권장: 본문 14dp 이상, 누르는 곳 48dp 이상. 버튼 글자는 Horizon 기본 크기 그대로.
// 왼쪽 = AI(질문·답·이어서 물어보기), 오른쪽 = 구조 고르기와 보기 옵션. 각 패널 아래 손잡이를 당기면 옮겨진다.
import { Container, Text } from '@pmndrs/uikit';
import * as H from '@pmndrs/uikit-horizon';
import { Mic, Square, LoaderCircle, Volume2, VolumeX, RotateCcw, ChevronRight, LocateFixed, TriangleAlert } from '@pmndrs/uikit-lucide';
import { S, A, DATA, cur, on, emit, select, setLevel, toggle, setPlane, kindOf, hasPlanes, hasSymmetry, hasPoly, label, sgText } from '../../web/js/state.js';
import { EXAMPLES } from '../../web/js/content.js';
import * as agent from '../../web/js/agent.js';

const FONTS = { pretendard: { normal: '../fonts/pretendard-regular.json', 'semi-bold': '../fonts/pretendard-semibold.json' } };
const T1 = 'rgba(255,255,255,0.94)', T2 = 'rgba(255,255,255,0.74)', T3 = 'rgba(255,255,255,0.56)', WARN = '#ffb38a';
// 글꼴에 없는 글자(이모지, 수학 빼기)는 바꾸거나 뺀다
const vt = s => String(s ?? '').replace(/−/g, '-').replace(/[\u{1F300}-\u{1FAFF}]/gu, '');
const text = (t, o = {}) => new Text({ text: vt(t), fontSize: 20, lineHeight: '150%', color: T1, ...o });
const row = (o = {}, ...kids) => { const c = new Container({ flexDirection: 'row', alignItems: 'center', gap: 12, ...o }); kids.forEach(k => k && c.add(k)); return c; };
const col = (o = {}, ...kids) => { const c = new Container({ flexDirection: 'column', gap: 12, ...o }); kids.forEach(k => k && c.add(k)); return c; };
const clear = c => { for (const k of [...c.children]) if (k.properties) { c.remove(k); k.dispose?.(); } };

function button(label, onClick, { variant = 'secondary', size = 'lg', Icon = null, grow = false, o = {} } = {}) {
  const b = new H.Button({ variant, size, onClick, gap: 10, ...(grow ? { flexGrow: 1, flexBasis: 0 } : {}), ...o });
  if (Icon) b.add(new H.ButtonIcon().add(new Icon({})));
  if (label) b.add(new H.ButtonLabel().add(text(label, { fontSize: 18, fontWeight: 'semi-bold', lineHeight: '120%', color: undefined })));
  return b;
}
function iconButton(Icon, onClick, variant = 'tertiary') {
  const b = new H.Button({ variant, size: 'lg', icon: true, onClick });
  b.add(new H.ButtonIcon().add(new Icon({})));
  return b;
}
export function panel(width) {
  return new H.Panel({ pixelSize: 0.0012, anchorY: 'bottom', width, padding: 24, gap: 16, flexDirection: 'column', fontFamilies: FONTS, fontFamily: 'pretendard', color: T1 });
}

// ---------- 왼쪽: AI ----------
const ai = {};
export function buildAI() {
  const P = panel(420);
  ai.formula = text('', { fontSize: 28, fontWeight: 'semi-bold', lineHeight: '120%' });
  ai.sub = text('', { fontSize: 15, color: T2, lineHeight: '130%' });
  ai.easy = button('쉽게', () => setLevel('easy'), { o: { flexShrink: 0 } }); ai.deep = button('자세히', () => setLevel('deep'), { o: { flexShrink: 0 } });
  P.add(row({ justifyContent: 'space-between', alignItems: 'flex-start' }, col({ gap: 4, flexShrink: 1 }, ai.formula, ai.sub),
    row({ gap: 8, flexShrink: 0 }, ai.easy, ai.deep, iconButton(RotateCcw, () => agent.resetChat()))));
  P.add(new H.Divider({}));
  // 답 칸: 내용이 길면 이 안에서만 넘어간다 (왼손 스틱 위아래, 또는 광선으로 끌기)
  ai.q = text('', { fontSize: 15, color: T3, lineHeight: '140%', flexShrink: 0 });
  ai.a = text('', { fontSize: 18, lineHeight: '160%', flexShrink: 0 });
  ai.say = text('', { fontSize: 14, color: T3, flexShrink: 0 });
  ai.scroll = col({ gap: 10, height: 230, overflow: 'scroll', paddingRight: 10, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3,
    onScroll: (x, y, pos, e) => { if (e) ai.follow = false; } }, ai.q, ai.a, ai.say);
  P.add(ai.scroll);
  ai.err = row({ gap: 8, alignItems: 'flex-start', display: 'none' }, new TriangleAlert({ width: 20, height: 20, color: WARN }), ai.errT = text('', { fontSize: 15, color: WARN, flexShrink: 1 }));
  P.add(ai.err);
  ai.chips = col({ gap: 8 }); P.add(ai.chips);
  // 아래 줄: 말하기(누르고 있는 동안 녹음하는 A·X 버튼과 같은 일), 답 깊이, 읽어 주기
  ai.mic = new H.Button({ variant: 'primary', size: 'lg', flexGrow: 1, flexShrink: 1, gap: 10, onClick: () => agent.micToggle() });
  ai.micIcon = new H.ButtonIcon(); ai.micLabel = text('', { fontSize: 18, wordBreak: 'keep-all', fontWeight: 'semi-bold', lineHeight: '120%', color: undefined });
  ai.mic.add(ai.micIcon, new H.ButtonLabel().add(ai.micLabel));
  ai.tts = new H.Button({ variant: 'tertiary', size: 'lg', icon: true, flexShrink: 0, onClick: () => agent.toggleTTS() }); ai.ttsIcon = new H.ButtonIcon(); ai.tts.add(ai.ttsIcon);
  P.add(row({ gap: 10 }, ai.mic, ai.tts));
  P.add(text('A 또는 X 버튼을 누른 채 말해도 됩니다. 왼손 스틱으로 답을 넘깁니다.', { fontSize: 14, color: T3, lineHeight: '140%' }));
  ai.panel = P;
  renderAI();
  on(k => { if (k === 'agent' || k === 'struct' || k === 'level') renderAI(); });
  return P;
}

let micState = '';
function renderAI() {
  const d = cur();
  if (d) { const l = label(d); ai.formula.setProperties({ text: vt(l.f) }); ai.sub.setProperties({ text: vt([l.sub, sgText(d.spacegroup)].filter(Boolean).join('  ')) }); }
  const busy = !!A.busy && !A.rec;
  const st = A.rec ? 'rec' : busy ? 'busy' : 'idle';
  if (st !== micState) {          // 아이콘은 상태가 바뀔 때만 갈아 끼운다
    micState = st; clear(ai.micIcon); ai.micIcon.add(new (A.rec ? Square : busy ? LoaderCircle : Mic)({}));
    ai.mic.setProperties({ variant: A.rec ? 'negative' : busy ? 'secondary' : 'primary' });
  }
  ai.micLabel.setProperties({ text: vt(A.rec ? '듣는 중' : busy ? A.busy : '말하기') });
  ai.easy.setProperties({ variant: S.level === 'easy' ? 'primary' : 'secondary' });
  ai.deep.setProperties({ variant: S.level === 'deep' ? 'primary' : 'secondary' });
  clear(ai.ttsIcon); ai.ttsIcon.add(new (A.tts ? Volume2 : VolumeX)({}));
  const err = A.online === false ? 'AI 서버에 연결되지 않았습니다.' : A.err;
  ai.err.setProperties({ display: err ? 'flex' : 'none' }); ai.errT.setProperties({ text: vt(err || '') });

  const live = A.busy ? agent.liveText() : '';
  const last = A.thread[A.thread.length - 1];
  let q = '', a = '', say = '', chips = [];
  if (A.busy) { q = A.heard || A.live?.q || ''; a = live; say = live ? A.busy : ''; }
  else if (last) { q = last.q; a = last.a; chips = (A.followups || []).slice(0, 3); }
  else { a = '무엇이든 물어보세요. 답에 맞춰 결정이 바뀝니다.'; chips = EXAMPLES.slice(0, 2); }
  if (ai.lastQ !== q) { ai.follow = true; ai.lastQ = q; ai.scroll.scrollPosition.value = [0, 0]; }
  ai.q.setProperties({ text: vt(q), display: q ? 'flex' : 'none' });
  ai.a.setProperties({ text: vt(a), color: A.busy && !live ? T3 : T1 });
  ai.say.setProperties({ text: vt(say), display: say ? 'flex' : 'none' });
  // 쓰는 중에는 맨 아래를 따라간다 (사용자가 위로 넘겨 읽고 있으면 그대로 둔다)
  if (A.busy && ai.follow) requestAnimationFrame(() => { const m = ai.scroll.maxScrollPosition.peek()?.[1]; if (m) ai.scroll.scrollPosition.value = [0, m]; });
  const key = chips.join('|');
  if (key !== ai.chipKey) {
    ai.chipKey = key; clear(ai.chips);
    for (const f of chips) {
      const b = new H.Button({ variant: 'secondary', size: 'lg', onClick: () => agent.ask(f), justifyContent: 'space-between', height: 'auto', minHeight: 52, paddingY: 10 });
      b.add(new H.ButtonLabel({ flexShrink: 1 }).add(text(f, { fontSize: 18, lineHeight: '135%', color: undefined, flexShrink: 1 })), new H.ButtonIcon().add(new ChevronRight({})));
      ai.chips.add(b);
    }
  }
}
// 시험용: 답 칸 상태
export const aiDebug = () => ({ text: ai.a.properties.peek().text || '', y: ai.scroll.scrollPosition.peek()?.[1] || 0, max: ai.scroll.maxScrollPosition.peek()?.[1] || 0, mic: ai.micLabel.properties.peek().text });
// 왼손 스틱: 답 칸 넘기기 (초당 최대 600 mm)
export function scrollAI(dy) {
  const m = ai.scroll?.maxScrollPosition.peek()?.[1]; if (!m) return;
  const y = ai.scroll.scrollPosition.peek()?.[1] || 0;
  ai.follow = false;
  ai.scroll.scrollPosition.value = [0, Math.max(0, Math.min(m, y + dy))];
}

// ---------- 오른쪽: 구조와 보기 ----------
const vw = {};
export function buildView({ recenter }) {
  const P = panel(360);
  P.add(row({ justifyContent: 'space-between' }, text('구조', { fontSize: 20, fontWeight: 'semi-bold' }), button('제자리', recenter, { variant: 'tertiary', Icon: LocateFixed })));
  vw.list = col({ gap: 8, height: 220, overflow: 'scroll', paddingRight: 10, scrollbarWidth: 6, scrollbarColor: 'rgba(255,255,255,0.3)', scrollbarBorderRadius: 3 });
  P.add(vw.list);
  P.add(new H.Divider({}));
  P.add(text('보기', { fontSize: 20, fontWeight: 'semi-bold' }));
  vw.opts = col({ gap: 4 }); P.add(vw.opts);
  vw.panel = P;
  renderList(); renderOpts();
  on(k => { if (k === 'struct' || k === 'data') renderList(); if (k === 'struct' || k === 'view') renderOpts(); });
  return P;
}
function renderList() {
  const key = DATA.map(d => d.mp).join('|') + '#' + S.i;
  if (key === vw.listKey) return; vw.listKey = key; clear(vw.list);
  DATA.forEach((d, i) => {
    if (kindOf(d) === 'moire' && !d.preset) return;
    const l = label(d), on = i === S.i;
    const b = new H.Button({ variant: on ? 'primary' : 'secondary', size: 'lg', onClick: () => select(i), justifyContent: 'flex-start', gap: 12, flexShrink: 0 });
    b.add(new H.ButtonLabel({ flexDirection: 'row', gap: 12, alignItems: 'center' }).add(
      text(l.f, { fontSize: 19, fontWeight: 'semi-bold', lineHeight: '120%', color: undefined }),
      text(l.sub || '', { fontSize: 16, lineHeight: '120%', color: undefined, opacity: 0.75 })));
    vw.list.add(b);
  });
}
const OPTS = [
  ['spin', '천천히 돌리기', () => true],
  ['cell', '단위포', d => kindOf(d) !== 'molecule'],
  ['bonds', '결합', () => true],
  ['poly', '배위 다면체', d => hasPoly(d)],
  ['sym', '대칭 요소', d => hasSymmetry(d)],
  ['plane', '면 (hkl)', d => hasPlanes(d)],
];
function renderOpts() {
  const d = cur(); if (!d) return;
  const shown = OPTS.filter(o => o[2](d));
  const key = shown.map(o => o[0]).join('|');
  if (key !== vw.optKey) {
    vw.optKey = key; clear(vw.opts); vw.tg = {};
    for (const [k, name] of shown) {
      const t = new H.Toggle({ onCheckedChange: v => setOpt(k, v) });
      vw.tg[k] = t;
      // 글자를 눌러도 켜고 끈다 (누르는 곳을 넓게)
      vw.opts.add(row({ justifyContent: 'space-between', height: 52, paddingX: 4, cursor: 'pointer', onClick: () => setOpt(k, !optOn(k)) }, text(name, { fontSize: 16 }), t));
    }
  }
  for (const [k, t] of Object.entries(vw.tg)) t.setProperties({ checked: optOn(k) });
}
const optOn = k => k === 'sym' ? !!(S.axes || S.mirrors) : k === 'plane' ? !!S.plane : !!S[k];
function setOpt(k, v) {
  if (optOn(k) === v) return;
  if (k === 'sym') { S.axes = v; S.mirrors = v; emit('view'); return; }
  if (k === 'plane') return setPlane(S.hkl.some(x => x) ? S.hkl : [1, 1, 1], v);
  toggle(k);
}
