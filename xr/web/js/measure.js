// 측정 시뮬레이션 차트: TEM 회절(SAED) · EELS · SEM(Wulff 평형 모양).
// 데이터는 /api/measure (xr/measure.py). 그림은 한 번만 배치하고 SVG(웹)와 캔버스(VR)로 똑같이 그린다.
// 고른 것(sel): {hkl:[h,k,l]} 또는 {el:'Ti'}. 누를 수 있는 것은 data-act="mpick:hkl:h,k,l" / "mpick:el:Ti".
import * as THREE from 'three';

export const MEAS_KINDS = [['xrd', 'XRD'], ['saed', 'TEM 회절'], ['eels', 'EELS'], ['sem', 'SEM']];

// ---------- 색·글꼴 (웹 = app.css, VR = Horizon 다크) ----------
const SANS = "'Pretendard Variable', Pretendard, -apple-system, system-ui, sans-serif", SCI = "'STIX Two Text', 'Times New Roman', serif";
const LIGHT = { ink: '#15181d', t2: '#4b525c', t3: '#868e99', line: '#d5d9de', acc: '#d6336c', disc: '#f1f3f5', spot: '#15181d', fs: 1, edge: '#15181d' };
const DARK = { ink: '#eceef1', t2: '#b4bac2', t3: '#8f969f', line: '#454b54', acc: '#f0407f', disc: '#08090b', spot: '#ffffff', fs: 1.12, edge: '#0b0c0e', bg: '#1c1f24' };
// 면 가족 색: 넓은 세 가족만 색(파랑·주황·청록, 차분하게), 나머지는 회색 단계. 마젠타는 '고른 것' 전용
const FAM = ['#5b88c4', '#d98a52', '#4aa58e'], GREYS = ['#c4c8cd', '#a7adb5', '#d9dce0', '#8f969f', '#b6bbc2', '#cfd3d8'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = v => Math.round(v * 10) / 10;
const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => v === b[i]);

// 같은 면 묶음이면 참: (h k l) 과 (−h −k −l) 은 같은 면
export function selMatches(sel, hkl) {
  const s = sel?.hkl; if (!s || !hkl) return false;
  return same(s, hkl) || same(s, hkl.map(v => -v));
}

// Miller 지수 글자 조각: 음수는 윗줄. 육방정이면 4지수 (h k i l)
function idxRuns(v, open, close, hex) {
  if (hex && v.length === 3) v = [v[0], v[1], -(v[0] + v[1]), v[2]];
  const sp = v.some(x => Math.abs(x) > 9), runs = [{ s: open }];
  v.forEach((x, i) => { if (sp && i) runs.push({ s: ' ' }); runs.push({ s: String(Math.abs(x)), ob: x < 0 }); });
  runs.push({ s: close }); return runs;
}
const hklRuns = (h, hex) => idxRuns(h, '(', ')', hex);
const uvwRuns = z => idxRuns(z, '[', ']');
const idxPlain = (v, o = '(', c = ')') => o + v.map(x => x < 0 ? '−' + -x : x).join(' ') + c;
const runsLen = runs => runs.reduce((n, r) => n + r.s.length, 0);
const isHexM = (m, o) => o?.hex ?? !!m.zones?.some(z => z[0] === 2 && z[1] === 1 && z[2] === 0);

// ---------- 배치 → SVG / 캔버스 ----------
// 항목: {t:'circle',x,y,r,fill,stroke,sw} {t:'path',pts,close,fill,stroke,sw,dash} {t:'text',x,y,runs|s,size,fill,anchor,weight,sci}
//       {t:'g',act,title,hit:{x,y,w,h}|{cx,cy,r},items}
const T = (x, y, s, o = {}) => ({ t: 'text', x, y, runs: typeof s === 'string' ? [{ s }] : s, size: 11.5, anchor: 'start', ...o });
const P = (pts, o = {}) => ({ t: 'path', pts, ...o });

