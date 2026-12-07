# 인수인계: Crystal XR (2026-12-05 기준)

다른 도구(Antigravity 등)에서 이 작업을 이어 갈 때 가장 먼저 읽는 문서입니다.
읽는 순서: 이 문서 → `CLAUDE.md` (구조와 명령) → `docs/api.md` (화면↔서버 계약) → 필요하면 `docs/research/xr-education/보고서.md`.

작업 브랜치: `claude/clever-hypatia-v4bipn` (마지막 기능 커밋 `31943ef`). PR은 만들지 않았습니다.

---

## 1. 지금 방향 (가장 중요)

사용자가 분명히 말한 목표입니다. 이것을 벗어난 제안은 받아들여지지 않았습니다.

- **발표용, 교육 기능용 아이디어는 원하지 않습니다.** 수업 시나리오, 퀴즈, 학습 효과 측정 같은 제안은 거절됐습니다.
- **실제 연구에 쓸 수 있는 수준의 기술 고도화**를 원합니다. 사용자 말: "편집 고도화(한번에 많이 수정할 수 있게), cell 하나 단위 분석 고도화 Si2Te3 같은 거… 학부생인 우리의 머릿속에서 나온 거니 훨씬 대단한 것도 가능하고".
- **AI 키 없이도 근본적인 계산이 되어야 합니다.** AI(Claude)는 같은 엔진을 부르는 손잡이일 뿐이고, 분석·편집·완화·배치 나열은 모두 키 없이 돌아갑니다.
- "모양만 바뀌고 얻을 수 있는 것이 없는" 기능은 싫어합니다. 편집하면 숫자로 된 결과(도핑 종류, 운반자 농도, 완화 뒤 거리, 에너지)가 나와야 합니다.

### Quest 앱은 Meta Immersive Web SDK로 옮겼습니다 (2026-12-05)

- 사용자 판단: 기존 VR 화면은 어둡고 쓸 수 없음, AR이 훨씬 좋음, Meta 디자인 가이드와 Meta 부품을 써야 함.
- 그래서 Quest는 `xr/quest/` (IWSDK, 패스스루 AR) 앱을 씁니다. 주소 `/quest/`. 웹과 휴대폰은 그대로 `/`.
- 패널은 Horizon 부품만(Panel, Button, Toggle, Divider). 시안: `docs/mockups/quest_iwsdk_*.png`. Meta 규칙 요약: `docs/research/meta_quest_guidelines.md`.
- APK는 Meta가 지금 안내하는 Bubblewrap(몰입형 PWA)으로 `xr/apk/build_apk.sh`. 옛 `ovr-platform-util create-pwa` 방식은 지웠습니다.
- 패널 코드는 `xr/quest/src/ui-quest.js` (옛 `panels.js`는 없음). 웹 VR 화면(`ui-vr.js`)의 기능(측정, 계산, 원자 편집, 오비탈, 모아레)을 모두 갖춤. 기능별 검증 사진: `node tests/xr/quest_verify.js http://localhost:8000/quest/` → `docs/verify/quest/`.
- 사용자 평가(2026-12-06): 왼쪽 패널과 EELS 그래프가 아직 매우 마음에 들지 않음. 다음 세션에서 다시 디자인할 것.
  - 원인: 구현이 v4 시안(`docs/mockups/quest_left_v4.png`)과 달랐음. EELS는 웹용 `measure.js` 다크 캔버스를 그대로 써서 패널 안에 검은 상자, 제목과 값이 반복됨. 2026-12-06 고침: EELS는 칩(저손실 | 흡수단) → 큰 값 한 줄 → `lineChart` 하나 (상자 없음, 선 2, 분홍 세로선에 '흡수단 535.3 eV' / '플라즈몬 26.5 eV', 0 eV에 '투과 빔'), XRD는 상자 없이 막대 3, 소멸 반사는 바닥선 위 빈 동그라미(누르면 그 면), 축 제목은 아래 오른쪽. 측정 카드의 회색 바탕도 뺌. 시안과 다르게 구현하지 말 것.
  - 2026-12-06 Quest 화면 깨짐 검사(`quest_audit.js`, 전체 453 상태) 문제 74건 → 0건: 아래첨자·윗줄 숫자가 줄 상자 밖으로 나가던 것(`line()`), XRD 이름표 칸 폭·그래프 끝 피크·축 밖 소멸 반사, 면 다이얼 숫자, 계산 뒤로 버튼 음수 여백. `tests/xr/quest_iwsdk.js`는 옛 `window.__items`·`__ai`를 읽어 실패하던 것을 `__vr().groups`·`__vr().aiState()`로 고침. AI 답은 기본으로 가짜 답(REAL_AI=1이면 실제 AI), 9개 모두 통과.
