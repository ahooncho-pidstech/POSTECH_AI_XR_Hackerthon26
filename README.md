# Crystal XR — AI와 함께 원자 구조를 손으로, 수업에서 연구까지

POSTECH AI·XR 해커톤 2026 · 신소재·화학·반도체·물리

물질 이름을 말하면 → Claude가 Materials Project 데이터로 설명하고 → 그 결정구조가 HMD(Meta Quest)에서는 눈앞에 XR로, PC·휴대폰에서는 화면에 3D로 뜨고 → "거울면 보여줘", "(110)면은?" 같은 후속 질문에 따라 화면도 바뀝니다.

| 모드 | 누구를 위한 것 | 할 수 있는 것 |
|---|---|---|
| **수업** | 학부 수업 (소재구조론 등) | 기본 결정과 2차원 모아레, **XRD 피크를 누르면 그 면이 3D에 표시** |
| **연구** | 연구실 | CIF·POSCAR·XYZ 파일 올리기 → AI 해석, 말로 도핑·공공·표면 슬랩·흡착·초격자·모아레 만들기, 예시 모델 3개 (서버 없이도 열림) |

유기화학·공정·측정 공부용 기능 (서버·AI 쪽은 들어와 있고, 새 화면(`xr/web/js/`)으로 옮기는 중입니다. 남은 일은 [`docs/merge-notes.md`](docs/merge-notes.md)):
- **분자 (PubChem)**: "벤젠 보여줘" → 공-막대 모형(이중·삼중 결합). 혼성 오비탈(sp³/sp²/sp 로브, 비공유 전자쌍), p 오비탈의 π 겹침, Hückel π 분자오비탈(HOMO/LUMO, 마디)을 켤 수 있습니다. 다이아몬드·흑연 같은 결정에서도 C·Si·B의 혼성 오비탈이 보입니다.
- **합성·증착 레시피**: "HfO2 ALD 과정 보여줘" → 공개 ALD 데이터베이스에서 공정을 찾아 ALD 사이클 애니메이션(전구체 펄스 → 퍼지 → 반응물 → 퍼지)을 띄웁니다. 고상·졸겔 합성은 MP의 논문 추출 레시피로 답합니다. 스퍼터링은 공개 레시피 DB가 없어 "없다"고 말하고 원리 애니메이션만 보여 줍니다.
- **두 물질 비교**: "루타일이랑 아나타제 같이 띄워줘" → 왼쪽 ①·오른쪽 ②에 같은 축척으로 나란히.
- **역격자 (k 공간)**: "역격자 보여줘" 또는 보기 → "역격자" → 결정 옆에 같은 방향으로 역격자를 띄웁니다. 점 하나 = (hkl) 면 한 묶음, 점 크기 = 구조인자 |F|, 소멸 점은 회색, a*·b*·c* 화살표. Miller 면을 고르면 그 면에 수직인 G 벡터(|G| = 1/d)가 분홍으로, TEM 회절과 같이 켜면 정대축의 0차 라우에 영역(회절점이 되는 점)이 노랗게 보입니다.
- **측정 시뮬레이션**: "루타일 XRD 보여줘", "다이아몬드 [110] 전자회절", "TiO2 EELS", "구리 입자 SEM 모양" → 예상 결과를 차트로 띄웁니다. 차트에서 XRD 피크·회절점·Wulff 면을 누르면 결정에 그 (hkl) 면과 면 위의 원자가, EELS 흡수단을 누르면 그 원소 원자가 강조됩니다. TEM 회절은 결정을 정대축 방향으로 돌려 보여 줍니다.
  - 한계: XRD·TEM은 운동학적 계산(pymatgen), EELS 저손실은 자유전자 플라즈몬 추정이고 코어 손실은 MP의 FEFF 계산 XANES, SEM은 MP 표면에너지로 만든 Wulff 평형 모양입니다 (데이터 없는 물질이 많음). EDS는 선 에너지 데이터가 없어 넣지 않았습니다.