function toSVG(items, w, h, label) {
  const f = n => +n.toFixed(2);
  const one = it => {
    if (it.t === 'g') {
      const hit = it.hit ? (it.hit.r != null ? `<circle cx="${f(it.hit.cx)}" cy="${f(it.hit.cy)}" r="${f(it.hit.r)}" fill="transparent"/>` : `<rect x="${f(it.hit.x)}" y="${f(it.hit.y)}" width="${f(it.hit.w)}" height="${f(it.hit.h)}" fill="transparent"/>`) : '';
      return `<g class="mpick" data-act="${esc(it.act)}" style="cursor:pointer">${it.title ? `<title>${esc(it.title)}</title>` : ''}${hit}${it.items.map(one).join('')}</g>`;
    }
    if (it.t === 'circle') return `<circle cx="${f(it.x)}" cy="${f(it.y)}" r="${f(it.r)}" fill="${it.fill || 'none'}"${it.stroke ? ` stroke="${it.stroke}" stroke-width="${it.sw || 1}"` : ''}/>`;
    if (it.t === 'path') return `<path d="M${it.pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}${it.close ? 'Z' : ''}" fill="${it.fill || 'none'}"${it.stroke ? ` stroke="${it.stroke}" stroke-width="${it.sw || 1}" stroke-linejoin="round"` : ''}${it.dash ? ` stroke-dasharray="${it.dash}"` : ''}/>`;
    if (it.t === 'text') {
      const a = { start: 'start', middle: 'middle', end: 'end' }[it.anchor];
      let dy = 0;
      const body = it.runs.map(r => { const back = dy ? ` dy="${-dy}"` : ''; dy = r.sub ? it.size * .25 : 0;
        if (r.sub) return `<tspan dy="${dy}" font-size="${it.size * .72}"${r.it ? ' font-style="italic"' : ''}${r.sci ? ` style="font-family:${esc(SCI)}"` : ''}>${esc(r.s)}</tspan>`;
        if (back) return `<tspan${back}${r.ob ? ' style="text-decoration:overline"' : ''}>${esc(r.s)}</tspan>`;
        return r.ob ? `<tspan style="text-decoration:overline">${esc(r.s)}</tspan>` : r.it ? `<tspan font-style="italic">${esc(r.s)}</tspan>` : r.sci ? `<tspan style="font-family:${esc(SCI)}">${esc(r.s)}</tspan>` : esc(r.s); }).join('');
      return `<text x="${f(it.x)}" y="${f(it.y)}" font-size="${it.size}" fill="${it.fill}" text-anchor="${a}"${it.weight ? ` font-weight="${it.weight}"` : ''}${it.sci ? ` style="font-family:${esc(SCI)}"` : ''}>${body}</text>`;
    }
    return '';
  };
  return `<svg class="meas" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;max-width:100%;height:auto;user-select:none;font-family:${esc(SANS)}" role="img" aria-label="${esc(label)}">${items.map(one).join('')}</svg>`;
}

function toCanvas(items, w, h, k, bg) {
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'), hits = [];
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
  const font = (it, r) => `${it.weight || 400} ${r?.it ? 'italic ' : ''}${r?.sub ? it.size * .72 : it.size}px ${it.sci || r?.sci ? SCI : SANS}`.replace(/^(\d+) italic /, 'italic $1 ');
  const one = it => {
    if (it.t === 'g') {
      const b = it.hit ? (it.hit.r != null ? { x: it.hit.cx - it.hit.r, y: it.hit.cy - it.hit.r, w: 2 * it.hit.r, h: 2 * it.hit.r } : it.hit) : null;
      if (b) hits.push({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k, act: it.act });
      it.items.forEach(one); return;
    }
    if (it.t === 'circle') {
      x.beginPath(); x.arc(it.x, it.y, it.r, 0, 2 * Math.PI);
      if (it.fill && it.fill !== 'none') { x.fillStyle = it.fill; x.fill(); }
      if (it.stroke) { x.strokeStyle = it.stroke; x.lineWidth = it.sw || 1; x.stroke(); }
      return;
    }
    if (it.t === 'path') {
      x.beginPath(); it.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (it.close) x.closePath();
      if (it.fill && it.fill !== 'none') { x.fillStyle = it.fill; x.fill(); }
      if (it.stroke) { x.setLineDash(it.dash ? it.dash.split(' ').map(Number) : []); x.strokeStyle = it.stroke; x.lineWidth = it.sw || 1; x.stroke(); x.setLineDash([]); }
      return;
    }
    if (it.t === 'text') {
      const ws = it.runs.map(r => { x.font = font(it, r); return x.measureText(r.s).width; }), tw = ws.reduce((a, b) => a + b, 0);
      let px = it.x - (it.anchor === 'middle' ? tw / 2 : it.anchor === 'end' ? tw : 0);
      x.fillStyle = it.fill; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      it.runs.forEach((r, i) => {
        x.font = font(it, r); x.fillText(r.s, px, it.y + (r.sub ? it.size * .25 : 0));
        if (r.ob) { x.strokeStyle = it.fill; x.lineWidth = Math.max(.8, it.size * .065); x.beginPath(); x.moveTo(px + .5, it.y - it.size * .76); x.lineTo(px + ws[i] - .5, it.y - it.size * .76); x.stroke(); }
        px += ws[i];
      });
    }
  };
  items.forEach(one);
  hits.sort((a, b) => a.w * a.h - b.w * b.h);   // 겹치면 작은 것이 먼저 (앞에서부터 찾으면 됨)
  return { canvas: c, hits };
}

