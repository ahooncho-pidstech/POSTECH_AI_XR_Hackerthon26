// Crystal XR Quest 앱 시작점 (Meta Immersive Web SDK, 패스스루 AR).
// IWSDK가 세션·렌더링·입력 장치·컨트롤러 모양을 맡고, 화면 내용은 웹과 같은 코드를 쓴다:
// 결정 그리기 xr/web/js/scene.js, 상태·서버 연결 state.js·agent.js. 패널은 src/ui-quest.js:
// 웹 VR 화면(ui-vr.js)의 기능을 모두 갖추고, 생김새와 자리는 Meta Horizon 부품과 Meta 배치 규칙을 따른다.
import { World, createSystem, VisibilityState } from '@iwsdk/core';
import projectOptions from 'virtual:iwsdk-project';
import { DATA, S, A, ANAL, MEAS, PHON, select, emit } from '../../web/js/state.js';
import * as scene from '../../web/js/scene.js';
import * as agent from '../../web/js/agent.js';
import { restore, initLibrary, save } from '../../web/js/library.js';
import * as THREE from 'three';
import * as vr from './ui-quest.js';

const startBtn = document.getElementById('start-btn'), startMsg = document.getElementById('start-msg');

// 1) 데이터: 웹 화면과 같은 프리셋 + 이 기기에 남긴 작업(같은 서버 주소면 웹에서 만든 구조도 보인다)
const step = s => window.__step?.(s);
step('구조 목록 받는 중');
const presets = await fetch('../presets.json').then(r => r.json());
presets.forEach(d => { d.preset = true; });
DATA.push(...presets);
select(Math.max(0, DATA.findIndex(d => d.key === 'Si')), { quiet: true });
if (!restore()) { S.plane = true; S.hkl = [1, 1, 1]; }
initLibrary(); agent.setPersist(save);

// 2) IWSDK 월드. 결정은 0.9 m 앞, 눈(약 1.6 m)보다 조금 아래 (Meta: 혼합현실 물체는 약 1 m, 시선보다 조금 아래)
step('3D 준비 중');
const container = document.getElementById('scene-container');
const world = await World.create(container, projectOptions);
// 화질: three.js 기본값은 해상도 배율 1.0, 시야 가장자리 해상도 낮추기(foveation) 1.0(최대)이라 글자와 결정 가장자리가 흐리다.
// Quest 3에서 배율 1.0은 패널 원래 해상도보다 낮다 (getNativeFramebufferScaleFactor가 1을 돌려주지만 실제로는 1.35 이상이어야 또렷하다는
// three.js 포럼 보고). 1.5, 1.8도 사용자가 아직 흐리다고 해서 2.2. 브라우저가 최대 크기로 알아서 줄인다. 끊기면 내린다.
// 시험용: 주소에 ?res=1.6 처럼 주면 그 값 (0.5~3)
const RES = Math.min(3, Math.max(0.5, Number(new URLSearchParams(location.search).get('res')) || 2.2));
world.renderer.xr.setFramebufferScaleFactor(RES);
world.renderer.xr.setFoveation(0);
world.visibilityState.subscribe(v => { if (v === VisibilityState.Visible) world.renderer.xr.setFoveation(0); });
scene.init(container, { renderer: world.renderer, scene: world.scene, camera: world.camera, parent: world.scene, home: new THREE.Vector3(0, 1.4, -0.9) });
vr.initVR(Object.assign(Object.create(scene), { fontBase: '../' }));
scene.setPTT(down => (down ? agent.micStart() : agent.micStop()));
agent.setHaptic(scene.haptic);
agent.setRoot('../');      // 미리 계산한 결과(offline/)는 웹 뿌리에 있다
agent.setInXR(() => !!scene.session);

// 3) 매 프레임: 결정(회전, 애니메이션, 컨트롤러 입력)과 패널. 세션이 열리고 닫힐 때 웹 VR과 같은 알림
let wasXR = false;
class CrystalSystem extends createSystem({}) {
  update(dt, t) {
    const s = this.renderer.xr.getSession?.() || null, inXR = !!s && this.visibilityState.value !== VisibilityState.NonImmersive;
    if (inXR !== wasXR) { wasXR = inXR; inXR ? scene.xrStarted(s) : scene.xrEnded(); }
    scene.tick(Math.min(dt, 0.1), t, this.xrFrame);
  }
}
world.registerSystem(CrystalSystem);
emit('struct');

// 4) 시작 버튼 (브라우저) / Quest 앱(APK, 몰입형 PWA)에서는 열자마자 XR로
// 앱 안에서는 2D 화면이 없다: XR에 들어가기 전까지 Quest는 별이 지나가는 로딩 화면만 보여 준다.
// 그래서 앱이면 버튼을 기다리지 않고, 마이크 권한 창도 먼저 띄우지 않는다(보이지 않는 창을 기다리며 멈춘다).
// 앱 판별: Meta PWA 문서의 getDigitalGoodsService, TWA가 넘기는 referrer(android-app://), APK 시작 주소의 ?app=1
const inApp = window.getDigitalGoodsService !== undefined || document.referrer.startsWith('android-app://') || new URLSearchParams(location.search).has('app');
async function enter() {
  let asked = false;
  try {
    // 브라우저: 마이크 권한을 아직 안 정했으면 XR 밖에서 먼저 묻는다 (XR 안에서 뜬 권한 창은 가려지거나 세션을 끊는다)
    if (!inApp && await agent.micPermission() === 'prompt') { asked = true; await agent.micWarm(); }
    await world.launchXR();
    agent.micWarm(true);
    return true;
  } catch (e) {
    console.error(e);
    startMsg.textContent = asked ? '마이크 설정을 마쳤습니다. 한 번 더 누르세요.' : '이 기기에서는 XR을 시작할 수 없습니다. Meta Quest 브라우저에서 여세요.';
    startMsg.className = asked ? '' : 'err';
    return false;
  }
}
startBtn.onclick = enter;
step('XR 지원 확인 중');
const support = navigator.xr ? await navigator.xr.isSessionSupported('immersive-ar').catch(() => false) : false;
startBtn.disabled = !support && !inApp;
startBtn.textContent = support || inApp ? '내 공간에 띄우기' : 'Quest에서 여세요';
startMsg.textContent = support || inApp ? '결정을 내 공간에 띄우고, 말로 묻습니다.' : '이 화면은 Meta Quest 전용입니다. 휴대폰과 PC는 첫 화면(/)을 쓰세요.';
world.visibilityState.subscribe(v => { document.getElementById('start').style.display = v === VisibilityState.NonImmersive ? 'flex' : 'none'; });
// 앱: 바로 들어가고, 실패하면 1초마다 몇 번 더 (세션 준비가 늦는 경우)
if (inApp) (async () => { for (let i = 0; i < 10 && !(await enter()); i++) await new Promise(r => setTimeout(r, 1000)); })();

agent.health();
setInterval(() => { if (!A.busy) agent.health(); }, 30000);

// 시험·디버그용: 웹(main.js)과 같은 이름 (tests/xr/quest3.js를 이 앱에도 그대로 쓴다)
Object.assign(window, {
  __S: S, __A: A, __DATA: DATA, __ANAL: ANAL, __MEAS: MEAS, __PHON: PHON, __R: world.renderer, __root: scene.root, __xrSession: () => scene.session,
  __select: i => select(i), __ask: agent.ask, __scene: scene, __emit: emit, __vr: vr.vrDebug, __world: world, __enter: enter,
});
