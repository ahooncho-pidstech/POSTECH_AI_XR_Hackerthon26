// 앱 셸만 캐시한다 (API 응답은 캐시하지 않음). 네트워크 우선, 실패하면 캐시 → 한 번 열면 오프라인에서도 시연 가능.
// 셸 파일을 바꾸면 CACHE 이름을 올린다.
const CACHE = 'crystal-xr-v32';
const SHELL = ['./', './index.html', './app.css', './presets.json', './manifest.webmanifest', './config.js',
  './js/main.js', './js/state.js', './js/science.js', './js/elements.js', './js/library.js', './js/orbitals.js', './js/recip.js', './js/measure.js', './js/process.js', './js/content.js', './js/agent.js', './js/calc.js', './js/scene.js', './js/ui-web.js', './js/ui-vr.js',
  './vendor/icons.js', './vendor/uikit.js', './vendor/pretendard/pretendardvariable-dynamic-subset.css',
  './vendor/three/build/three.module.js', './vendor/three/build/three.core.js',
  './vendor/three/examples/jsm/controls/OrbitControls.js',
  './vendor/three/examples/jsm/webxr/XRControllerModelFactory.js',
  './vendor/three/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three/examples/jsm/loaders/SVGLoader.js',
  './vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
  './vendor/three/examples/jsm/utils/SkeletonUtils.js',
  './vendor/three/examples/jsm/libs/motion-controllers.module.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Quest 앱(/quest/)은 따로 빌드한 큰 파일들이라 이 캐시가 끼면 안 된다 (받다 끊기면 캐시에도 없어 '오류'로 멈춘다)
  if (e.request.method !== 'GET' || u.pathname.includes('/api/') || u.pathname.includes('/quest/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && u.origin === location.origin) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || Response.error())));
});