// 깔끔한 눈금 간격
function niceStep(span, n) {
  const raw = span / Math.max(1, n), p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

// ---------- TEM 회절 (SAED) ----------
// 흰 바탕 화면에서는 교과서의 지수 붙인 회절도처럼 연회색 원판 위 검은 점 (XRD 막대와 같은 먹색, 라벨이 잘 읽힘).
// VR(다크)에서는 실제 형광판·사진처럼 검은 원판 위 흰 점.
function laySAED(m, sel, w, h, th, o) {
  const it = [], hex = isHexM(m, o), fs = th.fs, pad = 8;
  const colW = w >= 400 ? Math.min(210, w * .42) : 0;
  const R = Math.max(30, Math.min((h - 2 * pad) / 2, (w - colW - 2 * pad - (colW ? 14 : 0)) / 2));
  const cx = colW ? pad + R : w / 2, cy = h / 2, k = (R - 8) / (m.gmax || 1.25);
  it.push({ t: 'circle', x: cx, y: cy, r: R, fill: th.disc, stroke: th.line, sw: 1 });
  const S = (m.spots || []).map(s => ({ s, x: cx + s.g[0] * k, y: cy - s.g[1] * k }));
  let minSep = R;
  const all = [{ x: cx, y: cy }, ...S];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) minSep = Math.min(minSep, Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y));
  const rmax = Math.max(3, Math.min(9, minSep * .42));
  S.forEach(p => { p.r = Math.max(1.4, rmax * Math.sqrt(p.s.I)); p.on = selMatches(sel, p.s.hkl); });
  // 투과빔 (000): 가장 센 점
  it.push({ t: 'circle', x: cx, y: cy, r: rmax * 1.15, fill: th.spot });
  // 라벨: 고른 점 → 센 점 → 안쪽 점 순. 다른 라벨·점과 겹치면 위로, 그래도 안 되면 생략
  const lab = new Map(), boxes = [], size = 11 * fs, maxN = w >= 400 ? 8 : 5;
  // 글자 상자(가운데 x, 기준선 y, 폭 w)가 다른 라벨·점·원판 밖과 겹치지 않는지
  const dots = [{ x: cx, y: cy, r: rmax * 1.15 }, ...S];
  const free = bx => {
    const l = bx.x - bx.w / 2, r = bx.x + bx.w / 2, t = bx.y - size * .78, b = bx.y + size * .22;
    if (boxes.some(q => l < q.r + 2 && r > q.l - 2 && t < q.b && b > q.t)) return false;
    if (dots.some(p => Math.hypot(p.x - Math.max(l, Math.min(r, p.x)), p.y - Math.max(t, Math.min(b, p.y))) < p.r + 1)) return false;
    return [[l, t], [r, t], [l, b], [r, b]].every(([x, y]) => Math.hypot(x - cx, y - cy) < R - 2);
  };
  for (const p of [...S].sort((a, b) => b.on - a.on || b.s.I - a.s.I || b.s.d - a.s.d)) {
    if (lab.size >= maxN && !p.on) continue;
    const runs = hklRuns(p.s.hkl, hex), bw = runsLen(runs) * size * .5 + 2;
    // 원판 바깥쪽(투과빔 반대쪽)부터 여덟 방향을 차례로 시도. 고른 점은 자리가 없어도 바깥쪽에 붙인다
    const ox = p.x - cx, oy = p.y - cy, on = Math.hypot(ox, oy) || 1;
    const cand = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])
      .sort((u, v) => (v[0] * ox + v[1] * oy) - (u[0] * ox + u[1] * oy)).map(([dx, dy]) => {
        const x = p.x + dx * (p.r + 2) + dx * bw / 2, yc = p.y + dy * (p.r + 2) + dy * size * .5, y = yc + size * .28;
        return { x, y, w: bw, l: x - bw / 2, r: x + bw / 2, t: y - size * .78, b: y + size * .22 };
      });
    const bx = cand.find(free) || (p.on ? cand[0] : null);
    if (bx) { boxes.push(bx); lab.set(p, { x: bx.x, y: bx.y, runs }); }
  }
  for (const p of S) {
    const L = lab.get(p), items = [{ t: 'circle', x: p.x, y: p.y, r: p.r, fill: th.spot }];
    if (p.on) items.push({ t: 'circle', x: p.x, y: p.y, r: p.r + 3.5, stroke: th.acc, sw: 1.8 });
    if (L) items.push(T(L.x, L.y, L.runs, { size, sci: true, anchor: 'middle', fill: p.on ? th.acc : th.t2, weight: p.on ? 600 : 0 }));
    it.push({ t: 'g', act: `mpick:hkl:${p.s.hkl.join(',')}`, title: `${idxPlain(p.s.hkl)}  d ${p.s.d.toFixed(4)} Å  |g| ${(1 / p.s.d).toFixed(3)} Å⁻¹  I ${p.s.I.toFixed(3)}`,
      hit: { cx: p.x, cy: p.y, r: Math.max(p.r + 3, 7) }, items });
  }
  if (!S.length) it.push(T(cx, cy + R / 2, '이 정대축에는 회절점이 없습니다', { anchor: 'middle', fill: th.t3, size: 11.5 * fs }));
  // 눈금 막대 (Å⁻¹)
  const bar = [0.1, 0.2, 0.25, 0.5, 1].reduce((b, v) => (v * k <= (colW ? colW * .5 : R * .7) ? v : b), 0.1), bl = bar * k;
  const sb = colW ? { x: cx + R + 18, y: h - pad - 4 } : { x: pad, y: h - pad - 2 };
  it.push(P([[sb.x, sb.y - 4], [sb.x, sb.y], [sb.x + bl, sb.y], [sb.x + bl, sb.y - 4]], { stroke: th.ink, sw: 1 }));
  it.push(T(sb.x + bl + 6, sb.y + 1, `${bar} Å⁻¹`, { size: 11 * fs, fill: th.t3 }));
  if (colW) {
    const x0 = cx + R + 18; let y = 22 * fs;
    it.push(T(x0, y, [...uvwRuns(m.zone || [0, 0, 1]).map(r => ({ ...r, sci: true })), { s: ' 정대축' }], { size: 13 * fs, fill: th.ink, weight: 600 })); y += 19 * fs;
    it.push(T(x0, y, `${m.voltage_kV || 200} kV, 회절점 ${S.length}개`, { size: 11.5 * fs, fill: th.t3 })); y += 16 * fs;
    it.push(T(x0, y, [{ s: '|' }, { s: 'g', it: true, sci: true }, { s: `| ≤ ${m.gmax} Å⁻¹` }], { size: 11.5 * fs, fill: th.t3 })); y += 30 * fs;
    const on = S.filter(p => p.on).sort((a, b) => b.s.I - a.s.I)[0];
    if (on) {
      it.push(T(x0, y, [...hklRuns(on.s.hkl, hex).map(r => ({ ...r, sci: true })), { s: ' 회절점' }], { size: 13 * fs, fill: th.acc, weight: 600 })); y += 18 * fs;
      it.push(T(x0, y, [{ s: 'd', it: true, sci: true }, { s: ` = ${on.s.d.toFixed(4)} Å` }], { size: 11.5 * fs, fill: th.t2 })); y += 16 * fs;
      it.push(T(x0, y, [{ s: '|' }, { s: 'g', it: true, sci: true }, { s: `| = ${(1 / on.s.d).toFixed(3)} Å⁻¹` }], { size: 11.5 * fs, fill: th.t2 }));
    } else if (sel?.hkl) {
      it.push(T(x0, y, [...hklRuns(sel.hkl, hex).map(r => ({ ...r, sci: true })), { s: ' 회절점 없음' }], { size: 11.5 * fs, fill: th.t3 }));
    } else it.push(T(x0, y, '점을 누르면 그 면을 표시합니다', { size: 11.5 * fs, fill: th.t3 }));
  }
  return it;
}

