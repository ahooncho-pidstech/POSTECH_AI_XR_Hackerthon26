// 웹 화면 (PC·태블릿·휴대폰). 상태(state.js)를 그려 주고, 누르면 상태를 바꾼다.
import ICONS from '../vendor/icons.js';
import { S, A, DATA, cur, on, emit, select, setMode, toggle, setPlane, setTwist, kindOf, KIND, hasXRD, hasPlanes, hasSymmetry,
  facts, planeView, label, sgHTML } from './state.js';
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
  $('send').innerHTML = ic('arrow-up', 16);
  $('bvr').querySelector('.ic').innerHTML = ic('glasses', 15);
  $('bar').querySelector('.ic').innerHTML = ic('scan-eye', 15);
  document.addEventListener('click', onClick);
  $('askForm').addEventListener('submit', e => { e.preventDefault(); const q = $('q'); agent.ask(q.value); q.value = ''; });
  setupMic(); setupUpload();
  phone.addEventListener('change', renderAll); narrow.addEventListener('change', renderAll);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(renderDrawer, 120); });
  on(kind => {
    if (kind === 'pick') return renderStatus();
    if (kind === 'agent') return renderAI(), renderServer();
    if (kind === 'twist' || kind === 'twist-live') return updateTwist();
    if (kind === 'view') { renderTools(); renderDrawer(); renderLegend(); if (ui.left === 'info') renderInfo(); return; }
    renderAll();
  });
  renderAll();
}

function renderAll() {
  renderMode(); renderTabs(); renderLib(); renderInfo(); renderTitle(); renderTools(); renderLegend(); renderDrawer(); renderAI(); renderServer(); renderStatus();
}

// ---------- 상단 ----------
function renderMode() {
  document.body.dataset.mode = S.mode;
  $('modeSeg').innerHTML = [['class', '수업'], ['research', '연구']]
    .map(([m, t]) => `<button role="tab" aria-selected="${S.mode === m}" class="${S.mode === m ? 'on' : ''}" data-act="mode:${m}">${t}</button>`).join('');
}
function renderServer() {
  const el = $('srv'); el.className = 'srv ' + (A.online ? 'on' : A.online === false ? 'off' : '');
  el.querySelector('.txt').textContent = A.online ? 'AI 연결됨' : A.online === false ? 'AI 오프라인' : '연결 확인 중';
  el.title = A.online ? 'AI 서버에 연결되어 있습니다' : 'AI 서버에 연결되지 않았습니다. 기본 결정·예시 모델은 그대로 볼 수 있습니다.';
}
export function setXRButtons({ vr, ar }) {
  $('bvr').disabled = !vr; $('bar').disabled = !ar;
  if (!vr) $('bvr').title = 'WebXR(VR)을 지원하는 기기에서 켜집니다 (Meta Quest 브라우저)';
}

// ---------- 탭 (왼쪽 패널 / 좁은 화면의 시트) ----------
function sheetPages() {
  const d = cur(), pages = [['ai', 'AI 조교'], ['lib', '구조'], ['info', '속성']];
  if (phone.matches) { if (kindOf(d) === 'moire') pages.push(['xrd', '꼬임각']); else if (hasXRD(d)) pages.push(['xrd', 'XRD']); else if (hasPlanes(d)) pages.push(['xrd', 'Miller 면']); }
  return pages;
}
function renderTabs() {
  let sheet = document.body.dataset.sheet;
  const pages = sheetPages();
  if (!pages.some(p => p[0] === sheet)) sheet = document.body.dataset.sheet = 'ai';
  $('sheetTabs').innerHTML = pages.map(([k, t]) => `<button class="${sheet === k ? 'on' : ''}" data-act="sheet:${k}">${t}</button>`).join('');
  if (narrow.matches && sheet !== 'ai') ui.left = sheet;
  if (!narrow.matches && ui.left === 'xrd') ui.left = 'info';
  $('leftTabs').innerHTML = [['lib', '구조'], ['info', '속성']]
    .map(([k, t]) => `<button class="${ui.left === k ? 'on' : ''}" data-act="left:${k}">${t}</button>`).join('');
  $('pg-lib').hidden = ui.left !== 'lib'; $('pg-info').hidden = ui.left !== 'info'; $('pg-xrd').hidden = ui.left !== 'xrd';
  placeDrawer();
}
function placeDrawer() {
  const dr = $('drawer');
  if (phone.matches) { if (dr.parentElement.id !== 'pg-xrd') $('pg-xrd').appendChild(dr); dr.classList.add('in-sheet'); }
  else if (dr.parentElement.id !== 'viewport') { $('viewport').insertBefore(dr, $('status')); dr.classList.remove('in-sheet'); }
}