- 2026-12-06 사용자 Mac에서 APK를 만들어 Quest 실기기에 설치함. 겪은 문제와 해결:
  - bubblewrap이 JDK와 Android SDK 압축 풀기에서 말없이 끝남 → brew openjdk@17과 Google commandlinetools zip을 직접 두고 `~/.bubblewrap/config.json`에 경로 지정. Mac에서 jdkPath는 `.../openjdk.jdk`까지(`Contents/Home`은 bubblewrap이 붙임).
  - ngrok 무료 주소는 브라우저 요청에 경고 HTML을 줘서 Quest의 assetlinks 확인이 실패, 앱이 열리자마자 닫힘 → Tailscale Funnel(`tailscale funnel --bg 8000`)로 바꿈.
  - 스크립트는 아이콘과 매니페스트를 이 컴퓨터에서 읽고, 토큰을 빼면 `.env`의 APP_TOKEN을 씀.

## 2. 사용자와 일하는 방식 (계속 유효)

- 사용자에게는 **쉬운 한국어**로 짧게 답합니다.
- 화면 문구는 **Apple 한국어 스타일**: 짧고 담백하게, 설명 문장에 가운뎃점(·) 쓰지 않기, 과장·군더더기(slop) 금지. 문구는 `xr/web/js/content.js`와 `state.js`의 `facts()`에 모여 있습니다.
- **새 UI는 시안(목업)을 먼저** 보여 주고, 사용자가 고른 뒤 구현합니다.
- **패키지 추가는 먼저 물어봅니다.** (지금 `phonopy` 설치 허락을 기다리는 중)
- 거절된 동작을 우회하지 않습니다.
- 사용자 기기는 Mac입니다 (`.venv/bin/python`, 포트 8000).

## 3. 지켜야 할 규칙

- 키(ANTHROPIC_API_KEY, MP_API_KEY)는 서버에만. `xr/web/`, APK, 커밋에 넣지 않습니다. `.env`는 커밋 금지. 저장소는 공개입니다.
- 채팅에 키를 붙여 넣으라고 하지 않습니다.
- `hackerton_devfile.zip`(약 400 MB)은 읽지 않습니다.
- 교수님 이메일·전화번호를 문서에 옮기지 않습니다.
- 사용자에게 보이는 글, 프롬프트, 주석, 문서는 한국어.
- 커밋·산출물에 모델 이름/ID를 넣지 않습니다.
- `XRAgent`의 `SYSTEM`/`TOOLS`는 프로세스 안에서 바이트 단위로 고정 (프롬프트 캐시). `server.py`가 `front.SYSTEM`/`front.TOOLS`를 바꿔 끼운다는 점에 주의.
- 셸 파일(`xr/web/` 안 html/js/css)을 바꾸면 `xr/web/sw.js`의 `CACHE`를 올립니다 (지금 `crystal-xr-v19`).
- 같은 `index.html`이 Quest(컨트롤러 + 3D 패널, `ui-vr.js`)와 휴대폰/PC(터치 + HTML, `ui-web.js`)를 모두 맡습니다. UI 변경은 두 쪽 다.

## 4. 지금까지 만든 것

### 화면 (웹 + VR)
- 수업/연구 모드를 하나로 합침. AI 답 수준만 `쉽게 | 자세히` (`S.level`, `context.level`).
- 속성 탭: 원자 자리(와이코프, 전기음성도 순), 계산값 묶음.
- 원자 직접 편집(치환, 공공, 초격자, 되돌리기) → **바뀐 점**(n형/p형, 내놓는 전자, 운반자 농도, 밀도 전후) → **원자 위치 풀기**(CHGNet, 파란 이동 화살표 ×6).
- 측정(XRD, SAED, EELS, SEM/Wulff), 역격자, 비교, 오비탈/MO, 공정 애니메이션, AI 없는 물질 검색.
- **계산 탭** (웹 오른쪽 AI | 속성 | 계산, 좁은 화면은 시트 탭, VR은 더 보기 → 계산): 셀 분석, 배치 나열, 원자 위치 풀기, 포논 카드 넷 중 하나만 펼친다. 속성 탭은 숫자만 보여 주고 버튼을 두지 않는다. 배치 나열은 `[자리] 중 [n]개를 [원소|빈자리]로` 한 줄, 초격자 배수는 자동. 규칙은 모두 `xr/web/js/calc.js` (웹과 VR 공통): 어떤 입력이 와도 `batch()`가 유효한 값으로 맞추고, 3D 강조와 색칠은 펼친 카드에서만 정해진다 (카드를 닫으면 지움). 못 쓰는 카드는 이유와 함께 잠긴다.