// ---------- EELS ----------
// 흡수단은 서로 수천 eV 떨어져 있어 한 축에 두면 모양이 안 보인다 → 흡수단마다 작은 그래프(각자 에너지 축), 사이에 축 끊김 표시.
// 저손실은 자유전자(Drude) 모형 곡선을 점선으로 그려 계산값이 아니라 추정임을 드러낸다.
// only: 그래프 하나만 크게 ('low' = 저손실, 'O K' = 그 흡수단). Quest 패널은 칩으로 하나씩 본다
function layEELS(m, sel, w, h, th, only) {
  const it = [], fs = th.fs, top = 30 * fs, y0 = h - 32 * fs, gap = 22, x0 = 10, x1 = w - 10;
  const showLow = !only || only === 'low', E = !only ? (m.edges || []) : only === 'low' ? [] : (m.edges || []).filter(e => `${e.el} ${e.edge}` === only);
  const lowW = !showLow ? 0 : only ? x1 - x0 : E.length ? Math.max(110, Math.min(170, (x1 - x0) * .28)) : Math.min(220, (x1 - x0) * .4);
  const panels = showLow ? [{ low: true, x: x0, w: lowW }] : [];
  const coreX = showLow ? x0 + lowW + gap : x0, coreW = x1 - coreX;
  E.forEach((e, i) => { const pw = (coreW - gap * (E.length - 1)) / E.length; panels.push({ e, x: coreX + i * (pw + gap), w: pw }); });
  const tick = (px, py) => P([[px, py], [px, py + 4]], { stroke: th.ink, sw: 1 });
  const axis = (p, lo, hi, nTick) => {
    const X = v => p.x + (v - lo) / (hi - lo) * p.w, st = niceStep(hi - lo, nTick), out = [P([[p.x, top - 6], [p.x, y0], [p.x + p.w, y0]], { stroke: th.ink, sw: 1 })];
    // 눈금 글자: 그래프 양 끝에 붙은 것은 안쪽으로 정렬 (옆 그래프 글자와 겹치거나 캔버스 밖으로 잘리지 않게)
    for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-6; v += st) {
      const x = X(v), anchor = x > p.x + p.w - 14 ? 'end' : x < p.x + 14 ? 'start' : 'middle';
      out.push(tick(x, y0)); out.push(T(x, y0 + 15 * fs, String(+v.toFixed(1)), { size: 10.5 * fs, fill: th.t3, anchor }));
    }
    return { X, out };
  };
  const Y = v => y0 - Math.min(1.05, v) * (y0 - top);
  // 저손실
  if (showLow) {
    const p = panels[0], Ep = m.plasmon?.E_eV || 15, hi = Math.ceil(Math.max(30, Ep * 2.2) / 10) * 10, { X, out } = axis(p, 0, hi, p.w / 45), G = Ep * .3;
    it.push(...out);
    const loss = e => e * Ep * Ep * G / ((e * e - Ep * Ep) ** 2 + e * e * G * G), lmax = loss(Ep), pts = [];
    for (let i = 1; i <= 120; i++) { const e = 0.6 + (hi - 0.6) * i / 120; pts.push([X(e), Y(.8 * loss(e) / lmax)]); }
    it.push(P(pts, { stroke: th.t2, sw: 1.3, dash: '4 3' }));
    it.push(P([[X(0) + 1.5, y0], [X(0) + 1.5, top - 2]], { stroke: th.ink, sw: 2 }));                      // 영손실 피크 (ZLP): 위로 넘침
    it.push(T(X(0) + 6, top + 6 * fs, 'ZLP', { size: 10.5 * fs, fill: th.t3 }));
    it.push(P([[X(Ep), y0], [X(Ep), Y(.8) - 4]], { stroke: th.ink, sw: 1 }));
    it.push(T(X(Ep), Y(.8) - 8, [{ s: 'E', it: true, sci: true }, { s: 'p', sub: true, it: true, sci: true }, { s: ` ≈ ${Ep} eV` }], { size: 11 * fs, fill: th.ink, anchor: Ep / hi > .6 ? 'end' : 'middle' }));
    it.push(T(p.x, 13 * fs, '플라즈몬', { size: 12 * fs, fill: th.ink, weight: 600 }));
  }
  // 코어 손실 (흡수단마다)
  for (const p of panels.filter(q => !q.low)) {
    const e = p.e, lo = e.x[0], hi = e.x[e.x.length - 1], on = sel?.el === e.el, { X, out } = axis(p, lo, hi, Math.max(2, p.w / 55));
    const col = on ? th.acc : th.ink, items = [...out];
    items.push(P([[X(e.onset_eV), y0], [X(e.onset_eV), top - 4]], { stroke: on ? th.acc : th.t3, sw: 1, dash: '2 3' }));
    items.push(P(e.x.map((v, j) => [X(v), Y(.9 * e.y[j])]), { stroke: col, sw: on ? 2 : 1.4 }));
    items.push(T(p.x, 13 * fs, [{ s: e.el, sci: true }, { s: ` ${e.edge}` }], { size: 12 * fs, fill: on ? th.acc : th.ink, weight: 600 }));
    const ox = X(e.onset_eV), lw = `${r1(e.onset_eV)} eV`.length * 5.8 * fs, side = ox + 4 + lw <= p.x + p.w ? 1 : ox - 4 - lw >= p.x + 3 ? -1 : 0;
    if (side) items.push(T(ox + 4 * side, top + 4 * fs, `${r1(e.onset_eV)} eV`, { size: 10.5 * fs, fill: on ? th.acc : th.t3, anchor: side > 0 ? 'start' : 'end' }));
    it.push({ t: 'g', act: `mpick:el:${e.el}`, title: `${e.el} ${e.edge} 흡수단, 약 ${e.onset_eV} eV`, hit: { x: p.x - 4, y: 0, w: p.w + 8, h: y0 + 4 }, items });
  }
  // 축 끊김 (//)
  panels.slice(1).forEach(p => { const bx = p.x - gap / 2; for (const d of [-2.5, 2.5]) it.push(P([[bx + d - 2.5, y0 + 4], [bx + d + 2.5, y0 - 4]], { stroke: th.t3, sw: 1 })); });
  if (!E.length && !only) {
    const cxm = (coreX + x1) / 2;
    it.push(T(cxm, (top + y0) / 2 - 6, '흡수단 데이터가 없습니다', { size: 12 * fs, fill: th.t3, anchor: 'middle' }));
    if (m.missing?.length) it.push(T(cxm, (top + y0) / 2 + 12 * fs, m.missing.join(', '), { size: 12 * fs, fill: th.t3, anchor: 'middle', sci: true }));
  } else if (m.missing?.length) it.push(T(x1, h - 3, `데이터 없음: ${m.missing.join(', ')}`, { size: 10.5 * fs, fill: th.t3, anchor: 'end' }));
  it.push(T(E.length && m.missing?.length ? x0 : x1, h - 3, '에너지 손실 (eV)', { size: 11 * fs, fill: th.t3, anchor: E.length && m.missing?.length ? 'start' : 'end' }));
  return it;
}