## 지원 디바이스

대상 디바이스는 **HMD와 휴대폰** 두 가지입니다. 둘 다 같은 웹앱(`xr/web/index.html`)을 노트북 서버에서 받아 씁니다.

| 디바이스 | 접속 방법 | 화면 |
|---|---|---|
| HMD (Meta Quest 2/3) | APK(PWA) 또는 Quest 브라우저 | VR / AR(패스스루) 몰입 모드, 컨트롤러 조작, Meta Horizon 디자인 시스템 패널 3개 (왼쪽 구조·정보, 오른쪽 AI, 아래 XRD·꼬임각) |
| PC·노트북 | 브라우저로 서버 주소 접속 | 흰 바탕 3단 화면: 왼쪽 구조 목록, 가운데 3D + XRD + 상태줄(원자 클릭으로 좌표·거리·각도), 오른쪽 탭 (AI · 속성) |
| 태블릿·휴대폰 | 모바일 브라우저로 서버 주소 접속 | 위 3D, 아래 탭 시트(AI·구조·정보·XRD), 터치로 회전·확대, "말로 묻기" 버튼 |

- 마이크는 HTTPS에서만 동작하므로 HMD나 휴대폰에서 접속할 때는 ngrok 주소(`https://...`)를 씁니다. PC의 `localhost`는 예외입니다.
- 휴대폰의 기본은 화면 모드입니다. Android Chrome에서는 "AR(패스스루)" 버튼이 켜질 수 있지만, 이 AR 화면은 HMD 기준(바닥 기준 위치, 컨트롤러용 패널)으로 만들어져 있어 휴대폰용으로 맞춰지지 않았습니다.
- **휴대폰 + VR 박스(카드보드형 헤드셋, WebXR `immersive-vr`)는 아직 Quest 기준 코드 그대로입니다 (미검증).** 다음이 정리되지 않았습니다:
  - 휴대폰 브라우저가 WebXR `immersive-vr`를 지원해야 "VR 시작"이 켜집니다. Android Chrome은 기기·버전에 따라 다르고, **iPhone Safari는 WebXR이 없어 VR 모드가 켜지지 않습니다.**
  - 컨트롤러가 없어 A/X 말하기, 그립으로 잡기, 스틱 회전·확대를 쓸 수 없습니다. 패널의 "말하기" 버튼(탭으로 시작/종료)과 자동 회전만 쓸 수 있습니다.
  - 시선 선택용 조준점(reticle)이 없어 어느 버튼을 보고 있는지 표시되지 않습니다.

