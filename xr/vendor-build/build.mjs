// xr/web/vendor/ 다시 만들기: three(축소본 + 쓰는 addon), uikit 묶음, 웹 아이콘, Pretendard 웹폰트.
//   cd xr/vendor-build && npm install && npm run build      (한글 VR 글꼴은 npm run font)
// 결과물은 커밋돼 있어서 팀원은 빌드 없이 xr/web을 그대로 쓰면 된다.
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(HERE, '..', 'web');
const V = path.join(WEB, 'vendor');
const NM = path.join(HERE, 'node_modules');

// 1) three.js: build 두 파일 + 쓰는 addon만, 축소해서 복사 (폴더 구조는 three 패키지 그대로)
fs.rmSync(path.join(V, 'three'), { recursive: true, force: true });
const THREE_FILES = ['build/three.module.js', 'build/three.core.js',
  'examples/jsm/controls/OrbitControls.js', 'examples/jsm/webxr/XRControllerModelFactory.js',
  'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/loaders/SVGLoader.js',
  'examples/jsm/utils/BufferGeometryUtils.js', 'examples/jsm/utils/SkeletonUtils.js',
  'examples/jsm/libs/motion-controllers.module.js'];
for (const f of THREE_FILES) {
  const src = fs.readFileSync(path.join(NM, 'three', f), 'utf8');
  const out = await esbuild.transform(src, { minify: true, format: 'esm', legalComments: 'inline' });
  fs.mkdirSync(path.dirname(path.join(V, 'three', f)), { recursive: true });
  fs.writeFileSync(path.join(V, 'three', f), out.code);
}
fs.copyFileSync(path.join(NM, 'three', 'LICENSE'), path.join(V, 'three', 'LICENSE'));

// 2) uikit + Horizon + lucide + pointer-events → vendor/uikit.js (three는 외부)
//    기본 글꼴(Inter)은 쓰지 않으므로(한글 Pretendard를 직접 넘김) 빈 모듈로 바꿔 3MB를 뺀다.
const noDefaultFonts = { name: 'no-default-fonts', setup(b) {
  b.onResolve({ filter: /^@pmndrs\/msdfonts/ }, a => ({ path: a.path, namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const inter = {};', loader: 'js' }));
} };
await esbuild.build({ entryPoints: [path.join(HERE, 'uikit-entry.js')], bundle: true, format: 'esm', minify: true,
  outfile: path.join(V, 'uikit.js'), external: ['three', 'three/*'], plugins: [noDefaultFonts], legalComments: 'eof',
  logLevel: 'warning' });

// 3) 웹 화면용 아이콘 (lucide, ISC): 이름 → <svg> 안쪽 내용
const ICONS = ['sliders-horizontal', 'ellipsis', 'eye', 'ruler', 'mic', 'square', 'send', 'volume-2', 'volume-x', 'rotate-ccw', 'glasses', 'scan-eye', 'upload', 'box', 'atom',
  'layers', 'grid-3x3', 'link', 'rotate-3d', 'axis-3d', 'flip-horizontal-2', 'graduation-cap', 'flask-conical', 'sparkles',
  'chart-column', 'info', 'list', 'chevron-up', 'chevron-down', 'chevron-right', 'x', 'plus', 'minus', 'search', 'circle-dashed',
  'layers-2', 'file-up', 'wand-sparkles', 'book-open', 'refresh-cw', 'play', 'pause', 'message-square', 'triangle-alert', 'check',
  'orbit', 'hexagon', 'diamond', 'loader-circle', 'blend', 'move-3d', 'waves', 'keyboard', 'history', 'maximize-2', 'circle-help',
  'arrow-up', 'scan', 'microscope', 'cpu', 'zap', 'shrink', 'expand', 'pencil', 'trash-2', 'download', 'file-down', 'database', 'loader', 'atom', 'search', 'circle-x', 'arrow-right'];
const icons = {};
for (const n of ICONS) {
  const f = path.join(NM, 'lucide-static', 'icons', n + '.svg');
  if (!fs.existsSync(f)) { console.warn('아이콘 없음:', n); continue; }
  icons[n] = fs.readFileSync(f, 'utf8').replace(/<!--.*?-->/s, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s*\n\s*/g, '');
}
fs.writeFileSync(path.join(V, 'icons.js'), '// lucide-static (ISC) 아이콘. vendor-build/build.mjs가 만든다.\nexport default ' + JSON.stringify(icons) + ';\n');

// 4) Pretendard 웹폰트 (OFL): 가변 글꼴 dynamic subset — 화면에 쓰인 글자 조각만 내려받는다
const PD = path.join(NM, 'pretendard', 'dist', 'web', 'variable');
const FD = path.join(V, 'pretendard');
fs.rmSync(FD, { recursive: true, force: true }); fs.mkdirSync(path.join(FD, 'woff2-dynamic-subset'), { recursive: true });
for (const f of fs.readdirSync(path.join(PD, 'woff2-dynamic-subset'))) fs.copyFileSync(path.join(PD, 'woff2-dynamic-subset', f), path.join(FD, 'woff2-dynamic-subset', f));
fs.copyFileSync(path.join(PD, 'pretendardvariable-dynamic-subset.css'), path.join(FD, 'pretendardvariable-dynamic-subset.css'));
fs.copyFileSync(path.join(NM, 'pretendard', 'dist', 'LICENSE.txt'), path.join(FD, 'LICENSE.txt'));

// 5) STIX Two Text 웹폰트 (OFL): 과학 학술지 조판 글꼴. 화학식·공간군·Miller 지수·수식 기호에만 쓴다 (app.css의 --sci)
const SX = path.join(NM, '@fontsource', 'stix-two-text'), SD = path.join(V, 'stix');
fs.rmSync(SD, { recursive: true, force: true }); fs.mkdirSync(SD, { recursive: true });
let css = '/* STIX Two Text (OFL) — @fontsource/stix-two-text에서 라틴·그리스 부분만 */\n';
for (const [w, st] of [[400, 'normal'], [400, 'italic'], [600, 'normal'], [600, 'italic']]) for (const sub of ['latin', 'greek']) {
  const f = `stix-two-text-${sub}-${w}-${st}.woff2`; fs.copyFileSync(path.join(SX, 'files', f), path.join(SD, f));
  const all = fs.readFileSync(path.join(SX, `${w}${st === 'italic' ? '-italic' : ''}.css`), 'utf8');
  const range = new RegExp(`stix-two-text-${sub}-${w}-${st} \\*/[^}]*?unicode-range:\\s*([^;]+);`).exec(all)[1];
  css += `@font-face{font-family:'STIX Two Text';font-style:${st};font-weight:${w};font-display:swap;src:url(./${f}) format('woff2');unicode-range:${range}}\n`;
}
fs.writeFileSync(path.join(SD, 'stix.css'), css);
fs.copyFileSync(path.join(SX, 'LICENSE'), path.join(SD, 'LICENSE.txt'));

const size = p => (fs.statSync(p).size / 1024).toFixed(0) + ' KB';
console.log('three.core', size(path.join(V, 'three/build/three.core.js')), '· three.module', size(path.join(V, 'three/build/three.module.js')),
  '· uikit.js', size(path.join(V, 'uikit.js')), '· icons', Object.keys(icons).length);