// ---------- SEM (Wulff 모양) ----------
const VIEW = (() => {   // 고정된 비스듬한 시점: c축이 위, [3 2 1] 쪽에서 보기
  const f = new THREE.Vector3(1, .62, .48).normalize(), up0 = new THREE.Vector3(0, 0, 1);
  const r = new THREE.Vector3().crossVectors(up0, f).normalize(), u = new THREE.Vector3().crossVectors(f, r);
  const L = f.clone().multiplyScalar(.7).addScaledVector(u, .6).addScaledVector(r, -.4).normalize();
  return { f, r, u, L };
})();
const famKey = h => h.join(',');
function famColors(m) {
  const map = new Map();
  (m.wulff?.facets || []).forEach((f, i) => map.set(famKey(f.hkl), i < 3 ? FAM[i] : GREYS[(i - 3) % GREYS.length]));
  return map;
}
function shade(hex, s) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(Math.min(255, v * s)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
// 삼각형마다 바깥 법선과 면 번호. 법선이 2.5° 안이면 같은 면
function facetIds(tri) {
  const ns = [], out = [];
  for (const t of tri) {
    const [p0, p1, p2] = t.p, a = p1.map((v, i) => v - p0[i]), b = p2.map((v, i) => v - p0[i]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n) || 1, c = [0, 1, 2].map(i => p0[i] + p1[i] + p2[i]); n = n.map(v => v / l);
    if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) n = n.map(v => -v);
    let id = ns.findIndex(q => q[0] * n[0] + q[1] * n[1] + q[2] * n[2] > .999);
    if (id < 0) { id = ns.length; ns.push(n); }
    out.push({ id, n });
  }
  return out;
}
// 2-D 볼록 껍질 (단조 사슬)
function hull(pts) {
  const P2 = [...new Map(pts.map(p => [p[0].toFixed(2) + ',' + p[1].toFixed(2), p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P2.length < 3) return P2;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P2) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...P2].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function laySEM(m, sel, w, h, th, o) {
  const W = m.wulff; if (!W) return null;
  const it = [], fs = th.fs, pad = 10, hex = !!o?.hex, colors = famColors(m), Fs = W.facets || [];
  const legW = w >= 400 ? Math.min(220, w * .44) : 0;
  const legH = legW ? 0 : 22 * fs, R = Math.min((h - legH) / 2 - pad, (w - legW) / 2 - pad), cx = legW ? pad + R + 4 : w / 2, cy = (h - legH) / 2;
  const { f, r, u, L } = VIEW, v = new THREE.Vector3(), scr = p => { v.set(...p); return [cx + v.dot(r) * R, cy - v.dot(u) * R]; };
  const n = new THREE.Vector3();
  const groups = new Map(), ids = facetIds(W.tri);
  W.tri.forEach((t, i) => {
    n.set(...ids[i].n);
    if (n.dot(f) <= 1e-4) return;                       // 뒷면은 안 그림 (볼록 입체라 앞면끼리는 겹치지 않음)
    const fk = ids[i].id;
    if (!groups.has(fk)) groups.set(fk, { t, pts: [], lit: .62 + .38 * Math.max(0, n.dot(L)) });
    groups.get(fk).pts.push(...t.p.map(scr));
  });
  for (const G of groups.values()) {
    const poly = hull(G.pts); if (poly.length < 3) continue;
    let ar = 0, gx = 0, gy = 0;
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1]; ar += c; gx += (p[0] + q[0]) * c; gy += (p[1] + q[1]) * c; });
    ar /= 2; const cxg = gx / (6 * ar || 1), cyg = gy / (6 * ar || 1), hs = Math.max(6, Math.min(R * .3, Math.sqrt(Math.abs(ar)) * .35));
    const on = selMatches(sel, G.t.fam), c = shade(on ? th.acc : colors.get(famKey(G.t.fam)) || GREYS[0], G.lit * (th.bg ? .92 : 1.04));
    const fam = Fs.find(F => same(F.hkl, G.t.fam));
    it.push({ t: 'g', act: `mpick:hkl:${G.t.fam.join(',')}`, title: `{${G.t.fam.join(' ')}} 면${fam ? `, 넓이 ${(fam.area * 100).toFixed(1)}%, γ ${fam.e_surf} J/m²` : ''}`,
      hit: { x: cxg - hs, y: cyg - hs, w: 2 * hs, h: 2 * hs }, items: [P(poly, { close: true, fill: c, stroke: th.edge, sw: .9 })] });
  }
  if (legW) {
    const x0 = cx + R + 22, rows = Fs.slice(0, Math.max(1, Math.floor((h - 44 * fs) / (19 * fs))));
    let y = 18 * fs;
    it.push(T(x0, y, '면, 넓이, γ (J/m²)', { size: 11 * fs, fill: th.t3 })); y += 20 * fs;
    for (const F of rows) {
      const on = selMatches(sel, F.hkl), col = on ? th.acc : colors.get(famKey(F.hkl));
      const fam = [{ s: '{', sci: true }, ...hklRuns(F.hkl, hex).slice(1, -1).map(q => ({ ...q, sci: true })), { s: '}', sci: true }];
      it.push({ t: 'g', act: `mpick:hkl:${F.hkl.join(',')}`, title: `{${F.hkl.join(' ')}} 면, 넓이 ${(F.area * 100).toFixed(1)}%, γ ${F.e_surf} J/m²`,
        hit: { x: x0 - 4, y: y - 13 * fs, w: w - x0, h: 18 * fs }, items: [
          P([[x0, y - 9 * fs], [x0 + 10 * fs, y - 9 * fs], [x0 + 10 * fs, y + 1], [x0, y + 1]], { close: true, fill: col, stroke: on ? th.acc : th.edge, sw: .6 }),
          T(x0 + 17 * fs, y, fam, { size: 12.5 * fs, fill: on ? th.acc : th.ink, weight: on ? 600 : 0 }),
          T(x0 + 92 * fs, y, `${(F.area * 100).toFixed(F.area < .1 ? 1 : 0)}%`, { size: 11.5 * fs, fill: on ? th.acc : th.t2, anchor: 'end' }),
          T(x0 + 132 * fs, y, F.e_surf.toFixed(2), { size: 11.5 * fs, fill: th.t3, anchor: 'end' })] });
      y += 19 * fs;
    }
    if (rows.length < Fs.length) it.push(T(x0, y, `외 ${Fs.length - rows.length}개`, { size: 11 * fs, fill: th.t3 }));
  } else {
    // 좁은 화면: 넓은 가족 몇 개만 아래 한 줄로
    let x = pad; const y = h - 7 * fs;
    for (const F of Fs) {
      const on = selMatches(sel, F.hkl), col = on ? th.acc : colors.get(famKey(F.hkl)), fam = [{ s: '{' }, ...hklRuns(F.hkl, hex).slice(1, -1), { s: '}' }].map(q => ({ ...q, sci: true }));
      const tw = 10 * fs + 6 + (runsLen(fam) * 6.3 + 34) * fs; if (x + tw > w - pad) break;
      it.push({ t: 'g', act: `mpick:hkl:${F.hkl.join(',')}`, title: `{${F.hkl.join(' ')}} 면, 넓이 ${(F.area * 100).toFixed(1)}%, γ ${F.e_surf} J/m²`,
        hit: { x: x - 2, y: y - 13 * fs, w: tw, h: 18 * fs }, items: [
          P([[x, y - 9 * fs], [x + 10 * fs, y - 9 * fs], [x + 10 * fs, y + 1], [x, y + 1]], { close: true, fill: col, stroke: on ? th.acc : th.edge, sw: .6 }),
          T(x + 14 * fs, y, [...fam, { s: ` ${Math.round(F.area * 100)}%` }], { size: 11.5 * fs, fill: on ? th.acc : th.t2, weight: on ? 600 : 0 })] });
      x += tw + 6;
    }
  }
  return it;
}

