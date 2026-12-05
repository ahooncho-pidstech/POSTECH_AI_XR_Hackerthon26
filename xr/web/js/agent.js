// 서버 연결: /api/ask, /api/upload, /api/stt, /api/health (docs/api.md). 음성 녹음·읽어주기.
import { A, S, DATA, cur, emit, store, addStructures, selectId, applyView } from './state.js';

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
  addStructures(r.structures);
  if (r.show) selectId(r.show, { quiet: true });
  applyView(r.view);
  const answer = stripFollow(r.answer) || '(빈 답변)';
  A.thread.push({ q, a: answer }); A.thread = A.thread.slice(-12);
  A.followups = (r.followups || []).slice(0, 3);
  emit('struct');
  speak(answer);
}

export async function ask(text) {
  text = (text || '').trim(); if (!text || A.busy) return;
  if (A.online === false) { await health(); if (!A.online) { A.err = 'AI 서버에 연결되지 않았습니다. 노트북에서 xr/server.py를 켜고 다시 시도하세요.'; return emit('agent'); } }
  stopSpeak(); A.heard = text; busy('생각하는 중… (자료 조회·설명 작성)');
  const d = cur();
  try {
    const r = await api('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, session: A.sid, context: { id: d.mp, mp: d.mp, formula: d.formula, name: d.name, mode: S.mode } }) });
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
  } catch (e) { A.busy = ''; A.err = '파일을 읽지 못했습니다: ' + e.message; emit('agent'); }
}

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
