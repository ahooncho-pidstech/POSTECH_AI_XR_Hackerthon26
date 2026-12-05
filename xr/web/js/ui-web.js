// 웹 화면 (PC·태블릿·휴대폰). 상태(state.js)를 그려 주고, 누르면 상태를 바꾼다.
import ICONS from '../vendor/icons.js';
import { S, A, DATA, cur, on, emit, select, setMode, toggle, setPlane, setTwist, kindOf, KIND, hasXRD, hasPlanes, hasSymmetry,
  facts, planeView, displayName } from './state.js';
import { LESSONS, EXAMPLES, BUILD_ACTIONS, WELCOME, SUBTITLE } from './content.js';
import { hklText, moirePeriod, isHex } from './science.js';
import * as agent from './agent.js';

export const ic = (n, s = 18, cls = '') => `<svg class="i ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
let scene3d, ui = { left: 'lib', lesson: null };
const phone = matchMedia('(max-width: 760px)'), narrow = matchMedia('(max-width: 1180px)');

export function initWeb(sceneApi) {
  scene3d = sceneApi;
  $('subtitle').textContent = SUBTITLE;
  $('send').innerHTML = ic('arrow-up', 18);
  $('bvr').querySelector('.ic').innerHTML = ic('glasses', 18);
  $('bar').querySelector('.ic').innerHTML = ic('scan-eye', 18);
  document.addEventListener('click', onClick);
  $('askForm').addEventListener('submit', e => { e.preventDefault(); const q = $('q'); agent.ask(q.value); q.value = ''; });
  setupMic(); setupUpload();
  phone.addEventListener('change', renderAll); narrow.addEventListener('change', renderAll);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(renderDrawer, 120); });
  on(kind => {
    if (kind === 'agent') return renderAI(), renderServer();
    if (kind === 'twist' || kind === 'twist-live') return updateTwist();
    if (kind === 'view') { renderTools(); renderDrawer(); renderLegend(); if (ui.left === 'info') renderInfo(); return; }
    renderAll();
  });
  renderAll();
}

function renderAll() {
  renderMode(); renderTabs(); renderLib(); renderInfo(); renderTitle(); renderTools(); renderLegend(); renderDrawer(); renderAI(); renderServer();
}

// ---------- 상단 ----------
function renderMode() {
  document.body.dataset.mode = S.mode;
  $('modeSeg').innerHTML = [['class', 'graduation-cap', '수업'], ['research', 'flask-conical', '연구']]
    .map(([m, i, t]) => `<button role="tab" aria-selected="${S.mode === m}" class="${S.mode === m ? 'on' : ''}" data-act="mode:${m}">${ic(i, 16)}<span>${t}</span></button>`).join('');
}
function renderServer() {
  const el = $('srv'); el.className = 'pill ' + (A.online ? 'on' : A.online === false ? 'off' : '');
  el.querySelector('.txt').textContent = A.online ? 'AI 연결됨' : A.online === false ? 'AI 오프라인' : '연결 확인 중';
  el.title = A.online ? 'AI 서버에 연결되어 있습니다' : 'AI 서버에 연결되지 않았습니다. 기본 결정·예시 모델은 그대로 볼 수 있습니다.';
}
export function setXRButtons({ vr, ar }) {
  $('bvr').disabled = !vr; $('bar').disabled = !ar;
  if (!vr) $('bvr').title = 'WebXR(VR)을 지원하는 기기에서 켜집니다 (Meta Quest 브라우저)';
}

// ---------- 탭 (왼쪽 패널 / 좁은 화면의 시트) ----------
function sheetPages() {
  const d = cur(), pages = [['ai', 'sparkles', 'AI 조교'], ['lib', 'list', '구조'], ['info', 'info', '정보']];
  if (phone.matches) { if (kindOf(d) === 'moire') pages.push(['xrd', 'blend', '꼬임각']); else if (hasXRD(d)) pages.push(['xrd', 'chart-column', 'XRD']); else if (hasPlanes(d)) pages.push(['xrd', 'layers', '면']); }
  return pages;
}
function renderTabs() {
  let sheet = document.body.dataset.sheet;
  const pages = sheetPages();
  if (!pages.some(p => p[0] === sheet)) sheet = document.body.dataset.sheet = 'ai';
  $('sheetTabs').innerHTML = pages.map(([k, i, t]) => `<button class="${sheet === k ? 'on' : ''}" data-act="sheet:${k}">${ic(i, 16)}${t}</button>`).join('');
  if (narrow.matches && sheet !== 'ai') ui.left = sheet;
  $('leftTabs').innerHTML = [['lib', 'list', '구조'], ['info', 'info', '정보']]
    .map(([k, i, t]) => `<button class="${ui.left === k ? 'on' : ''}" data-act="left:${k}">${ic(i, 16)}${t}</button>`).join('');
  $('pg-lib').hidden = ui.left !== 'lib'; $('pg-info').hidden = ui.left !== 'info'; $('pg-xrd').hidden = ui.left !== 'xrd';
  placeDrawer();
}
function placeDrawer() {
  const dr = $('drawer');
  if (phone.matches) { if (dr.parentElement.id !== 'pg-xrd') $('pg-xrd').appendChild(dr); dr.classList.add('in-sheet'); }
  else if (dr.parentElement.id !== 'viewport') { $('viewport').appendChild(dr); dr.classList.remove('in-sheet'); }
}

// ---------- 구조 목록 ----------
const dots = d => `<span class="dots">${[...new Set(d.species)].slice(0, 5).map(e => `<i style="background:${d.colors?.[e] || '#ccc'}"></i>`).join('')}</span>`;
const tile = (d, i) => `<button class="tile ${S.i === i ? 'on' : ''}" data-act="sel:${i}" title="${esc(d.name)}"><b>${esc(d.key || d.formula)}</b><small>${esc(d.name.replace(/\s*\(.*\)$/, ''))}</small>${dots(d)}</button>`;
const rowItem = (d, i) => {
  const k = kindOf(d), sub = k === 'moire' ? `꼬임각 ${d.extra.moire.angle}°` : `${KIND[k]?.label || k} · 원자 ${d.species.length}개`;
  return `<button class="row-item ${S.i === i ? 'on' : ''}" data-act="sel:${i}"><span class="ico">${ic(KIND[k]?.icon || 'box', 18)}</span><span style="min-width:0"><b>${esc(displayName(d))}</b><small>${esc(sub)}</small></span></button>`;
};
function renderLib() {
  const idx = DATA.map((d, i) => [d, i]);
  const bulk = idx.filter(([d]) => d.preset && kindOf(d) === 'bulk');
  const demos = idx.filter(([d]) => d.preset && kindOf(d) !== 'bulk');
  const mine = idx.filter(([d]) => !d.preset);
  let h = '';
  if (S.mode === 'class') {
    h += `<div class="sec">수업 시나리오</div>` + LESSONS.map(L => `<button class="lesson ${ui.lesson === L.id ? 'on' : ''}" data-act="lesson:${L.id}"><span class="tag">${esc(L.tag)}</span><b>${esc(L.title)}</b><span>${esc(L.line)}</span></button>`).join('');
    h += `<div class="sec">기본 결정 <span>${bulk.length}</span></div><div class="tiles">${bulk.map(([d, i]) => tile(d, i)).join('')}</div>`;
    h += `<div class="sec">2D 소재</div>` + demos.filter(([d]) => kindOf(d) === 'moire').map(([d, i]) => rowItem(d, i)).join('');
    if (mine.length) h += `<div class="sec">AI가 띄운 구조</div>` + mine.map(([d, i]) => rowItem(d, i)).join('');
  } else {
    h += `<div class="sec">구조 파일 올리기</div><label class="drop" id="drop" data-act="upload" tabindex="0">${ic('upload', 22)}<b>CIF · POSCAR · XYZ 파일</b><small>끌어다 놓거나 눌러서 고르기 (2MB, 원자 400개까지)</small></label>`;
    h += `<div class="sec">AI로 만들기 <span>${A.online ? '' : '서버 연결 필요'}</span></div><div class="actions">${BUILD_ACTIONS.map((b, j) => `<button class="action" data-act="build:${j}" ${A.online === false ? 'disabled' : ''}>${ic(b.icon, 16)}${esc(b.label)}</button>`).join('')}</div>`;
    h += `<div class="sec">내 구조</div>` + (mine.length ? mine.map(([d, i]) => rowItem(d, i)).join('') : `<p class="empty">아직 없습니다. 파일을 올리거나 AI에게 만들어 달라고 해 보세요.</p>`);
    h += `<div class="sec">예시 모델</div>` + demos.map(([d, i]) => rowItem(d, i)).join('');
    h += `<div class="sec">기본 결정</div><div class="tiles">${bulk.map(([d, i]) => tile(d, i)).join('')}</div>`;
  }
  $('pg-lib').innerHTML = h;
}

// ---------- 정보 ----------
function renderInfo() {
  const d = cur(), F = facts(d), k = kindOf(d);
  let h = `<div class="card" style="margin-top:10px"><div style="display:flex;gap:6px;flex-wrap:wrap">${F.badges.map(b => `<span class="badge">${ic(KIND[k]?.icon || 'box', 12)}${esc(b)}</span>`).join('')}${d.preset ? '' : '<span class="badge acc">새로 만든 구조</span>'}</div>
    <h2 style="font-size:19px;font-weight:750;margin-top:8px;letter-spacing:-.01em">${esc(F.title)}</h2><p style="color:var(--t3);font-size:12.5px;margin-top:2px">${esc(F.sub)}</p>
    <dl class="facts">${F.rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${F.legend.length ? `<div class="legend-list">${F.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>` : ''}
    ${F.notes.map((n, j) => `<div class="note ${/모델|가까운|극성/.test(n) ? 'warn' : ''}">${ic(/모델|가까운|극성/.test(n) ? 'triangle-alert' : 'info', 15)}<span>${esc(n)}</span></div>`).join('')}</div>`;
  if (F.desc) h += `<div class="sec">구조 설명</div><p class="desc" style="margin-top:0">${esc(F.desc)}</p>`;
  if (F.topics.length) h += `<div class="sec">수업 포인트</div><ul class="points">${F.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  if (hasSymmetry(d)) h += `<div class="sec">대칭 요소</div><p class="desc" style="margin-top:0">회전축 ${d.axes.length}개 · 거울면 ${d.mirrors.length}개${d.inversion ? ' · 반전 중심 있음' : ' · 반전 중심 없음'}. 오른쪽 위 도구에서 켜 보세요.</p>`;
  $('pg-info').innerHTML = h;
}

// ---------- 3D 위 ----------
function renderTitle() {
  const d = cur(), k = kindOf(d);
  const meta = k === 'moire' ? `${d.extra.moire.name} · a = ${d.extra.moire.a} Å` :
    [d.formula, d.spacegroup && d.spacegroup !== '-' ? d.spacegroup : null, `${d.abc.map(x => x.toFixed(2)).join(' × ')} Å`].filter(Boolean).join(' · ');
  $('title').innerHTML = `<span class="kind">${ic(KIND[k]?.icon || 'box', 14)}${esc(KIND[k]?.label || k)}${d.mp?.startsWith('mp-') ? ' · ' + esc(d.mp) : ''}</span><h1>${esc(displayName(d))}</h1><p>${esc(meta)}</p>`;
}
function renderTools() {
  const d = cur(), k = kindOf(d), sym = hasSymmetry(d), b = (act, icon, tip, on, dis = false) =>
    `<button class="ib ${on ? 'on' : ''}" data-act="${act}" data-tip="${tip}" aria-label="${tip}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}>${ic(icon, 19)}</button>`;
  let h = '';
  if (k !== 'moire') {
    h += b('t:cell', 'box', '단위격자', S.cell, k === 'slab') + b('t:bonds', 'link', '결합', S.bonds) + b('t:sup', 'grid-3x3', '2×2×2 반복', S.sup, !(k === 'bulk' || k === 'upload'));
    if (sym) h += `<div class="sep"></div>` + b('t:axes', 'axis-3d', '회전축', S.axes) + b('t:mirrors', 'flip-horizontal-2', '거울면', S.mirrors);
    if (hasPlanes(d)) h += `<div class="sep"></div>` + b('t:plane', 'layers', 'Miller 면', S.plane);
    if (hasXRD(d)) h += b('t:xrd', 'chart-column', 'XRD 패턴', S.xrd);
  }
  h += `<div class="sep"></div>` + b('t:spin', S.spin ? 'pause' : 'play', S.spin ? '자동 회전 멈춤' : '자동 회전', false) + b('reset-view', 'refresh-cw', '시점 처음으로', false);
  $('tools').innerHTML = h;
}
function renderLegend() {
  const d = cur(), F = facts(d);
  const els = kindOf(d) === 'moire' ? [] : [...new Set(d.species)].map(e => `<span><i style="background:${d.colors?.[e] || '#ccc'}"></i>${esc(e)}</span>`);
  $('legend').innerHTML = els.join('') + F.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('');
}

// ---------- XRD·면·꼬임각 판 ----------
function hklControl() {
  const ax = (j, n) => `<span class="ax"><button data-act="hkl:${j}:1" aria-label="${n} 올리기">${ic('chevron-up', 13)}</button><b>${S.hkl[j] < 0 ? '−' + -S.hkl[j] : S.hkl[j]}</b><button data-act="hkl:${j}:-1" aria-label="${n} 내리기">${ic('chevron-down', 13)}</button></span>`;
  return `<span class="hkl" title="Miller 지수"><span class="paren">(</span>${ax(0, 'h')}${ax(1, 'k')}${ax(2, 'l')}<span class="paren">)</span></span>`;
}
function readout() {
  const P = planeView(); if (!P) return '';
  const I = P.info;
  if (!I) return `<span class="readout">${esc(P.line)}</span>`;
  return `<span class="readout"><span>d <b>${I.d.toFixed(3)} Å</b></span><span>2θ <b>${I.tth ? I.tth.toFixed(2) + '°' : '관측 불가'}</b></span><span class="${I.extinct ? 'ext' : 'ok'}">${I.extinct ? '|F| ≈ 0 · 소멸' : `|F| ${I.F.toFixed(1)} · 회절 허용`}</span>${isHex(cur()) ? `<span>${esc(hklText(S.hkl, cur()))}</span>` : ''}</span>`;
}
function renderDrawer() {
  const d = cur(), k = kindOf(d), dr = $('drawer'), vp = $('viewport');
  let show = false, h = '';
  if (k === 'moire') {
    show = true;
    h = `<div class="dh"><h3>${ic('blend', 16)}꼬임각 θ</h3><span class="hint">Quest: 오른쪽 스틱 좌우로도 돌릴 수 있어요</span></div>
      <div class="twist"><span class="big" id="twv"></span><input type="range" id="twr" min="0" max="30" step="0.05" aria-label="꼬임각"><span class="readout" id="twp"></span></div>
      <div class="chips">${[[0, '0°'], [1.08, '1.08° 매직각'], [2, '2°'], [5, '5°'], [10, '10°'], [21.8, '21.8° (정합)']].map(([v, t]) => `<button class="chip" data-act="twist:${v}" data-tw="${v}">${t}</button>`).join('')}</div>`;
  } else if (hasXRD(d) && S.xrd) {
    show = true;
    h = `<div class="dh"><h3>${ic('chart-column', 16)}XRD <span class="full">· Cu Kα 분말 회절</span></h3>${hklControl()}${readout()}<span class="spacer"></span><button class="ib" data-act="t:xrd" aria-label="XRD 닫기">${ic('x', 16)}</button></div>${xrdSVG(d)}<div class="cap"><span>${ic('chevron-up', 13)}피크를 누르면 그 면이 3D에 표시됩니다</span><span>Cu Kα · λ = 1.5406 Å · 상위 ${d.extra.xrd.peaks.length}개 피크</span></div>`;
  } else if (hasPlanes(d) && S.plane) {
    show = true;
    h = `<div class="dh"><h3>${ic('layers', 16)}Miller 면</h3>${hklControl()}${readout()}<span class="spacer"></span><button class="ib" data-act="t:plane" aria-label="면 닫기">${ic('x', 16)}</button></div>`;
  } else if (phone.matches && hasPlanes(d)) {
    show = true;
    h = `<div class="dh"><h3>${ic('layers', 16)}Miller 면</h3>${hklControl()}${readout()}</div><p class="empty" style="margin-top:8px">면을 고르면 3D에 표시됩니다.${hasXRD(d) ? ' 오른쪽 위 XRD 버튼으로 회절 패턴을 볼 수 있어요.' : ''}</p>`;
  }
  dr.hidden = !show; dr.innerHTML = h;
  const svg = dr.querySelector('#xrd');   // 실제 폭으로 다시 그려 글자가 늘어나지 않게
  if (svg && svg.clientWidth && Math.abs(svg.clientWidth - +svg.dataset.w) > 4) svg.outerHTML = xrdSVG(d, svg.clientWidth);
  const over = show && !phone.matches;
  vp.classList.toggle('has-drawer', over && !!dr.querySelector('#xrd, .twist'));
  scene3d.setViewShift(over ? dr.offsetHeight / 2 + 8 : 0);
  if (k === 'moire') { const r = $('twr'); r.addEventListener('input', () => setTwist(+r.value)); updateTwist(); }
  dr.querySelectorAll('.pk').forEach(p => p.addEventListener('click', () => { const hkl = p.dataset.hkl.split(',').map(Number); setPlane(hkl); }));
}
function updateTwist() {
  const d = cur(); if (kindOf(d) !== 'moire' || !$('twv')) return;
  const L = moirePeriod(d.extra.moire.a, S.twist);
  $('twv').textContent = S.twist.toFixed(2) + '°';
  if (document.activeElement !== $('twr')) $('twr').value = S.twist;
  $('twp').innerHTML = `<span>모아레 주기 L <b>${isFinite(L) ? L.toFixed(1) + ' Å' : '없음'}</b></span>${isFinite(L) ? `<span>${(L / 10).toFixed(1)} nm</span>` : ''}`;
  document.querySelectorAll('[data-tw]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.tw - S.twist) < .01));
}
function xrdSVG(d, W = 900) {
  W = Math.round(W); const H = phone.matches ? 150 : innerHeight < 800 ? 128 : 170, P = d.extra.xrd.peaks, x0 = 52, x1 = W - 10, y0 = H - 24, y1 = 14;
  const X = t => x0 + (t - 10) / 80 * (x1 - x0), Y = I => y0 - I / 100 * (y0 - y1);
  const cur2 = planeView(d)?.info;
  const same = p => S.plane && cur2 && Math.abs(p.d - cur2.d) < 2e-3;   // 같은 면간거리 = 같은 피크 (등가 면 포함)
  let s = `<svg id="xrd" data-w="${W}" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="XRD 패턴">`;
  const step = W < 640 ? 20 : 10;
  for (let t = 10; t <= 90; t += step) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${y1}" y2="${y0}" stroke="rgba(255,255,255,.05)"/><text x="${X(t)}" y="${H - 6}" fill="rgba(255,255,255,.42)" font-size="11" text-anchor="${t === 90 ? 'end' : t === 10 ? 'start' : 'middle'}">${t}°</text>`;
  s += `<text x="${x0 - 10}" y="${H - 6}" fill="rgba(255,255,255,.55)" font-size="11" font-weight="700" text-anchor="end">2θ</text>`;
  s += `<line x1="${x0}" x2="${x1}" y1="${y0}" y2="${y0}" stroke="rgba(255,255,255,.25)"/>`;
  if (S.plane && cur2?.tth) s += `<line x1="${X(cur2.tth)}" x2="${X(cur2.tth)}" y1="${y1 - 4}" y2="${y0}" stroke="#e5246d" stroke-width="1.5" stroke-dasharray="${cur2.extinct ? '4 4' : '0'}"/>` + (cur2.extinct ? `<text x="${X(cur2.tth) + 6}" y="${y1 + 10}" fill="#ff8ab4" font-size="12" font-weight="700">${esc(hklText(S.hkl, d))} 소멸</text>` : '');
  const top = [...P].sort((a, b) => b.intensity - a.intensity).slice(0, 8).map(p => p.two_theta);
  for (const p of P) {
    const on = same(p), x = X(p.two_theta), lab = hklText(p.hkl, d).replace(/[()]/g, '').replace(/ /g, '');
    s += `<g class="pk" data-hkl="${p.hkl.join(',')}"><title>${esc(hklText(p.hkl, d))} · 2θ ${p.two_theta.toFixed(2)}° · d ${p.d.toFixed(3)} Å · I ${p.intensity.toFixed(0)}</title>
      <rect x="${x - 9}" y="${y1 - 4}" width="18" height="${y0 - y1 + 4}" fill="transparent"/>
      <line class="stick" x1="${x}" x2="${x}" y1="${y0}" y2="${Y(p.intensity)}" stroke="${on ? '#e5246d' : 'rgba(255,255,255,.78)'}" stroke-width="${on ? 4 : 2.6}" stroke-linecap="round"/>
      ${top.includes(p.two_theta) || on ? `<text x="${x}" y="${Math.max(Y(p.intensity) - 6, y1 + 2)}" fill="${on ? '#ff8ab4' : 'rgba(255,255,255,.75)'}" font-size="12" font-weight="${on ? 800 : 600}" text-anchor="middle">${lab}</text>` : ''}</g>`;
  }
  return s + '</svg>';
}

// ---------- AI 조교 ----------
function renderAI() {
  const head = document.querySelector('.ai-head');
  const tools = `<button type="button" class="ib ${A.tts ? 'on' : ''}" data-act="tts" title="답변 읽어주기" aria-pressed="${A.tts}">${ic(A.tts ? 'volume-2' : 'volume-x', 18)}</button><button type="button" class="ib" data-act="reset-chat" title="새 대화">${ic('rotate-ccw', 18)}</button>`;
  $('askTools').innerHTML = tools;
  head.innerHTML = `<h2>${ic('sparkles', 18)}AI 조교</h2><button class="ib ${A.tts ? 'on' : ''}" data-act="tts" title="답변 읽어주기" aria-pressed="${A.tts}">${ic(A.tts ? 'volume-2' : 'volume-x', 18)}</button><button class="ib" data-act="reset-chat" title="새 대화">${ic('rotate-ccw', 18)}</button>`;
  let h = '';
  if (A.online === false) h += `<div class="note warn offline">${ic('triangle-alert', 15)}<span>AI 서버에 연결되지 않았습니다. 구조 보기·수업 시나리오·예시 모델은 그대로 됩니다.<br><small style="opacity:.75">노트북에서 xr/server.py를 켜면 AI가 연결됩니다</small></span></div>`;
  h += `<div class="thread">`;
  if (!A.thread.length) {
    h += `<p class="msg-a welcome">${esc(WELCOME[S.mode])}</p><div class="chips" style="margin-top:0">${EXAMPLES[S.mode].map((t, j) => `<button class="chip" data-act="ex:${j}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="howto"><div class="sec" style="margin-top:8px">조작법</div>
      <p>${ic('move-3d', 15)}<span><b>PC·휴대폰</b> 드래그로 돌리기 · 휠·두 손가락으로 확대</span></p>
      <p>${ic('glasses', 15)}<span><b>Quest</b> 그립으로 결정 잡기 · 트리거로 패널 누르기 · 오른쪽 스틱 회전·확대 · <b>A/X 버튼 누른 채 말하기</b></span></p></div>`;
  }
  for (const m of A.thread) h += `<div class="msg-q">${esc(m.q)}</div><div class="msg-a">${esc(m.a)}</div>`;
  if (A.busy) h += (A.heard && !A.thread.some(m => m.q === A.heard && m === A.thread[A.thread.length - 1]) ? `<div class="msg-q">${esc(A.heard)}</div>` : '') +
    `<div class="busy-line">${ic('loader-circle', 16, 'spin')}${esc(A.busy)}</div>`;
  if (A.err) h += `<div class="err">${ic('triangle-alert', 15)}<span>${esc(A.err)}</span></div>`;
  h += `</div>`;
  if (A.followups.length && !A.busy) h += `<div class="fups"><div class="sec">이어서 물어보기</div>${A.followups.map((f, j) => `<button class="chip" data-act="fup:${j}">${esc(f)}${ic('chevron-right', 15)}</button>`).join('')}</div>`;
  $('aiBody').innerHTML = h;
  const sc = $('aiScroll'); if (A.thread.length || A.busy || A.err) sc.scrollTop = sc.scrollHeight; else sc.scrollTop = 0;
  const mic = $('mic');
  mic.className = 'mic' + (A.rec ? ' rec' : '');
  mic.disabled = !!A.busy && !A.rec;
  mic.innerHTML = A.rec ? `${ic('square', 18)}듣고 있어요 <small>떼거나 누르면 보내기</small>` : `${ic('mic', 20)}말로 묻기 <small>${matchMedia('(pointer:fine)').matches ? '누르고 말하기' : '눌러서 말하기'}</small>`;
  $('q').placeholder = S.mode === 'class' ? '예: 루타일 알려줘 / (110)면 보여줘' : '예: Si에 P 도핑해줘 / Pt(111)에 CO';
  $('send').disabled = !!A.busy;
  const t = $('toast');
  if (A.err && document.body.dataset.sheet !== 'ai' && narrow.matches) { t.textContent = A.err; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 5000); }
}

// 마이크: 짧게 누르면 켜고/끄기, 길게 누르면 떼는 순간 보냄 (무전기처럼)
function setupMic() {
  const m = $('mic'); let downAt = 0, startedHere = false;
  m.addEventListener('pointerdown', e => { if (m.disabled) return; e.preventDefault(); downAt = performance.now(); startedHere = !A.rec; if (!A.rec) agent.micStart(); });
  m.addEventListener('pointerup', () => { if (!downAt) return; const held = performance.now() - downAt; downAt = 0;
    if (!startedHere || held > 600) agent.micStop(); });
  m.addEventListener('pointercancel', () => { downAt = 0; });
}
function setupUpload() {
  const f = $('file');
  f.addEventListener('change', () => { if (f.files[0]) agent.upload(f.files[0]); f.value = ''; });
  document.addEventListener('dragover', e => { if (S.mode === 'research') { e.preventDefault(); $('drop')?.classList.add('over'); } });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop')?.classList.remove('over'); });
  document.addEventListener('drop', e => { $('drop')?.classList.remove('over'); const file = e.dataTransfer?.files?.[0]; if (file) { e.preventDefault(); agent.upload(file); } });
}

// ---------- 누르기 ----------
function onClick(e) {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const [a, b, c] = el.dataset.act.split(':');
  switch (a) {
    case 'mode': ui.lesson = null; setMode(b); break;
    case 'sel': ui.lesson = null; select(+b); break;
    case 'left': ui.left = b; renderTabs(); if (b === 'info') renderInfo(); break;
    case 'sheet': document.body.dataset.sheet = b; if (b !== 'ai') ui.left = b; renderTabs(); renderDrawer(); break;
    case 't': if (b === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(b); break;
    case 'hkl': { const h = [...S.hkl]; h[+b] = Math.max(-6, Math.min(6, h[+b] + +c)); setPlane(h); break; }
    case 'twist': setTwist(+b); break;
    case 'reset-view': scene3d.resetView(); break;
    case 'lesson': openLesson(b); break;
    case 'ex': agent.ask(EXAMPLES[S.mode][+b]); break;
    case 'fup': agent.ask(A.followups[+b]); break;
    case 'build': { const q = $('q'); q.value = BUILD_ACTIONS[+b].text; q.focus(); q.select(); if (narrow.matches) { document.body.dataset.sheet = 'ai'; renderTabs(); } break; }
    case 'upload': if (e.target.tagName !== 'INPUT') { e.preventDefault(); $('file').click(); } break;
    case 'tts': agent.toggleTTS(); break;
    case 'reset-chat': agent.resetChat(); break;
    case 'vr': scene3d.toggleXR('immersive-vr'); break;
    case 'ar': scene3d.toggleXR('immersive-ar'); break;
  }
}
export function openLesson(id) {
  const L = LESSONS.find(x => x.id === id); if (!L) return;
  const i = DATA.findIndex(d => d.key === L.open.key); if (i < 0) return;
  ui.lesson = id;
  select(i, { quiet: true });
  Object.assign(S, { axes: false, mirrors: false, sup: false });
  const v = L.open.view;
  for (const [k, s] of [['cell', 'cell'], ['bonds', 'bonds'], ['supercell', 'sup'], ['axes', 'axes'], ['mirrors', 'mirrors'], ['spin', 'spin'], ['xrd', 'xrd']]) if (k in v) S[s] = v[k];
  if (v.plane) { S.hkl = v.plane; S.plane = v.plane.some(x => x); }
  if (typeof v.twist === 'number') S.twist = v.twist;
  if (L.ask && !A.followups.includes(L.ask)) A.followups = [L.ask, ...A.followups].slice(0, 3);
  emit('struct');
}