// ---------- 내보내기 ----------
// m = /api/measure 응답, sel = {hkl} | {el} | null. opts.hex = 육방정이면 4지수 표기 (SAED는 zones로 스스로 알아냄)
export function svgSAED(m, sel, { w = 520, h = 300, hex } = {}) {
  return toSVG(laySAED(m, sel, w, h, LIGHT, { hex }), w, h, 'TEM 전자회절 패턴');
}
export function svgEELS(m, sel, { w = 520, h = 220 } = {}) {
  return toSVG(layEELS(m, sel, w, h, LIGHT), w, h, 'EELS 스펙트럼');
}
export function svgSEM(m, sel, { w = 520, h = 300, hex } = {}) {
  const it = laySEM(m, sel, w, h, LIGHT, { hex });
  return it ? toSVG(it, w, h, 'Wulff 평형 입자 모양') : '';
}

// VR 패널용: 같은 그림을 다크 캔버스에. w·h는 캔버스 픽셀, hits도 캔버스 픽셀
// opts.lw: 논리 폭(글자·선 굵기 기준). 표시 폭보다 작게 주면 글자가 그만큼 커진다 (VR 패널)
export function canvasChart(kind, m, sel, w, h, opts = {}) {
  const lw0 = opts.lw || Math.min(w, 600), k = w / lw0, lw = lw0, lh = h / k;
  const items = kind === 'saed' ? laySAED(m, sel, lw, lh, DARK, opts) : kind === 'eels' ? layEELS(m, sel, lw, lh, DARK, opts.only)
    : kind === 'sem' ? laySEM(m, sel, lw, lh, DARK, opts) : null;
  const text = items ? null : (m?.note || '표시할 수 없습니다');
  const out = toCanvas(items || [T(lw / 2, lh / 2, text.length > 60 ? text.slice(0, 58) + '…' : text, { size: 13, fill: DARK.t2, anchor: 'middle' })], lw, lh, k, DARK.bg);
  return out;
}

