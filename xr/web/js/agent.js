// 서버 연결: /api/ask, /api/upload, /api/stt, /api/health (docs/api.md). 음성 녹음·읽어주기.
import { A, S, DATA, MEAS, cur, emit, store, addStructures, select, selectId, applyView, viewSnap, viewChanges } from './state.js';

const cmpCtx = () => { const c = S.cmp && DATA.find(x => x.mp === S.cmp); return c ? { compare: { mp: c.mp, name: c.name || c.formula } } : {}; };

// 측정 시뮬레이션 (MP 결정만): 결과는 MEAS에 캐시, 끝나면 'measure' 알림
export async function measure(mp, kind, zone) {
  if (!/^mp-\d+$/.test(mp || '') || kind === 'xrd') return null;
  const z = kind === 'saed' ? (zone || [0, 0, 1]) : null, key = `${mp}|${kind}|${z ? z.join(',') : ''}`;
  if (MEAS[key] && MEAS[key] !== 'loading' && !MEAS[key].error) return MEAS[key];
  if (MEAS[key] === 'loading') return null;
  MEAS[key] = 'loading'; emit('measure');
  try { MEAS[key] = await api(`/api/measure/${mp}?kind=${kind}${z ? `&zone=${z.join(',')}` : ''}`); }
  catch (e) { MEAS[key] = { error: /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없어 계산하지 못했습니다.' : e.message }; }
  emit('measure'); return MEAS[key];
}
export const measKey = (mp, kind, zone) => `${mp}|${kind}|${kind === 'saed' ? (zone || [0, 0, 1]).join(',') : ''}`;

const QS = new URLSearchParams(location.search);
const API = QS.get('api') || store.get('cx.api') || '';            // 기본: 같은 서버
if (QS.get('api')) store.set('cx.api', QS.get('api'));
let TOKEN = QS.get('token') || store.get('cx.token') || '';
if (QS.get('token')) store.set('cx.token', QS.get('token'));

async function api(path, opts = {}) {
  const headers = Object.assign({ 'ngrok-skip-browser-warning': '1' }, opts.headers);
  if (TOKEN) headers['X-App-Token'] = TOKEN;
  const r = await fetch(API + path, { ...opts, headers });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) {
    const t = prompt('서버 접속 토큰(APP_TOKEN)을 입력하세요');
    if (t) { TOKEN = t; store.set('cx.token', t); }
    throw new Error('접속 토큰이 필요합니다. 입력 후 다시 시도하세요.');
  }
  if (!r.ok) throw new Error(friendly(j.detail || j.error || `서버 오류 (HTTP ${r.status})`));
  return j;
}
// 서버가 돌려준 기술적 오류를 사용자가 할 일로 바꿔 보여 준다
function friendly(m) {
  if (/AuthenticationError|invalid.*(api|bearer|x-api-key)|401/i.test(m)) return 'AI 키가 올바르지 않습니다. 서버의 .env에서 ANTHROPIC_API_KEY를 확인하세요.';
  if (/Overloaded|529|rate.?limit|429/i.test(m)) return 'AI 서버가 잠시 바쁩니다. 몇 초 뒤 다시 물어보세요.';
  if (/timeout|timed out/i.test(m)) return 'AI 응답이 너무 오래 걸렸습니다. 다시 시도해 주세요.';
  if (/Materials Project|mp_api|MPRest/i.test(m)) return 'Materials Project 조회에 실패했습니다. MP_API_KEY와 인터넷 연결을 확인하세요.';
  return m;
}

export async function health() {
  try {
    const r = await fetch(API + '/api/health', { headers: { 'ngrok-skip-browser-warning': '1' } });
    const j = await r.json();
    A.online = !!j.ok; A.tokenRequired = !!j.token_required;
  } catch { A.online = false; }
  emit('agent');
}

const stripFollow = t => (t || '').split('\n').filter(l => !/^\W*다음\s*질문/.test(l.trim())).join('\n').trim();
const busy = msg => { A.busy = msg; A.err = ''; emit('agent'); };

function applyResponse(r, q) {
  if (r.session) { A.sid = r.session; store.set('cx.sid', r.session); }
  const before = viewSnap();
  addStructures(r.structures);
  if (r.show) selectId(r.show, { quiet: true });
  applyView(r.view);
  if (r.process) { S.proc = r.process; S.xrd = true; }       // 공정 애니메이션: 구조 대신 가운데에, 아래 판에 단계
  else if (r.view && Object.keys(r.view).length || r.show) S.proc = null;
  if (S.xrd && S.mtab !== 'xrd' && cur()) measure(cur().mp, S.mtab, S.zone);
  const answer = stripFollow(r.answer) || '(빈 답변)';
  const ch = viewChanges(before, viewSnap());      // 화면에서 바뀐 것: 답 아래 목록 + VR 도구 막대의 테
  A.changed = { keys: ch.keys, t: performance.now() };
  A.thread.push({ q, a: answer, changes: ch.list }); A.thread = A.thread.slice(-12);
  A.followups = (r.followups || []).slice(0, 3);
  emit('struct');
  speak(answer);
}

export async function ask(text) {
  text = (text || '').trim(); if (!text || A.busy) return;
  if (A.online === false) { await health(); if (!A.online) { A.err = 'AI 서버에 연결되지 않았습니다. 노트북에서 xr/server.py를 켜고 다시 시도하세요.'; return emit('agent'); } }
  stopSpeak(); A.heard = text; busy('생각하는 중…');
  const d = cur();
  try {
    const r = await api('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, session: A.sid, context: { id: d.mp, mp: d.mp, formula: d.formula, name: d.name, mode: S.mode, ...cmpCtx() } }) });
    A.busy = ''; applyResponse(r, text);
  } catch (e) { A.busy = ''; A.err = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없습니다. 노트북 서버와 네트워크를 확인하세요.' : e.message; emit('agent'); }
}

export async function upload(file, explain = true) {
  if (!file || A.busy) return;
  if (file.size > 2e6) { A.err = '파일이 2MB보다 큽니다.'; return emit('agent'); }
  A.heard = `파일 올림: ${file.name}`; busy(explain ? '구조 읽고 AI가 해석하는 중…' : '구조 읽는 중…');
  try {
    const fd = new FormData(); fd.append('file', file, file.name); fd.append('explain', explain ? 'true' : 'false');
    if (A.sid) fd.append('session', A.sid);
    const r = await api('/api/upload', { method: 'POST', body: fd });
    if (r.analysis && r.structures?.length) r.structures[r.structures.length - 1].analysis = r.analysis;
    A.busy = '';
    if (!r.show && r.structures?.length) r.show = r.structures[r.structures.length - 1].mp;
    applyResponse({ ...r, answer: r.answer || `${file.name}을(를) 불러왔습니다.` }, `파일: ${file.name}`);
  } catch (e) { A.busy = ''; A.err = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없어 파일을 열지 못했습니다.' : `${file.name}: ${e.message}`; emit('agent'); }
}

// ---------- 원자 직접 편집 (AI 없이): /api/edit ----------
// 편집한 구조는 extra.edit = {root, ops}와 _base(뿌리 구조)를 갖는다. 서버는 매번 뿌리 + ops 전체로 다시 만든다.
const baseOf = d => ({ mp: d.mp, formula: d.formula, source: d.source, kind: d.kind, lattice: d.lattice, species: d.species,
  frac: d.frac, bonds: d.bonds, highlight: d.highlight || [] });
const editHist = new Map();                       // id → 이전 판 payload (되돌리기를 바로 하려고)
export const editable = d => !!d && d.kind !== 'moire' && d.kind !== 'molecule' && Array.isArray(d.lattice);
export const edited = d => !!(d?.extra?.edit && d._base);
// 첫 편집의 초격자 기본값: 원자가 적은 결정은 2×2×2 (단위격자에서 한 개 바꾸면 농도가 너무 높다)
export const defaultScale = d => (d.kind === 'bulk' || d.kind === 'upload') && d.species.length * 8 <= 400 && d.species.length < 24 ? 2 : 1;
export async function editAtom(d, op, scale = 1) {
  if (A.editing) return;
  let base, ops, id = '';
  if (edited(d)) { base = d._base; ops = [...d.extra.edit.ops, op]; id = d.mp; }
  else {
    base = baseOf(d);
    // 새 편집본 id는 화면이 정한다 (새로고침 뒤 되살린 구조나 다른 서버 세션의 id와 겹치지 않게)
    for (let n = 1; ; n++) { const c = `${d.mp}/edit${n}`; if (!DATA.some(x => x.mp === c)) { id = c; break; } }
    ops = scale > 1 ? [{ op: 'supercell', scale: [scale, scale, scale] }, { ...op, root: true }] : [op];
  }
  return runEdit(base, ops, id, d);
}
export async function undoEdit(d) {
  if (!edited(d) || A.editing) return;
  const prev = editHist.get(d.mp)?.pop();
  if (prev) { addStructures([prev], { replace: true }); selectId(prev.mp); return persist(); }
  const ops = d.extra.edit.ops.slice(0, -1);
  if (!ops.some(o => o.op !== 'supercell')) {     // 첫 편집을 되돌리면 편집본을 없애고 원래 구조로
    const j = DATA.indexOf(d); if (j >= 0) DATA.splice(j, 1);
    editHist.delete(d.mp);
    const r = DATA.findIndex(x => x.mp === d._base.mp);
    select(r >= 0 ? r : 0); emit('data');
    return persist();
  }
  return runEdit(d._base, ops, d.mp, null);
}
async function runEdit(base, ops, id, prev) {
  A.editing = true; A.editErr = ''; emit('pick');
  try {
    const r = await api('/api/edit', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base, ops, id, session: A.sid || '' }) });
    if (r.session) { A.sid = r.session; store.set('cx.sid', r.session); }
    const p = r.structure; p._base = base;
    if (id && prev) { const h = editHist.get(id) || []; h.push(prev); editHist.set(id, h.slice(-30)); }
    addStructures([p], { replace: true }); selectId(p.mp);
    persist();
  } catch (e) {
    A.editErr = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없어 편집하지 못했습니다.' : e.message;
  } finally { A.editing = false; emit('pick'); }
}
// ---------- 물질 찾기 (AI 없이): /api/search → /api/structure ----------
// A.find = { q, busy, res, err } (왼쪽 목록이 그린다). 같은 검색어는 다시 묻지 않는다.
let findSeq = 0;
export async function findMP(q) {
  q = (q || '').trim();
  if (!q) { A.find = null; return emit('data'); }
  if (A.find?.q === q && (A.find.busy || A.find.res)) return;
  const seq = ++findSeq;
  A.find = { q, busy: true, res: null, err: '' }; emit('data');
  try {
    const r = await api('/api/search?q=' + encodeURIComponent(q));
    if (seq !== findSeq) return;
    A.find = { q, busy: false, res: r, err: '' };
  } catch (e) {
    if (seq !== findSeq) return;
    A.find = { q, busy: false, res: null, err: /fetch|NetworkError/i.test(e.message) ? '서버에 연결되지 않아 기본 결정에서만 찾았습니다.' : e.message };
  }
  emit('data');
}
export function clearFind() { findSeq++; A.find = null; emit('data'); }
export async function openMP(id) {
  const have = DATA.findIndex(d => d.mp === id);
  if (have >= 0) return select(have);
  if (A.opening) return;
  A.opening = id; emit('data');
  try {
    const p = await api('/api/structure/' + encodeURIComponent(id));
    p.found = true;                                     // 검색으로 연 것 (목록 '작업'에 들어감)
    addStructures([p]); selectId(p.mp);
  } catch (e) {
    A.err = `${id}를 열지 못했습니다: ${e.message}`; emit('agent');
  } finally { A.opening = ''; emit('data'); }
}

export let persist = () => { };
export const setPersist = f => { persist = f; };

export function resetChat() {
  Object.assign(A, { sid: null, heard: '', err: '', followups: [], thread: [] }); store.set('cx.sid', ''); emit('agent');
}

// ---------- 음성: MediaRecorder → 서버 Whisper ----------
let micStream = null, rec = null, chunks = [];
export let onHaptic = () => { };
export const setHaptic = f => { onHaptic = f; };
export async function micStart() {
  if (rec || A.busy) return; A.want = true; stopSpeak();
  try {
    micStream ??= await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    if (!A.want) return;                                   // 버튼을 이미 뗐다
    const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => window.MediaRecorder?.isTypeSupported(t)) || '';
    rec = new MediaRecorder(micStream, mt ? { mimeType: mt } : {}); chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), dur = performance.now() - A.t0; rec = null; A.rec = false; sendAudio(blob, dur); };
    rec.start(250); A.rec = true; A.err = ''; A.t0 = performance.now(); onHaptic(.6, 40); emit('agent');
  } catch (e) { A.want = false; A.err = '마이크를 쓸 수 없습니다. 브라우저의 마이크 권한과 https 주소인지 확인하세요.'; emit('agent'); }
}
export function micStop() { A.want = false; if (rec?.state === 'recording') { rec.stop(); onHaptic(.3, 30); } }
export const micToggle = () => (A.rec ? micStop() : micStart());
async function sendAudio(blob, dur) {
  if (dur < 400) { A.err = '너무 짧게 녹음됐습니다. 버튼을 누른 채로 말하세요.'; return emit('agent'); }
  busy('음성 인식 중…');
  try {
    const fd = new FormData(); fd.append('audio', blob, 'rec.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'));
    const r = await api('/api/stt', { method: 'POST', body: fd }); A.busy = '';
    if (!r.text) { A.err = '인식된 말이 없습니다. 다시 말해 주세요.'; return emit('agent'); }
    ask(r.text);
  } catch (e) { A.busy = ''; A.err = '음성 인식 오류: ' + e.message; emit('agent'); }
}

// ---------- 답변 읽어주기 (기기에 한국어 음성이 있을 때) ----------
export function speak(t) {
  if (!A.tts || !window.speechSynthesis) return; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR';
  const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith('ko')); if (v) u.voice = v;
  u.rate = 1.05; speechSynthesis.speak(u);
}
export function stopSpeak() { try { window.speechSynthesis?.cancel(); } catch { } }
export function toggleTTS() { A.tts = !A.tts; store.set('cx.tts', A.tts ? '1' : '0'); if (!A.tts) stopSpeak(); emit('agent'); }
