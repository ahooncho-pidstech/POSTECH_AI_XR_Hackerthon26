# 제출용 배포: 노트북 없이 늘 열리는 앱

목표: APK(또는 웹 주소)를 열면 언제나 동작한다. 토큰이나 키를 묻지 않는다. 노트북 서버가 꺼져 있어도 된다.

| 맡는 것 | 어디서 | 비용 | 꺼지면 |
|---|---|---|---|
| 화면 (웹, 휴대폰, Quest 앱 `/quest/`) | GitHub Pages | 무료 | 꺼지지 않음 |
| AI 서버 (`/api`: AI 답, 음성 인식, 검색, 원자 편집, 구조 풀기, 포논) | Hugging Face Space (Docker, CPU basic) | HF PRO 월 9달러 + Anthropic API 사용료 | 48시간 안 쓰면 잠듦 |
| 서버 깨우기 | GitHub Actions (하루 두 번 `/api/health`) | 무료 | — |

AI 서버가 잠들었거나 꺼져 있어도 기본 구조 21개는 모든 탭이 그대로 보인다. 측정(TEM·EELS·SEM), 셀 분석, 포논 결과는 `xr/web/offline/`에 미리 계산해 두었다 (`xr/make_offline.py`). XRD는 화면이 직접 계산한다. 서버가 없을 때 할 수 없는 것은 AI 질문, 물질 검색, 원자 편집·풀기, 배치 나열이다. 이때 화면에는 "서버에 연결되지 않았습니다" 또는 "AI 서버가 깨어나는 중입니다. 1~2분 뒤 다시 시도하세요."가 나온다.

키(ANTHROPIC_API_KEY, MP_API_KEY)는 Hugging Face Space의 Secrets에만 둔다. 저장소, 화면 파일, APK에는 넣지 않는다. 공개 서버에는 APP_TOKEN을 쓰지 않는다. 대신 서버가 사용량을 제한한다: IP 하나당 시간당 120번(`RATE_PER_HOUR`), 전체 하루 3000번(`RATE_PER_DAY`).

아래 순서대로 한 번만 하면 된다. 1~2단계와 4단계는 저장소 주인(ahooncho-pidstech)만 할 수 있다.

## 1. 저장소를 공개로 바꾸기 (저장소 주인) — 2026-12-06 끝남

무료 GitHub Pages와 Space 빌드(코드를 GitHub에서 받음)에 필요하다.

1. GitHub 저장소 → Settings → General → 맨 아래 Danger Zone → Change visibility → Public.
2. 공개 전에 확인한 것: 커밋 기록 전체에 키가 없다 (`.env`는 커밋된 적 없음, `.env.example`은 빈 값).

## 2. GitHub Pages 켜기 (저장소 주인)

1. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Settings → Environments → `github-pages` → Deployment branches and tags에 `claude/clever-hypatia-v4bipn`을 추가한다. main에 합쳤다면 이 단계는 필요 없다.
3. Actions 탭 → 왼쪽 Pages → 가장 최근 실행 → 오른쪽 위 Re-run jobs → Re-run all jobs. (Run workflow 버튼은 워크플로 파일이 main에 있어야 보인다. 작업 브랜치만 있으면 Re-run을 쓴다.) 끝나면 주소가 나온다: `https://ahooncho-pidstech.github.io/POSTECH_AI_XR_Hackerthon26/`
   - 이 단계에서는 아직 AI 서버 주소가 없다. 기본 구조만 보이는 화면으로 먼저 올라간다. 3단계 뒤에 다시 실행한다.

## 3. AI 서버: Hugging Face Space 만들기

1. https://huggingface.co 가입 → 오른쪽 위 New → Space.
   - Space name: `crystal-xr`, SDK: **Docker** (Blank), Hardware: CPU basic, Public.
   - 2026-12 기준 Docker Space는 PRO(월 9달러) 계정만 만들 수 있다. 무료 계정은 Static만 된다.
   - 지금 쓰는 Space: `ahooncho/crystal-xr` → `https://ahooncho-crystal-xr.hf.space`
2. GitHub의 `deploy/hf-space/`에서 두 파일을 받아(파일 열기 → Download raw file), Space의 Files → Add file → Upload files로 `deploy/hf-space/Dockerfile`과 `deploy/hf-space/README.md` 두 개를 올린다. README.md는 Space가 만든 것을 덮어쓴다.
3. Space Settings → Variables and secrets → New secret:
   - `ANTHROPIC_API_KEY`
   - `MP_API_KEY`
   - APP_TOKEN은 넣지 않는다 (넣으면 앱이 접속하지 못한다).
4. 빌드가 끝날 때까지 기다린다 (처음 10~20분: torch CPU판, MLIP, Whisper). 상태가 Running이 되면 확인한다:
   ```bash
   curl https://<아이디>-crystal-xr.hf.space/api/health
   ```
   `"ok": true`가 나오면 된다. 첫 AI 질문과 첫 포논은 모델을 받느라 1~2분 걸린다.
5. Anthropic 콘솔(console.anthropic.com) → Settings → Limits에서 월 사용 한도를 정한다. 서버가 공개되어 있으므로 사용량 제한과 별개로 꼭 한다.

