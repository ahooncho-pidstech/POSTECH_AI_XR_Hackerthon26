// Crystal XR Quest 앱 (Meta Immersive Web SDK). 웹 화면의 상태·서버 연결·결정 그리기(xr/web/js)를 그대로 가져다 쓴다.
// 빌드: npm run build → xr/web/quest/ (서버가 /quest/ 로 내보냄, 결과물은 커밋)
import { iwsdkDev } from '@iwsdk/vite-plugin-dev';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  plugins: [iwsdkDev()],
  server: { host: '0.0.0.0', port: 8081, open: false, fs: { allow: ['..'] } },
  build: { outDir: '../web/quest', emptyOutDir: true, sourcemap: false, target: 'esnext', chunkSizeWarningLimit: 4000, rollupOptions: { input: './index.html' } },
  esbuild: { target: 'esnext' },
  resolve: {
    // xr/web/js 파일들의 'three'도 이 앱과 같은 three(IWSDK의 super-three)로
    alias: [
      // ui-vr.js의 vendor 묶음 → IWSDK와 같은 uikit (두 벌이 되지 않게)
      { find: /^\.\.\/vendor\/uikit\.js$/, replacement: here('./src/uikit-bridge.js') },
      { find: /^three$/, replacement: here('./node_modules/three/build/three.module.js') },
      { find: /^three\/addons\/(.*)$/, replacement: here('./node_modules/three/examples/jsm') + '/$1' },
    ],
    dedupe: ['three', '@pmndrs/uikit', '@pmndrs/uikit-horizon', '@pmndrs/uikit-lucide'],
  },
  optimizeDeps: {
    include: ['three', '@pmndrs/uikit', '@pmndrs/uikit-horizon', '@pmndrs/uikit-lucide', '@drawcall/uikitml'],
    exclude: ['@babylonjs/havok'],
    esbuildOptions: { target: 'esnext' },
  },
  publicDir: 'public',
  base: './',
});
