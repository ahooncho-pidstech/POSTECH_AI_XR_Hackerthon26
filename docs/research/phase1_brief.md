# 1단계 조사 요약본 (발표 준비용)

- 작성: 2026-12-05
- 전체 보고서는 `phase1_report.md`, 원자료는 `data/`에 있습니다.
- 이 문서는 12/6 발표 일정에 맞춘 요약입니다. 최종 기획은 팀이 정합니다. 아래는 근거와 후보입니다.
- 표기: (추정) = 출처에서 직접 확인하지 못함, (판단) = 조사자 해석

---

## 1. 수업과 연구에 공통으로 걸리는 문제 4가지

| # | 문제 | 수업 근거 | 연구 근거 |
|---|---|---|---|
| P1 | **3D 구조와 2D 투영 사이를 오가기 어렵다** | AMSE208 소재구조론 W7 "how to transfer 3D to 2D image planes?", AMSE721S 결정학 특강(모형·종이접기 사용), AMSE512·GSST521 원자구조해석(키쿠치·정대축), BATT701 TEM 11–12주(정대축 HRTEM) | 최시영 연구실(STEM 영상을 3D 모델 시뮬레이션과 비교), STM 연구실(염한웅·김태환·오명철) |
| P2 | **실공간과 역공간의 대응** | AMSE208 W11–12(역격자·에발트 구), AMSE313 W2(브릴루앙 영역, 1차원만), SEMI202 4–6주(밴드·BZ), SEMI362 3–6주(에발트 구·RSM), CHEB316 I-4, PHYS655 W3(베리 곡률) | 염한웅(ARPES), 김준성(위상 반금속), 이현우(오비탈 홀) |
| P3 | **실제 연구 구조는 이상적인 결정이 아니다(결함·표면·계면·적층)** | AMSE201 W4·W7(결함·전위), SEMI206 3–5주(0D/1D/2D 결함), AMSE441 W3–6(결함 평형), CHEB769(표면 재구성·흡착), PHYS655 W9–10(모아레) | 황현상·강대환(이온 이동 소자), 권순호·최창혁·윤창원(촉매 표면), IBS 조문호·강종훈·김철주(모아레·결정립계), 박규영·홍지현(무질서 양극) |
| P4 | **원자 구조와 소자 구조가 이어지지 않는다** | CHEB316(구조→밴드→PN·MOSFET), SEMI203 → SEMI321 W11–13(FinFET/GAA), SEMI322 13–14주(3D NAND), SEMI363 1–5주(BEOL) | 백록현(Sentaurus TCAD, Forksheet·CFET), 황현상(3D NAND 채널 결정화) |

배경 사실:
- 구조 SW 실습을 명시한 과목은 BATT624(VESTA·VASP)와 BATT713(CIF·VESTA) 두 개뿐입니다.
- AMSE·SEMI·CHEM 이론 과목 대부분은 교과서 그림과 판서로 수업합니다. CHEB469Y는 "100% via board work"라고 적었습니다.

---

## 2. 기능 후보 8개 (기존 Crystal XR 코드 재사용 전제)

재사용 범위:
- 서버: FastAPI + Claude 에이전트(`front.Agent`, `XRAgent.set_view`) + pymatgen
- 화면: `xr/crystal.py` payload(lattice + 분율좌표 + 원소)와 three.js WebXR 렌더러
- payload가 일반 구조 형식이라, pymatgen이 만든 구조는 그대로 화면에 올릴 수 있습니다.

**공통 수정 1건.** `crystal.payload()`는 항상 `SpacegroupAnalyzer`로 conventional cell을 다시 만듭니다. 결함 슈퍼셀이나 슬랩을 넣으면 재표준화 때문에 모양이 바뀔 수 있습니다. 그래서 "표준화 생략" 옵션이 필요합니다(30분 내외, 판단).

"하루 안 구현" 열은 개발자 1명 기준 대략 판단입니다.
- ○ = 하루 안 가능
- △ = 핵심만 하루, 완성도는 더 필요
- × = 하루로는 어려움

