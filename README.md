# Crystal XR — 소재구조론 결정구조 XR 뷰어 + AI 조교

POSTECH AI·XR 해커톤 2026 / 소재구조론(AMSE208)

물질 이름을 말하면 → Claude 조교가 Materials Project 데이터로 설명하고 → 그 결정구조가 HMD(Meta Quest)에서는 눈앞에 XR로, 휴대폰에서는 화면에 3D로 뜨고 → "거울면 보여줘", "(110)면은?" 같은 후속 질문에 따라 화면도 바뀝니다.

## 지원 디바이스

대상 디바이스는 **HMD와 휴대폰** 두 가지입니다. 둘 다 같은 웹앱(`xr/web/index.html`)을 노트북 서버에서 받아 씁니다.

| 디바이스 | 접속 방법 | 화면 |
|---|---|---|
| HMD (Meta Quest 2/3) | APK(PWA) 또는 Quest 브라우저 | VR / AR(패스스루) 몰입 모드, 컨트롤러 조작, 3D 패널 |
| 휴대폰 (Android·iPhone) | 모바일 브라우저로 서버 주소 접속 | 3D 뷰어 + 하단 패널(폭 800px 이하 레이아웃), 터치로 회전·확대, "말하기" 버튼 |

- 마이크는 HTTPS에서만 동작하므로 HMD나 휴대폰에서 접속할 때는 ngrok 주소(`https://...`)를 씁니다. PC의 `localhost`는 예외입니다.
- 휴대폰의 기본은 화면 모드입니다. Android Chrome에서는 "AR(패스스루)" 버튼이 켜질 수 있지만, 이 AR 화면은 HMD 기준(바닥 기준 위치, 컨트롤러용 패널)으로 만들어져 있어 휴대폰용으로 맞춰지지 않았습니다.

```
HMD (APK = Quest 브라우저 PWA)              노트북
휴대폰 (모바일 브라우저)
 xr/web/index.html ── https(ngrok) ──▶  xr/server.py
  · three.js WebXR 뷰어                  · /api/ask   Claude 에이전트(front.py) + MP 조회 + 결정구조 생성(crystal.py)
  · AI 조교 패널, 음성 녹음               · /api/stt   faster-whisper 음성인식
                                         · 웹앱 파일 서빙
```

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `front.py` | 핵심 에이전트: Claude 도구 호출 루프, Materials Project 조회(`MP`), Whisper STT. 단독 CLI로도 실행 가능 |
| `xr/server.py` | FastAPI 서버. `front.Agent`에 화면 제어 도구 `set_view`와 결정구조 생성을 더함 |
| `xr/crystal.py` | MP 구조 → 뷰어 데이터 (conventional 셀, 점군 대칭요소, 결합, VESTA 색) |
| `xr/make_presets.py` | 기본 물질 12개를 MP에서 받아 `xr/web/presets.json` 생성 |
| `xr/web/` | XR 웹앱 (`index.html` 한 파일, three.js 0.160 로컬 포함, 빌드 과정 없음) |
| `xr/run.ps1`, `xr/apk/` | 서버 + ngrok 실행, Quest용 APK 빌드 |
| `참고용 - crystal-xr/` | 이전 단독 시제품 (참고용) |
| `CLAUDE.md` | Claude Code용 코드 구조 설명 (사람이 읽어도 좋음) |

## 처음 설정 (Windows)

Python 3.11 기준입니다.

```powershell
git clone https://github.com/bj0322/POSTECH_AI_XR_Hackerthon26.git
cd POSTECH_AI_XR_Hackerthon26
py -3.11 -m venv .venv
.venv\Scripts\pip install -r requirements-front.txt
copy .env.example .env
```

`.env`에 키를 채웁니다.

| 변수 | 필수 | 설명 |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✔ | Claude API 키 |
| `MP_API_KEY` | ✔ | https://next-gen.materialsproject.org/api 에서 발급 |
| `CLAUDE_MODEL` | | 기본 `claude-sonnet-5-5` |
| `WHISPER_MODEL` | | 기본 `small` (첫 실행 때 자동 다운로드) |
| `APP_TOKEN` | | 설정하면 `/api` 요청에 이 토큰이 필요. **ngrok으로 외부에 열 때는 꼭 설정** |

> ⚠️ 저장소가 public입니다. `.env`와 키는 절대 커밋하지 마세요 (`.gitignore`에 등록돼 있음). 코드·HTML에 키를 직접 넣지 마세요.