// 3D Wulff 입자: 반지름 1, 원점 중심. 면 가족별 색, 고른 가족은 마젠타, 얇은 어두운 모서리
export function buildWulff(m, sel) {
  const W = m?.wulff; if (!W?.tri?.length) return null;
  const colors = famColors(m), pos = [], col = [], c = new THREE.Color();
  let rmax = 0;
  W.tri.forEach(t => t.p.forEach(p => { rmax = Math.max(rmax, Math.hypot(...p)); }));
  W.tri.forEach(t => {
    c.set(selMatches(sel, t.fam) ? LIGHT.acc : colors.get(famKey(t.fam)) || GREYS[0]);
    t.p.forEach(p => { pos.push(p[0] / rmax, p[1] / rmax, p[2] / rmax); col.push(c.r, c.g, c.b); });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const grp = new THREE.Group(); grp.name = 'wulff';
  grp.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, metalness: 0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
  const ids = facetIds(W.tri), seen = new Map(), key = p => p.map(x => x.toFixed(3)).join(','), seg = [];
  W.tri.forEach((t, i) => { for (let j = 0; j < 3; j++) {
    const p1 = t.p[j], p2 = t.p[(j + 1) % 3], ek = [key(p1), key(p2)].sort().join('|'), o = seen.get(ek);
    if (!o) seen.set(ek, { p: [p1, p2], id: ids[i].id }); else if (o.id !== ids[i].id) seg.push(...p1, ...p2);
  } });
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(seg.map(v => v / rmax), 3));
  grp.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x15181d, transparent: true, opacity: .75 })));
  return grp;
}

// 차트 아래 한 줄 설명
export function measCaption(kind, m) {
  if (!m) return '';
  if (kind === 'xrd') return `Cu Kα₁, ${m.wavelength || 1.5406} Å`;
  if (kind === 'saed') return `${idxPlain(m.zone || [0, 0, 1], '[', ']')} 정대축, ${m.voltage_kV || 200} kV`;
  if (kind === 'eels') return 'MP 계산값';
  if (kind === 'sem') return m.wulff ? '표면 에너지로 계산한 평형 모양' : (m.note || '');
  return m.note || '';
}
