// 공정 애니메이션 (ALD / 스퍼터링) — 개념도: 크기·시간은 실제 비율이 아니다.
// 입력은 서버 `process` 객체 (recipes.process_payload). DOM·앱 상태를 쓰지 않는 순수 모듈.
import * as THREE from 'three';

const NOTE = '개념도이며 시간·크기는 실제 비율이 아닙니다.';
const SUB_COL = '#c9ced6', EDGE_COL = '#30353d', PURGE_COL = '#a3aec2', ION_COL = '#a35cff';

// ---------- 작은 도구들
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const clamp01 = u => u <= 0 ? 0 : u >= 1 ? 1 : u;
const ease = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
// 나타남·사라짐 크기 (튀지 않게): 0..1 구간의 앞뒤 w만큼 서서히
const env = (u, w = .12) => u < 0 || u > 1 ? 0 : ease(u / w) * ease((1 - u) / w);
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
// 화학식 숫자 → 아래첨자, plasma → 플라즈마
const chem = s => String(s ?? '').replace(/([A-Za-z)\]])(\d+)/g, (_, a, n) => a + [...n].map(d => SUBS[d]).join(''))
  .replace(/\s*plasma/ig, ' 플라즈마').trim();
function counts(f) { const m = {}; for (const [, e, n] of String(f).matchAll(/([A-Z][a-z]?)(\d*\.?\d*)/g)) m[e] = (m[e] || 0) + (parseFloat(n) || 1); return m; }
// 흰색에 가까운 색(H 등)은 흰 배경에서 안 보이므로 살짝 어둡게
function safeColor(hex) {
  const c = new THREE.Color(hex || '#cccccc'), l = .2126 * c.r + .7152 * c.g + .0722 * c.b;
  if (l > .86) c.lerp(new THREE.Color('#8f99a6'), .28);
  return c;
}
const css = c => '#' + c.getHexString();

// ---------- 원자 풀: 종류별 InstancedMesh 하나, 매 프레임 begin → put → end
function makePools(group, colorOf) {
  const SPH = new THREE.SphereGeometry(1, 20, 14), pools = {}, m4 = new THREE.Matrix4();
  const get = (key, max) => {
    if (pools[key]) return pools[key];
    const glow = key.endsWith('*'), el = key.replace('*', ''), col = colorOf(el);
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .55, metalness: 0,
      ...(glow ? { emissive: col, emissiveIntensity: .55 } : {}),
      ...(el === 'purge' ? { transparent: true, opacity: .45, depthWrite: false } : {}) });   // 퍼지 기체는 반투명 (원소 색과 헷갈리지 않게)
    const mesh = new THREE.InstancedMesh(SPH, mat, max);
    mesh.count = 0; mesh.frustumCulled = false;        // 움직이는 인스턴스: 잘못된 경계구로 깜빡이지 않게
    group.add(mesh);
    return (pools[key] = { mesh, max, n: 0 });
  };
  return {
    get,
    begin() { for (const p of Object.values(pools)) p.n = 0; },
    put(key, x, y, z, r) {
      if (!(r > .005)) return;
      const p = pools[key]; if (!p || p.n >= p.max) return;
      m4.makeScale(r, r, r).setPosition(x, y, z); p.mesh.setMatrixAt(p.n++, m4);
    },
    end() { for (const p of Object.values(pools)) { p.mesh.count = p.n; p.mesh.instanceMatrix.needsUpdate = true; } },
  };
}

// 회색 기판 (테두리 선 포함)
function slab(geo) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: SUB_COL, roughness: .7, metalness: 0 })));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: EDGE_COL })));
  return g;
}

export function buildProcess(proc) {
  const group = new THREE.Group(), inner = new THREE.Group(); group.add(inner);
  const colors = proc?.colors || {};
  const colorOf = el => el === 'purge' ? new THREE.Color(PURGE_COL) : el === 'ion' ? new THREE.Color(ION_COL) : safeColor(colors[el]);
  const pools = makePools(inner, colorOf);
  const o = proc?.method === 'ald' ? buildALD(proc, inner, pools, colorOf) : buildSputter(proc, inner, pools, colorOf);
  inner.scale.setScalar(.5 / o.radius); inner.position.y = -o.cy * .5 / o.radius;   // 원점 중심, 반지름 ~0.5 안에
  const update = t => { t = Math.max(0, +t || 0); pools.begin(); const r = o.update(t); pools.end(); return r; };
  update(0);
  return {
    group, update, phases: o.phases, period: o.period, title: o.title, sub: o.sub, legend: o.legend,
    source: o.source, note: NOTE,
    dispose() {
      group.traverse(x => { x.geometry?.dispose(); const m = x.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(k => k.dispose()); });
      group.clear();
    },
  };
}