```
HMD (APK = Quest 브라우저 PWA)              노트북
휴대폰 (모바일 브라우저)
 xr/web/index.html ── https(ngrok) ──▶  xr/server.py
  · three.js WebXR 뷰어                  · /api/ask   Claude 에이전트(front.py) + MP 조회 + 결정구조 생성(crystal.py)
  · AI 패널, 음성 녹음               · /api/stt   faster-whisper 음성인식
  (측정 차트·분자는 이식 예정)        · /api/measure/{mp-id}?kind=xrd|saed|eels|sem  측정 시뮬레이션(measure.py)
                                         · /api/molecule/{이름|cid}  PubChem 분자(molecule.py)
                                         · 웹앱 파일 서빙
```

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `front.py` | 핵심 에이전트: Claude 도구 호출 루프, Materials Project 조회(`MP`), Whisper STT. 단독 CLI로도 실행 가능 |
| `molecule.py` | PubChem 분자 조회 + 혼성·오비탈 방향·점군·Hückel π MO 계산 |
| `recipes.py` | 합성·증착 레시피 DB (ALD: Atomic Limits, 고상·졸겔: MP synthesis) 검색, 공정 애니메이션 데이터 |
| `data/ald_processes.json` | Atomic Limits ALD 공정 DB 전체 (DOI 10.6100/alddatabase, CC BY 4.0) |
| `xr/server.py` | FastAPI 서버. `front.Agent`에 화면 제어 도구 `set_view`와 결정구조 생성을 더함 |
| `xr/crystal.py` | MP 구조 → 뷰어 데이터 (conventional 셀, 점군 대칭요소, 결합, VESTA 색) |
| `xr/make_presets.py` | 기본 결정 17개(MP) + 모아레 + 연구 예시 3개를 `xr/web/presets.json`으로 생성 (`--offline`은 키 없이 다시 계산, `--with-molecules`는 PubChem 분자 11개도 넣음) |
| `xr/measure.py` | 측정 시뮬레이션: XRD(Cu Kα1), TEM 전자회절(SAED), EELS(플라즈몬 + MP XANES), SEM(Wulff 모양). 결과는 `out/measure/`에 캐시 |
| `xr/builder.py` | 연구용 구조 도구: 파일 읽기, 초격자, 결함, 슬랩·흡착, XRD, 구조 분석, 모아레 |
| `xr/web/` | 웹앱 (빌드 과정 없음). `index.html`·`app.css` + `js/` 모듈, three.js 0.187·Horizon uikit·Pretendard 로컬 포함 |
| `xr/vendor-build/` | `xr/web/vendor/`·`xr/web/fonts/`를 다시 만드는 도구 (결과물이 커밋돼 있어 평소엔 필요 없음) |
| `docs/api.md` · `docs/design.md` | 화면↔서버 API 명세 · 디자인 가이드 (색·글꼴·레이아웃·문구 고치는 곳) |
| `tests/xr/` | Quest 3 에뮬레이션 자동 시험 |
| `xr/run.ps1`, `xr/apk/` | 서버 + ngrok 실행, Quest용 APK 빌드 |
| `참고용 - crystal-xr/` | 이전 단독 시제품 (참고용) |
| `CLAUDE.md` | Claude Code용 코드 구조 설명 (사람이 읽어도 좋음) |

## 처음 설정 (Windows)

Python 3.11 기준입니다.

```powershell
git clone https://github.com/ahooncho-pidstech/POSTECH_AI_XR_Hackerthon26.git
cd POSTECH_AI_XR_Hackerthon26
py -3.11 -m venv .venv
.venv\Scripts\pip install -r requirements-front.txt
copy .env.example .env
```

결함 모델의 '원자 위치 풀기'(CHGNet 구조 완화)를 쓰려면 하나 더 설치합니다 (torch 포함 1~5 GB, 없으면 그 버튼만 숨겨짐).

```powershell
.venv\Scripts\pip install -r requirements-relax.txt
```

`.env`에 키를 채웁니다.

| 변수 | 필수 | 설명 |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✔ | Claude API 키 |
| `MP_API_KEY` | ✔ | https://next-gen.materialsproject.org/api 에서 발급 |
| `CLAUDE_MODEL` | | 기본 `claude-sonnet-5-5` |
| `ANSWER_MAX_TOKENS` | | 응답 1회 길이 상한, 기본 `700` (한국어 ≈ 1자 1토큰). 넘으면 마지막 완성 문장까지 잘리고 "다음 질문" 줄이 빠집니다 |
| `CLAUDE_EFFORT` | | 기본 `low`. 높이면 thinking 토큰도 위 상한에 포함되니 `ANSWER_MAX_TOKENS`도 같이 올리세요 |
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

Meta의 WebXR 에뮬레이터(IWER, Quest 3 프로필)로 VR 시작·스틱 회전·그립·A 버튼 녹음·구조 그리기·VR 패널 광선 누르기·XRD 피크 누르기를 자동으로 확인합니다 (13개 항목, VR 원자 편집 포함). Playwright(Chromium)가 필요합니다. 클라우드 세션에는 이미 있습니다.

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

