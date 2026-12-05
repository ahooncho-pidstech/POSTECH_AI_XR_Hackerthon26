// VR 패널(uikit)용 한글 MSDF 글꼴 만들기: Pretendard Regular·SemiBold → xr/web/fonts/*.json + *.png
//   cd xr/vendor-build && npm install && node make_font.js
// 글자 목록: charset.txt (KS X 1001 한글 2350자 + ASCII + 과학 기호). 목록에 없는 글자는 VR 패널에서 빈칸으로 나온다.
// Playwright(Chromium)가 필요하다 (클라우드 세션에는 설치돼 있음).
const fs = require('fs'), path = require('path'), http = require('http');
const esbuild = require('esbuild');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('module').createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'x'))('playwright')); }

const OUT = path.join(__dirname, '..', 'web', 'fonts');
const TTF = path.join(__dirname, 'node_modules/pretendard/dist/public/static/alternative');
const STIX = path.join(__dirname, 'node_modules/@fontsource/stix-two-text/files');
// [출력 이름, 글꼴 파일, 글자 목록]. STIX Two(화학식·공간군용)는 라틴 글자·숫자·기호만
const SCI = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~Å°·−×';
const ONLY = process.argv[2];
// TTFLoader는 WOFF를 못 읽으므로 STIX(WOFF)는 TTF로 풀어서 쓴다
const ttf = woff => { const out = path.join(require('os').tmpdir(), path.basename(woff).replace(/woff$/, 'otf'));
  require('child_process').execFileSync('python3', [path.join(__dirname, 'woff2ttf.py'), woff, out]); return out; };   // node make_font.js stix → STIX만 다시 만들기
const WEIGHTS = [['pretendard-regular', path.join(TTF, 'Pretendard-Regular.ttf')], ['pretendard-semibold', path.join(TTF, 'Pretendard-SemiBold.ttf')],
  ['stix-regular', ttf(path.join(STIX, 'stix-two-text-latin-400-normal.woff')), SCI], ['stix-italic', ttf(path.join(STIX, 'stix-two-text-latin-400-italic.woff')), SCI],
  ['stix-semibold', ttf(path.join(STIX, 'stix-two-text-latin-600-normal.woff')), SCI]].filter(w => !ONLY || w[0].startsWith(ONLY));
const FONT_SIZE = 36, TEX = [4096, 1536], PADDING = 8;   // 여백이 좁으면 이웃 글자가 번져 가는 세로줄이 생긴다

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const bundle = (await esbuild.build({ entryPoints: [path.join(__dirname, 'font-entry.js')], bundle: true, format: 'esm', write: false })).outputFiles[0].text;
  const charset = fs.readFileSync(path.join(__dirname, 'charset.txt'), 'utf8');
  const srv = http.createServer((q, r) => {
    if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<script type="module" src="/b.js"></script>'); }
    if (q.url === '/b.js') { r.setHeader('content-type', 'text/javascript'); return r.end(bundle); }
    const w = WEIGHTS.find(w => '/' + path.basename(w[1]) === q.url);
    if (w) return r.end(fs.readFileSync(w[1]));
    r.statusCode = 404; r.end();
  }).listen(0);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', m => console.log('[browser]', m.text()));
  await page.goto(`http://localhost:${srv.address().port}/`);
  await page.waitForFunction(() => window.makeFont);
  for (const [name, file, chars] of WEIGHTS) {
    const t0 = Date.now();
    const info = JSON.parse(await page.evaluate(([u, c, s, t, pd]) => window.makeFont(u, c, s, t, pd), ['/' + path.basename(file), chars || charset, FONT_SIZE, chars ? [1024, 1024] : TEX, PADDING]));
    const png = Buffer.from(info.pages[0].split(',')[1], 'base64');
    const pngPath = path.join(OUT, `${name}.png`);
    fs.writeFileSync(pngPath, png);
    info.pages = [`${name}.png`];
    // 무손실 WebP로 바꾸면 40% 작아진다 (Pillow가 있을 때만)
    try {
      require('child_process').execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],lossless=True,method=6)', pngPath, pngPath.replace(/png$/, 'webp')]);
      fs.unlinkSync(pngPath); info.pages = [`${name}.webp`];
      require('child_process').execFileSync('python3', [path.join(__dirname, 'clean_atlas.py'), pngPath.replace(/png$/, 'webp')]);
    } catch { console.log('Pillow 없음: PNG 그대로 사용'); }
    delete info.info.charset;
    fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(info));
    console.log(`${name}: 글자 ${info.chars.length}개, ${info.pages[0]}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