| # | 후보 | 해결하는 문제 | 수업 근거 | 연구 근거 | 구현 방법(재사용) | 하루 안 구현 |
|---|---|---|---|---|---|---|
| C1 | **말로 결함 만들기**: "Li 하나 빼줘", "Si에 P 도핑", 공공·치환·침입형 | P3 | AMSE201 W4, SEMI206 3–5주, SEMI202 9·11주(도핑), BATT713 7주(결함과 Li 확산), PHYS654 단원 6(NV 센터) | 황현상, 강대환, 이동화, 박규영 | 에이전트 도구 `make_defect` 추가. pymatgen `make_supercell` → `remove_sites`/`replace` → payload(표준화 생략). 바뀐 원자 강조 표시는 클라이언트에 조금 추가 | ○ |
| C2 | **표면 슬랩 + 흡착 자리**: "(111) 표면 4층", top/bridge/hollow 표시 | P3 | CHEB201 Ch.25, CHEB769 2–6강, AMSE721P W10–11, CHEM634 W10, SEMI562 2주 | 권순호, 최창혁, 윤창원 | pymatgen `SlabGenerator`, `AdsorbateSiteFinder`. 기존 Miller 면 기능과 자연스럽게 이어짐 | ○ (흡착 자리 마커 포함) |
| C3 | **역격자·브릴루앙 영역 + 고대칭 경로**를 실공간 옆에 나란히 | P2 | AMSE208 W11, AMSE313 W2, SEMI202 4–5주, CHEB316 I-4, PHYS401(교재 기준 추정) | 염한웅(ARPES), 김준성 | 서버에서 `lattice.reciprocal_lattice`와 Wigner-Seitz 면(`get_wigner_seitz_cell`), `HighSymmKpath` 계산 → 선분 목록을 클라이언트로 보냄 | ○ (에발트 구 추가는 +반나절) |
| C4 | **정대축 보기**: "[110] 방향에서 봐줘", 시선과 직교 투영으로 원자 기둥 보기 | P1 | AMSE208 W7, AMSE512 #3, GSST521 3–6주, BATT701 11–12주 | 최시영(STEM), 천동원(TEM) | `set_view`에 `zone_axis` 인자 추가 → 카메라를 [uvw]에 정렬하고 직교 투영으로 전환 | ○ (전자회절 패턴 시뮬레이션까지는 △) |
| C5 | **XRD 패턴 ↔ (hkl) 면 연동**: 피크를 고르면 해당 면과 d-간격·구조인자 표시 | P1·P2 | AMSE208 W12–15, AMSE407 W3–5, BATT713 8–15주, CHEB413, CHEM634 W5–6 | 박규영·홍지현(XRD 추정) | pymatgen `XRDCalculator`. 현재 앱이 이미 d·2θ·구조인자를 계산함. 2D 패턴 패널과 클릭 → `plane` 설정만 추가 | ○ |
| C6 | **연구실 구조 파일 올리기**(CIF/POSCAR) + AI 해석: 대칭, 배위, MP 기준상 비교 | P3 | BATT713 13주(CIF·VESTA 로딩), BATT624 2주(VESTA)·11주(DFT 빅데이터베이스) | 거의 모든 계산·실험 연구실 | `/api/upload` → `Structure.from_str` → payload. 에이전트 도구로 `SpacegroupAnalyzer` 결과와 MP 검색 비교 | ○ |
| C7 | **모아레 트위스트**: 두 층을 손으로 돌려 각도별 무늬 보기 | P3 | PHYS655 W9–10, SEMI421 3–6주, SEMI321 14주 | IBS 조문호·강종훈, 김철주, 오명철, 이길호 | 클라이언트에서 2D 격자 두 장을 겹쳐 회전. 원자 단위 정확 모델(정합 슈퍼셀)은 아님 | ○ (시각화용) / 정확 모델은 △ |
| C8 | **반도체 소자 3D 모델**: 평면 → FinFET → GAA, 단면 자르기, "채널 확대 → Si 격자"로 줌 | P4 | SEMI203 11–15주, SEMI321 W11–13, SEMI322 13–14주, GSST690O 1–2주 | 백록현, 황현상 | three.js 박스·원기둥으로 파라메트릭 형상 + 클리핑 평면. 원자 뷰어와 이음 | △ (형상은 하루, 교육적 정확도 검토와 원자 줌은 추가) |

**pymatgen API 동작 확인 (2026-12-05, 최신 pymatgen, Si·Pt 예제, 전체 실행 0.17초)**

