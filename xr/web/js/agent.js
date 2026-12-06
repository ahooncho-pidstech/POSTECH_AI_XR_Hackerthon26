// 서버 연결: /api/ask, /api/upload, /api/stt, /api/health, /api/analyze, /api/select, /api/configs, /api/phonon (docs/api.md). 음성 녹음·읽어주기.
import { A, S, DATA, MEAS, ANAL, PHON, CFGS, cur, emit, store, addStructures, select, selectId, applyView, viewSnap, viewChanges } from './state.js';

const cmpCtx = () => { const c = S.cmp && DATA.find(x => x.mp === S.cmp); return c ? { compare: { mp: c.mp, name: c.name || c.formula } } : {}; };

// 측정 시뮬레이션 (MP 결정만): 결과는 MEAS에 캐시, 끝나면 'measure' 알림
export async function measure(mp, kind, zone) {
  if (!/^mp-[0-9a-z]+$/.test(mp || '') || kind === 'xrd') return null;
  const z = kind === 'saed' ? (zone || [0, 0, 1]) : null, key = `${mp}|${kind}|${z ? z.join(',') : ''}`;
  if (MEAS[key] && MEAS[key] !== 'loading' && !MEAS[key].error) return MEAS[key];
  if (MEAS[key] === 'loading') return null;
  MEAS[key] = 'loading'; emit('measure');
  try { MEAS[key] = (await offline('measure', key)) || await api(`/api/measure/${mp}?kind=${kind}${z ? `&zone=${z.join(',')}` : ''}`); }
  catch (e) { MEAS[key] = { error: /fetch|NetworkError/i.test(e.message) ? '서버에 연결되면 계산합니다.' : e.message }; }
  emit('measure'); return MEAS[key];
}
export const measKey = (mp, kind, zone) => `${mp}|${kind}|${kind === 'saed' ? (zone || [0, 0, 1]).join(',') : ''}`;

const QS = new URLSearchParams(location.search);
// 서버 주소: ?api= → 기기에 기억한 주소 → config.js(배포할 때 정함) → 같은 서버
const CFG = globalThis.CX_CONFIG || {};
const API = (QS.get('api') || store.get('cx.api') || CFG.api || '').replace(/\/$/, '');
if (QS.get('api')) store.set('cx.api', QS.get('api'));
// 토큰은 예전 APK·개인 서버용으로만 받는다. 사용자에게 묻지 않는다 (공개 서버는 요청 제한으로 막는다)
let TOKEN = QS.get('token') || store.get('cx.token') || '';
if (QS.get('token')) store.set('cx.token', QS.get('token'));

