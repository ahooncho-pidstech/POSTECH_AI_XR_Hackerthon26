// Crystal XR Quest 앱 시작점 (Meta Immersive Web SDK, 패스스루 AR).
// 상태·서버 연결·결정 그리기는 웹 화면과 같은 코드(xr/web/js)를 쓰고, 렌더러·입력·잡기·패널은 IWSDK가 맡는다.
import {
  World, createSystem, VisibilityState, RayInteractable, PokeInteractable, DistanceGrabbable, Grabbed, MovementMode,
} from '@iwsdk/core';
import projectOptions from 'virtual:iwsdk-project';
import * as THREE from 'three';
import { DATA, S, A, select, emit } from '../../web/js/state.js';
import * as scene from '../../web/js/scene.js';
import * as agent from '../../web/js/agent.js';
import { restore, initLibrary, save } from '../../web/js/library.js';
import { buildAI, buildView, scrollAI, aiDebug } from './panels.js';

const startBtn = document.getElementById('start-btn'), startMsg = document.getElementById('start-msg');

// 1) 데이터: 웹 화면과 같은 프리셋 + 이 기기에 남긴 작업
const presets = await fetch('../presets.json').then(r => r.json());
presets.forEach(d => { d.preset = true; });
DATA.push(...presets);
select(Math.max(0, DATA.findIndex(d => d.key === 'Si')), { quiet: true });
if (!restore()) { S.plane = true; S.hkl = [1, 1, 1]; }
initLibrary(); agent.setPersist(save);
S.xrd = false;            // 측정 판은 Quest 화면에 아직 없다: 결정 옆에 그리지 않게

// 2) IWSDK 월드
const container = document.getElementById('scene-container');
const world = await World.create(container, projectOptions);

// 3) 결정: 웹과 같은 그리기 코드를 IWSDK 장면에 붙인다. 잡기는 IWSDK 기본 잡기(광선 트리거로 끌기·돌리기)
scene.init(container, { renderer: world.renderer, scene: world.scene, camera: world.camera, parent: world.scene, home: new THREE.Vector3(0, 1.3, -0.85) });
const crystal = world.createTransformEntity(scene.root, { persistent: true });
crystal.addComponent(RayInteractable);
crystal.addComponent(DistanceGrabbable, { movementMode: MovementMode.MoveFromTarget, scale: false });

// 4) 패널 (Meta Horizon 부품) + 아래 손잡이. 손잡이를 트리거로 잡아 끌면 패널이 따라오고, 늘 내 쪽을 본다
const items = [];
function addPanel(ui, offset) {
  const p = world.createTransformEntity(ui, { persistent: true });
  p.addComponent(RayInteractable); p.addComponent(PokeInteractable);
  const bar = new THREE.Group();
  const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.09, 4, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  pill.rotation.z = Math.PI / 2; bar.add(pill);
  // 광선이 잘 맞도록 보이지 않는 넓은 판
  bar.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.02), new THREE.MeshBasicMaterial({ visible: false })));
  const be = world.createTransformEntity(bar, { persistent: true });
  be.addComponent(RayInteractable);
  be.addComponent(DistanceGrabbable, { movementMode: MovementMode.MoveFromTarget, rotate: false, scale: false });
  items.push({ ui, bar, be, pill, offset });
}
const ai = buildAI(), view = buildView({ recenter: () => place() });
addPanel(ai, [-0.47, -0.3, -0.78]);
addPanel(view, [0.47, -0.3, -0.78]);