| 후보 | 확인 내용 | 결과와 주의점 |
|---|---|---|
| C1 | `make_supercell([2,2,2])` → `remove_sites` → `replace(…,"P")` | 64 → 63원자(Si62P1). 표준화해도 63원자가 유지되지만 공간군이 P-42m으로 바뀌고 방향이 재정렬될 수 있음. 그래서 표준화 생략 옵션을 권장 |
| C2 | `SlabGenerator(Pt,(1,1,1))` + `AdsorbateSiteFinder` | ontop 1·bridge 1·hollow 2 자리를 찾음. 슬랩이 면 방향 최소 셀(4원자)로 나오므로 화면용으로 면 방향 슈퍼셀(예: 3×3)이 필요 |
| C3 | `get_brillouin_zone()`, `HighSymmKpath` | **primitive 격자**에서 계산해야 FCC의 깎인 팔면체(14면)가 나옴. conventional 입방 격자로 계산하면 정육면체(6면)가 나와 틀린 그림이 됨. 경로 Γ–X–W–K–Γ–L–U–W–L–K, U–X |
| C4 | `TEMCalculator(beam_direction=(1,1,0))` | Si [110] 회절점 461개 계산. 전자회절 패턴 패널은 하루 안에 가능할 수도 있음(판단) |
| C5 | `XRDCalculator().get_pattern` | Si 피크 6개. 첫 피크 (111) 28.47°, (220) 47.34°, (311) 56.17° |

후보마다 AI가 맡는 역할(판단):
- **C1·C2·C6:** 자연어를 구조 생성 도구 호출로 바꾸고, 결과 수치를 도구에서 가져와 설명합니다.
- **C3·C4·C5:** 지금 보이는 장면(어느 면·축·피크)을 근거로 설명합니다.
- **공통 규칙:** 대칭·수치 판정은 반드시 pymatgen/spglib 결과를 씁니다. LLM의 공간군 오독이 문헌에 보고돼 있습니다(`data/tools_comparison.md` [67][68]).

---

## 3. 학과별 핵심 과목 (PLMS 강의계획서 확인)

| 학과 | 과목 | 핵심 근거(주차) | 강의계획서 |
|---|---|---|---|
| 신소재 | AMSE201 신소재과학 (2학년 전필) | W3 결정구조, W4 결함, W7 선결함(Callister Ch.3·4·7) | [id=15076](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15076) |
| 신소재 | AMSE208 소재구조론 (2학년 전필) | W5 3D 격자 대칭, W7 3D→2D, W9 점군·공간군, W11 역공간, W12 에발트 구, W14–15 XRD | [id=15072](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15072) |
| 신소재 | AMSE313 소재물리 | W1 역격자, W2 브릴루앙 영역(1차원 고체), W14–15 밴드 | [id=15080](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15080) |
| 신소재 | AMSE512 원자구조해석 (대학원) | #3 키쿠치·시료 기울이기, #4–5 SAD/CBED, #9–13 HRTEM/STEM | [id=15110](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15110) |
| 화학 | CHEM211 물리화학I (2학년 전필) | W5–6 오비탈 모양, W11–12 점군·진동, Python 시각화 데모 | [id=15601](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15601) |
| 화학 | CHEM331 무기화학 | W2–3 대칭·군론, W6–11 배위 기하·결정장, W13 결정성 고체 | [id=14868](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14868) |
| 화학 | CHEM634 고체화학 (대학원) | W1–3 쌓임·공극, W5–6 XRD·밀러 지수, W6–7 점결함, W10 표면·촉매 | [id=15609](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15609) |
| 화공 | CHEB316 화공전자소재개론 | I-3 격자·밀러 지수, I-4 역격자·BZ, III PN·MOSFET. 목표 "View a material's atomic arrangement and predict the electronic states" | [id=15707](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15707) |
| 화공 | CHEB769 반도체공정특론 (대학원) | 2강 표면 구조, 3–4강 흡착, 6강 테라스·계단, 11강 표면 전자회절 | [id=15697](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15697) |
| 배터리 | BATT713 X-ray diffraction for energy materials (대학원) | 4–6주 점군·공간군, 7주 결함·Li 확산, 13–15주 CIF·VESTA·회절 분석 실습 | [id=13920](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13920) |
| 반도체 | SEMI202 반도체를 위한 물리 (2학년 전필) | 4주 결정 결합·밴드, 6주 상태밀도, 11주 도핑 | [id=15964](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15964) |
| 반도체 | SEMI206 반도체소재개론 (2학년 전필) | 1–2주 격자·밀러 지수, 3–5주 "Atomic structure and defects (0D, 1D, 2D)", 6–8주 표면·계면 | [id=15979](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15979) |
| 반도체 | SEMI321 반도체 소자 II | W11–13 "FinFET (14nm)+GAA (5nm)", W14 2D 소재 | [id=14910](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14910) |
| 반도체 | SEMI322 메모리 소자/공정 | 13–14주 "3D NAND process integration" | [id=14911](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14911) |
| 물리 | PHYS655 위상물질 정보소자 (대학원) | W3 베리 곡률, W8 디랙 원뿔, W9–10 모아레 초격자 | [id=15198](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15198) |