# 레시피 DB 전체 내려받기/갱신 (ALD → data/, MP 합성 41,300개 → out/recipes/, 2분쯤)
.venv\Scripts\python recipes.py --update
.venv\Scripts\python recipes.py HfO2          # 검색 시험
```

MP 합성 레시피 파일(`out/recipes/`)이 없으면 질문할 때마다 MP에서 실시간으로 조회합니다. PubChem은 키가 필요 없습니다.

서버는 라이브러리 로딩에 20초쯤 걸립니다. `front.py` 실행 결과(MP raw 데이터 `out/mp/*.json`, 대화 로그 `out/log_*.jsonl`)는 git에 올라가지 않습니다.

## HMD(Quest)에서 쓰기

- 트리거: 패널 누르기 (패널 위에서 끌면 답변 스크롤) · 그립: 결정 잡고 돌리기 · 오른쪽 스틱: 회전/확대 (모아레에서는 좌우 = 꼬임각)
- **A 또는 X 버튼을 누른 채 말하기** → 떼면 인식 → 답변·구조 표시
- 왼쪽 패널: 파일 열기, 구조 고르기, 보기 옵션, 정보 표 · 오른쪽: AI와 "이어서 물어보기" · 아래: XRD 피크를 누르면 그 면 표시, Miller 지수 위아래 버튼

## 휴대폰에서 쓰기

- 서버를 ngrok으로 열고 휴대폰 브라우저에서 `https://<도메인>` 접속 (`APP_TOKEN`을 설정했다면 `?token=<값>`을 붙이거나, 처음 질문할 때 뜨는 입력창에 토큰 입력)
- 한 손가락 드래그: 회전 · 두 손가락: 확대/이동
- 아래 시트의 AI 탭에서 질문을 입력하거나 "말로 묻기"를 눌러 음성으로 질문 (처음 한 번 마이크 권한 허용). 짧게 누르면 켜고/끄기, 길게 누르면 떼는 순간 보냄
- XRD 탭에서 피크를 누르면 위 3D에 그 면이 뜹니다

ngrok 설정과 APK 빌드 방법은 [`xr/README.md`](xr/README.md)를 보세요.

## 작업할 때 참고

- 에이전트의 프롬프트·도구는 `front.py`의 `SYSTEM`/`TOOLS`에 있고, XR 서버는 이를 `xr/server.py`의 `XR_SYSTEM`/`XR_TOOLS`로 **덮어씁니다**. XR 동작을 바꾸려면 `server.py` 쪽을 고치세요.
- `crystal.py`가 만드는 구조 데이터 형식은 `xr/web/js/`와 `presets.json`이 그대로 씁니다. 형식을 바꾸면 양쪽을 같이 고치세요 (`docs/api.md`).
- 화면 문구(예시 질문, 첫 안내)는 `xr/web/js/content.js`, 색·간격은 `xr/web/app.css` 맨 위 변수에 있습니다 (`docs/design.md`).
- 웹앱 기본 파일을 바꿨는데 Quest에서 옛 화면이 보이면 `xr/web/sw.js`의 `CACHE` 이름을 올리세요 (서비스워커 캐시).
- 에이전트 규칙: 숫자는 도구 결과에서만, MP 값은 DFT 계산값임을 밝히기, 격자상수는 conventional 셀 기준, 음성으로 읽히므로 짧게(본문 350자 안팎)·마크다운 없이.
- 분자 구조는 PubChem 3D(MMFF94 역장 계산), 결합차수는 케쿨레식입니다. Hückel은 단순 모형(α, β 단위). ALD DB에는 반응물·문헌만 있고 온도·성장률은 없으며, 공정 애니메이션은 개념도입니다. 에이전트도 이렇게 말하도록 되어 있습니다.
- prompt caching을 씁니다. `SYSTEM`/`TOOLS`에 시각·세션 ID 같은 바뀌는 값을 넣으면 캐시가 깨집니다. 실행 중 콘솔의 `캐시읽기` 숫자로 확인할 수 있습니다.
