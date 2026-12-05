# Crystal XR — 소재구조론 결정구조 XR 뷰어 + AI 조교

POSTECH AI·XR 해커톤 2026 / 소재구조론(AMSE208)

물질 이름을 말하면 → Claude 조교가 Materials Project 데이터로 설명하고 → 그 결정구조가 Meta Quest 눈앞에 XR로 뜨고 → "거울면 보여줘", "(110)면은?" 같은 후속 질문에 따라 화면도 바뀝니다.

```
Quest (APK = Quest 브라우저 PWA)            노트북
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

## 실행

```powershell
# 1) 에이전트만 빠르게 테스트 (STT·XR 없이)
.venv\Scripts\python front.py --text "루타일 알려줘"

# 2) 대화 모드 (Enter로 녹음 시작/종료, 텍스트 입력도 가능)
.venv\Scripts\python front.py

# 3) XR 서버 → PC 브라우저에서 http://localhost:8000
.venv\Scripts\python xr\server.py
#    또는 서버 + ngrok 공개 (Quest/APK용)
xr\run.ps1 -Domain <내도메인>.ngrok-free.app

# 기본 물질 데이터(presets.json) 다시 만들기
.venv\Scripts\python xr\make_presets.py
```

서버는 라이브러리 로딩에 20초쯤 걸립니다. `front.py` 실행 결과(MP raw 데이터 `out/mp/*.json`, 대화 로그 `out/log_*.jsonl`)는 git에 올라가지 않습니다.

## Quest에서 쓰기

- 트리거: 패널 버튼 클릭 · 그립: 결정 잡고 돌리기 · 오른쪽 스틱: 회전/확대
- **A 또는 X 버튼을 누른 채 말하기** → 떼면 인식 → 답변·구조 표시
- 오른쪽 패널의 "이어서 물어보기" 버튼으로 후속 질문

ngrok 설정과 APK 빌드 방법은 [`xr/README.md`](xr/README.md)를 보세요.

## 작업할 때 참고

- 에이전트의 프롬프트·도구는 `front.py`의 `SYSTEM`/`TOOLS`에 있고, XR 서버는 이를 `xr/server.py`의 `XR_SYSTEM`/`XR_TOOLS`로 **덮어씁니다**. XR 동작을 바꾸려면 `server.py` 쪽을 고치세요.
- `crystal.py`가 만드는 구조 데이터 형식은 `xr/web/index.html`과 `presets.json`이 그대로 씁니다. 형식을 바꾸면 양쪽을 같이 고치세요.
- 웹앱 기본 파일을 바꿨는데 Quest에서 옛 화면이 보이면 `xr/web/sw.js`의 `CACHE` 이름을 올리세요 (서비스워커 캐시).
- 에이전트 규칙: 숫자는 도구 결과에서만, MP 값은 DFT 계산값임을 밝히기, 격자상수는 conventional 셀 기준, 음성으로 읽히므로 짧게·마크다운 없이.
