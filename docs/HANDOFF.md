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

### 서버 엔진 (AI 없이 돌아감, 커밋 `31943ef`) — **아직 UI가 없음**
| 파일 | 하는 일 | 엔드포인트 |
|---|---|---|
| `xr/analysis.py` | 대칭 스캔(symprec 0.001→0.3), 자리별 CN·배위 모양(자체 각도 매칭, 22가지)·이웃·평균 결합·Baur 뒤틀림·BVS 산화수, 결합 길이 표(동종 결합 표시), Larsen 차원 + 층 축/vdW 틈, g(r)와 부분 g(r) | `POST /api/analyze` |
| `xr/atomsel.py` | 규칙 고르기: idx, el, orbit, sphere, slab, plane(hkl, k번째 면), cn 조건, all/any/not. `pick`은 비율/개수, spread(최원점) 또는 random(시드) | `/api/edit`의 `sel` |
| `xr/edit.py` | 상태 없는 편집 재생: supercell(scale 또는 정수 matrix) → sub/vac/move/strain/insert | `POST /api/edit` |
| `xr/configs.py` | 대칭으로 서로 다른 치환 배치 나열(정준 정수 키, 벡터화), CHGNet 순위. 무질서 CIF → 질서 후보 | `POST /api/configs`, `/api/upload` |
| `xr/change.py` | 편집 결과 요약(`extra.delta`) | `/api/edit`, `make_defect` |
| `xr/relax.py` | CHGNet LBFGS, 셀 고정, fmax 0.02, steps 200 | `POST /api/relax`, AI 도구 `relax_structure` |

### 확인된 숫자 (회귀 기준으로 쓰기 좋음)
- Si 분석: Fd-3m, 8a, CN 4 사면체, Si–Si 2.357 Å, 3차원 골격. 흑연: 층 틈 3.35 Å. NaCl, Cu, Mg, CsCl, 루타일도 맞음.
- Si:P → n형, 7.8×10²⁰ cm⁻³. B 치환 → p형.
- TiO₂ 산소 공공 → 전자 2개, 4.0×10²¹ cm⁻³. 완화 뒤 V_O–Ti 1.96 → 2.12–2.20 Å, 최대 이동 0.19 Å, 에너지 0.6–1.0 eV 낮아짐.
- Si:P 완화: P–Si 2.352 → 2.347 Å.
- Si64 + P 2개: 서로 다른 배치 9개 (0.8 s), 최근접 P–P 쌍이 최저보다 +166 meV. P 3개: 49개 (8.5 s).
- CuAu 무질서 CIF → [2,1,1] 초격자에서 질서 후보 2개, CHGNet 차이 3.6 meV/원자.
- 일괄 편집: Si 64개 중 25% → Ge (spread) = Si48Ge16, 밀도 2.313 → 3.23.

## 5. 환경과 테스트

- Python 3.11 `.venv`. 구조 완화는 선택 설치 `requirements-relax.txt` (SevenNet `sevenn==0.13.0` 기본, CHGNet 예비, torch 포함 약 5–6 GB). 없으면 `/api/health`가 `relax: false`, 버튼이 숨겨짐. 모델은 `RELAX_MODEL`, 장치는 `RELAX_DEVICE` (없으면 GPU가 보이면 cuda).
- 완화 속도: 원자 47–64개에 4코어 CPU로 10–15초. 같은 기기에서 headless Chrome 테스트를 같이 돌리면 약 5배 느려짐.
- **MP id 형식 변경**: MP가 새 형식 id(`mp-aaaaaaft` = mp-149)를 내기 시작. 정규식은 전부 `mp-[0-9a-z]+`로 바꿈 (`measure.py`, `server.py`, `agent.js`, `library.js`, `state.js`, `ui-vr.js`, `ui-web.js`). 새 코드도 이 형식을 따를 것.
- 서버 실행 (Mac): `.venv/bin/python xr/server.py` → http://localhost:8000
- Quest 에뮬레이션 테스트: `cd tests/xr && node quest3.js http://localhost:8000` → 마지막 결과 **13/13 통과**. 편집 검사는 서버가 켜져 있어야 함.
- 빠른 엔진 점검 (키 불필요, 서버 없이):
  ```bash
  cd xr && ../.venv/bin/python -c "import analysis; from pymatgen.core import Structure, Lattice; s=Structure(Lattice.cubic(5.431),['Si']*8,[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]]); a=analysis.analyze(s); print(a['sites'], a['units'])"
  ```
- 실제 AI 키로 하는 대화 테스트는 아직 사용자 Mac에서 안 해 봤습니다 (`.env`에 키를 넣고 `front.py --text "루타일 알려줘"`).

### 정확도 개발 (dev/accuracy, 2026-12-05) 과 GPU 서버로 옮기기