// 화면 파일의 뿌리: Quest 앱은 /quest/ 아래에서 돌아 '../'
let ROOT = '';
export const setRoot = r => { ROOT = r; };
// 미리 계산한 결과 (offline/index.json): 기본 구조의 측정·셀 분석·포논. 서버 없이도, 서버가 깨는 동안에도 바로 보인다
let OFF = null, OFFIX = null;
const offIndex = () => (OFF ||= fetch(ROOT + 'offline/index.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
  .then(ix => { OFFIX = ix; emit('agent'); return ix; }));
// 화면이 바로 판단할 때 쓰는 동기 버전 (목록을 받기 전에는 false)
export const offlineHas = (kind, key) => !!OFFIX?.[kind]?.[key];
export async function offline(kind, key) {
  const f = (await offIndex())[kind]?.[key];
  if (!f) return null;
  try { const r = await fetch(ROOT + 'offline/' + f); return r.ok ? await r.json() : null; } catch { return null; }
}
export async function hasOffline(kind, key) { return !!(await offIndex())[kind]?.[key]; }

async function api(path, opts = {}) {
  const headers = Object.assign({ 'ngrok-skip-browser-warning': '1' }, opts.headers);
  if (TOKEN) headers['X-App-Token'] = TOKEN;
  return handle(await fetch(API + path, { ...opts, headers }));
}
async function handle(r) {
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('서버가 이 앱의 접속을 받지 않습니다. 앱을 최신 버전으로 받아 주세요.');
  if (r.status === 429) throw new Error(j.error || '요청이 너무 많습니다. 잠시 뒤 다시 시도하세요.');
  // 서버가 자기 오류(detail)를 준 502는 그 내용을 보여 준다. 내용 없는 502·503은 잠든 서버(Space)가 깨는 중
  if ((r.status === 502 || r.status === 503) && !j.detail && !j.error) throw new Error('AI 서버가 깨어나는 중입니다. 1~2분 뒤 다시 시도하세요.');
  if (!r.ok) throw new Error(friendly(j.detail || j.error || `서버 오류 (HTTP ${r.status})`));
  return j;
}
// 서버가 돌려준 기술적 오류를 사용자가 할 일로 바꿔 보여 준다
function friendly(m) {
  if (/AuthenticationError|invalid.*(api|bearer|x-api-key)|401/i.test(m)) return 'AI 키가 올바르지 않습니다. 서버의 ANTHROPIC_API_KEY(.env 또는 Space Secrets)를 확인하세요.';
  if (/Overloaded|529|rate.?limit|429/i.test(m)) return 'AI가 바쁩니다. 잠시 후 다시 시도하세요.';
  if (/timeout|timed out/i.test(m)) return '응답 시간이 초과되었습니다. 다시 시도하세요.';
  if (/Materials Project|mp_api|MPRest/i.test(m)) return 'Materials Project에 연결할 수 없습니다.';
  return m;
}

export async function health() {
  offIndex();
  try {
    // 잠든 서버는 깨는 데 오래 걸린다: 10초 넘게 답이 없으면 일단 '연결 안 됨'으로 두고 30초마다 다시 본다
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
    const r = await fetch(API + '/api/health', { headers: { 'ngrok-skip-browser-warning': '1' }, signal: ac.signal }).finally(() => clearTimeout(t));
    const j = await r.json();
    A.online = !!j.ok; A.tokenRequired = !!j.token_required;
    A.relax = !!j.relax; A.mlip = j.mlip || ''; A.phonon = !!j.phonon;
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
  const answer = stripFollow(r.answer) || '답이 비어 있습니다.';
  const ch = viewChanges(before, viewSnap());      // 화면에서 바뀐 것: 답 아래 목록 + VR 도구 막대의 테
  A.changed = { keys: ch.keys, t: performance.now() };
  A.thread.push({ q, a: answer, changes: ch.list }); A.thread = A.thread.slice(-12);
  A.followups = (r.followups || []).slice(0, 3);
  emit('struct');
  speak(answer);
}

// 도구 이름 → 기다리는 동안 보일 말
const TOOL_SAY = { search_materials: '물질 찾는 중…', get_material: '구조 불러오는 중…', get_molecule: '분자 불러오는 중…', set_view: '화면 바꾸는 중…',
  make_defect: '결함 만드는 중…', make_slab: '표면 만드는 중…', make_supercell: '초격자 만드는 중…', make_moire: '모아레 만드는 중…',
  relax_structure: '원자 위치 푸는 중…', analyze_structure: '셀 분석 중…', xrd_pattern: 'XRD 계산 중…', simulate_measurement: '측정 흉내 내는 중…',
  search_recipes: '합성법 찾는 중…', show_process: '공정 준비 중…' };
// 답은 /api/ask/stream으로 글자가 오는 대로 보여 준다 (A.live). 스트리밍이 안 되는 서버면 /api/ask로.
let liveT = 0;
const liveEmit = (force) => { const n = performance.now(); if (force || n - liveT > 80) { liveT = n; emit('agent'); } };
// 글자 흘려 보이기: AI가 4초쯤 생각한 뒤 답 전체(약 350자)를 1초 안에 몰아 보낸다 (2026-12-05 실측, localhost도 같음).
// 그래서 받은 글(A.live.full)을 화면 글(A.live.a)로 조금씩 옮긴다: 초당 60자 또는 남은 글의 절반/초 중 빠른 쪽 → 몰려 와도 3~4초 안에 다 보인다.
let typeTimer = 0, typeLast = 0, typeAcc = 0;
const typeTick = () => {
  const L = A.live; if (!L) { clearInterval(typeTimer); typeTimer = 0; return; }
  const n = performance.now(), dt = (n - typeLast) / 1000; typeLast = n;
  const left = L.full.length - L.a.length; if (left <= 0) return;
  typeAcc += Math.max(60, left / 2) * dt;
  const k = Math.min(left, Math.floor(typeAcc)); if (k < 1) return;
  typeAcc -= k; L.a = L.full.slice(0, L.a.length + k); emit('agent');
};
const typeStart = () => { if (!typeTimer) { typeLast = performance.now(); typeAcc = 0; typeTimer = setInterval(typeTick, 80); } };
// 남은 글을 다 보일 때까지 기다린다 (최대 4초)
const typeDrain = async () => { const t0 = performance.now(); while (A.live && A.live.a.length < A.live.full.length && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 80)); };
export async function ask(text) {
  text = (text || '').trim(); if (!text || A.busy) return;
  if (A.online === false) { await health(); if (!A.online) { A.err = 'AI에 연결되지 않았습니다.'; return emit('agent'); } }
  stopSpeak(); A.heard = text; A.live = null; busy('생각하는 중…');
  const d = cur();
  const body = JSON.stringify({ text, session: A.sid, context: { id: d.mp, mp: d.mp, formula: d.formula, name: d.name, ...(inXR() ? { device: 'xr' } : {}), ...cmpCtx() } });
  const fail = e => { A.busy = ''; A.live = null; A.err = /fetch|NetworkError|network/i.test(e.message) ? '서버에 연결할 수 없습니다.' : e.message; emit('agent'); };
  try {
    const headers = { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': '1' };
    if (TOKEN) headers['X-App-Token'] = TOKEN;
    const r = await fetch(API + '/api/ask/stream', { method: 'POST', headers, body });
    if (r.status === 404 || r.status === 405 || !r.body) {      // 예전 서버
      const j = await api('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      A.busy = ''; return applyResponse(j, text);
    }
    if (!r.ok) return void await handle(r);      // 401(토큰)·429 등은 api()와 같게 처리 (오류를 던진다)
    const rd = r.body.getReader(), dec = new TextDecoder();
    let buf = '', step = -1, done = null;
    A.live = { q: text, a: '', full: '' };
    for (;;) {
      const { value, done: end } = await rd.read();
      if (value) buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.t === 'text') {
          if (m.s !== step) { step = m.s; A.live.a = ''; A.live.full = ''; }       // 도구를 부른 뒤 새로 쓰는 답이면 앞 글은 지운다
          A.live.full += m.d; if (A.busy !== '답하는 중…') { A.busy = '답하는 중…'; liveEmit(true); }
          typeStart();
        } else if (m.t === 'tool') { A.busy = TOOL_SAY[m.name] || '자료 찾는 중…'; liveEmit(true); }
        else if (m.t === 'structs') {           // 답보다 먼저 3D에 띄운다
          if (m.structures?.length) { addStructures(m.structures); selectId(m.structures[m.structures.length - 1].mp, { quiet: true }); emit('struct'); }
        } else if (m.t === 'done') done = m;
        else if (m.t === 'error') throw new Error(friendly(m.detail || `서버 오류 (HTTP ${m.status})`));
      }
      if (end) break;
    }
    if (!done) throw new Error('답이 중간에 끊겼습니다. 다시 시도하세요.');
    await typeDrain();
    A.busy = ''; A.live = null; applyResponse(done, text);
  } catch (e) { fail(e); }
}
// 쓰는 중인 답에서 '다음 질문:' 줄은 감춘다
export const liveText = () => (A.live?.a || '').split('\n').filter(l => !/^\W*다음\s*질/.test(l.trim())).join('\n').trim();

export async function upload(file, explain = true) {
  if (!file || A.busy) return;
  if (file.size > 2e6) { A.err = '파일이 2MB보다 큽니다.'; return emit('agent'); }
  A.heard = file.name; busy('여는 중…');
  try {
    const fd = new FormData(); fd.append('file', file, file.name); fd.append('explain', explain ? 'true' : 'false');
    if (A.sid) fd.append('session', A.sid);
    const r = await api('/api/upload', { method: 'POST', body: fd });
    if (r.analysis && r.structures?.length) r.structures[r.structures.length - 1].analysis = r.analysis;
    A.busy = '';
    if (!r.show && r.structures?.length) r.show = r.structures[r.structures.length - 1].mp;
    applyResponse({ ...r, answer: r.answer || '파일을 열었습니다.' }, `파일: ${file.name}`);
  } catch (e) { A.busy = ''; A.err = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없습니다.' : `${file.name}: ${e.message}`; emit('agent'); }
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
    ops = scale > 1 ? [{ op: 'supercell', scale: [scale, scale, scale] }, ...(op.sel || op.op === 'strain' || op.op === 'insert' ? [op] : [{ ...op, root: true }])] : [op];
  }
  return runEdit(base, ops, id, d);
}
export async function editNew(d, ops) {
  if (A.editing) return;
  const base = baseOf(d);
  let id = '';
  for (let n = 1; ; n++) { const c = `${d.mp}/cfg${n}`; if (!DATA.some(x => x.mp === c)) { id = c; break; } }
  return runEdit(base, ops, id, null);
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
    S.selSites = [];
    addStructures([p], { replace: true }); selectId(p.mp);
    persist();
  } catch (e) {
    A.editErr = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없습니다.' : e.message;
  } finally { A.editing = false; emit('pick'); }
}
// ---------- 구조 완화 (/api/relax, MLIP): 고정 셀 또는 셀까지 완화 ----------
export const relaxable = d => !!A.relax && editable(d) && !d.extra?.relax;
export async function relaxStructure(d, relaxCell = false) {
  if (A.relaxing || !relaxable(d)) return;
  A.relaxing = d.mp; A.relaxErr = ''; emit('relax');
  try {
    const ex = d.extra || {};
    const base = { ...baseOf(d), name: d.name, extra: { vacancies: ex.vacancies, changes: ex.changes, delta: ex.delta } };
    const r = await api('/api/relax', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base, relax_cell: !!relaxCell, session: A.sid || '' }) });
    if (r.session) { A.sid = r.session; store.set('cx.sid', r.session); }
    addStructures([r.structure]); selectId(r.structure.mp);
    persist();
  } catch (e) {
    A.relaxErr = /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없습니다.' : e.message;
  } finally { A.relaxing = null; emit('relax'); }
}
// ---------- 셀 정밀 분석 (/api/analyze, AI 없이) ----------
export async function analyzeStructure(d, force = false) {
  if (!editable(d)) return null;
  if (!force && ANAL[d.mp] && ANAL[d.mp] !== 'loading' && !ANAL[d.mp].error) return ANAL[d.mp];
  if (ANAL[d.mp] === 'loading') return null;
  ANAL[d.mp] = 'loading'; emit('anal');
  try {
    ANAL[d.mp] = (!edited(d) && await offline('analyze', d.mp)) || await api('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base: baseOf(d) }) });
  } catch (e) {
    ANAL[d.mp] = { error: /fetch|NetworkError/i.test(e.message) ? '서버에 연결되면 계산합니다.' : e.message };
  }
  emit('anal'); return ANAL[d.mp];
}
// ---------- 규칙 기반 원자 고르기 미리보기 (/api/select, AI 없이) ----------
export async function selectAtoms(d, sel, opts = {}) {
  if (!editable(d)) return null;
  try {
    const r = await api('/api/select', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base: baseOf(d), sel, ...opts }) });
    S.selSites = r.sites || [];
    emit('sel'); return r;
  } catch (e) {
    A.editErr = e.message; emit('pick'); return null;
  }
}
// ---------- 대칭 배치 나열 + MLIP 에너지 순위 (/api/configs, AI 없이) ----------
export async function enumerateConfigs(d, { sel, op = 'sub', to = '', n = 2, rank = false, scale = 1, temp_k = 300, key = '' } = {}) {
  if (!editable(d)) return null;
  const prev = CFGS[d.mp];
  CFGS[d.mp] = { ...(prev && !prev.error && prev.key === key ? prev : {}), key, loading: true, ranking: !!rank, error: '' };
  emit('cfg');
  try {
    let target = d, workBase = baseOf(d);
    // 초격자 배수가 2 이상이면 먼저 초격자를 만든 뒤 그 위에서 대칭 배치를 나열한다
    if (scale > 1) {
      const er = await api('/api/edit', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base: workBase, ops: [{ op: 'supercell', scale: [scale, scale, scale] }], session: A.sid || '' }) });
      target = er.structure; workBase = baseOf(target);
    }
    const r = await api('/api/configs', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base: workBase, sel, op, to, n, rank, temp_k }) });
    CFGS[d.mp] = { ...r, key, sel, op, to, n, scale, workBase, rootMp: d.mp, loading: false, ranking: false };
  } catch (e) {
    CFGS[d.mp] = { key, error: /fetch|NetworkError/i.test(e.message) ? '서버에 연결할 수 없습니다.' : e.message, loading: false };
  }
  emit('cfg'); return CFGS[d.mp];
}
export async function openConfig(d, cfg, meta) {
  const opObj = meta.op === 'vac' ? { op: 'vac', sel: { idx: cfg.sites } } : { op: 'sub', sel: { idx: cfg.sites }, to: meta.to };
  const ops = meta.scale > 1 ? [{ op: 'supercell', scale: [meta.scale, meta.scale, meta.scale] }, opObj] : [opObj];
  return editNew(d, ops);
}
// ---------- 포논 진동 (/api/phonon, phonopy + MLIP) ----------
export async function computePhonon(d, supercell = null) {
  if (!editable(d)) return null;
  // 기본 구조는 미리 계산한 결과를 먼저 쓴다 (서버 없이도 진동이 보인다)
  const off = !edited(d) && !supercell && await hasOffline('phonon', d.mp);
  if (!off && !A.phonon) return null;
  if (PHON[d.mp] === 'loading') return null;
  PHON[d.mp] = 'loading'; emit('phonon');
  try {
    const r = (off && await offline('phonon', d.mp)) || await api('/api/phonon', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base: baseOf(d), ...(supercell ? { supercell } : {}) }) });
    PHON[d.mp] = r;
    // 허수 모드가 있으면 첫 허수 모드, 아니면 가장 센 광학 모드를 바로 선택
    const im = r.modes.find(m => m.imaginary);
    const opt = [...r.modes].reverse().find(m => !m.acoustic);
    S.phMode = im ? im.i : (opt ? opt.i : -1);
    S.phPlay = true; S.spin = false;
  } catch (e) {
    PHON[d.mp] = { error: /fetch|NetworkError/i.test(e.message) ? '서버에 연결되면 계산합니다.' : e.message };
  }
  emit('phonon'); return PHON[d.mp];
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
    A.find = { q, busy: false, res: null, err: /fetch|NetworkError/i.test(e.message) ? '오프라인에서는 기본 결정만 검색합니다.' : e.message };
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
    A.err = `열 수 없습니다. ${e.message}`; emit('agent');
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
// 헤드셋 안(XR 세션)에서 물으면 서버가 답을 더 짧게 한다 (패널 글자는 읽기 힘들고 귀로 듣는다)
let inXR = () => false;
export const setInXR = f => { inXR = f; };
// 마이크는 한 번 열면 계속 쓴다 (누를 때마다 열면 기기가 매번 권한을 묻고, VR 안에서 뜬 권한 창은 VR과 부딪친다).
// 트랙이 끝났으면(기기가 잠들었다 깨는 등) 다시 연다.
const liveMic = s => !!s && s.getAudioTracks().some(t => t.readyState === 'live');
const openMic = () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
export async function micPermission() {
  try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch { return 'unknown'; }
}
// VR에 들어가기 전에 부른다: 권한 창은 VR 밖에서 한 번만
export async function micWarm(quiet = false) {
  if (liveMic(micStream)) return true;
  try { micStream = await openMic(); return true; }
  catch (e) { if (quiet) return false; A.err = e?.name === 'NotAllowedError' ? '마이크가 막혀 있습니다. 브라우저 사이트 설정에서 마이크를 허용하세요.' : '마이크를 열 수 없습니다.'; emit('agent'); return false; }
}
export async function micStart() {
  if (rec || A.busy) return; A.want = true; stopSpeak();
  try {
    if (!liveMic(micStream)) micStream = await openMic();
    if (!A.want) return;                                   // 버튼을 이미 뗐다
    const mt = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => window.MediaRecorder?.isTypeSupported(t)) || '';
    rec = new MediaRecorder(micStream, mt ? { mimeType: mt } : {}); chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), dur = performance.now() - A.t0; rec = null; A.rec = false; sendAudio(blob, dur); };
    rec.start(250); A.rec = true; A.err = ''; A.t0 = performance.now(); onHaptic(.6, 40); emit('agent');
  } catch (e) { A.want = false; A.err = '마이크를 사용할 수 없습니다. 브라우저 권한을 확인하세요.'; emit('agent'); }
}
export function micStop() { A.want = false; if (rec?.state === 'recording') { rec.stop(); onHaptic(.3, 30); } }
export const micToggle = () => (A.rec ? micStop() : micStart());
async function sendAudio(blob, dur) {
  if (dur < 400) { A.err = '버튼을 누른 채로 말하세요.'; return emit('agent'); }
  busy('알아듣는 중…');
  try {
    const fd = new FormData(); fd.append('audio', blob, 'rec.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'));
    const r = await api('/api/stt', { method: 'POST', body: fd }); A.busy = '';
    if (!r.text) { A.err = '잘 듣지 못했습니다. 다시 말해 주세요.'; return emit('agent'); }
    ask(r.text);
  } catch (e) { A.busy = ''; A.err = '음성을 인식할 수 없습니다.'; emit('agent'); }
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