## 4. 저장소 설정값 넣기 (저장소 주인)

Settings → Secrets and variables → Actions.

- Variables 탭:
  - `CX_API_URL` = `https://<아이디>-crystal-xr.hf.space` (끝에 `/` 없이)
  - `HF_SPACE` = `<아이디>/crystal-xr`
- Secrets 탭:
  - `HF_TOKEN` = Hugging Face → Settings → Access Tokens에서 만든 **Write** 토큰

그다음 2단계 3번처럼 Pages 실행을 다시 돌린다 (Re-run all jobs). 이제 화면의 `config.js`에 AI 서버 주소가 들어간다.

- 서버 코드(`*.py`, `xr/*.py`)를 바꿔 푸시하면 Space 워크플로가 Space를 새로 빌드한다.
- 화면(`xr/web/**`)을 바꿔 푸시하면 Pages 워크플로가 다시 올린다.
- 서버 깨우기(keepalive.yml)는 GitHub 규칙상 **기본 브랜치(main)에 있을 때만** 돈다. 작업 브랜치를 main에 합쳐야 돈다 (Run workflow 버튼도 main에 있어야 보인다). 합치기 전에는 48시간 안 쓰면 Space가 잠들고, 첫 요청에 1~2분 걸린다.

## 5. Quest 앱 확인 파일 (저장소 주인)

Quest 몰입형 앱은 주소 뿌리 `https://ahooncho-pidstech.github.io/.well-known/assetlinks.json`을 확인한다. 이 확인에 실패하면 앱이 바로 닫힌다. 프로젝트 주소(`/POSTECH_AI_XR_Hackerthon26/`) 아래가 아니라 뿌리에 있어야 하므로 저장소를 하나 더 만든다.

1. 새 공개 저장소 `ahooncho-pidstech.github.io`를 만든다.
2. 6단계의 APK 스크립트가 만든 `xr/apk/assetlinks.json`을 그 저장소의 `.well-known/assetlinks.json`으로 올린다. 빈 `.nojekyll` 파일도 올린다. 점으로 시작하는 폴더를 Pages가 내보내게 하는 파일이다.
3. 그 저장소의 Settings → Pages → Source: Deploy from a branch, `main` / root.
4. 확인한다. JSON이 나와야 한다:
   ```bash
   curl -s -A "Mozilla/5.0" https://ahooncho-pidstech.github.io/.well-known/assetlinks.json
   ```

서명 키(`xr/apk/build/crystal.keystore`)가 바뀌면 assetlinks.json도 다시 올려야 한다. 키 파일은 커밋되지 않으니 따로 보관한다.

## 6. APK 만들기 (Mac)

```bash
xr/apk/build_apk.sh ahooncho-pidstech.github.io/POSTECH_AI_XR_Hackerthon26 "" 2
```

- 첫 인자에 경로가 있으면 토큰을 넣지 않는다. `.env`도 읽지 않는다.
- 스크립트가 `config.js`에 AI 서버 주소가 들어갔는지 확인한다. 끝에 5단계 안내가 나온다.
- 마지막 숫자는 버전이다. 같은 기기에 다시 설치할 때는 올린다.
- 설치:
  ```bash
  adb install -r xr/apk/crystal-xr.apk
  ```

## 7. 확인 순서

1. 휴대폰 브라우저로 `https://ahooncho-pidstech.github.io/POSTECH_AI_XR_Hackerthon26/`을 연다. 토큰 입력창이 뜨지 않아야 한다.
2. 실리콘 → 측정 → TEM, EELS, SEM과 계산 → 셀 분석, 포논이 나오는지 본다 (미리 계산한 결과).
3. "루타일 알려줘"로 AI 답을 확인한다. 서버가 잠들어 있었다면 첫 질문에 "깨어나는 중" 안내가 나오고 1~2분 뒤 동작한다.
4. Quest에서 APK를 실행해 AR이 바로 시작되는지 본다.

## 미리 계산한 결과 다시 만들기

`presets.json`, 측정 코드(`xr/measure.py`), 분석 코드(`xr/analysis.py`), 포논 코드(`xr/phonon.py`)를 바꾸면 다시 만든다.

```bash
.venv/bin/python xr/server.py --port 8000
```

```bash
.venv/bin/python xr/make_offline.py http://localhost:8000
```

포논을 빼려면 `--no-phonon`을 붙인다. 지금 들어 있는 결과는 2026-12-06에 만든 것이다: 168개, 0.9 MB, 포논은 CHGNet.

## 아직 직접 확인하지 못한 것

- HF Space에서 Dockerfile을 실제로 빌드해 보지 않았다. 처음 빌드 기록(Logs)에 오류가 나면 그 내용을 알려 주면 고친다.
- 무료 CPU(2코어, 16 GB)에서 구조 풀기와 포논이 얼마나 걸리는지 재지 않았다. 원자 수십 개면 수십 초~2분으로 예상한다.
- GitHub Pages 주소의 대소문자: 저장소 이름 그대로(`POSTECH_AI_XR_Hackerthon26`) 쓴다.
