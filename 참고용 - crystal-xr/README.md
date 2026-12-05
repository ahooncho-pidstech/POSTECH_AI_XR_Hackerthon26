# Crystal XR — 소재구조론 결정구조 XR 뷰어 (해커톤 사전 시제품)

Meta Quest 2/3 브라우저에서 WebXR로 동작하는 결정구조 뷰어. 파일 하나(`index.html`)에 데이터가 내장되어 있음.

## 기능
- 12개 물질: Cu(FCC), Fe(BCC), Mg(HCP), Si(다이아몬드), NaCl, CsCl, ZnS, ZnO, CaF₂, SrTiO₃, Cu₂O, TiO₂
- 단위격자 / 결합 / 2×2×2 초격자 표시
- 점군 대칭요소: 회전축(2·3·4·6, 회전반전 -3·-4 표기), 거울면, 반전중심
- Miller 면 (hkl) 표시 + 면간거리 d, Cu Kα 2θ, 구조인자 |F| → 회절 허용/소멸 판정 (원자산란인자 ≈ Z 근사)
- VR: 가상 배경 / AR: Quest 패스스루 위에 결정 띄우기
- 조작: 그립(중지 버튼)으로 결정 잡고 손목 돌리기, 트리거로 패널 클릭, 오른쪽 스틱 좌우=회전·상하=확대

## Materials Project 실데이터로 갱신
```bash
pip install pymatgen spglib mp-api
export MP_API_KEY=발급받은키      # Windows PowerShell: $env:MP_API_KEY="..."
python build_data.py --mp           # MP에서 conventional 구조를 받아 index.html에 다시 주입
```
키는 코드나 html에 넣지 말 것 (공개 저장소에 올라가면 노출됨). 인자 없이 `python build_data.py`를 실행하면 표준 격자상수로 생성.
물질 추가: `build_data.py`의 `MATERIALS` 리스트에 한 항목 추가 → 다시 실행.

## Quest에서 실행
WebXR은 https가 필요함. 가장 간단한 방법:
1. GitHub 저장소를 만들고 `index.html` 업로드 → Settings → Pages → main 브랜치 배포
2. Quest 브라우저에서 `https://<아이디>.github.io/<저장소>/` 접속 → "VR 시작" 또는 "AR(패스스루)"

## 제출용 apk (대회 당일)
WebXR 페이지를 apk로 감싸는 방법:
- Meta의 PWA 패키징: `ovr-platform-util create-pwa` (Meta Quest Developer Hub), 또는
- Bubblewrap(TWA)로 안드로이드 apk 생성 후 Quest에 사이드로드
(규정상 apk가 필요하므로 대회 전에 위 도구 설치·빌드 테스트만 미리 해둘 것을 권장)