// ---------- 구조 목록 ----------
// 한 줄: 화학식(굵게) · 오른쪽에 공간군 · 아래 작은 글씨로 설명
const item = (d, i) => {
  const L = label(d), k = kindOf(d);
  const r = k === 'moire' ? `θ = ${d.extra.moire.angle}°` : sgHTML(d.spacegroup);
  return `<button class="li ${S.i === i ? 'on' : ''}" data-act="sel:${i}"><b>${L.fHTML}</b><span class="r">${r}</span><small>${L.subHTML}</small></button>`;
};
function renderLib() {
  const idx = DATA.map((d, i) => [d, i]);
  const bulk = idx.filter(([d]) => d.preset && kindOf(d) === 'bulk');
  const demos = idx.filter(([d]) => d.preset && kindOf(d) !== 'bulk' && kindOf(d) !== 'moire');
  const moire = idx.filter(([d]) => kindOf(d) === 'moire');
  const mine = idx.filter(([d]) => !d.preset);
  let h = '';
  if (S.mode === 'class') {
    h += `<div class="sec">수업 시나리오</div>` + LESSONS.map((L, j) => `<button class="li lesson ${ui.lesson === L.id ? 'on' : ''}" data-act="lesson:${L.id}"><b><span class="n">${j + 1}</span>${esc(L.title)}</b><span class="r"></span><small>${esc(L.line)}</small></button>`).join('');
    if (mine.length) h += `<div class="sec">이번 수업에서 띄운 구조</div>` + mine.map(([d, i]) => item(d, i)).join('');
    h += `<div class="sec">결정 <span>${bulk.length}</span></div>` + bulk.map(([d, i]) => item(d, i)).join('');
    h += `<div class="sec">2D 이중층</div>` + moire.map(([d, i]) => item(d, i)).join('');
  } else {
    h += `<div class="sec">구조 파일</div><div class="open"><button class="btn" data-act="upload">${ic('file-up', 15)}열기…</button><small>CIF · POSCAR · XYZ<br>3D 화면에 끌어다 놓아도 됩니다</small></div>`;
    h += `<div class="sec">작업 구조 <span>${mine.length || ''}</span></div>` + (mine.length ? mine.map(([d, i]) => item(d, i)).join('') : `<p class="empty">파일을 열거나 아래 명령으로 만든 구조가 여기에 쌓입니다.</p>`);
    h += `<div class="sec">모델 만들기 (AI) <span>${A.online === false ? '서버 연결 필요' : ''}</span></div><div class="cmds">${BUILD_ACTIONS.map((b, j) => `<button class="cmd" data-act="build:${j}" ${A.online === false ? 'disabled' : ''}>${ic(b.icon, 15)}${esc(b.label)}</button>`).join('')}</div>`;
    h += `<div class="sec">예시 모델 <span>오프라인</span></div>` + [...demos, ...moire].map(([d, i]) => item(d, i)).join('');
    h += `<div class="sec">결정 <span>${bulk.length}</span></div>` + bulk.map(([d, i]) => item(d, i)).join('');
  }
  $('pg-lib').innerHTML = h;
}

