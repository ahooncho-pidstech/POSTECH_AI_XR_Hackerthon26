// 브라우저 안에서 Pretendard TTF → MSDF 글꼴(uikit용)을 만든다. make_font.js가 이 파일을 묶어서 띄운다.
import { TTFLoader } from '@pmndrs/uikit/dist/loaders/ttf.js';
window.makeFont = async (url, charset, fontSize, textureSize, padding) => {
  const gen = await new TTFLoader().loadAsync({ url, charset, fontSize, textureSize, padding, fieldRange: 4 });
  const info = Object.values(Object.values(gen)[0])[0];
  return JSON.stringify(info);
};