### Linux · Claude Code 클라우드 세션

```bash
bash scripts/cloud_setup.sh          # PortAudio + .venv + 의존성 (여러 번 실행해도 안전, 클라우드는 --cloud)
.venv/bin/python front.py --text "루타일 알려줘"
.venv/bin/python xr/server.py        # http://localhost:8000
```

클라우드 세션은 조직 공유 환경 `POSTECH_AI_XR_Hackerthon26`을 쓰면 위 설치가 자동으로 됩니다. API 키는 환경의 네트워크 시크릿으로 프록시가 넣어 주고 `.env`에는 자리표시 키만 생기며, 이 환경에서 나가는 Claude·MP 호출은 모두 팀 공용 키로 과금됩니다. Quest 실기기 테스트는 노트북에서 `xr\run.ps1`로 합니다.

### Quest 3 에뮬레이션 시험 (실기기 없이 VR 모드 확인)

Meta의 WebXR 에뮬레이터(IWER, Quest 3 프로필)로 VR 시작·스틱 회전·그립·A 버튼 녹음·구조 그리기를 자동으로 확인합니다. Playwright(Chromium)가 필요합니다. 클라우드 세션에는 이미 있습니다.

```bash
cd tests/xr && npm install          # 처음 한 번
node quest3.js http://localhost:8000 # 서버를 켠 상태에서. 결과 스크린샷: tests/xr/out/
```

## 실행

```powershell
# 1) 에이전트만 빠르게 테스트 (STT·XR 없이)
.venv\Scripts\python front.py --text "루타일 알려줘"

# 2) 대화 모드 (Enter로 녹음 시작/종료, 텍스트 입력도 가능)
.venv\Scripts\python front.py

# 3) XR 서버 → PC 브라우저에서 http://localhost:8000
.venv\Scripts\python xr\server.py
#    또는 서버 + ngrok 공개 (HMD·휴대폰 접속용)
xr\run.ps1 -Domain <내도메인>.ngrok-free.app

# 기본 물질 데이터(presets.json) 다시 만들기
.venv\Scripts\python xr\make_presets.py
```

서버는 라이브러리 로딩에 20초쯤 걸립니다. `front.py` 실행 결과(MP raw 데이터 `out/mp/*.json`, 대화 로그 `out/log_*.jsonl`)는 git에 올라가지 않습니다.

## HMD(Quest)에서 쓰기

- 트리거: 패널 버튼 클릭 · 그립: 결정 잡고 돌리기 · 오른쪽 스틱: 회전/확대
- **A 또는 X 버튼을 누른 채 말하기** → 떼면 인식 → 답변·구조 표시
- 오른쪽 패널의 "이어서 물어보기" 버튼으로 후속 질문

## 휴대폰에서 쓰기

- 서버를 ngrok으로 열고 휴대폰 브라우저에서 `https://<도메인>` 접속 (`APP_TOKEN`을 설정했다면 `?token=<값>`을 붙이거나, 처음 질문할 때 뜨는 입력창에 토큰 입력)
- 한 손가락 드래그: 회전 · 두 손가락: 확대/이동
- 아래 패널에 질문을 입력하거나 "말하기"를 눌러 음성으로 질문 (처음 한 번 마이크 권한 허용)

ngrok 설정과 APK 빌드 방법은 [`xr/README.md`](xr/README.md)를 보세요.

## 작업할 때 참고

- 에이전트의 프롬프트·도구는 `front.py`의 `SYSTEM`/`TOOLS`에 있고, XR 서버는 이를 `xr/server.py`의 `XR_SYSTEM`/`XR_TOOLS`로 **덮어씁니다**. XR 동작을 바꾸려면 `server.py` 쪽을 고치세요.
- `crystal.py`가 만드는 구조 데이터 형식은 `xr/web/index.html`과 `presets.json`이 그대로 씁니다. 형식을 바꾸면 양쪽을 같이 고치세요.
- 웹앱 기본 파일을 바꿨는데 Quest에서 옛 화면이 보이면 `xr/web/sw.js`의 `CACHE` 이름을 올리세요 (서비스워커 캐시).
- 에이전트 규칙: 숫자는 도구 결과에서만, MP 값은 DFT 계산값임을 밝히기, 격자상수는 conventional 셀 기준, 음성으로 읽히므로 짧게·마크다운 없이.