### 서버 엔진 및 웹/폰/VR UI 연결 (AI 키 없이 돌아감)
| 파일 | 하는 일 | 엔드포인트 |
|---|---|---|
| `xr/analysis.py` | 대칭 스캔(symprec 0.001→0.3), 자리별 CN, 배위 모양(자체 각도 매칭), 평균 결합, Baur 뒤틀림, BVS 산화수, 표준 격자 기준 와이코프 기호(`per_site.wyckoff`), 결합 길이 표(동종 결합 표시), Larsen 차원 + 층간 간격, g(r)와 부분 g(r) | `POST /api/analyze` |
| `xr/atomsel.py` | 규칙 고르기: `idx`, `el`, `orbit`, `wyckoff`(`8a`, `16d`, 초격자도 표준 다중도 기준), `sphere`, `slab`, `plane`, `cn`, `all/any/not` | `POST /api/select`, `/api/edit` |
| `xr/edit.py` | 상태 없는 편집 재생: `supercell`(scale 또는 정수 matrix) → `sub`/`vac`/`move`/`strain`/`insert` | `POST /api/edit` |
| `xr/configs.py` | 대칭으로 서로 다른 치환 및 공공(`op: "sub"|"vac"`) 배치 나열, 와이코프 기호 부착, MLIP 에너지 순위 및 300 K 볼츠만 확률, 무질서 CIF 질서화 | `POST /api/configs`, `/api/upload` |
| `xr/change.py` | 편집 결과 요약(`extra.delta`) | `/api/edit`, `make_defect` |
| `xr/relax.py` | 공통 ASE MLIP 완화 (기본 SevenNet-MF-ompa, `RELAX_MODEL`로 교체, 예비 ORB v3 → SevenNet-0 → CHGNet), 고정 셀 + `relax_cell=True` 셀 완화 | `POST /api/relax`, AI 도구 `relax_structure` |
| `xr/phonon.py` | `phonopy` + MLIP 유한 변위(`0.03 Å` plusminus) 감마점 포논 모드, 허수 모드 안정성 경고, 3D 진동 벡터, DOS, 300 K 열역학량(`F`, `S`, `Cv`) | `POST /api/phonon` |

### 확인된 숫자 (회귀 기준으로 쓰기 좋음)
- Si 분석: `Fd-3m`, `8a`, CN 4 사면체, Si–Si 2.352 Å (실험 5.431 Å) / 2.357 Å (MP DFT), 3차원 골격. 흑연: 층 틈 3.35 Å.
- Si:P → n형, 7.8×10²⁰ cm⁻³. B 치환 → p형.
- `Si 2×2×2` (64원자) `wyckoff: 8a` + P 2개: 2,016개 → 고유 배치 9개.
- `TiO2 2×2×2` (48원자) `wyckoff: 4f` + 산소 공공 2개: 496개 → 고유 배치 13개.
- 아래 세 줄은 Orb-v3로 잰 값 (기본 모델을 바꾸기 전).
- 스피넬 `MgAl2O4` (`Fd-3m`) `wyckoff: 16d` + Cr 2개: 120개 → 고유 배치 3개. Orb-v3 순위: 4.948 Å (0.0 meV, 300 K 87.2%), 5.713 Å (+57.7 meV, 4.7%), 2.857 Å (+61.3 meV, 8.1%).
- `Si +3%` 셀 완화 (`Orb-v3 conservative inf_omat`, `relax_cell=True`): 3걸음 1.21초, `a: 5.6238 → 5.4594 Å`.
- `Si 8원자` 포논 (`phonopy` + `Orb-v3 conservative inf_omat`, 2×2×2 셀): `stable=True`, 허수 모드 0개, 광학 모드 14.91 THz (497 cm⁻¹), 4.8~8.7초.
- `TiO2 루타일` 포논 (2×2×2 셀): 최고 광학 모드 24.11 THz, 10.7초.

## 5. 환경과 테스트