물리 학부 고체물리 PHYS401([id=14595](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14595))은 진도표가 비어 있습니다. 교재(Simon·Kittel) 기준으로 역격자·BZ를 다룬다고 **추정**합니다.

---

## 4. 학과별 대표 연구실

| 학과 | 연구실 | 구조 시각화와의 접점 | 출처 |
|---|---|---|---|
| 신소재 | 최시영 (AEFI) | 수차보정 STEM, 영상 시뮬레이터(Dr. Probe·QSTEM·JEMS)로 3D 모델 ↔ 투영상 비교. 학과 공동연구 허브(Science 2026 조문호 공저) | https://aefi.postech.ac.kr/index.php?hCode=Facilities_03_01_LIST |
| 신소재 | 권순호 (AMD) | 전기촉매 표면, grand canonical DFT. Nature Catalysis 2026 | http://skwon.postech.ac.kr |
| 신소재 | IBS 조문호·강종훈 | 2D vdW 에피, 트위스트·모아레, 미러 쌍정 경계. Science 2026 ×2, Nat. Nanotech. 2024 | https://www.ibs.re.kr/vdwqs/ |
| 화학 | 최창혁 (ecatlab) | 단원자 촉매, Cu 합금 CO2 환원, 전기이중층. JACS 2025 ×2, Nat. Commun. 2026 | https://www.ecatlab.com/ |
| 화학 | 최희철 (NMRL) | 2D MOF 박막, 분자 공결정. Inorg. Chem. 2024 | https://nmrl.postech.ac.kr/news-2024 |
| 화공 | 노용영 (SEMA) | 비정질 p형 산화물, DFT 병행. Nature 629, 798 (2024) | https://www.nature.com/articles/s41586-024-07360-w |
| 화공 | 김철주 | 단층 TMD 결정립계. Nat. Nanotech. 19, 955 (2024, 공저) | http://www.cjkimlab.postech.ac.kr/ |
| 배터리 | 박규영·홍지현 | Li-rich 층상 양극의 산소 손실 → 무질서 구조. EES 2026 | https://www.eurekalert.org/news-releases/1149327 |
| 반도체 | 백록현 (TEAM) | FinFET·GAA·Forksheet·CFET, Sentaurus TCAD. IEDM 2024 | https://sites.google.com/view/team-postech-ac-kr/ |
| 반도체 | 황현상 (SIDP) | ReRAM 산소 결함, OTS 셀렉터, 3D NAND 채널 결정화. IEEE TED 2026 | http://www.sidp.kr |
| 물리 | 염한웅 (IBS CALDES) | 원자선·CDW, STM·spin-ARPES. Adv. Mater. 2023 | https://caldes.ibs.re.kr |
| 물리 | 김준성 (AMEX) | 위상 vdW 자성체·반금속. Nat. Commun. 2024, PRL 2025 | https://amex.postech.ac.kr |

연구실이 실제로 쓰는 코드·파일 형식은 홈페이지에 거의 없습니다. 대부분 (추정)이므로 인터뷰로 확인해야 합니다.

---

## 5. 기존 도구 핵심 비교

| 도구 | 강점 | 빈틈 | XR | AI |
|---|---|---|---|---|
| VESTA | 결정·전자밀도 표준 시각화, 학술 무료 | 설명·학습 흐름 없음, 데스크톱 전용 | × | × |
| CrystalMaker + SingleCrystal | 회절-구조 연동, 스테레오 투영, 역격자 | 유료, 튜터 없음 | × | × |
| ChimeraX | `xr` 명령으로 Quest 3 VR, `mcp` 명령으로 Claude 제어(2025.12) | 생체분자 중심. Claude 연동은 데스크톱 전용, VR 안에서 명령 입력 불가 | ○ | ○(분리) |
| Nanome + MARA | Quest 협업, XR 안에서 음성 AI | 상용·신약 개발 중심, 결정학 수업용 아님 | ○ | ○ |
| Materials Project 웹 + 공식 MCP 서버 | 데이터 근거, mp_api 0.46.0에 MCP 내장 | 웹 화면에 AI 없음, 3D 상호작용 약함 | × | 에이전트용 인프라 |
| 결정학 VR 교육 연구물 (Crystal Vision, Stella 2022) | 단위포·밀러면 VR | 공개 배포 불확실, 내장 구조 고정, AI 없음 | ○ | × |

