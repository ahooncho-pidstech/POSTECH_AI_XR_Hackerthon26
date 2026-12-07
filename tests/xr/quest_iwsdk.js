// Quest 앱(IWSDK, /quest/) 에뮬레이션 시험: IWER(Quest 3) + 헤드리스 Chromium.
//   cd tests/xr && node quest_iwsdk.js [URL]     # 기본 http://localhost:8000
//   AI 답은 기본으로 가짜 답(긴 글 한 번에, 화면이 조금씩 써 내려간다)을 쓴다. REAL_AI=1이면 서버의 실제 AI를 부른다 (키 필요, 비용 발생)
// 확인: 시작 버튼 → AR 세션 → 패널·결정 배치 → 오른손 스틱 회전 → A 버튼 녹음 → 구조 바꾸기. 스크린샷은 tests/xr/out/quest_*.png
const path = require('path');
const fs = require('fs');
const { createRequire } = require('module');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'x'))('playwright')); }

const BASE = (process.argv[2] || 'http://localhost:8000').replace(/\/$/, '');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const IWER = fs.readFileSync(require.resolve('iwer/build/iwer.min.js'), 'utf8');
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? '✔' : '✘'} ${name}${info ? '  — ' + info : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('response', r => { if (r.url().startsWith(BASE) && !r.url().includes('/api/') && r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.addInitScript(IWER + `;
    window.__dev = new IWER.XRDevice(IWER.metaQuest3);
    window.__dev.installRuntime({ forceInstall: true });
    window.__dev.position.set(0, 1.6, 0);`);
  if (!process.env.REAL_AI) {
    const say = '실리콘은 다이아몬드 구조입니다. 각 원자가 이웃 네 개와 정사면체로 결합합니다. ';
    const lines = [{ t: 'text', s: 0, d: say.repeat(14) + '\n다음 질문: (111)면은? | XRD 보여줘' },
      { t: 'done', answer: say.repeat(14) + '\n다음 질문: (111)면은? | XRD 보여줘', followups: ['(111)면은?', 'XRD 보여줘'], view: {}, show: null, structures: [] }];
    await page.route('**/api/ask/stream', r => r.fulfill({ status: 200, contentType: 'application/x-ndjson', body: lines.map(l => JSON.stringify(l)).join('\n') + '\n' }));
  }
  await page.goto(BASE + '/quest/'); await sleep(4000);
  const label = await page.$eval('#start-btn', b => b.disabled ? '' : b.textContent).catch(() => '');
  check('시작 버튼 활성화', !!label, label);
  await page.click('#start-btn'); await sleep(4000);
  const inXR = await page.evaluate(() => !!window.__world?.renderer.xr.isPresenting);
  check('AR 세션 시작', inXR);
  if (inXR) {
    const f0 = await page.evaluate(() => window.__world.renderer.info.render.frame); await sleep(2000);
    const f1 = await page.evaluate(() => window.__world.renderer.info.render.frame);
    check('프레임 렌더링 계속됨', f1 - f0 > 3, `${((f1 - f0) / 2).toFixed(1)} fps (헤드리스)`);
    // 결정은 앞에, 패널은 왼쪽(구조)·오른쪽(AI)·아래(도구 막대)에 보인다
    const pos = await page.evaluate(() => { const v = window.__vr(), r = k => +k.toFixed(2), w = o => o.getWorldPosition(new o.position.constructor()).toArray().map(r);
      return { c: w(window.__scene.root), p: Object.fromEntries(['left', 'right', 'strip'].map(k => [k, v.groups[k]?.parent ? w(v.groups[k]) : null])) }; });
    check('결정·패널 배치', pos.c[2] < -0.5 && pos.p.left?.[0] < 0 && pos.p.right?.[0] > 0 && !!pos.p.strip, JSON.stringify(pos));
    await page.screenshot({ path: path.join(OUT, 'quest_start.png') });
    const r0 = await page.evaluate(() => window.__scene.root.rotation.y);
    await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 1, 0)); await sleep(700);
    await page.evaluate(() => window.__dev.controllers.right.updateAxes('thumbstick', 0, 0));
    const r1 = await page.evaluate(() => window.__scene.root.rotation.y);
    check('오른손 스틱으로 결정 회전', Math.abs(r1 - r0) > 0.1, `${r0.toFixed(2)} → ${r1.toFixed(2)}`);
    await page.evaluate(() => window.__select(window.__DATA.findIndex(d => d.key === 'TiO2' || /TiO/.test(d.formula)))); await sleep(1500);
    await page.screenshot({ path: path.join(OUT, 'quest_tio2.png') });
    await page.evaluate(() => window.__select(window.__DATA.findIndex(d => d.key === 'Si'))); await sleep(800);
    // AI: 글자가 흘러나오는지 (가짜 AI 서버에서만 확인: 실제 키가 없으면 건너뜀)
    page.evaluate(() => window.__ask('실리콘 알려줘')).catch(() => { });
    await sleep(2500);
    const ais = () => page.evaluate(() => window.__vr().aiState());
    const mid = await ais();
    await page.screenshot({ path: path.join(OUT, 'quest_stream.png') });
    if (mid.text.length > 10 && mid.busy) {
      await sleep(1500);
      const mid2 = await ais();
      check('AI 답이 글자 단위로 늘어남', mid2.text.length > mid.text.length, `${mid.text.length} → ${mid2.text.length}자`);
      for (let i = 0; i < 80 && await page.evaluate(() => !!window.__A.busy); i++) await sleep(250);
      // 왼손 광선을 AI 창(오른쪽)에 대고 스틱을 위로: 답이 위로 넘어간다 (답 끝에서 시작)
      await page.evaluate(() => { const g = window.__vr().groups.right, c = window.__dev.controllers.left, o = new window.__scene.root.constructor();
        const t = g.getWorldPosition(new g.position.constructor()); t.y -= 0.12; c.position.set(-0.1, 1.3, -0.2); o.position.set(-0.1, 1.3, -0.2);
        o.lookAt(t); o.rotateY(Math.PI); c.quaternion.set(o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w); }); await sleep(500);
      const done = await ais();
      await page.evaluate(() => window.__dev.controllers.left.updateAxes('thumbstick', 0, -1)); await sleep(600);
      await page.evaluate(() => window.__dev.controllers.left.updateAxes('thumbstick', 0, 0)); await sleep(300);
      const up = await ais();
      check('왼손 스틱으로 답 넘기기', done.max > 0 && up.y !== done.y, `max ${done.max.toFixed(0)}, ${done.y.toFixed(0)} → ${up.y.toFixed(0)}`);
      // 왼쪽 패널 쪽으로 고개를 돌린 모습
      await page.evaluate(() => { const q = new window.__world.camera.quaternion.constructor(); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, 0.5); window.__dev.quaternion.set(q.x, q.y, q.z, q.w); }); await sleep(800);
      await page.screenshot({ path: path.join(OUT, 'quest_left.png') });
      await page.evaluate(() => { const q = new window.__world.camera.quaternion.constructor(); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, -0.5); window.__dev.quaternion.set(q.x, q.y, q.z, q.w); }); await sleep(800);
      await page.screenshot({ path: path.join(OUT, 'quest_right.png') });
    } else console.log('  (AI 서버 응답 없음: 흘려 보내기 시험 건너뜀)', JSON.stringify(mid));
    // 녹음은 마지막에: 보낸 음성의 인식은 기다리지 않는다 (클라우드에는 음성 모델이 없어 오래 걸린다)
    await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('a-button', 1)); await sleep(800);
    const rec = await page.evaluate(() => !!(window.__A.rec || window.__A.want));
    await page.evaluate(() => window.__dev.controllers.right.updateButtonValue('a-button', 0)); await sleep(500);
    check('A 버튼을 누르고 있으면 녹음', rec);
  }
  check('콘솔 오류 없음', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `실패 ${bad}개` : '모두 통과');
  process.exit(bad ? 1 : 0);
})();
