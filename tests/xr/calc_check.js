// 계산 탭 검사 (헤드리스 Chromium). 모든 구조 × 모든 입력에서 계산 탭이 깨지지 않는지 본다.
//
//   node calc_check.js [URL]       # 기본 http://localhost:8000 (xr/server.py가 켜져 있어야 서버 검사까지 함)
//
// 1) 입력 규칙 (calc.batch): 구조마다 아무 값(틀린 자리, 0개, 음수, 없는 원소, 문자열…)을 넣어도
//    결과가 늘 유효하다: 자리·개수·원소가 선택지 안, 경우의 수 ≤ 한도, 고른 원자 번호가 겹치지 않고 그 원소,
//    다시 넣으면 같은 값 (멱등).
// 2) 화면: 구조마다 카드 넷을 하나씩 펼쳐 오류·가로 넘침이 없고, 고르는 칸의 값이 모델과 같다.
//    고르는 칸의 모든 선택지를 하나씩 골라도 값이 유효하게 남는다. 폭 1440 / 1000 / 390.
// 3) 서버 (켜져 있을 때): 작은 결정마다 배치 나열을 실제로 돌려, 서버가 고른 원자가 화면이 고른 원소와 같은지
//    (초격자 번호 규칙 확인). 서버가 꺼진 상태도 흉내 내어 모든 카드가 이유와 함께 잠기는지 본다.
// 실패가 하나라도 있으면 종료 코드 1.
const { createRequire } = require('module');
const { execSync } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')); }
const URL = (process.argv[2] || 'http://localhost:8000').replace(/\/$/, '') + '/?nosw';

const fails = [];
const bad = (where, msg) => { fails.push(`${where}: ${msg}`); if (fails.length < 60) console.log('  ✗', where, msg); };

