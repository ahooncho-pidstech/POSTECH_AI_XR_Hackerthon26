# Crystal XR (Quest APK 버전)

물질을 말하면 → AI 조교가 Materials Project 데이터로 설명하고 → 그 결정구조가 눈앞에 XR로 뜨고 → 후속 질문("거울면 보여줘", "(110)면은?")에 따라 화면도 바뀌는 앱.

```
Quest (APK = Quest 브라우저 PWA)            노트북
 web/index.html  ── https(ngrok) ──▶  server.py
  · three.js WebXR 뷰어                 · /api/ask   Claude 에이전트 (front.py) + MP 조회 + 결정구조 생성(crystal.py)
  · AI 조교 패널, 음성 녹음              · /api/stt   faster-whisper
                                        · 웹앱 파일 서빙
```
API 키(Claude, MP)는 노트북의 `.env`에만 있고 APK에는 들어가지 않는다.

## 파일
| 파일 | 역할 |
|---|---|
| `server.py` | FastAPI 서버. front.py 에이전트에 `set_view` 도구와 결정구조 생성을 더함 |
| `crystal.py` | MP 구조 → 뷰어 데이터 (conventional 셀, 점군 대칭요소, 결합, VESTA 색) |
| `make_presets.py` | 기본 물질 12개를 MP에서 받아 `web/presets.json` 생성 |
| `web/` | XR 웹앱 (`js/` 모듈, three.js 0.187·Horizon uikit·Pretendard 로컬 포함, PWA manifest, service worker) |
| `vendor-build/` | `web/vendor/`·`web/fonts/`를 다시 만드는 도구 (결과물이 커밋돼 있어 평소에는 필요 없음) |
| `run.ps1` | 서버 + ngrok 실행 |
| `apk/build_apk.ps1` | Meta `ovr-platform-util create-pwa`로 APK 생성 |

## 실행
```powershell
cd C:\Users\physi\REA\xr
.\run.ps1                                   # 로컬: http://localhost:8000 (PC 브라우저로 테스트)
.\run.ps1 -Domain <내도메인>.ngrok-free.app  # Quest/APK용 공개
```
외부 공개 전 `..\.env`에 `APP_TOKEN=임의의값`을 넣으면 그 토큰이 있어야만 API를 쓸 수 있다.

## Quest 조작
- 트리거: 패널 버튼 클릭 · 그립: 결정 잡고 돌리기 · 오른쪽 스틱: 회전/확대
- **A 또는 X 버튼을 누른 채 말하기** → 떼면 인식 → 답변·구조 표시
- 오른쪽 패널의 "이어서 물어보기" 버튼으로 후속 질문

## APK 만들기
1. ngrok 무료 계정 → authtoken 등록, 고정 도메인 1개 받기
2. Meta `ovr-platform-util.exe`를 `..\tools\`에 두기
3. `.\run.ps1 -Domain ...` 로 서버를 켠 상태에서
   `.\apk\build_apk.ps1 -Domain <도메인> -Token <APP_TOKEN>`
4. Quest 개발자 모드 + USB → `adb install -r apk\crystal-xr.apk`

ngrok 무료 도메인은 처음 접속할 때 경고 페이지가 한 번 뜬다 ("Visit Site" 한 번 누르면 됨).