// ---------- 속성 ----------
function renderInfo() {
  const d = cur(), F = facts(d);
  const src = d.mp?.startsWith('mp-') ? `<a href="https://next-gen.materialsproject.org/materials/${encodeURIComponent(d.mp)}" target="_blank" rel="noopener">${esc(d.mp)} ↗</a>` : `<span class="src">${esc(F.src)}</span>`;
  let h = `<div class="insp-h"><h2>${F.titleHTML}</h2><p>${F.subHTML}</p>${src}</div>`;
  const warn = F.notes.filter(n => /모델|짧은|극성/.test(n)), info = F.notes.filter(n => !warn.includes(n));
  if (warn.length) h += `<div class="notes">${warn.map(n => `<p>${esc(n)}</p>`).join('')}</div>`;
  for (const sct of F.sections) h += `<div class="sec">${esc(sct.h)}</div><dl class="kv">${sct.rows.map(r => `<dt>${esc(r[0])}</dt><dd>${r[2] ?? esc(r[1])}</dd>`).join('')}</dl>`;
  if (info.length) h += `<div class="notes info">${info.map(n => `<p>${esc(n)}</p>`).join('')}</div>`;
  if (F.desc) h += `<div class="sec">설명</div><p class="desc">${esc(F.desc)}</p>`;
  if (F.topics.length) h += `<div class="sec">수업 포인트</div><ul class="points">${F.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  $('pg-info').innerHTML = h;
}

// ---------- 3D 위 막대 ----------
function renderTitle() {
  const d = cur(), k = kindOf(d), L = label(d);
  const meta = k === 'moire' ? `θ = ${S.twist.toFixed(2)}°` : [sgHTML(d.spacegroup), k === 'slab' ? L.subHTML : k === 'defect' ? L.subHTML.split(' · ').slice(1).join(' · ') : `<i>a</i> = ${d.abc[0].toFixed(3)} Å${d.system && d.system !== '입방정' ? `, <i>c</i> = ${d.abc[2].toFixed(3)} Å` : ''}`].filter(Boolean).join('  ·  ');
  $('title').innerHTML = `<h1>${L.fHTML}</h1><span>${meta}</span>${d.mp?.startsWith('mp-') ? `<span class="id">${esc(d.mp)}</span>` : ''}`;
  document.title = `${L.f} — Crystal XR`;
}
function renderTools() {
  const d = cur(), k = kindOf(d), sym = hasSymmetry(d), b = (act, icon, tip, on, dis = false) =>
    `<button class="ib ${on ? 'on' : ''}" data-act="${act}" data-tip="${tip}" aria-label="${tip}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}>${ic(icon, 17)}</button>`;
  let h = '';
  if (k !== 'moire') {
    h += b('t:cell', 'box', '단위격자', S.cell, k === 'slab') + b('t:bonds', 'link', '결합', S.bonds) + b('t:sup', 'grid-3x3', '2×2×2 반복', S.sup, !(k === 'bulk' || k === 'upload'));
    if (sym) h += `<span class="sep"></span>` + b('t:axes', 'axis-3d', '회전축', S.axes) + b('t:mirrors', 'flip-horizontal-2', '거울면', S.mirrors);
    if (hasPlanes(d)) h += `<span class="sep"></span>` + b('t:plane', 'layers', 'Miller 면', S.plane);
    if (hasXRD(d)) h += b('t:xrd', 'chart-column', 'XRD 패턴', S.xrd);
  }
  h += `<span class="sep"></span>` + b('t:spin', 'rotate-3d', '자동 회전', S.spin) + b('reset-view', 'scan', '시점 처음으로', false);
  $('tools').innerHTML = h;
}
function renderLegend() {
  const d = cur(), F = facts(d);
  const els = kindOf(d) === 'moire' ? [] : [...new Set(d.species)].map(e => `<span><i style="background:${d.colors?.[e] || '#ccc'}"></i>${esc(e)}</span>`);
  $('legend').innerHTML = els.join('') + F.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('');
}
// 상태줄: 고른 원자·거리·각도 (scene.js의 pick)
function renderStatus() {
  const p = scene3d.picked?.() || [], d = cur(), at = a => `<b>${esc(a.el)}${a.j + 1}</b>`;
  let h = '';
  if (kindOf(d) === 'moire') h = `<span>모아레 주기 <b>${(() => { const L = moirePeriod(d.extra.moire.a, S.twist); return isFinite(L) ? L.toFixed(1) + ' Å' : '없음'; })()}</b></span>`;
  else if (!p.length) h = `<span>원자 ${d.species.length}개</span>`;
  else {
    const a = p[p.length - 1];
    if (p.length === 1) h = `<span>${at(a)}</span><span>분수좌표 (${a.f.map(x => x.toFixed(4)).join(', ')})</span>`;
    if (p.length === 2) h = `<span>${at(p[0])}–${at(p[1])}</span><span class="m">거리 ${p[0].p.distanceTo(p[1].p).toFixed(3)} Å</span>`;
    if (p.length === 3) { const v1 = p[0].p.clone().sub(p[1].p), v2 = p[2].p.clone().sub(p[1].p); h = `<span>${at(p[0])}–${at(p[1])}–${at(p[2])}</span><span class="m">각도 ${(v1.angleTo(v2) * 180 / Math.PI).toFixed(2)}°</span><span>${p[0].p.distanceTo(p[1].p).toFixed(3)} Å, ${p[1].p.distanceTo(p[2].p).toFixed(3)} Å</span>`; }
    h += `<button data-act="unpick">지우기</button>`;
  }
  h += `<span class="hint">${kindOf(d) === 'moire' ? '드래그 회전 · 휠 확대' : '원자 클릭: 1개 좌표 · 2개 거리 · 3개 각도'}</span>`;
  $('status').innerHTML = h;
}

