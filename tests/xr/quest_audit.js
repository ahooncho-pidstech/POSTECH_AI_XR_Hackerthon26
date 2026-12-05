// Quest 화면 깨짐 검사: node quest_audit.js http://localhost:8011/quest/ [출력 폴더]
// 모든 구조 × 모든 탭 × 측정 종류 × 계산 카드 × 원자 편집, 그리고 일부러 극단적인 입력(아주 긴 답, 긴 화학식, 긴 이어 묻기, 오류, 내 모델 30개)을
// 차례로 띄우고, 매번 패널 안의 uikit 부품 크기·위치를 재서 문제를 찾는다:
//   가로 넘침: 부품이 부모 상자 밖으로 나감 (부모가 스크롤 상자면 세로는 괜찮다)
//   겹침: 같은 부모 안 흐름 배치(absolute 아님) 형제끼리 겹침
//   찌그러짐: 글자가 있는데 폭·높이가 글자 한 줄보다 작음
// 콘솔 오류와 페이지 오류도 모은다. 문제가 난 상태는 그 패널 사진을 [출력 폴더]에 찍는다.
const path = require('path'), fs = require('fs'); const { createRequire } = require('module');
const { chromium } = createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'x'))('playwright');
const IWER = fs.readFileSync(require.resolve('iwer/build/iwer.min.js'), 'utf8'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[3] || path.join(__dirname, 'out/audit'); fs.mkdirSync(OUT, { recursive: true });
const FAST = !!process.env.FAST;            // FAST=1: 포논·배치 계산 생략

// 페이지 안에서 도는 검사 함수
const AUDIT = () => {
  const v = window.__vr(), isC = o => o && o.relativeCenter && o.size;
  const out = [];
  const val = s => (s && 'value' in s ? s.value : undefined);
  const prop = (c, k) => { try { return c.properties.value?.[k]; } catch { return undefined; } };
  const label = c => { let t = ''; const f = o => { if (t.length > 40) return; if ('textLayout' in o) { const x = prop(o, 'text'); if (x != null) t += String(x) + ' '; } for (const k of o.children) if (isC(k)) f(k); }; f(c); return t.trim().slice(0, 40); };
  for (const [key, P] of Object.entries(v.panels)) {
    const g = v.groups[key]; if (!g?.parent || !g.visible) continue;
    const walk = c => {
      if (val(c.displayed) === false) return;
      const kids = c.children.filter(isC).filter(k => val(k.displayed) !== false);
      const [w, h] = val(c.size) || [0, 0];
      const scroll = val(c.overflow) === 'scroll' || prop(c, 'overflow') === 'scroll';
      const rects = [];
      for (const k of kids) {
        const [kw, kh] = val(k.size) || [0, 0], [cx, cy] = val(k.relativeCenter) || [0, 0];
        const x0 = cx - kw / 2 + w / 2, x1 = cx + kw / 2 + w / 2, y0 = -cy - kh / 2 + h / 2, y1 = -cy + kh / 2 + h / 2;
        const abs = prop(k, 'positionType') === 'absolute';
        if (!scroll && kw > 0 && (x0 < -0.6 || x1 > w + 0.6)) out.push({ panel: key, kind: '가로 넘침', by: Math.round(Math.max(-x0, x1 - w)), what: label(k) || k.constructor.name, parent: label(c) });
        // 글자 부품이 줄 높이만큼 칸보다 조금 큰 것은 눈에 보이지 않는다 (글리프는 가운데): 글자 크기의 절반까지는 넘어가도 둔다
        const slack = 'textLayout' in k ? (prop(k, 'fontSize') || 16) * 0.5 : 0.6;
        if (!scroll && !abs && kh > 0 && (y0 < -slack || y1 > h + slack)) out.push({ panel: key, kind: '세로 넘침', by: Math.round(Math.max(-y0, y1 - h)), what: label(k) || k.constructor.name, parent: label(c) });
        if (!abs && kw > 1 && kh > 1) rects.push([x0, y0, x1, y1, k]);
        if ('textLayout' in k) {
          const t = prop(k, 'text'), fs = prop(k, 'fontSize') || 16;
          if (t != null && String(t).trim() && ((kw < fs * 0.45 && String(t).trim().length > 1) || kh < fs * 0.8)) out.push({ panel: key, kind: '글자 찌그러짐', by: Math.round(kw), what: String(t).slice(0, 30) });
        }
      }
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j], ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
        if (ox > 1 && oy > 1) out.push({ panel: key, kind: '겹침', by: Math.round(Math.min(ox, oy)), what: `${label(a[4]) || '?'} / ${label(b[4]) || '?'}` });
      }
      kids.forEach(walk);
    };
    walk(P);
    // 글자끼리 겹침: 패널 안의 모든 글자 부품을 패널 좌표로 모아 서로 겹치는지 본다 (absolute 이름표끼리 겹치는 것도 잡는다)
    const texts = [];
    const gather = (c, ox, oy, clip) => {
      if (val(c.displayed) === false) return;
      const [cx, cy] = val(c.relativeCenter) || [0, 0], [w, h] = val(c.size) || [0, 0], x = ox + cx, y = oy + cy;
      const sc = val(c.overflow) === 'scroll' || prop(c, 'overflow') === 'scroll';
      const cl = sc ? [x - w / 2, x + w / 2, y - h / 2, y + h / 2] : clip;
      if ('textLayout' in c) { const t = prop(c, 'text'); if (t != null && String(t).trim()) {
        const r = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
        // 스크롤 상자 안이면 보이는 부분만 (가려진 부분은 겹쳐도 안 보인다)
        const v = cl ? [Math.max(r[0], cl[0]), Math.min(r[1], cl[1]), Math.max(r[2], cl[2]), Math.min(r[3], cl[3])] : r;
        if (v[1] > v[0] && v[3] > v[2]) texts.push([v, String(t).slice(0, 20), (prop(c, 'fontSize') || 16)]); } }
      for (const k of c.children) if (isC(k)) gather(k, x, y, cl);
    };
    gather(P, 0, 0, null);
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const [a, ta, fa] = texts[i], [b, tb, fb] = texts[j];
      const ox = Math.min(a[1], b[1]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[2], b[2]);
      if (ox > 2 && oy > Math.min(fa, fb) * 0.35) out.push({ panel: key, kind: '글자 겹침', by: Math.round(Math.min(ox, oy)), what: `${ta} / ${tb}` });
    }
  }
  return out;
};

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('페이지 오류: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/glb|ERR_TUNNEL|AudioContext|Failed to load resource/.test(m.text())) errs.push('콘솔: ' + m.text().slice(0, 200)); });
  await page.addInitScript(IWER + `;window.__dev=new IWER.XRDevice(IWER.metaQuest3);window.__dev.installRuntime({forceInstall:true});`);
  await page.goto(process.argv[2]); await sleep(6000); await page.click('#start-btn'); await sleep(4000);
  const ev = (f, a) => page.evaluate(f, a);
  const until = async (f, a, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await sleep(400); } return false; };
  const settle = () => sleep(700);
  const report = []; let nState = 0, nShot = 0;
  const seen = new Set();
  const check = async name => {
    nState++; await settle();
    const iss = await ev(AUDIT);
    const e = errs.splice(0);
    const fresh = iss.filter(x => { const k = `${x.panel}|${x.kind}|${x.what}`; if (seen.has(k)) return false; seen.add(k); return true; });
    if (fresh.length || e.length) {
      report.push({ state: name, issues: fresh, errors: e });
      console.log(`✗ ${name}`); fresh.forEach(x => console.log(`   ${x.panel} ${x.kind} ${x.by ?? ''} «${x.what}»${x.parent ? ' in «' + x.parent + '»' : ''}`)); e.forEach(x => console.log('   ' + x));
      if (fresh.length && nShot < 40) { nShot++; await page.screenshot({ path: path.join(OUT, `${String(nShot).padStart(2, '0')}_${name.replace(/[^\w가-힣]+/g, '_').slice(0, 60)}.png`) }); }
    }
  };
  const S = (f, a) => ev(f, a);
  const keys = await ev(() => window.__DATA.map((d, i) => [i, d.key || d.mp, d.kind || '']));
  const MEAS = [['xrd'], ['saed', [0, 0, 1]], ['saed', [1, 1, 0]], ['eels'], ['sem']];
  for (const [i, key] of keys) {
    await S(i => { window.__scene.unpick?.(); window.__select(i); }, i); await sleep(900);
    const tabs = await ev(() => { const v = window.__vr(); return ['struct', 'plane', 'meas', 'calc', 'orb'].filter(t => { v.setTab(t); return v.tab() === t; }); });
    for (const t of tabs) {
      await S(t => window.__vr().setTab(t), t);
      await check(`${key} ${t}`);
      if (t === 'plane') {
        for (const hkl of [[1, 1, 1], [-1, 2, -3], [6, 6, 6], [0, 0, 1]]) { await S(h => { window.__S.hkl = h; window.__S.plane = true; window.__emit('view'); }, hkl); await check(`${key} 면 ${hkl}`); }
        await S(() => window.__vr().planeDial(true)); await check(`${key} 면 직접고르기`); await S(() => window.__vr().planeDial(false));
      }
      if (t === 'meas') for (const [mk, z] of MEAS) {
        await S(([mk, z]) => { const s = window.__S; s.mtab = mk; s.msel = null; s.zone = z || null; window.__emit('view'); }, [mk, z]);
        if (mk !== 'xrd') await until(mk => { const e = Object.entries(window.__MEAS).filter(([k]) => k.includes(mk)); return e.some(([, v]) => v && v !== 'loading'); }, mk, 60000);
        await check(`${key} 측정 ${mk}${z ? ' ' + z.join('') : ''}`);
      }
      if (t === 'calc') {
        await S(() => window.__vr().setCalc('anal'));
        await until(() => { const a = window.__ANAL[window.__DATA[window.__S.i].mp]; return a && a !== 'loading'; }, null, 60000);
        await check(`${key} 계산 셀분석`);
        await S(() => window.__vr().setCalc('cfg')); await check(`${key} 계산 배치 입력`);
        if (!FAST) {
          await S(() => { const v = window.__vr(); v.calc.runConfigs(window.__DATA[window.__S.i]); });
          await until(() => { const r = window.__vr().calc.result(window.__DATA[window.__S.i]); return r && !r.loading; }, null, 60000);
          await check(`${key} 계산 배치 결과`);
        }
        await S(() => window.__vr().setCalc('relax')); await check(`${key} 계산 원자위치`);
        await S(() => window.__vr().setCalc('phonon')); await check(`${key} 계산 포논 전`);
        if (!FAST && ['Si', 'NaCl', 'Cu', 'TiO2'].includes(key)) {
          await S(() => window.__vr().agent.computePhonon(window.__DATA[window.__S.i]));
          await until(() => { const p = window.__PHON[window.__DATA[window.__S.i].mp]; return p && p !== 'loading'; }, null, 300000);
          await check(`${key} 계산 포논 결과`);
        }
        await S(() => window.__vr().setCalc(null));
      }
    }
    // 원자 하나 고르기 (편집 카드)
    if (await ev(() => window.__scene.pickAtom?.(0))) { await check(`${key} 원자 고름`); await S(() => window.__scene.unpick()); }
  }
  // 극단적인 입력
  const long = '루타일 TiO₂는 정방정계이고 공간군은 P4₂/mnm입니다. '.repeat(40);
  await S(l => { const A = window.__A; A.thread.push({ q: '아주 긴 질문 '.repeat(20), a: l, changes: ['면 (1 1 0)', '거울면 켬', '측정 XRD', '대칭축 켬', '다면체 켬'] }); A.followups = ['이건 아주아주 긴 이어서 물어볼 질문인데 줄바꿈이 되는지 보자 정말로 길다', 'Ba0.5Sr0.5Co0.8Fe0.2O3−δ의 산소 공공 농도는?', 'https://next-gen.materialsproject.org/materials/mp-2657']; window.__emit('agent'); }, long);
  await check('AI 아주 긴 답과 이어 묻기');
  await S(() => { const A = window.__A; A.err = '서버 오류 (HTTP 502): ' + 'AnthropicError: overloaded '.repeat(10); window.__emit('agent'); }); await check('AI 긴 오류');
  await S(() => { const A = window.__A; A.err = ''; A.busy = '답하는 중…'; A.live = { q: 'x', a: '가'.repeat(900), full: '가'.repeat(900) }; window.__emit('agent'); }); await check('AI 쓰는 중 긴 글');
  await S(() => { const A = window.__A; A.busy = ''; A.live = null; A.heard = 'Supercalifragilisticexpialidocious'.repeat(6); window.__emit('agent'); }); await check('AI 띄어쓰기 없는 긴 단어');
  await S(() => { window.__A.online = false; window.__emit('agent'); }); await check('서버 끊김');
  await S(() => { window.__A.online = true; window.__emit('agent'); });
  // 긴 화학식·이름의 구조, 내 모델 30개
  await S(() => {
    const base = window.__DATA.find(d => d.key === 'TiO2');
    for (let n = 0; n < 30; n++) window.__DATA.push({ ...JSON.parse(JSON.stringify(base)), preset: false, key: undefined, mp: `upload${n + 1}`, kind: 'upload',
      formula: n % 2 ? 'HgBa2Ca2Cu3O8' : 'Ba0.5Sr0.5Co0.8Fe0.2O3', name: `아주 긴 이름의 업로드 파일 ${n}번 Bi2Sr2CaCu2O8+δ 단결정 시료`, spacegroup: 'P4/mmm', sg_number: 123 });
    window.__select(window.__DATA.length - 1); window.__emit('data');
  });
  await check('긴 화학식 구조');
  await S(() => window.__vr().openPicker(true)); await check('물질 고르기 내 모델 30개');
  await S(() => window.__vr().openPicker(false));
  await S(() => window.__vr().showHint(true)); await check('사용법'); await S(() => window.__vr().showHint(false));
  const total = report.reduce((a, r) => a + r.issues.length, 0), ne = report.reduce((a, r) => a + r.errors.length, 0);
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ states: nState, issues: total, errors: ne, report }, null, 1));
  console.log(`\n상태 ${nState}개 검사, 문제 ${total}건, 오류 ${ne}건 → ${path.join(OUT, 'report.json')}`);
  await b.close();
})();