// 5) 배치: XR을 시작하면 머리 앞쪽에 (Meta 권장: 결정은 약 0.85 m 앞, 눈높이보다 조금 아래, 패널은 양옆 0.8 m 안쪽)
const head = new THREE.Vector3(), hq = new THREE.Quaternion(), fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
function headPose() {
  world.camera.getWorldPosition(head); world.camera.getWorldQuaternion(hq);
  fwd.set(0, 0, -1).applyQuaternion(hq); fwd.y = 0;
  if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
  return Math.atan2(-fwd.x, -fwd.z);         // 머리가 보는 방향(수평)
}
const at = (yaw, [x, y, z]) => tmp.set(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(head).clone();
function place() {
  const yaw = headPose();
  scene.recenter();
  scene.root.position.copy(at(yaw, [0, -0.22, -0.9]));
  for (const it of items) it.bar.position.copy(at(yaw, it.offset));
}

// 6) 매 프레임: 결정 그리기(회전·애니메이션), 패널이 손잡이를 따라가고 나를 보게, 스틱과 A·X 말하기
let placed = 0, pttWas = false;
class CrystalSystem extends createSystem({}) {
  update(dt, t) {
    const immersive = this.visibilityState.value !== VisibilityState.NonImmersive;
    if (immersive && placed < 3 && ++placed === 3) place();          // 머리 위치가 잡힌 뒤 한 번
    if (!immersive) placed = 0;
    scene.root.userData.held = crystal.hasComponent(Grabbed);
    scene.tick(dt, t);
    world.camera.getWorldPosition(head);
    for (const it of items) {
      it.ui.position.copy(it.bar.position).add(tmp.set(0, 0.025, 0));
      tmp.copy(head); tmp.y = it.ui.position.y;
      it.ui.lookAt(tmp); it.bar.quaternion.copy(it.ui.quaternion);
      it.pill.material.opacity = it.be.hasComponent(Grabbed) ? 0.95 : 0.55;
      it.ui.update(dt * 1000);
    }
    // 입력: 오른손 스틱 좌우 = 결정 돌리기, 위아래 = 크기 / 왼손 스틱 위아래 = 답 넘기기 / A·X를 누르고 있는 동안 녹음
    const L = this.input.gamepads?.left, R = this.input.gamepads?.right;
    const rs = R?.getAxesValues('xr-standard-thumbstick'), ls = L?.getAxesValues('xr-standard-thumbstick');
    if (rs) {
      if (Math.abs(rs.x) > 0.2) scene.root.rotateY(rs.x * dt * 2);
      if (Math.abs(rs.y) > 0.2) scene.root.scale.setScalar(Math.max(0.3, Math.min(4, scene.root.scale.x * (1 - rs.y * dt))));
    }
    if (ls && Math.abs(ls.y) > 0.2) scrollAI(ls.y * dt * 600);
    const ptt = !!(R?.getButtonPressed('a-button') || L?.getButtonPressed('x-button'));
    if (ptt !== pttWas) { pttWas = ptt; ptt ? agent.micStart() : agent.micStop(); }
  }
}
world.registerSystem(CrystalSystem);
emit('struct');

// 7) 시작 버튼 (브라우저) / Quest 앱(PWA)에서는 열자마자 XR로
async function enter() {
  let asked = false;
  try {
    // 마이크 권한을 아직 안 정했으면 XR 밖에서 먼저 묻는다 (XR 안에서 뜬 권한 창은 가려지거나 세션을 끊는다)
    if (await agent.micPermission() === 'prompt') { asked = true; await agent.micWarm(); }
    await world.launchXR();
    agent.micWarm(true);
  } catch (e) {
    console.error(e);
    startMsg.textContent = asked ? '마이크 설정을 마쳤습니다. 한 번 더 누르세요.' : '이 기기에서는 XR을 시작할 수 없습니다. Meta Quest 브라우저에서 여세요.';
    startMsg.className = asked ? '' : 'err';
  }
}
startBtn.onclick = enter;
const support = navigator.xr ? await navigator.xr.isSessionSupported('immersive-ar').catch(() => false) : false;
startBtn.disabled = false;
startBtn.textContent = support ? '내 공간에 띄우기' : 'Quest에서 여세요';
if (!support) { startBtn.disabled = true; startMsg.textContent = '이 화면은 Meta Quest 전용입니다. 휴대폰과 PC는 첫 화면(/)을 쓰세요.'; }
world.visibilityState.subscribe(v => { document.getElementById('start').style.display = v === VisibilityState.NonImmersive ? 'flex' : 'none'; });
// Quest 앱으로 설치한 PWA(몰입형)는 아이콘을 누른 것이 사용자 동작: 바로 세션을 연다 (Meta PWA 문서)
if (support && window.getDigitalGoodsService !== undefined) enter();

agent.health();
setInterval(() => { if (!A.busy) agent.health(); }, 30000);

// 시험·디버그용 (tests/xr)
Object.assign(window, { __world: world, __S: S, __A: A, __DATA: DATA, __scene: scene, __emit: emit, __select: i => select(i), __ask: agent.ask, __place: place, __items: items, __ai: aiDebug });
