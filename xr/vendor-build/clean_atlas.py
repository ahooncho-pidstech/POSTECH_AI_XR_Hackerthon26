# MSDF 글자 그림판 정리: 글자에서 1 px 넘게 떨어진 바깥 픽셀을 무채색(세 채널 = 중앙값)으로 바꾼다.
# 바깥 배경이 빨강·초록·파랑 단색으로 채워져 있으면, Quest에서 멀리·비스듬히 볼 때(밉맵) 이웃 글자 배경과 섞여
# 중앙값이 0.5를 넘어 글자 앞뒤에 세로줄이 생긴다. 중앙값(= 거리)은 그대로라 글자 모양은 바뀌지 않는다.
#   python3 clean_atlas.py ../web/fonts/*.webp
import sys
import numpy as np
from PIL import Image

for f in sys.argv[1:]:
    im = Image.open(f).convert('RGBA'); a = np.array(im).astype(np.int16)
    rgb = a[..., :3]; med = np.median(rgb, axis=2).astype(np.int16)
    far = med < 80                      # 0.31 ≈ 글자 경계에서 0.75 px 바깥 (distanceRange 4)
    for c in range(3): rgb[..., c][far] = med[far]
    a[..., :3] = rgb
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(f, lossless=True, method=6)
    print(f, f'{far.mean() * 100:.0f}% 정리')