// ---------- XRD·면·꼬임각 판 (3D 아래) ----------
function hklControl() {
  const ax = (j, n) => `<span class="ax"><button data-act="hkl:${j}:-1" aria-label="${n} 내리기">−</button><b>${S.hkl[j] < 0 ? '−' + -S.hkl[j] : S.hkl[j]}</b><button data-act="hkl:${j}:1" aria-label="${n} 올리기">+</button></span>`;
  return `<span class="hkl" title="Miller 지수 (h k l)"><span class="paren">(</span>${ax(0, 'h')}${ax(1, 'k')}${ax(2, 'l')}<span class="paren">)</span></span>`;
}
function readout() {
  const P = planeView(); if (!P) return '';
  const I = P.info;
  if (!I) return `<span class="readout">${esc(P.line)}</span>`;
  return `<span class="readout"><span><i>d</i> = <b>${I.d.toFixed(4)} Å</b></span><span>2θ = <b>${I.tth ? I.tth.toFixed(2) + '°' : '관측 불가'}</b></span><span class="${I.extinct ? 'ext' : 'ok'}">${I.extinct ? '|F| ≈ 0, 소멸' : `|F| = ${I.F.toFixed(1)}`}</span>${isHex(cur()) ? `<span>${esc(hklText(S.hkl, cur()))}</span>` : ''}</span>`;
}
const close = act => `<span class="spacer"></span><button class="ib close" data-act="${act}" aria-label="닫기" title="닫기">${ic('x', 15)}</button>`;
function renderDrawer() {
  const d = cur(), k = kindOf(d), dr = $('drawer');
  let show = false, h = '';
  if (k === 'moire') {
    show = true;
    h = `<div class="dh"><h3>꼬임각 θ</h3><div class="twist" style="flex:1"><span class="big" id="twv"></span><input type="range" id="twr" min="0" max="30" step="0.05" aria-label="꼬임각"><span class="readout" id="twp"></span></div></div>
      <div class="presets">${[[0, '0°'], [1.08, '1.08° (매직각)'], [2, '2°'], [5, '5°'], [10, '10°'], [21.79, '21.79° (정합)']].map(([v, t]) => `<button data-act="twist:${v}" data-tw="${v}">${t}</button>`).join('')}</div>`;
  } else if (hasXRD(d) && S.xrd) {
    show = true;
    h = `<div class="dh"><h3>분말 XRD<span>Cu Kα, λ = 1.5406 Å</span></h3>${hklControl()}${readout()}${close('t:xrd')}</div>${xrdSVG(d)}`;
  } else if (hasPlanes(d) && (S.plane || phone.matches)) {
    show = true;
    h = `<div class="dh"><h3>Miller 면</h3>${hklControl()}${readout()}${S.plane ? close('t:plane') : ''}</div>`;
  }
  dr.hidden = !show; dr.innerHTML = h;
  const svg = dr.querySelector('#xrd');   // 실제 폭으로 다시 그려 글자가 늘어나지 않게
  if (svg && svg.clientWidth && Math.abs(svg.clientWidth - +svg.dataset.w) > 4) svg.outerHTML = xrdSVG(d, svg.clientWidth);
  scene3d.setViewShift(0);
  if (k === 'moire') { const r = $('twr'); r.addEventListener('input', () => setTwist(+r.value)); updateTwist(); }
  dr.querySelectorAll('.pk').forEach(p => p.addEventListener('click', () => setPlane(p.dataset.hkl.split(',').map(Number))));
}
function updateTwist() {
  const d = cur(); if (kindOf(d) !== 'moire' || !$('twv')) return;
  const L = moirePeriod(d.extra.moire.a, S.twist);
  $('twv').textContent = S.twist.toFixed(2) + '°';
  if (document.activeElement !== $('twr')) $('twr').value = S.twist;
  $('twp').innerHTML = `<span>주기 <i>L</i> = <b>${isFinite(L) ? L.toFixed(1) + ' Å' : '—'}</b></span>`;
  document.querySelectorAll('[data-tw]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.tw - S.twist) < .01));
  renderTitle(); renderStatus();
}
// Origin 같은 막대 그래프: 축·눈금·축 이름, 피크 위에 (hkl)
function xrdSVG(d, W = 900) {
  W = Math.round(W); const H = phone.matches ? 150 : innerHeight < 800 ? 140 : 176, P = d.extra.xrd.peaks, x0 = 44, x1 = W - 12, y0 = H - 30, y1 = 16;
  const X = t => x0 + (t - 10) / 80 * (x1 - x0), Y = I => y0 - I / 100 * (y0 - y1);
  const cur2 = planeView(d)?.info, ink = '#15181d', grey = '#868e99', acc = '#d6336c';
  const same = p => S.plane && cur2 && Math.abs(p.d - cur2.d) < 2e-3;   // 같은 면간거리 = 같은 피크 (등가 면 포함)
  let s = `<svg id="xrd" data-w="${W}" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="XRD 패턴">`;
  const step = W < 640 ? 20 : 10;
  for (let t = 10; t <= 90; t += 5) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${y0}" y2="${y0 + (t % step ? 3 : 5)}" stroke="${ink}"/>`;
  for (let t = 10; t <= 90; t += step) s += `<text x="${X(t)}" y="${y0 + 17}" fill="${grey}" font-size="11" text-anchor="middle">${t}</text>`;
  for (const v of [0, 50, 100]) s += `<line x1="${x0 - 4}" x2="${x0}" y1="${Y(v)}" y2="${Y(v)}" stroke="${ink}"/><text x="${x0 - 7}" y="${Y(v) + 4}" fill="${grey}" font-size="10.5" text-anchor="end">${v}</text>`;
  s += `<path d="M${x0} ${y1 - 6}V${y0}H${x1}" fill="none" stroke="${ink}"/>`;
  s += `<text x="${(x0 + x1) / 2}" y="${H - 1}" fill="${grey}" font-size="11" text-anchor="middle">2θ (°)</text><text transform="translate(11 ${(y0 + y1) / 2}) rotate(-90)" fill="${grey}" font-size="11" text-anchor="middle">I (상대)</text>`;
  if (S.plane && cur2?.tth) s += `<line x1="${X(cur2.tth)}" x2="${X(cur2.tth)}" y1="${y1 - 6}" y2="${y0}" stroke="${acc}" stroke-width="1" stroke-dasharray="${cur2.extinct ? '3 3' : '0'}"/>` + (cur2.extinct ? `<text x="${X(cur2.tth) + 5}" y="${y1 + 4}" fill="${acc}" font-size="11">${esc(hklText(S.hkl, d))} 소멸</text>` : '');
  // 라벨 자리: 센 피크부터 놓고, 이미 놓은 라벨과 겹치면 조금 위로, 그래도 겹치면 생략
  const placed = [], labY = new Map();
  for (const p of [...P].sort((a, b) => b.intensity - a.intensity)) {
    const x = X(p.two_theta), w = hklText(p.hkl, d).length * 6.2 + 4, on = same(p);
    for (let y = Math.max(Y(p.intensity) - 5, y1 - 2), tries = 0; tries < 3; tries++, y -= 12) {
      if (y < 9) break;
      if (!placed.some(q => Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y) < 11)) { placed.push({ x, y, w }); labY.set(p, y); break; }
    }
    if (on && !labY.has(p)) labY.set(p, Math.max(Y(p.intensity) - 5, y1 - 2));
    if (placed.length >= (W < 640 ? 6 : 12)) break;
  }
  for (const p of P) {
    const on = same(p), x = X(p.two_theta), lab = hklText(p.hkl, d).replace(/ /g, '');
    s += `<g class="pk" data-hkl="${p.hkl.join(',')}"><title>${esc(hklText(p.hkl, d))}  2θ ${p.two_theta.toFixed(2)}°  d ${p.d.toFixed(4)} Å  I ${p.intensity.toFixed(1)}  m ${p.multiplicity ?? ''}</title>
      <rect x="${x - 8}" y="${y1 - 6}" width="16" height="${y0 - y1 + 6}" fill="transparent"/>
      <line class="stick" x1="${x}" x2="${x}" y1="${y0}" y2="${Y(p.intensity)}" stroke="${on ? acc : ink}" stroke-width="${on ? 3 : 1.6}"/>
      ${labY.has(p) ? `<text x="${x}" y="${labY.get(p)}" fill="${on ? acc : '#4b525c'}" font-size="10.5" font-weight="${on ? 700 : 400}" text-anchor="middle">${lab}</text>` : ''}</g>`;
  }
  return s + '</svg>';
}

