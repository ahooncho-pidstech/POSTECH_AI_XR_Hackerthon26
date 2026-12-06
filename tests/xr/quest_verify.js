// Quest 화면 기능별 검증 사진: node quest_verify.js http://localhost:8011/quest/ [출력 폴더]
// 기능 하나마다 그 창을 정면으로 보고 한 장씩 찍는다 (IWER Quest 3 에뮬레이터). 계산·측정·AI는 서버가 실제로 답한 뒤 찍는다.
// AI 흘려 쓰기 사진은 가짜 AI 서버(글자를 천천히 내보냄)일 때만 의미가 있다.
const path = require('path'), fs = require('fs'); const { createRequire } = require('module');
const { chromium } = createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'x'))('playwright');
const IWER = fs.readFileSync(require.resolve('iwer/build/iwer.min.js'), 'utf8'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[3] || path.join(__dirname, '../../docs/verify/quest'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 2 })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.addInitScript(IWER + `;window.__dev=new IWER.XRDevice(IWER.metaQuest3);window.__dev.installRuntime({forceInstall:true});`);
  await page.goto(process.argv[2]); await sleep(5000); await page.click('#start-btn'); await sleep(4000);
  const ev = (f, a) => page.evaluate(f, a);
  const until = async (f, a, ms = 120000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await sleep(500); } console.log('  시간 초과'); return false; };
  await ev(() => { window.__A.err = ''; window.__emit('agent'); });
  // 창 하나를 정면으로, 창이 화면의 약 80%를 차지하게 (머리는 1.6 m 그대로, 방향과 시야각만)
  const aim = key => ev(k => {
    const v = window.__vr(), g = v.groups[k], d = window.__dev, fr = g.children[0]; g.updateMatrixWorld(true);
    const C = g.position.constructor, sz = fr.size?.value || [400, 400], q = g.getWorldQuaternion(new g.quaternion.constructor());
    const c = new C().setFromMatrixPosition(g.matrixWorld).add(new C(0, k === 'strip' || k === 'hint' || k === 'left' ? -sz[1] * 0.0005 : 0, 0).applyQuaternion(q));
    d.position.set(0, 1.6, 0); const dx = c.x, dy = c.y - 1.6, dz = c.z, dist = Math.hypot(dx, dy, dz);
    const need = Math.max(sz[1], sz[0] / (1100 / 800)) * 0.001 / 0.8;
    d.fovy = Math.min(1.4, Math.max(0.35, 2 * Math.atan(need / 2 / dist)));
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], qx = [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)];
    const m = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    d.quaternion.set(...m(qy, qx));
  }, key);
  const wide = () => ev(() => { const d = window.__dev; d.position.set(0, 1.6, 0); d.quaternion.set(-0.13, 0, 0, 0.991); d.fovy = 80 * Math.PI / 180; });
  let n = 0;
  const shot = async (name, key) => {
    n++; const file = `${String(n).padStart(2, '0')}_${name}.png`;
    if (ONLY && !ONLY.test(name)) return;
    if (key) await aim(key); else await wide();
    await sleep(1500); await page.screenshot({ path: path.join(OUT, file) }); console.log('찍음', file);
  };
  const sel = async k => { await ev(k => window.__select(window.__DATA.findIndex(d => d.key === k)), k); await sleep(1500); };
  const tab = async t => { await ev(t => window.__vr().setTab(t), t); await sleep(800); };

  // 1. 시작
  await sel('Si');
  await shot('전체_시작', null);
  await shot('도구막대_Si', 'strip');
  await shot('구조탭_Si', 'left');
  await shot('AI_처음', 'right');
  // 2. 면
  await tab('plane'); await shot('면탭_111', 'left');
  await ev(() => window.__vr().setTab('plane')); await ev(() => { window.__S.hkl = [2, 0, 0]; window.__S.plane = true; window.__emit('view'); });
  await shot('면탭_200_소멸', 'left');
  await ev(() => { window.__S.plane = false; window.__emit('view'); }); await shot('면탭_끔', 'left');
  await ev(() => { window.__S.plane = true; window.__S.hkl = [2, 2, 0]; window.__emit('view'); }); await shot('면탭_220', 'left');
  await ev(() => window.__vr().planeDial(true)); await shot('면탭_직접고르기', 'left'); await ev(() => window.__vr().planeDial(false));
  // 3. 측정 (TiO2)
  await sel('TiO2'); await ev(() => { window.__S.plane = false; window.__emit('view'); });
  await tab('meas'); await shot('측정_XRD_처음', 'left');
  await ev(() => { window.__S.hkl = [1, 1, 0]; window.__S.plane = true; window.__emit('view'); }); await shot('측정_XRD_110피크', 'left');
  await shot('전체_XRD_110', null);
  for (const [mk, nm] of [['saed', 'TEM'], ['eels', 'EELS'], ['sem', 'SEM']]) {
    await ev(mk => { const S = window.__S; S.mtab = mk; S.msel = null; S.zone = mk === 'saed' ? [0, 0, 1] : null; window.__emit('view'); }, mk);
    // 측정 결과는 measure 탭이 서버에 직접 묻는다: 그림이 뜰 때까지
    await until(() => Object.entries(window.__MEAS).some(([k, v]) => k.includes(window.__S.mtab) && v && v !== 'loading'));
    await sleep(1500); await shot(`측정_${nm}`, 'left');
    if (mk === 'eels') { await ev(() => window.__vr().eels('low')); await sleep(1000); await shot('측정_EELS_저손실', 'left'); }
  }
  // 4. 계산 (Si)
  await sel('Si'); await tab('calc'); await shot('계산_목록', 'left');
  await ev(() => window.__vr().setCalc('anal'));
  await until(() => { const a = window.__ANAL[window.__DATA[window.__S.i].mp]; return a && a !== 'loading'; }); await sleep(1000); await shot('계산_셀분석', 'left');
  const cur = 'window.__DATA[window.__S.i]';
  await ev(() => window.__vr().setCalc('cfg')); await sleep(1000); await shot('계산_배치_입력', 'left');
  await ev(c => { const v = window.__vr(); v.calc.runConfigs(eval(c)); }, cur);
  await until(c => { const r = window.__vr().calc.result(eval(c)); return r && !r.loading; }, cur); await sleep(800); await shot('계산_배치_결과', 'left');
  await ev(() => window.__vr().setCalc('phonon')); await sleep(800); await shot('계산_포논_시작전', 'left');
  await ev(c => window.__vr().agent.computePhonon(eval(c)), cur);
  await until(c => { const p = window.__PHON[eval(c).mp]; return p && p !== 'loading'; }, cur, 300000); await sleep(800); await shot('계산_포논_결과', 'left');
  await ev(() => window.__vr().setCalc('relax')); await sleep(800); await shot('계산_원자위치풀기', 'left');
  await ev(() => window.__vr().setCalc(null)); await sleep(500);
  // 5. 오비탈
  await tab('orb'); await shot('오비탈탭', 'left');
  await ev(() => { window.__S.orb = false; window.__emit('view'); });
  // 6. 원자 편집
  await tab('struct'); await ev(() => window.__scene.pickAtom(0)); await sleep(1200); await shot('원자편집', 'left');
  // P로 치환 → 새 구조(편집본)가 열린다
  const n0 = await ev(() => window.__DATA.length);
  await ev(() => { const g = window.__vr().agent, d = window.__DATA[window.__S.i]; window.__scene.unpick(); g.editAtom(d, { op: 'sub', site: 0, to: 'P' }, g.defaultScale(d)); });
  await until(n => window.__DATA.length > n && !window.__A.editing, n0); await sleep(1500);
  await shot('편집후_도구막대', 'strip'); await shot('편집후_구조탭', 'left');
  await ev(c => window.__vr().agent.relaxStructure(eval(c)), cur); await shot('계산_원자위치풀기_중', 'left');
  await until(() => !window.__A.relaxing, null, 300000); await sleep(1500); await shot('계산_원자위치풀기_결과', 'left'); await shot('전체_풀기_결과', null);
  await sel('Si');
  // 7. 물질 고르기
  await ev(() => window.__vr().openPicker(true)); await sleep(1500); await shot('물질창_결정', 'picker');
  await ev(() => window.__vr().openPicker(true)); await sleep(500);
  await shot('전체_물질창', null);
  await ev(() => window.__vr().openPicker(false)); await sleep(500);
  // 8. AI: 듣는 중 → 흘려 쓰기 → 답
  await ev(() => { window.__A.rec = true; window.__emit('agent'); }); await shot('AI_듣는중', 'right');
  await ev(() => { window.__A.rec = false; window.__emit('agent'); });
  await ev(() => { window.__ask('실리콘 구조 설명해줘'); }); await sleep(800); await shot('AI_쓰는중', 'right');
  await until(() => !window.__A.busy); await sleep(1000); await shot('AI_답', 'right');
  await shot('전체_AI_답', null);
  // 이어 물을 것이 길 때: 알약 안에서 줄이 바뀌고 창을 넘지 않아야 한다
  await ev(() => { window.__A.followups = ['다이아몬드 구조와 섬아연석 구조의 차이를 원자 배치와 대칭으로 비교해서 설명해줘', '(110)면은?', '실리콘의 간접 밴드갭이 태양전지 효율에 주는 영향은?']; window.__emit('agent'); });
  await shot('AI_긴_추천질문', 'right');
  // 9. 모아레
  const mo = await ev(() => window.__DATA.findIndex(d => d.kind === 'moire'));
  if (mo >= 0) { await ev(i => window.__select(i), mo); await sleep(2000); await shot('모아레_왼쪽', 'left'); await shot('모아레_도구막대', 'strip'); }
  // 10. 컨트롤러 안내
  await ev(() => window.__vr().showHint(true)); await shot('컨트롤러_안내', 'hint');
  await b.close();
})();