빈틈:
1. **결정학 전용 XR+AI 도구가 없습니다.** "무기 결정·재료(밀러면·대칭·회절) + 근거 있는 AI 설명 + XR" 조합은 조사 범위에서 찾지 못했습니다(검색 한계 내 판단).
2. **MP 조회는 차별점이 아닙니다.** MP 공식 MCP 서버가 나와서 누구나 쓸 수 있습니다. 차별점 후보는 조회·계산 결과와 3D 장면 상태를 한 대화로 묶는 것입니다.
3. **표면·결함·소자 구조를 XR로 보는 범용 도구가 없습니다(추정).** OVITO의 XR 관련 기능은 glTF 내보내기뿐입니다.

---

## 6. 발표에 바로 쓸 수 있는 근거 문장

모두 출처를 확인한 문장입니다. 괄호 안이 출처입니다.

1. "POSTECH 소재구조론(AMSE208) 7주차 주제는 'how to transfer 3D to 2D image planes?'입니다. 3D 결정을 2D로 옮겨 보는 일이 수업의 독립된 주제일 만큼 어렵다는 뜻입니다." (AMSE208 강의계획서, id=15072)
2. "대학원 결정학 특강(AMSE721S)은 공간 감각을 기르기 위해 결정 모형, 원자 모형, 종이접기를 씁니다. 지금도 수업이 실물 모형으로 3D를 보완하고 있습니다." (id=14349: "students will create the morphology of crystals through origami")
3. "반도체공학과 2학년 전필 반도체소재개론(SEMI206)은 3–5주차 3주를 'Atomic structure and defects (0D, 1D, 2D)'에 씁니다. 그런데 교재 그림 외에 결함을 3D로 볼 도구는 강의계획서에 없습니다." (id=15979)
4. "반도체 소자 II(SEMI321)는 11–13주차에 FinFET과 GAA를, 메모리 소자/공정(SEMI322)은 13–14주차에 3D NAND 공정 집적을 다룹니다. 반도체 수업의 후반부는 원자 결정이 아니라 3D 소자 구조입니다." (id=14910, 14911)
5. "화공전자소재개론(CHEB316)의 첫 학습목표는 'View a material's atomic arrangement and predict the electronic states it gives rise to'입니다. 원자 배열을 '보는 것'이 목표에 들어 있습니다." (id=15707)
6. "소재물리(AMSE313)는 브릴루앙 영역을 1차원 고체로만 다룹니다(2주차). 실제 밴드구조를 읽는 데 필요한 3D 브릴루앙 영역은 그림으로 전달하기 어렵습니다." (id=15080; 뒷문장은 판단)
7. "조사한 강의계획서 74건 중 구조 시각화 SW(VESTA) 실습을 적은 과목은 대학원 2개(BATT624, BATT713)뿐입니다. 화공양자화학(CHEB469Y)은 '100% via board work'로 수업합니다." (id=14922, 13920, 14799)
8. "BATT624는 11주차에 'DFT Big database' 실습을 합니다. 수업에서 이미 Materials Project 계열 데이터베이스와 VESTA를 함께 씁니다." (id=14922; MP라는 이름은 강의계획서에 없어서 '계열'로 표현)
9. "POSTECH 신소재공학과 최시영 교수 연구실은 STEM 원자상을 Dr. Probe, QSTEM, JEMS로 시뮬레이션해 3D 모델과 비교합니다. 연구에서도 '3D 모델 ↔ 2D 투영' 대응이 일상 작업입니다." (aefi.postech.ac.kr 장비 페이지)
10. "XR과 AI를 결합한 분자 도구는 Nanome MARA(상용·신약 개발)와 EPFL HandMol(실험 단계) 정도이고, 결정학 수업을 겨냥한 도구는 찾지 못했습니다." (`data/tools_comparison.md` [32][44][45]; 부재는 검색 한계 내 판단)
11. 주의할 문장: "VR이 데스크톱보다 결정학 학습을 향상시킨다는 엄밀한 무작위 비교 근거는 아직 부족합니다. Crystal Vision 연구(J. Chem. Educ. 2024, 85명)에서 학생의 76%가 '유용한 보조 도구'라고 답했지만, 분자 기하 비교 연구에서는 유의차가 없었습니다." (`data/tools_comparison.md` [47][71]). 효과를 과장하지 않고 파일럿 측정 계획을 함께 제시하는 편이 안전합니다(판단).