// ---------- AI 조교 ----------
function renderAI() {
  const tools = `<button type="button" class="ib ${A.tts ? 'on' : ''}" data-act="tts" title="답변 소리로 읽기" aria-pressed="${A.tts}">${ic(A.tts ? 'volume-2' : 'volume-x', 16)}</button><button type="button" class="ib" data-act="reset-chat" title="새 대화">${ic('rotate-ccw', 16)}</button>`;
  $('askTools').innerHTML = tools;
  document.querySelector('.ai-head').innerHTML = `<h2>AI 조교<span>Materials Project 조회 · 화면 조작</span></h2>${tools}`;
  let h = '';
  if (A.online === false) h += `<div class="err offline">AI 서버에 연결되지 않았습니다. 구조 보기와 예시 모델은 그대로 됩니다. (노트북에서 xr/server.py 실행)</div>`;
  h += `<div class="thread">`;
  if (!A.thread.length) h += `<p class="intro">${esc(WELCOME[S.mode])}</p>`;
  for (const m of A.thread) h += `<div class="msg-q">${esc(m.q)}</div><div class="msg-a">${esc(m.a)}</div>`;
  if (A.busy) h += (A.heard && !A.thread.some(m => m.q === A.heard && m === A.thread[A.thread.length - 1]) ? `<div class="msg-q">${esc(A.heard)}</div>` : '') +
    `<div class="busy-line">${ic('loader-circle', 15, 'spin')}${esc(A.busy)}</div>`;
  if (A.err) h += `<div class="err">${esc(A.err)}</div>`;
  h += `</div>`;
  const qs = A.followups.length && !A.busy ? ['이어서 물어보기', A.followups, 'fup'] : !A.thread.length ? ['예시 질문', EXAMPLES[S.mode], 'ex'] : null;
  if (qs) h += `<div class="sec">${qs[0]}</div><div class="qlist">${qs[1].map((f, j) => `<button data-act="${qs[2]}:${j}" ${A.busy ? 'disabled' : ''}>${esc(f)}${ic('chevron-right', 14)}</button>`).join('')}</div>`;
  if (!A.thread.length) h += `<div class="sec">조작</div><p class="howto"><b>PC</b> 드래그 회전 · 휠 확대 · 원자 클릭으로 거리·각도<br><b>Quest</b> 그립 잡기 · 트리거 누르기 · 오른쪽 스틱 회전/확대 · <b>A/X 누른 채 말하기</b></p>`;
  $('aiBody').innerHTML = h;
  const sc = $('aiScroll'); if (A.thread.length || A.busy || A.err) sc.scrollTop = sc.scrollHeight; else sc.scrollTop = 0;
  const mic = $('mic');
  mic.className = 'mic' + (A.rec ? ' rec' : '');
  mic.disabled = !!A.busy && !A.rec;
  mic.innerHTML = A.rec ? `${ic('mic', 16)}듣는 중 <small>떼거나 다시 누르면 보냄</small>` : `${ic('mic', 16)}말로 묻기 <small>${matchMedia('(pointer:fine)').matches ? '누른 채 말하기' : '눌러서 말하기'}</small>`;
  $('q').placeholder = S.mode === 'class' ? '질문 입력 — 예: 루타일 구조 알려줘' : '질문 입력 — 예: Si에 P 하나 치환해줘';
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
  const drag = on => document.body.classList.toggle('dragging', on);
  document.addEventListener('dragover', e => { if (S.mode === 'research') { e.preventDefault(); drag(true); } });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) drag(false); });
  document.addEventListener('drop', e => { drag(false); const file = e.dataTransfer?.files?.[0]; if (file) { e.preventDefault(); agent.upload(file); } });
}