- Python 3.11 `.venv`. 기본 `requirements-front.txt` + 선택 `requirements-relax.txt` (SevenNet `sevenn==0.13.0`, 기본 모델 SevenNet-MF-ompa, ORB·CHGNet 예비, 포논용 `phonopy`, torch 포함 약 5–6 GB). 없으면 `/api/health`가 `relax: false`(포논은 `phonon: false`), 버튼이 숨겨짐. 모델은 `RELAX_MODEL`, 장치는 `RELAX_DEVICE` (없으면 GPU가 보이면 cuda).
- 완화 속도: GPU(A100)에서 64–71원자 1–2초 (첫 호출은 모델 불러오기로 약 12초). CPU에서는 MF-ompa·ORB가 수십 초~100초, 같은 기기에서 headless Chrome 테스트를 같이 돌리면 더 느려짐.
- `xr/server.py`는 `MP_API_KEY`가 없어도 경고만 띄우고 정상 시작되며, 분석/선택/편집/배치비교/완화/포논 API가 키 없이 모두 동작함.
- **MP id 형식 변경**: MP가 새 형식 id(`mp-aaaaaaft` = mp-149)를 내기 시작. 정규식은 전부 `mp-[0-9a-z]+`로 바꿈 (`measure.py`, `server.py`, `agent.js`, `library.js`, `state.js`, `ui-vr.js`, `ui-web.js`). 새 코드도 이 형식을 따를 것.
- 셸 캐시 버전: `xr/web/sw.js` `crystal-xr-v24`.
- 계산 탭 검사: `cd tests/xr && node calc_check.js http://localhost:8000` (구조 전부 × 입력 약 6만 8천 가지 규칙 검사, 카드 넷 × 화면 폭 셋에서 넘침과 값 확인, 서버 배치 나열로 초격자 번호 규칙 확인, 서버 꺼짐 흉내). 화면을 바꾸면 이것과 `quest3.js`를 같이 돌린다.
- 서버 실행 (Mac): `.venv/bin/python xr/server.py` → http://localhost:8000
- Quest 에뮬레이션 테스트: `cd tests/xr && node quest3.js http://localhost:8000` → 마지막 결과 **13/13 통과**. 편집 검사는 서버가 켜져 있어야 함.
- 빠른 엔진 점검 (키 불필요, 서버 없이):
  ```
  cd xr && ../.venv/bin/python -c "import analysis; from pymatgen.core import Structure, Lattice; s=Structure(Lattice.cubic(5.431),['Si']*8,[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]]); a=analysis.analyze(s); print(a['sites'], a['units'])"
  ```

### 정확도 개발 (dev/accuracy, 2026-12-05) 과 GPU 서버로 옮기기

검증 프레임워크 v2는 `tests/validation/bench/`, 보고서는 `docs/validation/substitution_engine.md` (2차 결과가 맨 위).
- 도핑 규칙 v3.1 (d¹⁰ 닫힌 껍질) 98.8%, 캐리어 모델 `xr/carriers.py` 11/11, 매핑·AI 경로 농도 버그 수정.
- 구조 완화 모델 비교 (`run_structure.py`, 2차 CPU): CHGNet 8/11, SevenNet-0 9/11, ORB v3·MF-ompa·MACE 두 종 11/11. 공공 이완 방향은 CHGNet만 틀림 (모델 오차, 전하 상태·출발 대칭 탓 아님).
- 3차 (GPU, 완료): 확장 구조 시험·에너지 순위·GPU 속도를 6개 MLIP로 돌려 기본 모델을 **SevenNet-MF-ompa**로 정함 (출처 확인 16/16, ΔE MAE 3.9 meV, 71원자 1.7 s). GPU TF32 수렴 버그 수정, CdTe:Zn 기준값 정정. 상세 `docs/HANDOFF_accuracy.md` 0절.

GPU 서버 (Linux) 준비:
```bash
python3.11 -m venv .venv && .venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cu124   # 서버 CUDA에 맞는 휠
.venv/bin/pip install -r requirements-front.txt -r requirements-relax.txt orb-models==0.5.5
python3.11 -m venv .venv-mace && .venv-mace/bin/pip install torch --index-url https://download.pytorch.org/whl/cu124
.venv-mace/bin/pip install mace-torch==0.3.17 pymatgen python-dotenv pyyaml mp-api   # MACE는 e3nn 0.4 고정이라 따로
# .env (ANTHROPIC_API_KEY, MP_API_KEY)는 git에 없음 → 직접 복사
cd tests/validation/bench
for m in chgnet 7net-0 7net-mf-ompa orb-v3; do ../../../.venv/bin/python run_structure.py --model $m --only local; ../../../.venv/bin/python run_energy.py --model $m; ../../../.venv/bin/python run_speed.py --model $m; done
for m in mace-mp0 mace-mpa0; do ../../../.venv-mace/bin/python run_structure.py --model $m --only local; ../../../.venv-mace/bin/python run_energy.py --model $m; ../../../.venv-mace/bin/python run_speed.py --model $m; done
```
모델 가중치는 첫 실행 때 받는다 (각 약 100 MB, 사용자 캐시 폴더). 결과는 `results/`, 속도 결과는 `threads`·장치를 같이 본다.

