// Crystal XR 시작점: 프리셋 불러오기 → 3D 장면 → 웹 화면 → (VR 기기면) VR 패널 미리 준비.
import { DATA, S, A, select, emit } from './state.js';
import * as scene from './scene.js';
import { initWeb, setXRButtons } from './ui-web.js';
import * as agent from './agent.js';
import { restore, initLibrary, save } from './library.js';

const presets = await fetch('presets.json').then(r => r.json());
presets.forEach(d => { d.preset = true; });
DATA.push(...presets);
const first = DATA.findIndex(d => d.key === (S.mode === 'research' ? 'Si:P 도핑' : 'Si'));
select(Math.max(0, first), { quiet: true });
// 이 기기에 남겨 둔 내 작업(파일·AI·편집 구조)을 목록에 되살리고, 마지막에 보던 구조로
const resumed = restore();
if (S.mode === 'class' && !resumed) { S.plane = true; S.hkl = [1, 1, 1]; }
initLibrary(); agent.setPersist(save);

scene.init(document.getElementById('stage'));
document.getElementById('loading')?.remove();

// VR 패널(uikit 1MB + 한글 글꼴 5MB)은 VR을 지원하는 기기에서만 받는다
let vrReady = null;
const loadVR = () => (vrReady ??= import('./ui-vr.js').then(m => { m.initVR(scene); window.__vr = m.vrDebug; return m; }).catch(e => { console.error('VR 패널 불러오기 실패', e); }));
async function toggleXR(mode) {
  try {
    if (!scene.session) loadVR();          // 세션 요청은 누른 즉시 (사용자 동작 유효 시간 안에), 패널은 준비되는 대로 붙는다
    await scene.startXR(mode);
  } catch (e) { console.error(e); A.err = 'XR을 시작하지 못했습니다: ' + e.message; emit('agent'); }
}
initWeb({ resetView: scene.resetView, setViewShift: scene.setViewShift, toggleXR, picked: scene.picked, unpick: scene.unpick });
scene.setPTT(down => (down ? agent.micStart() : agent.micStop()));
agent.setHaptic(scene.haptic);
emit('struct');

scene.xrSupport().then(x => { setXRButtons(x); if (x.vr) loadVR(); });
agent.health();
setInterval(() => { if (!A.busy) agent.health(); }, 30000);
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });

// 시험·디버그용 (tests/xr/quest3.js)
Object.assign(window, {
  __S: S, __A: A, __DATA: DATA, __R: scene.renderer, __root: scene.root, __xrSession: () => scene.session,
  __select: i => select(i), __ask: agent.ask, __scene: scene,
});