검증 프레임워크 v2는 `tests/validation/bench/`, 보고서는 `docs/validation/substitution_engine.md` (2차 결과가 맨 위).
- 도핑 규칙 v3.1 (d¹⁰ 닫힌 껍질) 98.8%, 캐리어 모델 `xr/carriers.py` 11/11, 매핑·AI 경로 농도 버그 수정.
- 구조 완화 모델 비교 (`run_structure.py`): CHGNet 8/11 → SevenNet-0 9/11 (기본값), ORB v3·MF-ompa·MACE 두 종 11/11. 공공 이완 방향은 CHGNet만 틀림 (모델 오차, 전하 상태·출발 대칭 탓 아님).
- 아직 안 한 것: ① 확장된 구조 시험 (출처 확인 17건, `cases/structure.json`)을 모든 모델로 다시 돌리기 ② 에너지 순위 시험 `run_energy.py` (MP GGA 다형체·질서 배치 26조성, `energy_ref.json`에 저장돼 MP 접속 불필요) 전 모델 실행 ③ GPU에서 `run_speed.py`로 속도 재고 기본 모델 결정 (CPU에서는 ORB가 SevenNet-0보다 2.4배 느려 보류. ORB는 Windows에서만 torch.compile을 끔).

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

## 6. 사용자 답을 기다리는 것

1. `phonopy` 설치해도 되는지 (포논, 허수 모드, XR 진동 애니메이션에 필요).
2. "분석" 화면과 "고르기 + 일괄 편집 + 배치 목록" 화면의 **시안부터 시작할지**.

## 7. 다음 단계 (야심 있게, 우선순위 순)

원칙: 엔진은 키 없이, 결과는 숫자로, 화면은 웹과 VR 둘 다, 새 화면은 시안 먼저.

### P0. 지금 엔진을 쓸 수 있게 만들기
1. **분석 화면** (시안 먼저): 원자 색을 CN / BVS 산화수 / Baur 뒤틀림 / 완화 이동량으로 칠하기(`per_site` 배열이 이미 있음), g(r) 차트(부분 g(r) 토글), 자리 표, 결합 길이 표, 층 구조면 vdW 틈 표시. VR에서는 drawer 탭 + 색 막대.
2. **고르기 + 일괄 편집 + 배치 목록** (시안 먼저): 규칙 고르기(`sel`)를 화면에서 조립 → 고른 원자 강조 → 한번에 치환/공공/이동 → `/api/configs`로 서로 다른 배치 목록과 CHGNet 에너지 순위 → 하나 골라 열기. 편집 기록(`extra.edit.ops`)이 이미 재현 가능한 형식.
3. **엔진 회귀 테스트** 추가 (pytest, 4번 숫자 기준). 지금 단위 테스트가 하나도 없음. 고도화 전에 깔아 두면 품질이 떨어지지 않습니다. (pytest 설치도 물어보고)

### P1. 연구용 계산 확장 (CHGNet 기반, 패키지는 물어보고)
4. **셀까지 완화** → 격자 상수 변화와 XRD 피크 이동을 같이 보여 주기 (`relax_cell=True`).
5. **상태방정식 / 부피 탄성률**: 부피 ±6% 몇 점 → Birch–Murnaghan 맞춤. MP 탄성 값과 비교 표시.
6. **포논** (phonopy 승인 시): 감마점 모드, 허수 모드 경고, XR에서 모드별 원자 진동 애니메이션(손으로 모드 고르기). 상 안정성 판단에 직결.
7. **짧은 MD 애니메이션** (CHGNet MD, 수백 fs): 온도별 진동, 확산 경향. VR에서 궤적 재생.
8. **결함 형성 에너지**: 화학 퍼텐셜(원소 기준 구조) 포함. 중성 결함만, CHGNet 한계(전하·자성·이동 장벽에 약함)를 화면에 명시. 가능하면 MACE 교차 확인(설치는 물어보고).

### P2. 실험 데이터 잇기
9. **실험 XRD 올리기** (xy/csv) → 계산 패턴과 겹쳐 보기 → 피크 위치로 격자 상수 최소제곱 맞춤(르 바일 비슷한 수준) → 맞지 않는 피크는 2차 상 후보로 표시.
10. **Si₂Te₃ 실제 CIF로 검증**: MP에 없고 Si 이량체 방향이 무질서한 구조라 `order_disordered` + `configs` + 분석(동종 Si–Si 결합 표시)을 한 번에 시험하기 좋음. 사용자가 예로 든 물질이니 꼭 해 볼 것.

### P3. AI를 같은 엔진에 연결
11. AI 도구 추가: 규칙 고르기 일괄 편집, 배치 나열, 분석 질의("Te 자리 배위 모양은?"). 숫자는 도구 결과에서만 (시스템 프롬프트 규칙 유지).

### 알려진 빈틈
- 휴대폰 시안(예전 요청) 아직 안 함.
- 팀원이 준 자료 https://wikidocs.net/364583 은 Cloudflare 때문에 못 읽음. 사용자에게 붙여 넣기나 PDF를 부탁해 둔 상태.
- Cardboard형 휴대폰 VR 입력(시선 레티클)은 미지원.
- CHGNet은 DFT가 아님. 화면과 AI 답 모두 "CHGNet, 셀 고정" 같은 한계를 함께 적고 있음. 새 계산도 같은 방식으로.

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