## 6. 완료된 의사결정 (2026-12-05)

1. `phonopy` 설치 승인 및 `xr/phonon.py` + `/api/phonon` + 웹/폰/VR 3D 진동 애니메이션 구현 완료.
2. CHGNet 대신 공통 ASE 계산기 인터페이스로 교체, 기본 모델은 GPU 비교 결과에 따라 SevenNet-MF-ompa (`RELAX_MODEL`로 바꿈, 예비 ORB v3 → SevenNet-0 → CHGNet).
3. 기존 UI를 보존하면서 웹, 휴대폰, VR 세 화면 모두에 와이코프 일괄 편집/대칭 배치 비교, 셀 정밀 분석(원자 색칠, 결합 표, g(r)), 셀 완화, 포논 진동 연결 완료.

## 7. 다음 단계 (우선순위 순)

원칙: 엔진은 키 없이, 결과는 숫자로, 기존 UI는 보존하며 웹, 휴대폰, VR 모두 확장.

### 남은 연구 확장 항목
1. **엔진 회귀 테스트** 추가 (pytest, 4번 숫자 기준 — 설치 전 허락 필요).
2. **상태방정식 / 부피 탄성률**: 부피 ±6% 몇 점 → Birch–Murnaghan 맞춤, MP 탄성 값과 비교.
3. **짧은 MD 애니메이션** (기본 MLIP MD, 수백 fs): 온도별 진동과 확산 경향, VR 궤적 재생.
4. **결함 형성 에너지**: 원소 기준 화학 퍼텐셜 포함, 중성 결함 한계 명시.
5. **실험 XRD 올리기** (xy/csv) → 계산 패턴 겹쳐 보기, 격자 상수 최소제곱 맞춤.
6. **`Si2Te3` 실제 CIF로 검증**: 무질서 Si 이량체 질서화 + 동종 Si-Si 결합 분석 + 와이코프 배치 비교.
7. **AI 도구 연결**: 와이코프/규칙 일괄 편집, 대칭 배치 비교, 포논 질의 도구 추가.

### 알려진 빈틈
- 팀원이 준 자료 https://wikidocs.net/364583 은 Cloudflare 때문에 못 읽음. 사용자에게 붙여 넣기나 PDF를 부탁해 둔 상태.
- Cardboard형 휴대폰 VR 입력(시선 레티클)은 미지원.
- MLIP(SevenNet, ORB, CHGNet)은 DFT가 아님. 화면과 AI 답 모두 모델 이름과 조건을 함께 표시.

## 8. 조사 자료

`docs/research/xr-education/` — 결정학 XR 교육 연구 조사(보고서 + 주제별 노트). 핵심만:
- 몰입 자체의 학습 효과는 작음(g ≈ 0.2–0.4). 직접 만들고 바꾸는 과제와 즉각적 피드백이 효과를 냄 → "편집하면 숫자가 나온다" 방향과 맞음.
- 비슷한 도구: CrystalMaker, MolecularWebXR, Mol* XR, Nanome, Crystal Toolkit, CrysTalk. 이들과 비교해 우리 차별점은 키 없는 연구 엔진(배치 나열, 완화, 분석) + XR + 측정 연결.
- CHGNet은 전하 결함, 자성, 이동 장벽에 약하고 결함 형성 에너지는 MACE가 나음.
- AI 숫자를 도구 결과에만 근거하게 하는 설계는 문헌으로도 뒷받침됨.

## 9. 다음 작업자에게

- 먼저 서버를 켜고 Si, TiO₂, 흑연을 열어 현재 화면을 직접 보세요. 그다음 사용자에게 6번 두 질문의 답을 받고 P0부터.
- 큰 기능은 "엔진(파이썬, 키 없음) → API(`docs/api.md` 갱신) → 웹 UI → VR UI → AI 도구" 순서로. 각 단계마다 4번 같은 숫자로 확인.
- 문서(`CLAUDE.md`, `docs/api.md`, 이 문서)를 기능과 같은 커밋에서 갱신하세요.