// ---------- 누르기 ----------
function onClick(e) {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const [a, b, c] = el.dataset.act.split(':');
  switch (a) {
    case 'mode': ui.lesson = null; setMode(b); break;
    case 'sel': ui.lesson = null; select(+b); break;
    case 'left': ui.left = b; renderTabs(); if (b === 'info') renderInfo(); break;
    case 'sheet': document.body.dataset.sheet = b; if (b !== 'ai') ui.left = b; renderTabs(); renderDrawer(); if (b === 'info') renderInfo(); break;
    case 't': if (b === 'plane' && !S.plane && !S.hkl.some(x => x)) S.hkl = [1, 1, 1]; toggle(b); break;
    case 'hkl': { const h = [...S.hkl]; h[+b] = Math.max(-6, Math.min(6, h[+b] + +c)); setPlane(h); break; }
    case 'twist': setTwist(+b); break;
    case 'reset-view': scene3d.resetView(); break;
    case 'lesson': openLesson(b); break;
    case 'ex': agent.ask(EXAMPLES[S.mode][+b]); break;
    case 'fup': agent.ask(A.followups[+b]); break;
    case 'build': { const q = $('q'); q.value = BUILD_ACTIONS[+b].text; q.focus(); q.select(); if (narrow.matches) { document.body.dataset.sheet = 'ai'; renderTabs(); } break; }
    case 'upload': e.preventDefault(); $('file').click(); break;
    case 'unpick': scene3d.unpick?.(); break;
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