// ---------- ALD: 금속 전구체 펄스 → 퍼지 → 반응물 펄스 → 퍼지 (사이클마다 한 층)
const ALD = { G: 4, D: 1.7, LAYER: .95, CYC: 3, PULSE: 5, PURGE: 2.6, DESC: 1.2, FLY: 1.6, H0: 5 };
function ligDir(n, k) {                       // 0번 리간드가 표면 쪽 (흡착 때 떨어짐)
  if (k === 0) return new THREE.Vector3(0, -1, 0);
  if (n === 2) return new THREE.Vector3(0, 1, 0);
  const f = 2 * Math.PI * (k - 1) / (n - 1), th = 1.15;
  return new THREE.Vector3(Math.sin(th) * Math.cos(f), Math.cos(th), Math.sin(th) * Math.sin(f));
}

function buildALD(p, g, pools) {
  const { G, D, LAYER, CYC, PULSE, PURGE } = ALD, steps = p.steps || [];
  let iM = steps.findIndex(s => s.kind === 'metal'), iC = steps.findIndex(s => s.kind === 'co');
  if (iC < 0) iC = steps.findIndex((s, k) => k !== iM);
  // 막 원소: 금속 + 음이온 (O·N·S …)
  const fc = counts(p.material), metal = p.metal || Object.keys(fc)[0];
  const anion = Object.keys(fc).find(e => e !== metal && e !== 'H');
  const nan = anion ? ((fc[anion] || 1) / (fc[metal] || 1) > 1.2 ? 2 : 1) : 0;
  const term = anion && anion !== 'O' ? anion : 'O', termTxt = `-${term}H`;   // 표면 말단: 산화물 -OH, 질화물 -NH …

  const mat = chem(p.material), byp = s => (s.byproducts?.length ? s.byproducts.map(chem).join('·') : '부산물');
  const ph = [];
  steps.forEach((s, k) => {
    const kind = k === iM ? 'A' : k === iC ? 'B' : 'X', nm = chem(s.name) + (s.plasma && !/plasma/i.test(s.name) ? ' 플라즈마' : '');
    ph.push(kind === 'A'
      ? { kind, k, step: s, key: 'metal', name: `금속 전구체 펄스 (${nm})`,
          text: `${nm} 분자가 표면 ${termTxt} 자리에 화학흡착하고 리간드 하나가 H와 함께 ${byp(s)}(으)로 떨어지며, 자리가 다 차면 더 붙지 않는다(자기제한).` }
      : kind === 'B'
      ? { kind, k, step: s, key: 'co', name: `반응물 펄스 (${nm})`,
          text: `${nm} 분자가 남은 리간드를 떼어 내고 ${mat} 한 층을 만든 뒤 표면을 다시 반응할 수 있는 상태로 되돌린다.` }
      : { kind, k, step: s, key: 'extra' + k, name: `추가 반응물 펄스 (${nm})`,
          text: `${nm}을(를) 추가로 넣어 표면과 반응시킨다.` });
    ph.push({ kind: 'purge', k, key: 'purge-' + (kind === 'A' ? 'metal' : kind === 'B' ? 'co' : 'extra' + k), name: '퍼지',
      text: `불활성 기체가 남은 ${kind === 'A' ? '전구체와' : '반응물과'} 부산물을 쓸어내 두 반응물이 기체 상태에서 만나지 않게 한다.` });
  });
  ph.forEach(f => f.dur = f.kind === 'purge' ? PURGE : PULSE);
  let t0 = 0; ph.forEach(f => { f.t0 = t0; t0 += f.dur; });
  const T = t0 || 1, A = ph.find(f => f.kind === 'A'), B = ph.find(f => f.kind === 'B');

  // 기판: 회색 판, 윗면 y = 0
  const W = G * D + .8, sb = slab(new THREE.BoxGeometry(W, .7, W)); sb.position.y = -.35; g.add(sb);

  // 원자 풀 준비 (최대 개수)
  const need = {}, want = (k, n) => { need[k] = (need[k] || 0) + n; };   // 같은 원소가 여러 역할이면 개수를 더함
  const N = G * G, molMax = N + 16;
  want(metal, N * CYC + molMax);
  want(term, N * (CYC * nan + 2) + molMax * 3); if (anion) want(anion, N * (CYC * nan + 2) + molMax * 3); want('H', N + molMax * 3); pools.get('purge', 40);
  const keyOf = (e, plasma) => e + (plasma ? '*' : '');
  for (const s of steps) {
    if (s.kind === 'metal') { want(s.center, molMax); (s.lig_el || []).forEach(e => want(e, molMax * 6)); }
    else (s.atoms || []).forEach(e => want(keyOf(e, s.plasma), molMax * 4));
  }
  want('H', N * 8);                                    // 떠나는 리간드와 함께 가는 H
  for (const [k, n] of Object.entries(need)) pools.get(k, n);
  const used = new Set(Object.keys(need).map(k => k.replace('*', '')));

  const sites = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const s = sites.length;
    sites.push({ x: (i - (G - 1) / 2) * D, z: (j - (G - 1) / 2) * D, a: .3 + 2.4 * rnd(s), b: .3 + 2.4 * rnd(s + 37),
      jx: (rnd(s + 11) - .5) * 3, jz: (rnd(s + 13) - .5) * 3 });
  }
  const put = pools.put;
  // 금속 전구체 분자: 중심 + 리간드 (skip = 그리지 않을 리간드 번호 집합)
  const drawMetalMol = (st, x, y, z, sc, skip) => {
    if (!st) return;
    put(st.center, x, y, z, .5 * sc);
    const L = st.lig_el || [];
    L.forEach((e, k) => { if (skip?.(k)) return; const d = ligDir(L.length, k); put(e, x + d.x * .8, y + d.y * .8, z + d.z * .8, .34 * sc); });
  };
  const drawCoMol = (st, x, y, z, sc) => {
    if (!st) return;
    (st.atoms || []).forEach((e, k) => {
      const dx = k ? Math.cos(k * 2.1) * .45 : 0, dy = k ? .3 : 0, dz = k ? Math.sin(k * 2.1) * .45 : 0;
      put(keyOf(e, st.plasma), x + dx, y + dy, z + dz, (k ? .24 : .36) * sc);
    });
  };
  const drawMol = (st, x, y, z, sc) => st?.kind === 'metal' ? drawMetalMol(st, x, y, z, sc) : drawCoMol(st, x, y, z, sc);

  function update(t) {
    const { LAYER, DESC, FLY, H0 } = ALD, loop = T * CYC, tl = t % loop, c = Math.floor(tl / T), tc = tl - c * T;
    const tA = A ? A.t0 : 0, tB = B ? B.t0 : T;
    const pi = Math.max(0, ph.findIndex(f => tc >= f.t0 && tc < f.t0 + f.dur)), cur = ph[pi] || { t0: 0, dur: T };
    // 반복 직전에 막이 서서히 줄어들고, 처음에 표면 -OH가 서서히 생김
    const fade = 1 - ease((tl - (loop - .9)) / .9), born = c === 0 ? ease(tc / .5) : 1;
    const ft = c * LAYER;
    for (const s of sites) {
      const tArr = tA + s.a + DESC, tCom = tB + s.b + DESC;
      const arrived = !!A && tc >= tArr, committed = !!B && tc >= tCom;
      // 이미 쌓인 층 + 이번 사이클에 막 생긴 층
      const layers = c + (committed ? 1 : 0);
      for (let L = 0; L < layers; L++) {
        const grow = L === c ? ease((tc - tCom) / .45) : 1;
        put(metal, s.x, L * LAYER + .62, s.z, .5 * fade);
        if (anion) [[D / 2, 0], [0, D / 2]].slice(0, nan).forEach(([dx, dz]) => put(anion, s.x + dx, L * LAYER + .3, s.z + dz, .34 * grow * fade));
      }
      // 표면 말단(-OH 등): 반응물 펄스가 끝나면 새 층 위에 다시 생김
      const fresh = committed ? ease((tc - tCom - .2) / .45) : 1, lvl = committed ? ft + LAYER : ft;
      const ohR = (committed ? fresh : born) * fade;
      put(term, s.x, lvl + .1, s.z, .34 * ohR);
      // H는 첫 리간드와 함께 부산물로 떠남
      if (!arrived || committed) put('H', s.x, lvl + .5, s.z, .2 * ohR);

      // 금속 전구체: 내려와 흡착 → 리간드 0 + H 이탈 → (반응물 뒤) 나머지 리간드 이탈
      const st = A?.step;
      if (st && tc >= tA + s.a && !committed) {
        const u = ease((tc - tA - s.a) / DESC), sc = ease((tc - tA - s.a) / .25);
        const x = s.x + s.jx * (1 - u), y = ft + .62 + H0 * (1 - u), z = s.z + s.jz * (1 - u);
        drawMetalMol(st, x, y, z, sc, k => k === 0 && arrived);
        if (arrived && st.lig_el?.length) {
          const u2 = (tc - tArr) / FLY, r = 1 - ease((u2 - .55) / .45);
          if (u2 < 1) {
            put(st.lig_el[0], s.x + s.jx * u2, ft + .2 + 5 * u2, s.z + s.jz * u2, .34 * r);
            put('H', s.x + s.jx * u2 + .35, ft + .2 + 5 * u2 + .15, s.z + s.jz * u2, .2 * r);
          }
        }
      }
      if (st && committed) {
        const u3 = (tc - tCom) / FLY, r = 1 - ease((u3 - .55) / .45), L = st.lig_el || [];
        if (u3 < 1) L.forEach((e, k) => {
          if (!k) return; const d = ligDir(L.length, k);
          put(e, s.x + d.x * (.8 + 3 * u3), ft + .62 + d.y * .8 + 5 * u3, s.z + d.z * (.8 + 3 * u3), .34 * r);
          put('H', s.x + d.x * (.8 + 3 * u3) + .3, ft + .62 + d.y * .8 + 5 * u3 + .2, s.z + d.z * (.8 + 3 * u3), .2 * r);
        });
      }
      // 반응물 분자: 내려와 표면에 닿으면 사라지며 층이 됨
      const co = B?.step;
      if (co && tc >= tB + s.b && tc < tCom + .35) {
        const u = ease((tc - tB - s.b) / DESC), sc = ease((tc - tB - s.b) / .25) * (1 - ease((tc - tCom) / .35));
        drawCoMol(co, s.x - s.jz * (1 - u), ft + 1.5 + H0 * (1 - u), s.z + s.jx * (1 - u), sc);
      }
    }
    // 자리가 다 찬 표면에서 튕겨 나가는 분자 (자기제한)
    const bounce = (st, t0, k) => {
      const u = (tc - t0) / 2; if (!st || u < 0 || u > 1) return;
      const s = sites[(k * 5 + 3) % sites.length];
      drawMol(st, s.x + D / 2, ft + LAYER + 1.8 + 4.2 * (1 - 2 * u) ** 2, s.z + (u - .5) * 2, env(u));
    };
    if (A) for (let k = 0; k < 4; k++) bounce(A.step, tA + 2.7 + k * .45, k);
    if (B) for (let k = 0; k < 3; k++) bounce(B.step, tB + 2.9 + k * .5, k + 11);
    ph.filter(f => f.kind === 'X').forEach(f => { for (let k = 0; k < 5; k++) bounce(f.step, f.t0 + .4 + k * .8, k + 7); });
    // 퍼지: 불활성 기체 분자가 옆으로 쓸고 지나감
    if (cur.kind === 'purge') {
      const tau = tc - cur.t0, fr = ease(tau / .35) * ease((cur.dur - tau) / .35);
      for (let k = 0; k < 14; k++) {
        const u = (tau / cur.dur * 1.5 + rnd(k)) % 1, x = -4.3 + 8.6 * u, y = ft + 1.8 + 3.4 * rnd(k + 50), z = (rnd(k + 90) - .5) * 6;
        const r = .26 * fr * env(u, .08);
        pools.put('purge', x - .25, y, z, r); pools.put('purge', x + .25, y, z, r);
      }
    }
    return { phase: pi, cycle: c, progress: clamp01((tc - cur.t0) / cur.dur) };
  }

  // 범례: 실제로 쓰는 색만
  const legend = [], seen = new Set(), add = (el, label) => { if (!el || seen.has(el) || !used.has(el)) return; seen.add(el); legend.push([css(safeColor(p.colors?.[el])), label]); };
  add(metal, `${metal} (금속)`);
  if (anion) add(anion, `${anion} (막)`);
  for (const s of steps) if (s.kind === 'metal') (s.lig_el || []).forEach(e => add(e, `${e} (리간드)`));
  for (const s of steps) (s.atoms || []).forEach(e => add(e, e));
  add(term, term); add('H', 'H');
  legend.push([PURGE_COL, '퍼지 기체 (N₂·Ar)'], [SUB_COL, '기판']);

  const refs = (p.refs || []).join(' · ');
  const source = p.source || refs
    ? [`Atomic Limits ALD DB${p.process_id != null ? ' #' + p.process_id : ''} (CC BY 4.0)`, refs].filter(Boolean).join(' · ') : '';
  return {
    update, period: T, radius: 6.9, cy: 3.6,
    phases: ph.map(({ key, name, text }) => ({ key, name, text })),
    title: `${mat} ALD`, sub: steps.map(s => chem(s.name)).join(' / '), legend, source,
  };
}

