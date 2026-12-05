// Quest 3 에뮬레이션 시험 (IWER + 헤드리스 Chromium). 실제 Quest 시험 전에 VR 모드가 깨지지 않았는지 본다.
//
//   cd tests/xr && npm install          # 처음 한 번 (iwer)
//   node quest3.js [URL]                # 기본 http://localhost:8000 (xr/server.py 또는 정적 서버)
//
// 확인하는 것: VR 버튼 활성화 → immersive-vr 세션 시작 → 3초 동안 프레임 수(대략 FPS) →
// 오른손 스틱으로 회전, 그립으로 잡기 → A 버튼 누르고 있으면 녹음 시작 → 프리셋 전부 VR 안에서 그려보기.
// 결과 스크린샷은 tests/xr/out/ 에 저장. 하나라도 실패하면 종료 코드 1.
const path = require('path');
const fs = require('fs');
const { createRequire } = require('module');
// Playwright는 프로젝트에 설치하지 않고 전역 설치본을 쓴다 (클라우드 환경의 브라우저와 버전이 맞음)
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'x'))('playwright')); }

const URL = process.argv[2] || 'http://localhost:8000';
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const IWER = fs.readFileSync(require.resolve('iwer/build/iwer.min.js'), 'utf8');

const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? '✔' : '✘'} ${name}${info ? '  — ' + info : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text()); });
  // 외부 CDN(컨트롤러 3D 모델, jsdelivr)은 클라우드에서 막혀 있을 수 있어 무시. 앱 자체 파일 실패만 오류로 본다.
  page.on('requestfailed', r => { if (r.url().startsWith(URL) && !r.url().includes('/api/')) errors.push('요청 실패: ' + r.url()); });
  page.on('response', r => { if (r.url().startsWith(URL) && !r.url().includes('/api/') && r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.addInitScript(IWER + `;
    window.__dev = new IWER.XRDevice(IWER.metaQuest3);
    window.__dev.installRuntime({ forceInstall: true });`);
  // 옛 VR/AR 화면을 시험한다 (AR 버튼은 평소엔 Quest 앱 /quest/ 로 간다: quest_iwsdk.js)
  // URL이 /quest/ 이면 Meta IWSDK Quest 앱을 같은 항목으로 시험한다
  const QUEST = /\/quest\/?/.test(new globalThis.URL(URL).pathname);
  const u = new globalThis.URL(URL); if (!QUEST) u.searchParams.set('oldxr', '1');
  await page.goto(u.href); await sleep(QUEST ? 5000 : 2500);

  // Quest 3는 AR(패스스루)이 기본 버튼, VR 버튼은 AR이 안 되는 기기에서만 보인다
  const btn = QUEST ? '#start-btn' : await page.evaluate(() => !document.querySelector('#bar').disabled ? '#bar' : '#bvr');
  const vrEnabled = await page.$eval(btn, b => !b.disabled && !b.hidden);
  check('XR 버튼 활성화 (Quest 3 WebXR 감지, ' + (QUEST ? 'Quest 앱' : btn === '#bar' ? 'AR' : 'VR') + ')', vrEnabled);
  await page.click(btn); await sleep(QUEST ? 4000 : 1500);
  const inSession = await page.evaluate(() => !!window.__xrSession() && window.__R.xr.isPresenting);
  check('XR 세션 시작', inSession);
  if (!inSession) return finish();

  // 대략적인 프레임 수 (헤드리스 소프트웨어 렌더링이라 실제 Quest보다 훨씬 느리다 — 비교용)
  const f0 = await page.evaluate(() => window.__R.info.render.frame); await sleep(3000);
  const f1 = await page.evaluate(() => window.__R.info.render.frame);
  check('프레임 렌더링 계속됨', f1 - f0 > 5, `${((f1 - f0) / 3).toFixed(1)} fps (헤드리스 기준)`);
  await page.screenshot({ path: path.join(OUT, 'vr_start.png') });

  // 오른손 스틱 → 회전
  const rot0 = await page.evaluate(() => window.__root.rotation.y);
  await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 1, 0)); await sleep(800);
  await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 0, 0));
  const rot1 = await page.evaluate(() => window.__root.rotation.y);
  check('오른손 스틱으로 결정 회전', Math.abs(rot1 - rot0) > 0.05, `Δ=${(rot1 - rot0).toFixed(2)} rad`);

  // 그립 → 잡기 (root가 컨트롤러 자식이 되는지)
  await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('squeeze', 1)); await sleep(300);
  const grabbed = await page.evaluate(() => window.__root.parent && window.__root.parent.type !== 'Scene');
  await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('squeeze', 0)); await sleep(300);
  const released = await page.evaluate(() => window.__root.parent && window.__root.parent.type === 'Scene');
  check('그립으로 잡았다 놓기', grabbed && released);

  // A 버튼 누르고 있기 → 녹음 시작 (가짜 마이크)
  await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('a-button', 1)); await sleep(1200);
  const recording = await page.evaluate(() => window.__A.rec === true || /녹음|듣는/.test(window.__A.busy || ''));
  await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('a-button', 0)); await sleep(500);
  check('A 버튼 누르고 말하기 → 녹음 시작', recording);

  // 프리셋(및 생성 구조)을 VR 안에서 하나씩 그려보기
  const n = await page.evaluate(() => window.__DATA.length);
  const bad = [];
  for (let i = 0; i < n; i++) {
    const r = await page.evaluate(i => { try { window.__select(i); return { ok: true, key: window.__DATA[i].key, kind: window.__DATA[i].kind || 'bulk' }; } catch (e) { return { ok: false, key: window.__DATA[i].key, e: String(e) }; } }, i);
    await sleep(250);
    if (!r.ok) bad.push(`${r.key}: ${r.e}`);
    if (r.kind !== 'bulk') await page.screenshot({ path: path.join(OUT, `vr_${r.kind}_${i}.png`) });
  }
  check(`구조 ${n}개 VR에서 그리기`, bad.length === 0, bad.join('; '));

  // 모아레: 오른손 스틱 좌우로 꼬임각이 바뀌는지
  const mi = await page.evaluate(() => window.__DATA.findIndex(d => d.kind === 'moire'));
  if (mi >= 0) {
    await page.evaluate(i => window.__select(i), mi); await sleep(500);
    const t0 = await page.evaluate(() => window.__S.twist);
    await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 1, 0)); await sleep(800);
    await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 0, 0)); await sleep(300);
    const t1 = await page.evaluate(() => window.__S.twist);
    check('모아레: 오른손 스틱으로 꼬임각 조절', t1 > t0 + 0.3, `${t0}° → ${t1}°`);
    await page.screenshot({ path: path.join(OUT, 'vr_moire.png') });
  }
  // VR 패널 (Horizon uikit): 컨트롤러 광선으로 버튼·XRD 피크 누르기
  await page.evaluate(() => window.__select(window.__DATA.findIndex(d => d.key === 'Si'))); await sleep(1500);   // 패널 다시 배치될 때까지
  const panelsOk = await page.evaluate(() => { const v = window.__vr?.(); return !!v && v.root.visible && ['left', 'right', 'strip'].every(k => v.panels[k].children.length > 0); });
  check('VR 패널 3개 표시 (내용·AI·도구 막대)', panelsOk);
  if (panelsOk) {
    const pressAt = async (findFn) => {
      const target = await page.evaluate(findFn);
      if (!target) return false;
      // 컨트롤러를 목표 앞 0.4 m에 두고 목표를 겨눈 뒤 트리거
      await page.evaluate(([x, y, z]) => {
        const c = window.__dev.controllers.right, p = [x, y + 0.05, z + 0.4];
        const d = [x - p[0], y - p[1], z - p[2]], n = Math.hypot(...d); d.forEach((v, i) => d[i] = v / n);
        // (0,0,-1) → d 회전 쿼터니언
        const cx = [0 * d[2] - (-1) * d[1], (-1) * d[0] - 0 * d[2], 0 * d[1] - 0 * d[0]];
        const w = 1 + (-d[2]); const q = [cx[0], cx[1], cx[2], w]; const qn = Math.hypot(...q);
        c.position.set(...p); c.quaternion.set(...q.map(v => v / qn));
      }, target);
      await sleep(900);   // 헤드리스는 14 fps 안팎: 광선이 목표에 머무는 프레임을 충분히
      await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('trigger', 1)); await sleep(500);   // 천천히 누르기 (0.5 s)도 눌린 것으로
      await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('trigger', 0)); await sleep(500);
      return true;
    };
    // 도구 막대의 '다른 물질' → 물질 창의 'Cu'
    const before = await page.evaluate(() => window.__S.i);
    await pressAt(() => {
      let hit = null; window.__vr().panels.strip.traverse(o => { if (!hit && o.properties?.value?.text === '다른 물질') hit = o; });
      const btn = hit?.parent; if (!btn) return null; btn.updateWorldMatrix(true, false);
      const e = btn.matrixWorld.elements; return [e[12], e[13], e[14]];
    });
    await sleep(800);
    await pressAt(() => {
      let hit = null; window.__vr().panels.picker.traverse(o => { if (!hit && o.properties?.value?.text === 'Cu') hit = o; });
      const btn = hit?.parent; if (!btn) return null; btn.updateWorldMatrix(true, false);
      const e = btn.matrixWorld.elements; return [e[12], e[13], e[14]];
    });
    const after = await page.evaluate(() => window.__DATA[window.__S.i].key);
    check('컨트롤러 광선으로 VR 패널 버튼 누르기 (Si → Cu)', after === 'Cu', `${before} → ${after}`);
    await page.screenshot({ path: path.join(OUT, 'vr_panel_click.png') });
    // 측정을 켜고 왼쪽 패널 XRD에서 두 번째 피크 누르기 → Miller 면이 그 피크로
    await page.evaluate(() => { window.__S.xrd = true; window.__S.mtab = 'xrd'; window.__scene.unpick(); });
    await sleep(1000);   // 구조가 바뀐 뒤 왼쪽 패널이 다시 배치될 때까지
    const want = await page.evaluate(() => window.__DATA[window.__S.i].extra.xrd.peaks[1].hkl.join(','));
    await pressAt(() => {
      const peaks = []; window.__vr().panels.left.traverse(o => { if (o.properties?.value?.onClick && o.properties?.value?.positionType === 'absolute') peaks.push(o); });
      const pk = peaks[1]; if (!pk) return null; pk.updateWorldMatrix(true, false);
      const e = pk.matrixWorld.elements; return [e[12], e[13], e[14]];
    });
    const got = await page.evaluate(() => window.__S.hkl.join(','));
    check('VR XRD 피크 누르기 → Miller 면 표시', got === want && await page.evaluate(() => window.__S.plane), `기대 (${want}) · 결과 (${got})`);
    // 원자 직접 편집: Si로 돌아가 원자 하나를 고르고, 왼쪽 원자 편집의 'P' 버튼 → 새 편집 모델 (서버 /api/edit)
    await page.evaluate(() => { window.__select(window.__DATA.findIndex(d => d.key === 'Si')); window.__S.xrd = false; window.__S.plane = false; });
    await sleep(1200);
    await page.evaluate(() => window.__scene.pickAtom(3)); await sleep(1200);
    const nBefore = await page.evaluate(() => window.__DATA.length);
    await pressAt(() => {
      let hit = null; window.__vr().panels.left.traverse(o => { if (!hit && o.properties?.value?.text === 'P') hit = o; });
      const btn = hit?.parent; if (!btn) return null; btn.updateWorldMatrix(true, false);
      const e = btn.matrixWorld.elements; return [e[12], e[13], e[14]];
    });
    let formula = '';
    for (let t = 0; t < 30 && !formula; t++) {
      await sleep(500);
      formula = await page.evaluate(n => window.__DATA.length > n ? window.__DATA[window.__S.i].formula : '', nBefore);
    }
    check('VR 원자 편집 (Si 한 자리 → P)', /P/.test(formula), formula || '편집 모델 안 생김');
    await page.screenshot({ path: path.join(OUT, 'vr_edit.png') });
  }
  await page.screenshot({ path: path.join(OUT, 'vr_end.png') });
  finish();

  async function finish() {
    const real = errors.filter(e => !/favicon|getUserMedia|NotAllowed|NotFound|Failed to fetch/.test(e));
    check('페이지 오류 없음', real.length === 0, real.slice(0, 3).join(' | '));
    await browser.close();
    const fail = results.filter(r => !r.ok).length;
    console.log(`\n${results.length - fail}/${results.length} 통과. 스크린샷: ${OUT}`);
    process.exit(fail ? 1 : 0);
  }
})().catch(e => { console.error(e); process.exit(1); });