(async () => {
  const b = await chromium.launch();
  for (const [W, H, tag] of [[1440, 900, 'pc'], [1000, 800, 'tablet'], [390, 844, 'phone']]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    p.on('pageerror', e => bad(tag, 'pageerror ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to (load|fetch)|favicon|net::/.test(m.text())) bad(tag, 'console ' + m.text()); });
    await p.goto(URL); await p.waitForFunction(() => window.__DATA?.length > 5); await p.waitForTimeout(1200);
    const online = await p.evaluate(async () => (await import('/js/state.js')).A.online);
    console.log(`[${tag}] 서버 ${online ? '켜짐' : '꺼짐'}, 구조 ${await p.evaluate(() => __DATA.length)}개`);

    // ---------- 1) 입력 규칙 ----------
    if (tag === 'pc') {
      const r = await p.evaluate(async () => {
        const calc = await import('/js/calc.js'), st = await import('/js/state.js'), el = await import('/js/elements.js');
        const out = [], junk = [undefined, null, '', 'x', -1, 0, 1, 2, 3, 4, 5, 99, '2', 2.5, NaN, 'Zz', 'vac', 'VAC', 'Si', 'H', 'Bi', 'Po', 'He', 'Og'];
        let checked = 0;
        for (const d of st.DATA) {
          if (!calc.crystal(d)) { if (calc.siteOptions(d).length) out.push(`${d.mp}: 결정이 아닌데 자리 선택지가 있음`); continue; }
          const sites = calc.siteOptions(d);
          const keys = [...sites.map(s => s.key), 'w:Xx:1a', 'e:Q', '', undefined];
          for (const site of keys) for (const n of junk) for (const to of junk) {
            const f = { site, n, to }, m = calc.batch(d, f); checked++;
            const tagd = `${d.mp} ${JSON.stringify(f)}`;
            if (!m.ok) { if (sites.length) out.push(`${tagd}: ok=false (${m.why})`); continue; }
            if (!sites.some(s => s.key === m.site.key)) out.push(`${tagd}: 자리가 선택지 밖`);
            if (!m.nOpts.includes(m.n) || m.n < 1 || m.n > calc.LIMIT.n) out.push(`${tagd}: 개수 ${m.n}`);
            if (!m.toOpts.some(o => o.v === m.to) || m.to === m.site.el) out.push(`${tagd}: 원소 ${m.to}`);
            if (m.to !== 'vac' && !el.isElement(m.to)) out.push(`${tagd}: 원소 기호 아님 ${m.to}`);
            if (m.combos > calc.LIMIT.combos || m.combos !== calc.comb(m.M, m.n)) out.push(`${tagd}: 경우의 수 ${m.combos}`);
            const idx = m.sel.idx, m3 = m.scale ** 3;
            if (idx.length !== m.M || new Set(idx).size !== idx.length) out.push(`${tagd}: 원자 번호 ${idx.length}/${m.M}`);
            if (idx.some(i => !Number.isInteger(i) || i < 0 || i >= m.Ntot || d.species[Math.floor(i / m3)] !== m.site.el)) out.push(`${tagd}: 다른 원소나 범위 밖 번호`);
            if (m.op === 'vac' && m.n >= m.Ntot) out.push(`${tagd}: 모두 비움`);
            const again = calc.batch(d, { site: m.site.key, n: m.n, to: m.to });
            if (again.key !== m.key) out.push(`${tagd}: 멱등 아님`);
          }
          // 같은 구조, 같은 입력이면 같은 결과 (결정론)
          const a = JSON.stringify(calc.batch(d, { site: sites[0].key, n: 2, to: 'vac' })), c = JSON.stringify(calc.batch(d, { site: sites[0].key, n: 2, to: 'vac' }));
          if (a !== c) out.push(`${d.mp}: 같은 입력, 다른 결과`);
        }
        return { out: out.slice(0, 40), n: out.length, checked };
      });
      console.log(`  입력 규칙: ${r.checked.toLocaleString()}가지 입력 확인`);
      r.out.forEach(x => bad('규칙', x)); if (r.n > r.out.length) bad('규칙', `… 외 ${r.n - r.out.length}개`);
    }

    // ---------- 2) 화면 ----------
    const N = await p.evaluate(() => __DATA.length);
    for (let i = 0; i < N; i++) {
      const name = await p.evaluate(i => { __select(i); return __DATA[i].mp; }, i);
      await p.waitForTimeout(80);
      // 계산 탭 열기 (넓으면 오른쪽 탭, 좁으면 시트 탭)
      const opened = await p.evaluate(() => { const t = document.querySelector('[data-act="right:calc"]'); const s = document.querySelector('[data-act="sheet:calc"]');
        const el = (s && s.offsetParent) ? s : t; if (!el || !el.offsetParent) return false; el.click(); return true; });
      if (!opened) { bad(`${tag} ${name}`, '계산 탭 단추가 안 보임'); continue; }
      await p.waitForTimeout(60);
      const keys = await p.evaluate(async () => { const calc = await import('/js/calc.js'), st = await import('/js/state.js'); const d = st.cur(); return calc.crystal(d) ? calc.tools(d).map(t => [t.key, t.ok]) : []; });
      if (!keys.length) {
        const txt = await p.evaluate(() => document.querySelector('#pg-calc')?.textContent || '');
        if (!/결정 구조에서/.test(txt)) bad(`${tag} ${name}`, '결정이 아닌데 안내가 없음');
      }
      for (const [k, ok] of keys) {
        await p.evaluate(async k => { const calc = await import('/js/calc.js'); const st = await import('/js/state.js'); if (st.S.calc !== k) calc.setCalc(k); }, k);
        await p.waitForTimeout(k === 'anal' && online ? 0 : 40);
        if (k === 'anal' && online && ok) await p.waitForFunction(async () => { const st = await import('/js/state.js'); const a = st.ANAL[st.cur().mp]; return a && a !== 'loading'; }, null, { timeout: 60000 }).catch(() => bad(`${tag} ${name}`, '분석이 60초 안에 안 끝남'));
        const chk = await p.evaluate(async ([k, ok]) => {
          const calc = await import('/js/calc.js'), st = await import('/js/state.js'), d = st.cur(), out = [];
          const pane = document.querySelector('#pane-calc');
          if (pane.hidden) out.push('계산 칸이 숨겨짐');
          if (pane.scrollWidth > pane.clientWidth + 1) out.push(`가로 넘침 ${pane.scrollWidth}>${pane.clientWidth}`);
          for (const el of pane.querySelectorAll('table, svg, .sent, .r-row, .ph-list')) { const r = el.getBoundingClientRect(), q = pane.getBoundingClientRect(); if (r.width && r.right > q.right + 1) out.push(`${el.className || el.tagName} 오른쪽 넘침`); }
          const open = !!pane.querySelector('.ct.open');
          if (ok && !open) out.push(`${k} 카드가 안 펼쳐짐`);
          if (!ok && open) out.push(`${k}: 못 쓰는 카드가 펼쳐짐`);
          if (!ok && !pane.querySelector('.ct.off small')?.textContent) out.push(`${k}: 잠긴 이유 없음`);
          if (/undefined|\bNaN\b|\[object|Infinity/.test(pane.textContent)) out.push(`이상한 글자: ${pane.textContent.match(/.{0,20}(undefined|\bNaN\b|\[object|Infinity).{0,10}/)?.[0]}`);
          if (k === 'cfg' && ok) {
            const m = calc.batch(d), get = n => pane.querySelector(`select[data-calc="${n}"]`)?.value;
            if (m.ok && (get('site') !== m.site.key || +get('n') !== m.n || get('to') !== m.to)) out.push(`고르는 칸 값이 모델과 다름 ${get('site')},${get('n')},${get('to')} vs ${m.site.key},${m.n},${m.to}`);
          }
          // 3D 강조는 calc.selection과 같아야 한다
          const want = calc.selection(d);
          if (JSON.stringify(want) !== JSON.stringify(st.S.selSites)) out.push('3D 강조가 규칙과 다름');
          if (k !== 'anal' && st.S.colorBy !== 'el') out.push('분석이 닫혔는데 색칠이 남음');
          return out;
        }, [k, ok]);
        chk.forEach(x => bad(`${tag} ${name} ${k}`, x));
        // 배치: 모든 선택지를 하나씩 골라 본다 (원소는 앞 12개)
        if (k === 'cfg' && ok) {
          const r = await p.evaluate(async () => {
            const calc = await import('/js/calc.js'), st = await import('/js/state.js'), out = [];
            const sel = n => document.querySelector(`#pg-calc select[data-calc="${n}"]`);
            const pickAll = (n, lim) => { const s = sel(n); if (!s) { out.push(`${n} 칸 없음`); return []; } return [...s.options].map(o => o.value).slice(0, lim); };
            for (const name of ['site', 'n', 'to']) for (const v of pickAll(name, name === 'to' ? 12 : 99)) {
              const s = sel(name); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true }));
              const m = calc.batch(st.cur());
              if (!m.ok) { out.push(`${name}=${v} 뒤 모델이 깨짐`); continue; }
              if (name === 'site' && m.site.key !== v) out.push(`자리 ${v}를 골랐는데 ${m.site.key}`);
              if (name === 'n' && m.n !== +v) out.push(`개수 ${v}를 골랐는데 ${m.n}`);
              if (name === 'to' && m.to !== v) out.push(`원소 ${v}를 골랐는데 ${m.to}`);
              if (sel(name)?.value !== v) out.push(`${name} 칸이 ${v}로 남지 않음`);
            }
            return out;
          });
          r.forEach(x => bad(`${tag} ${name} 고르기`, x));
        }
      }
      await p.evaluate(async () => (await import('/js/calc.js')).setCalc(null));
    }

    // ---------- 3) 서버 ----------
    if (tag === 'pc' && online) {
      const r = await p.evaluate(async () => {
        const calc = await import('/js/calc.js'), st = await import('/js/state.js'), out = [];
        let ran = 0;
        for (let i = 0; i < st.DATA.length; i++) {
          const d = st.DATA[i];
          if (!d.preset || d.kind !== 'bulk' || d.species.length > 12) continue;
          __select(i); calc.setCalc('cfg');
          for (const s of calc.siteOptions(d)) {
            calc.setForm({ site: s.key, n: 1, to: 'vac' });
            calc.runConfigs(d);
            for (let t = 0; t < 400 && calc.result(d)?.loading; t++) await new Promise(r => setTimeout(r, 100));
            const res = calc.result(d), m = calc.batch(d);
            if (!res) { out.push(`${d.mp} ${s.key}: 결과 없음`); continue; }
            if (res.error) { out.push(`${d.mp} ${s.key}: ${res.error}`); continue; }
            ran++;
            const sp = res.workBase?.species || [];
            for (const c of res.configs) for (const j of c.sites) if (sp[j] !== m.site.el) out.push(`${d.mp} ${s.key}: 서버 원자 ${j} = ${sp[j]}, 화면 ${m.site.el}`);
            if (res.total !== m.combos) out.push(`${d.mp} ${s.key}: 경우의 수 서버 ${res.total}, 화면 ${m.combos}`);
          }
        }
        calc.setCalc(null);
        return { out, ran };
      });
      console.log(`  서버 배치 나열: ${r.ran}건 확인`);
      r.out.forEach(x => bad('서버', x));
      // 포논 화면: 서버에 phonopy가 없어도 결과 모양을 흉내 내어 카드와 3D 진동을 그려 본다
      const ph = await p.evaluate(async () => {
        const calc = await import('/js/calc.js'), st = await import('/js/state.js'), out = [];
        const keep = st.A.phonon; st.A.phonon = true;
        const i = st.DATA.findIndex(d => d.kind === 'bulk' && d.species.length <= 12); __select(i); const d = st.cur(), N = d.species.length;
        const modes = Array.from({ length: 3 * N }, (_, k) => ({ i: k, freq_thz: k === 3 ? -1.2 : k * 0.7, freq_cm1: (k === 3 ? -1.2 : k * 0.7) * 33.356, acoustic: k < 3, imaginary: k === 3,
          vecs: d.species.map((_, j) => [Math.sin(j + k), Math.cos(j * k), 0.3]) }));
        st.PHON[d.mp] = { stable: false, imaginary_count: 1, supercell: [2, 2, 2], seconds: 1, model: '흉내', modes,
          thermal: { free_energy_kj_mol: 1.2, entropy_j_k_mol: 3.4, cv_j_k_mol: 5.6 }, dos: { freq: [-1, 0, 1, 2, 3], val: [0.1, 0, 0.5, 1, 0.2] } };
        calc.setCalc('phonon');
        const pane = document.querySelector('#pane-calc');
        if (!pane.querySelector('.ph-list')) out.push('포논 모드 목록이 안 그려짐');
        pane.querySelector('[data-act="ph-mode:3"]')?.click(); await new Promise(r => setTimeout(r, 300));
        if (st.S.phMode !== 3 || !st.S.phPlay) out.push('모드를 눌러도 진동이 안 켜짐');
        pane.querySelector('[data-act="ph-play"]')?.click(); if (st.S.phPlay) out.push('멈춤이 안 됨');
        if (pane.scrollWidth > pane.clientWidth + 1) out.push('포논 카드 가로 넘침');
        calc.setCalc(null); if (st.S.phMode !== -1) out.push('카드를 닫아도 진동이 남음');
        delete st.PHON[d.mp]; st.A.phonon = keep; st.emit('agent'); return out;
      });
      ph.forEach(x => bad('포논', x));
      // 서버가 꺼졌다고 흉내 → 모든 카드가 이유와 함께 잠김
      const off = await p.evaluate(async () => {
        const calc = await import('/js/calc.js'), st = await import('/js/state.js'), out = [];
        const keep = st.A.online; st.A.online = false; __select(st.DATA.findIndex(d => d.kind === 'bulk')); calc.setCalc('anal'); st.emit('agent');
        if (st.S.calc) out.push('서버가 꺼졌는데 카드가 펼쳐짐');
        const t = calc.tools(st.cur()); if (t.some(x => x.ok || !x.why)) out.push('서버가 꺼졌는데 잠기지 않은 카드');
        st.A.online = keep; st.emit('agent'); return out;
      });
      off.forEach(x => bad('서버 꺼짐', x));
    }
    await p.close();
  }
  await b.close();
  console.log(fails.length ? `\n실패 ${fails.length}개` : '\n모두 통과');
  process.exit(fails.length ? 1 : 0);
})();