// ---------- 스퍼터링: Ar⁺ → 타깃 → 튀어나온 원자 → 기판 (원리 그림)
function buildSputter(p, g, pools) {
  const R = 3.4, TY = 7.2, tEls = Object.keys(counts(p.target || p.material));
  const reactive = p.reactive || [], rx = reactive.map(x => Object.keys(counts(x))[0]).filter(Boolean);
  const filmEls = [...new Set(p.film?.length ? p.film : Object.keys(counts(p.material)))];
  // 금속 원자가 먼저 보이게: 타깃 원소 → 기체 원소 순
  filmEls.sort((a, b) => tEls.includes(b) - tEls.includes(a));
  const mat = chem(p.material), tgtName = chem(p.target || p.material);

  // 기판 (원판), 타깃, 자석
  const sb = slab(new THREE.CylinderGeometry(R, R, .3, 48)); sb.position.y = -.15; g.add(sb);
  const tg = new THREE.CylinderGeometry(R, R, .5, 48);
  const tgt = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: safeColor(p.colors?.[tEls[0]]), roughness: .45, metalness: .1 }));
  tgt.position.y = TY + .25; g.add(tgt);
  const tl = new THREE.LineSegments(new THREE.EdgesGeometry(tg, 20), new THREE.LineBasicMaterial({ color: EDGE_COL })); tl.position.y = TY + .25; g.add(tl);
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(R * .8, R * .8, .45, 48), new THREE.MeshStandardMaterial({ color: 0x4a5262, roughness: .7 }));
  mag.position.y = TY + .72; g.add(mag);
  // 플라즈마 빛 (보통 혼합: 흰 배경에서도 보이게)
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16),
    new THREE.MeshBasicMaterial({ color: ION_COL, transparent: true, opacity: .14, depthWrite: false }));
  glow.scale.set(R * 1.05, .95, R * 1.05); glow.position.y = TY - 1.1; glow.renderOrder = 1; g.add(glow);

  const NF = 480, fpos = [];
  for (let i = 0; i < NF; i++) {
    const r = R * .92 * Math.sqrt(rnd(i)), f = 2 * Math.PI * rnd(i + 7), L = Math.floor(i / 110);
    fpos.push([r * Math.cos(f), .14 + L * .27 + .05 * rnd(i + 3), r * Math.sin(f), filmEls[i % filmEls.length]]);
  }
  const NI = 26, used = new Set();
  filmEls.forEach(e => { pools.get(e, NF + NI); used.add(e); });
  tEls.forEach(e => { pools.get(e, NF + NI); used.add(e); });
  pools.get('ion', NI); pools.get('Ar', 16); rx.forEach(e => { pools.get(e, NF + 30); used.add(e); });

  const steps = [
    ['plasma', '플라즈마 방전', '진공 챔버에 Ar을 넣고 타깃(음극)에 전압을 걸면 글로 방전이 일어나 Ar 플라즈마(Ar⁺ + 전자)가 생긴다.'],
    ['magnetron', '마그네트론', '타깃 뒤의 자석이 전자를 타깃 가까이 가둬 플라즈마를 진하게 만든다.'],
    ['impact', 'Ar⁺ 충돌 · 원자 방출', 'Ar⁺ 이온이 음극인 타깃 쪽으로 가속되어 부딪히고, 운동량을 받은 타깃 원자가 튀어나온다.'],
    ['growth', '박막 성장', '튀어나온 원자가 날아가 기판에 쌓이며 박막이 자란다 (물리 기상 증착, PVD).'],
    ...(reactive.length ? [['reactive', '반응성 스퍼터링', `함께 넣은 ${reactive.map(chem).join('·')} 기체가 쌓이는 금속 원자와 반응해 ${mat} 화합물 막이 된다.`]] : []),
  ];
  const STEP = 4, period = STEP * steps.length, LOOP = period * 2, FILL = LOOP - 6;
  const put = pools.put;

  function update(t) {
    const P = 1.6, H = .45, F = 1.1, ts = t % LOOP;
    glow.material.opacity = .12 + .04 * Math.sin(t * 5);
    // 막: 일정하게 쌓이다가 반복 직전에 서서히 줄어듦
    const fade = 1 - ease((ts - (LOOP - 1.2)) / 1.2), n = Math.min(NF, Math.floor(ts / FILL * NF));
    const top = .14 + Math.min(n, NF - 1) / 110 * .27;
    for (let i = 0; i < n; i++) {
      const [x, y, z, e] = fpos[i], gr = ease((ts / FILL * NF - i) / 6);   // 새 원자는 살짝 커지며 붙음
      put(e, x, y, z, .22 * gr * fade);
    }
    // Ar⁺ 이온 → 타깃 충돌 → 타깃 원자가 기판으로
    for (let k = 0; k < NI; k++) {
      const ph = t + P * rnd(k), tau = ph % P, cyc = Math.floor(ph / P);
      const x0 = (rnd(k * 7 + cyc) - .5) * R * 1.4, z0 = (rnd(k * 11 + cyc + 3) - .5) * R * 1.4;
      if (tau < H) put('ion', x0, TY - 1.7 + 1.65 * (tau / H) ** 2, z0, .2 * ease(tau / (H * .3)));
      const u = (tau - H) / F;
      if (u >= 0 && u < 1) {
        const xs = (rnd(k * 13 + cyc) - .5) * R * 1.5, zs = (rnd(k * 17 + cyc) - .5) * R * 1.5, us = u * u * (1.6 - .6 * u);
        const yEnd = top + .1;
        put(tEls[k % tEls.length], x0 + (xs - x0) * us, TY - .05 - (TY - .05 - yEnd) * us, z0 + (zs - z0) * us, .24 * env(u, .1));
      }
    }
    // 떠다니는 Ar 중성 원자
    for (let k = 0; k < 12; k++)
      put('Ar', Math.sin(t * .3 + k) * R * .8, 2.6 + 2.6 * rnd(k) + Math.sin(t * .7 + k * 2) * .5, Math.cos(t * .25 + k * 1.7) * R * .8, .18);
    // 반응성 기체 분자 (N₂, O₂ …) 는 기판 가까이
    rx.forEach((e, j) => {
      for (let k = 0; k < 10; k++) {
        const q = k + j * 10, x = Math.sin(t * .4 + q * 1.3) * R * .8, y = 1.6 + 2.2 * rnd(q + 5) + Math.sin(t * .9 + q) * .35, z = Math.cos(t * .35 + q) * R * .8;
        put(e, x - .2, y, z, .2); put(e, x + .2, y, z, .2);
      }
    });
    const tc = t % period, pi = Math.min(steps.length - 1, Math.floor(tc / STEP));
    return { phase: pi, cycle: Math.floor(t / period), progress: clamp01((tc - pi * STEP) / STEP) };
  }

  const legend = [], seen = new Set(), add = (col, label, key) => { if (seen.has(key)) return; seen.add(key); legend.push([col, label]); };
  tEls.forEach(e => add(css(safeColor(p.colors?.[e])), `${e} (타깃)`, e));
  rx.forEach(e => add(css(safeColor(p.colors?.[e])), `${e} (반응성 기체)`, e));
  filmEls.forEach(e => add(css(safeColor(p.colors?.[e])), e, e));
  add(css(safeColor(p.colors?.Ar)), 'Ar', 'Ar'); add(ION_COL, 'Ar⁺ 이온 · 플라즈마', 'ion'); add(SUB_COL, '기판', 'sub');

  const gases = (p.gases?.length ? p.gases : ['Ar']).map(chem).join(' + ');
  return {
    update, period, radius: 5.6, cy: 4,
    phases: steps.map(([key, name, text]) => ({ key, name, text })),
    title: `${mat} 스퍼터링`, sub: `타깃 ${tgtName} · ${gases}`, legend, source: '',
  };
}
