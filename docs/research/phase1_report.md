# 1단계 조사 보고서: POSTECH 소재·화학·반도체·물리 분야의 XR 활용 근거

- 작성일: 2026-12-05
- 범위: 신소재공학과(AMSE), 화학과(CHEM), 화학공학과(CHEB), 반도체공학과(SEMI)·반도체대학원(GSST), 물리학과(PHYS), 그리고 배터리공학과(BATT, 구조 관련 대학원 과목이 많아 추가)
- 이 문서의 역할: 기획 근거와 후보를 정리합니다. 최종 기획·디자인·우선순위는 정하지 않습니다.
- 표기 규칙
  - **(추정)**: 출처에서 직접 확인하지 못하고 추론한 내용
  - **(판단)**: 조사자가 덧붙인 해석. 강의계획서나 논문에는 없는 내용
  - 강의계획서 출처 `P#####`는 `https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=#####`를 뜻합니다(표에서는 링크로 걸었습니다).
- 교수 이메일·전화 등 개인 연락처는 싣지 않았습니다. 교수 이름과 연구실 홈페이지까지만 적었습니다.

원자료는 `docs/research/data/`에 있습니다.

| 파일 | 내용 |
|---|---|
| `syllabus_index.md` | 조회한 강의계획서 74건 목록(과목·학기·교수·URL)과 조회 방법 |
| `syllabi_AMSE.md`, `syllabi_CHEM_PHYS.md`, `syllabi_CHEB_BATT.md`, `syllabi_SEMI.md` | 과목별 상세 표(교재·장, 주차, 실습, 선수과목)와 "3D 이해가 어려운 개념" 근거 |
| `labs_AMSE.md`, `labs_CHEM.md`, `labs_CHEB.md`, `labs_PHYS_SEMI.md` | 연구실별 상세 표, 연구실 메모, 출처 |
| `tools_comparison.md` | 기존 도구 비교표 3종, 빈틈 분석, 교육 효과 문헌, 출처 79개 |

---

## 요약

1. **수요가 가장 넓은 주제는 결정구조·대칭, 결함, 회절·역공간입니다.** 강의계획서 74건 중 결정구조·단위포를 주차로 다루는 과목은 AMSE 7, CHEB·BATT 7, SEMI 5개 이상입니다. 결함은 AMSE에서만 7과목입니다. 학부 2학년 전공필수(AMSE201·208, SEMI202·203·206, CHEM211·331)에서 시작해 대학원(AMSE512, GSST521, BATT701·713, CHEM634)까지 같은 개념이 반복됩니다.
2. **강의계획서 스스로 3D 공간 감각 부족을 다루고 있습니다.**
   - AMSE208 소재구조론 W7의 주제 제목이 "how to transfer 3D to 2D image planes?"입니다.
   - AMSE721S 결정학 특강은 결정 모형·원자 모형·종이접기로 공간 감각을 보완한다고 적었습니다.
   - CHEM211 물리화학I은 Python 시각화 데모를 매주 합니다.
   - 반면 VESTA 같은 구조 SW 실습을 명시한 과목은 BATT624·BATT713 두 개뿐입니다. 이론 과목 대부분에는 SW 실습이 없습니다.
3. **"3D↔2D 투영"과 "실공간↔역공간"이 수업과 연구에 공통으로 걸리는 문제입니다.**
   - 수업: 스테레오 투영(AMSE208·721S), 역격자·브릴루앙 영역(AMSE313, PHYS401, SEMI202, CHEB316), 에발트 구(AMSE208, BATT701, SEMI362), 정대축·키쿠치(AMSE512, GSST521, BATT701)
   - 연구: STEM 원자상 해석(최시영 연구실, 학과 공동연구 허브), RSM·ARPES·STM 데이터(한 현, 염한웅, 김태환 연구실)
4. **연구실이 다루는 구조는 대부분 Materials Project(MP)에 없는 "이상적이지 않은" 구조입니다.**
   - 촉매 표면 슬랩(권순호, 최창혁, 윤창원), 2D 이종구조·모아레·결정립계(IBS 조문호·강종훈, 김철주, 오명철, 이길호), 점결함·이온 이동 소자(황현상, 강대환), 비정질·상변화(노용영, 지승훈), 무질서화하는 전지 양극(박규영, 홍지현)이 그 예입니다.
   - 따라서 연구 활용의 최소 조건은 사용자 파일(CIF/POSCAR/XYZ, 화학·생명 쪽은 PDB/cube) 로딩과 슬랩·결함·슈퍼셀 생성입니다. 다만 연구실이 실제로 쓰는 코드·형식은 홈페이지에 거의 적혀 있지 않아 대부분 **(추정)**이며, 인터뷰로 확인해야 합니다.
5. **반도체 쪽은 3학년부터 원자 결정보다 소자·공정의 3D 구조 비중이 커집니다.** 해당 주제는 FinFET/GAA(SEMI321 W11–13, GSST690O), 3D NAND(SEMI322 W13–14), BEOL·패키징 적층(SEMI363 W1–12), 박막 증착·식각 단면(SEMI561·562)입니다. 원자 단위 뷰어만으로는 이 수요를 덮지 못합니다.
6. **XR과 AI를 함께 쓰는 도구는 드물고, 있는 것도 생체분자 중심입니다.**
   - Nanome MARA는 상용·신약 개발용입니다. EPFL HandMol/MolecularWebXR + GPT는 실험 단계입니다.
   - ChimeraX는 VR과 Claude(MCP)를 각각 지원하지만 둘을 결합하지 않았고, VR 안에서 명령을 입력할 수단도 없습니다.
   - "MP 근거 + 한국어 설명 + 결정학 전용 보기(밀러면·대칭요소·d-간격) + WebXR" 조합은 조사 범위에서 찾지 못했습니다(검색 한계 내 판단).
   - 다만 MP가 공식 MCP 서버를 내놓아(mp_api 0.46.0) **MP 조회 자체는 더 이상 차별점이 아닙니다.** 남는 차별점 후보는 조회 결과·계산값과 3D 장면 상태를 한 대화로 묶는 것입니다.
7. **VR이 모니터보다 학습에 낫다는 엄밀한 근거는 약합니다.**
   - 결정학 VR 연구는 대부분 소규모 사용성 평가와 자기보고입니다(Crystal Vision 85명, Stella 30명).
   - 분자 기하 VR 비교 연구 하나는 유의차가 없었습니다.
   - 연구 쪽에서는 3D 경로·구조 전이 과제를 VR에서 더 빨리 수행했다는 근거가 있습니다(Sci. Adv. 2018, iMD-VR).
   - 기획에서 "VR이 학습을 향상시킨다"를 전제로 삼기보다, 소규모 전후 비교 파일럿을 계획에 넣는 편이 안전합니다(판단).
8. **D절에 기능 후보 28개(F1–F28)를 정리했습니다.** 후보마다 근거 과목·주차·연구실·도구 빈틈을 연결하고 대략적인 난이도를 달았습니다. 우선순위는 팀이 정합니다.

---

## A. 학과별 과목 지도

### A-0. 조사 방법

- PLMS 공개 "개설과목조회"(`https://plms.postech.ac.kr/local/ubion/course/lists.php`)를 학과 8개(물리·화학·신소재·화학공학·반도체공학과·반도체대학원·포스텍-삼성 반도체 프로그램·배터리공학과) × 학기 4개(2025-1·2025-2·2026-1·2026-2)로 조회해 강좌 id를 얻었습니다. 요청은 72건이었습니다.
- 대상 74과목마다 가장 최근 개설 분반의 강의계획서를 1건씩 받았습니다. 요청은 74건이었습니다.
- 요청 간격은 1.3초 이상이었고, 총 요청은 약 150건입니다.
- 강의계획서 페이지의 "강의계획서 복사" 검색 폼은 비로그인 상태에서 결과가 비어 있어 쓰지 않았습니다.
- 학년은 과목 번호로 **추정**했습니다(2xx = 2학년, 5xx 이상 = 대학원).
- 과목 목록에 없던 과목 가운데 구조와 관련이 큰 과목을 추가했습니다: BATT531·534·624·701·713, GSST521·690I·690O, AMSE721P·721S, CHEM618C, CHEB801J·769·770, PHYS654·655.
- 아래 표는 요약입니다. 교재·장, 실습 형태, 선수과목 전체는 `data/syllabi_*.md`에 있습니다.

### A-1. 신소재공학과 (AMSE)

| 과목 | 학년(추정) | 구조 관련 주차·장 | 3D 이해가 어려운 개념 | 출처 |
|---|---|---|---|---|
| AMSE201 신소재과학 (2026-1, 정운룡) | 2 (전필) | W3 결정구조(Callister Ch.3), W4 결함(Ch.4), W5 확산(Ch.5), W7 선결함(Ch.7), W12 고분자(Ch.14) | 적층 순서(ABAB/ABCABC), 전위·버거스 벡터(판단), 밀러 지수(Ch.3에 포함, 주차 제목엔 없음) | [P15076](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15076) |
| AMSE207 소재화학 (2026-2) | 2 | 주차 없음. 주제 #2 분자 대칭·키랄성·진동, #5 배위화합물 기하 | 거울상 이성질체, 배위 다면체(판단) | [P16175](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16175) |
| AMSE208 소재구조론 (2026-1, 강종훈) | 2 (전필, 현 프로토타입 대상) | W3–6 격자·단위포·대칭·침입형 자리, **W7 3D→2D 투영·2D 점군**, W9 3D 점군·공간군, W11 실공간→역공간, W12 브래그·에발트 구, W13 구조인자, W14–15 XRD 측정·분석 | 스테레오 투영, 점군·공간군, 역격자, 에발트 구 | [P15072](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15072) |
| AMSE213 소재의 기계적 성질 (2026-2, 권순호) | 2 | 주제 목록. #2–3 응력·변형 텐서, #5–6 전위·강화기구 | 슬립계, 응력 텐서 방향(판단) | [P16144](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16144) |
| AMSE301 신소재공학실험 (2026-2, 강병우) | 3 | 철강 미세조직 OM/SEM/**EBSD**, 파면, 리소그래피 | EBSD 방위 지도 해석(판단) | [P16132](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16132) |
| AMSE313 소재물리 (2026-1, 조문호) | 3 | W1 역격자, **W2 브릴루앙 영역(1차원만)**, W3–7 포논, W9–13 근자유전자, W14–15 밴드 | 3D 브릴루앙 영역·고대칭점(판단) | [P15080](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15080) |
| AMSE315 상평형 및 상변화 (2026-1) | 3 | W3–5 확산 기구, W6–8 표면·입계·정합 계면, W9–14 핵생성·스피노달, W15 마르텐사이트 | 계면 정합성, 무확산 전단 변태(판단) | [P15095](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15095) |
| AMSE341 세라믹소재개론 (2026-1) | 3 | #3 세라믹 결정구조, #6 결함, #7 이온 전도, #9 유리, #10 소결·입계, #12–13 유전·강유전 | 암염·형석·페로브스카이트·스피넬과 배위다면체(판단) | [P15077](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15077) |
| AMSE388 전자소재 개론 (2026-2) | 3 | W1–2 반도체 결정·성장·에피, W5–7 결합·밴드, W12–15 PN·금속-반도체 접합 | 도핑 분포와 밴드 다이어그램을 실제 공간에 대응(판단) | [P16145](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16145) |
| AMSE407 소재분석기기 (2026-2) | 4 | W3–5 XRD(분말·단결정·박막), **W6 RSM·XRR**, W10 표면분광, W13–14 TEM/STEM, W15 STM/AFM | RSM = 3D 역격자의 단면(판단) | [P16146](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16146) |
| AMSE412 나노과학과 기술 (2026-1) | 4 | 영역 이름 수준(나노물리·광학·전자·소자). 광학 시뮬레이션 실습 | 세부 확인 불가 | [P15115](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15115) |
| AMSE441 전자 세라믹스 (2026-2) | 4 | W2 구조 복습, W3–6 결함 평형·브라우어 도표, W11 분극, W13 강유전 | 크뢰거-빙크 결함 자리, 강유전 변위·도메인(판단) | [P16129](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16129) |
| AMSE481 전자소자 (2026-1, 황현상) | 4 | 6.4 MOS 계면·게이트 절연막, 6.5–6.6 MOSFET·차세대 구조, 메모리, PVD/CVD/ALD, 이온주입, 배선 | FinFET/GAA 단면(판단, 세부 미기재) | [P15063](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15063) |
| AMSE502 상변태론 (2025) | 대학원 | W3 계면, W5 다성분 확산, W7–8 핵생성, W14 스피노달, W15 비정상 입성장 | 3D 결정립 조직 진화(판단) | [P12889](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12889) |
| AMSE509 원자단위전산모사 (2026-1) | 대학원 | 단원 목록. MD 구조분석, MC, EAM/MEAM, **코드 실습** | MD 궤적의 결함·계면 확인(판단) | [P15087](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15087) |
| AMSE511 전자구조계산학 개론 (2026-1) | 대학원 | W6–12 분자→고체 양자 모델링, W13–14 양자 MD, W15 전이상태. **매주 계산 과제(리눅스)** | 주기 경계·k점·전하밀도(판단, 용어 미기재) | [P15129](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15129) |
| AMSE512 원자구조해석 (2026-1, 최시영) | 대학원 | **#3 키쿠치·시료 기울이기**, #4–5 SAD/CBED·회절 시뮬, #7 BF/DF 결함상, #9–13 HRTEM/STEM + 제일원리 연계. TEM 실기 | 정대축 맞추기, 동역학 회절 | [P15110](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15110) |
| AMSE721P 특론: 박막구조론 및 표면과학 (2026-2) | 대학원 | W2 결정화, W10–11 흡착·성장 모드, W12 에피 격자 정합, W13 이종구조 | 섬·층 성장, 흡착 자리(판단) | [P16211](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16211) |
| AMSE721S 특론: 결정학 특강 (2025, 집중강의) | 대학원 | Day2 스테레오그램, Day3 대칭요소·7결정계, Day4 울프넷, Day5 점군·공간군, Day6 물성 텐서·텐서 곡면. **모형·종이접기 사용 명시** | 텐서 곡면, 스테레오 투영 | [P14349](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14349) |

AMSE 관찰:
- 결정구조와 결함이 각 7과목, 회절·역격자가 5과목, 표면·계면이 5과목, 대칭·공간군이 4과목에서 반복됩니다.
- 밀러 지수와 VESTA는 어느 계획서의 주차 제목에도 없습니다. 교재 장(Callister Ch.3)이나 회절 단원 안에서 다룰 것으로 **추정**합니다.
- 주제상 이어지는 흐름은 AMSE201 → AMSE208 → AMSE407 → AMSE512/721S(구조·회절)와 AMSE208 → AMSE313 → AMSE388 → AMSE481(전자)입니다. 선수과목으로 명시된 연결은 아닙니다(판단).

### A-2. 화학과 (CHEM)

| 과목 | 학년(추정) | 구조 관련 주차·장 | 3D 이해가 어려운 개념 | 출처 |
|---|---|---|---|---|
| CHEM101 일반화학I (2026-1) | 1 | 4–5주 원자구조(Oxtoby Ch.5), 6–7주 분자구조(Ch.6), 15주 단백질 응용 | 오비탈 등가면·마디면, VSEPR·혼성(장 내용 기준 추정) | [P15615](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15615) |
| CHEM211 물리화학I (2026-1) | 2 (전필) | W3 3D 상자 축퇴, **W5–6 구면조화함수·오비탈 모양**, W10–11 LCAO-MO, **W11–12 점군·지표표·진동 모드**, W13–14 분광. **Python 시각화 데모** | 대칭조작과 진동 모드를 함께 보기(판단) | [P15601](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15601) |
| CHEM231 나노화학개론 (2026-1) | 2 | WK1 구조·길이 척도, WK8–10 풀러렌·CNT, WK11–15 나노자성 | CNT 키랄 벡터(n,m), 나노입자 패싯(판단) | [P15626](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15626) |
| CHEM311 물리화학II (2025-2) | 3 (전필) | W1 양자 복습, W2 분광·NMR. 나머지는 열·통계·반응속도 | 구조 수요 낮음. 퍼텐셜 에너지면(W14, 판단) | [P14869](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14869) |
| CHEM331 무기화학 (2025-2) | 3 | **W2–3 대칭·군론(Ch.4)**, W4–5 MO·SALC, **W6–11 배위 기하·결정장·이성질체(Ch.9–12)**, W13 결정성 고체(Ch.7) | C_n축·σ면 찾기, d-오비탈 로브 방향, 광학 이성질체 | [P14868](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14868) |
| CHEM342 기기분석 (2025) | 3 | 전자회로·광학기기 중심 | 원자 구조 수요 거의 없음 | [P13701](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13701) |
| CHEM510 양자화학 (2025-2) | 대학원 | W5–7 각운동량·수소 오비탈, W10 군론, W11–13 MO, **W15 양자화학 SW 실습** | 계산 결과(cube) 등가면 해석(판단) | [P14878](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14878) |
| CHEM531 고등무기화학I (2025-2) | 대학원 | 점군·SALC → σ/π 결합 → Tanabe-Sugano·Jahn-Teller → 고체 결합·밴드(Hoffmann) | 대칭 낮춤과 d-오비탈 분열, 분자 오비탈 → 밴드(판단) | [P14979](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14979) |
| CHEM532 고등무기화학II (2025) | 대학원 | W2–5 반응 기하(산화적 첨가 등), **DFT 실습 6단계(최적화·진동수·전이상태·MO 그림), 계산 클러스터** | 반응 경로(IRC) 따라 배위 변화(판단) | [P13693](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13693) |
| CHEM618C ST: X-ray and Electron Spectroscopy (2026-2) | 대학원 | 진도표 없음. 강의목표에 편광 의존성·흡착 분자 배향 | NEXAFS 편광-오비탈 방향(판단) | [P16417](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16417) |
| CHEM619 나노화학 (2025-2) | 대학원 | WK4–8 탄소 나노구조, WK9–15 나노자성(CHEM231과 같은 교수·주제) | CHEM231과 같음 | [P14988](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14988) |
| CHEM621 유기금속화학 (2026-1) | 대학원 | 주차 미기재. 비대칭 수소화·π-알릴·C–H 활성화 발표 | 키랄 리간드 포켓(판단) | [P15607](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15607) |
| CHEM634 고체화학 (2026-1) | 대학원 | **W1–3 대칭·쌓임·공극, W4–5 구조형, W5–6 XRD·밀러 지수, W6–7 점결함, W9–10 규산염·제올라이트, W10 표면·촉매, W12 밴드, W13 YBCO**. 합성·박리 실험 | 결정구조·결함·다공체·표면을 한 과목에서 다룸 | [P15609](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15609) |

CHEM 관찰:
- 가장 자주 반복되는 3D 난제는 점군·대칭조작입니다(7과목, PHYS 포함). 그다음이 원자·분자 오비탈 모양과 배위 기하·결정장입니다.
- 결정 위주인 현재 앱보다 **분자 대칭과 오비탈 등가면**에 대한 수요가 큽니다.
- 주기계 DFT(VASP 등)를 명시한 과목은 없습니다. CHEM532의 DFT 실습은 참고서로 보아 Gaussian 계열로 **추정**합니다.
- CHEM211, CHEM222, CHEM311, CHEM314의 과목명은 PLMS에서 확인했습니다. CHEM211 = 물리화학I, CHEM222 = 유기화학II, CHEM311 = 물리화학II, CHEM314 = 물리화학 및 기기분석실험입니다.

### A-3. 화학공학과 (CHEB) · 배터리공학과 (BATT)

| 과목 | 학년(추정) | 구조 관련 주차·장 | 3D 이해가 어려운 개념 | 출처 |
|---|---|---|---|---|
| CHEB201 화공물리화학I (2025-2) | 2 | 16주 고체 표면 과정(Ch.25)뿐 | 흡착 자리 on-top/bridge/hollow(판단) | [P14731](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14731) |
| CHEB202 화공물리화학II (2025-2) | 2 | 9–13주 원자 구조(Ch.10), 14–16주 분자 구조(Ch.11) | 오비탈 등가면, 혼성 | [P14732](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14732) |
| CHEB313 콜로이드 및 계면현상 개론 (2026-1) | 3 | 8강 젖음·곡면, 12–13강 반데르발스(구–평판), **14–17강 전기이중층·DLVO** | 이중층 겹침, 입자 간 거리 | [P15705](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15705) |
| CHEB314 분자 및 표면공학 개론 (2026-1) | 3 | 2.3–2.5절 분자간 힘·수소결합, 3.5절 구조력, 4장 자기조립 | 미셀·이중층 packing(판단) | [P15706](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15706) |
| CHEB316 화공전자소재개론 (2026-1) | 3 | **I-3 격자·단위포·밀러 지수, I-4 역격자·BZ·밴드, III-1~3 PN·이종접합·MOSFET 게이트 스택**. 목표: "원자 배열을 보고 전자 상태 예측" | 구조→밴드 연결, 소자 단면 | [P15707](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15707) |
| CHEB412 이차전지 화학공정 (2026-1) | 4 | 6–7주 리튬이온 화학·양극, 8주 음극, 9–10주 전극 미세구조, 12–13주 셀 제조. 셀 제작 실습 | 층상/스피넬/올리빈과 Li 경로(구조명 미기재, 판단) | [P15703](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15703) |
| CHEB413 에너지환경 소재 분석 개론 (2026-1) | 4 | 주차 없음. XRD, BET 기공, XPS/AES, TEM/SEM | 기공 구조·흡착(판단) | [P15704](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15704) |
| CHEB469Y 특강: 화공양자화학 (2025-2) | 4 | 11주 수소 오비탈, 14–15주 H2+·H2 결합. **판서만 사용** | 오비탈 3D 모양 | [P14799](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14799) |
| CHEB564 고급 나노 공정 및 생산 (2026-1) | 대학원 | 2–12주 리소그래피·식각 단면, 10–11주 나노임프린트, COMSOL 실습 | 패턴 수준 3D 형상 | [P15711](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15711) |
| CHEB769 반도체공정특론 (2026-1) | 대학원 | **2강 표면 구조·재구성, 3–4강 흡착, 6강 테라스·계단·꺾임, 11강 표면 전자회절**, 12강 SPM, 15강 ALD/MOCVD | 표면 재구성, 역격자 막대 | [P15697](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15697) |
| CHEB770 반도체 소재 및 소자 특론 (2026-1) | 대학원 | (1) 다이아몬드·섬아연석, (6)–(9) 소자 단면, **(10) 페로브스카이트 팔면체 기울기**, (11)–(12) 유기 반도체 π-stacking | 팔면체 기울기, 분자 packing | [P15708](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15708) |
| CHEB801J 특강: 층상 소재의 결정학과 결정 화학 (2025-2) | 대학원 | 주차 없음. 층상 구조 이방성·적층·삽입 | 폴리타입, 층간 삽입(판단) | [P14794](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14794) |
| BATT531 고체화학 (2025) | 대학원 | 1–3주 대칭·최밀충진·틈새 자리, 2–5주 구조형, 6–7주 결함, 9–10주 제올라이트, 10주 표면·촉매, 13–14주 MOF | CHEM634와 같은 범위 | [P13915](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13915) |
| BATT534 Computational Materials Science (2026-1) | 대학원 | 3–5주 공공 확산 경로, 6–11주 스피노달, **13–14주 Wulff construction**. MATLAB | Wulff 다면체(판단) | [P15665](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15665) |
| BATT624 Density Functional Theory for Battery (2025-2) | 대학원 | **2주 VESTA**, 6–8주 형성에너지·convex hull·전압, 9–10주 DOS·COOP, **11주 DFT 빅데이터(MP 등)**, 13–14주 Python ML. VASP | 슈퍼셀·Li 자리, 오비탈 겹침 | [P14922](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14922) |
| BATT701 Transmission Electron Microscopy (2025-2) | 대학원 | 2·5주 역격자·에발트 구, **5주 키쿠치**, 6주 two-beam·g·b, 10주 결함 대비, **11–12주 정대축 HRTEM**, 13–14주 STEM. TEM 실습 | 정대축 투영, 버거스 벡터 | [P14812](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14812) |
| BATT713 X-ray diffraction for energy materials (2025) | 대학원 | 3주 충진, **4–6주 점군·공간군**, 7주 결함과 Li 확산, 8·10–12주 회절, **13–15주 CIF·VESTA·리트벨트** | 현재 앱 기능(대칭·밀러면·d·2θ·구조인자)과 가장 직접 겹침 | [P13920](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13920) |

CHEB·BATT 관찰:
- 학부는 표면·계면(전기이중층, 자기조립, 흡착)과 오비탈 비중이 큽니다.
- 대학원 BATT 과목은 결정·결함·회절·DFT를 다루며, 이미 VESTA와 MP 계열 데이터베이스를 씁니다(BATT624, BATT713). 그래서 "VESTA 보완" 위치가 가장 분명한 과목입니다(판단).
- MD를 명시한 과목은 없습니다.

### A-4. 반도체공학과 (SEMI) · 반도체대학원 (GSST)

| 과목 | 학년(추정) | 구조 관련 주차·장 | 3D 이해가 어려운 개념 | 출처 |
|---|---|---|---|---|
| SEMI202 반도체를 위한 물리 (2026-2) | 2 (전필) | 4주 결정 결합·밴드, 4–5주 Bloch·유효질량, 6주 상태밀도, 9·11주 도핑 | E–k·BZ, 등에너지면 타원체, 치환 도펀트(판단) | [P15964](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15964) |
| SEMI203 반도체 소자 I (2025-2) | 2 (전필) | 2–3주 결정·밴드, 5–6주 PN 공핍층, 9주 금속-반도체, 11–12주 MOS, 13–15주 MOSFET | 공핍층·반전층 단면 | [P14905](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14905) |
| SEMI206 반도체소재개론 (2026-2) | 2 (전필) | **1–2주 격자·밀러 지수·결정 성장, 3–5주 0D/1D/2D 결함, 6–8주 표면·계면·확산·상변화**, 14–15주 XRD·현미경 (Callister) | 전위·버거스 벡터, 결정립계, 결정↔비정질 | [P15979](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15979) |
| SEMI208 반도체집적공정개론 II (2026-2) | 2 | 2·5주 CMOS 공정 단면, 3주 TEG 레이아웃, **4·6·14주 Sentaurus TCAD**, 13주 DRAM/NAND/CIS. **클린룸 실습 100%** | 2D 마스크 ↔ 3D 소자 대응(판단) | [P15977](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15977) |
| SEMI321 반도체 소자 II (2025-2) | 3 | 2–6주 2D 정전기·halo/LDD, 9주 SOI, 10주 strain·방위, 10–11주 HKMG, **11–13주 FinFET/GAA**, 14주 2D 소재·CNT | FinFET/GAA 3D 구조, 채널 방위 | [P14910](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14910) |
| SEMI322 메모리 소자/공정 (2025-2) | 3 | 3–7주 DRAM 셀, 9–10주 SRAM, 11–12주 NAND, **13–14주 3D NAND**, 15주 PRAM·MRAM | 수직 채널·워드라인 적층·계단 | [P14911](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14911) |
| SEMI362 반도체소재분석 (2026-2) | 3 | **3–4주 역격자·브래그·에발트 구, 5–6주 박막 XRD·XRR·RSM**, 11주 ARPES, 13–14주 TEM/STEM 정대축, 15주 STM/AFM | 역공간 맵, 정대축 | [P15975](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15975) |
| SEMI363 BEOL/패키징 (2025-2) | 3 | **1–5주 BEOL 소재·구조(Cu 다마신·비아·low-k)**, 6–7주 플립칩, 9–10주 팬아웃·TSV, 11–12주 하이브리드 본딩 | 다층 배선·패키지 단면 | [P14917](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14917) |
| SEMI421 나노 전자 소자 (2025) | 4 | 3–6주 2D 소재·vdW 적층, 7·9주 신개념 로직(내용 미기재) | 2D 이종구조 | [P12638](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12638) |
| SEMI422 양자 소자 및 컴퓨팅 (2025-2) | 4 | 원자물리·양자광학 중심 | 구조 수요 낮음 | [P14918](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14918) |
| SEMI524 반도체박막물성학 (2025) | 대학원 | 1–2주 성장 모드, 3–6주 표면 재구성·확산, 7–11주 응력·격자 불일치, 14–15주 EM 보이드 | 미스핏 전위(판단) | [P12632](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12632) |
| SEMI561 반도체 공정 심화 (2025) | 대학원 | 1–10주 DRAM·NAND·로직·전력 공정 집적, 12주 고종횡비 식각, 13–15주 배선·CMP | 공정 집적 단면 | [P13783](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13783) |
| SEMI562 박막공정 (2025) | 대학원 | **2주 표면에너지·결정구조**, 3주 ILD/IMD, 11–13주 ALD 균일 피복, 15주 플라즈마 단면, 14주 반응 시뮬레이션 | 고종횡비 피복 | [P12633](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12633) |
| SEMI621 위상물질 정보소자 (2025) | 대학원 | 1–3주 그래핀·디랙 원뿔, 1–7주 BZ 베리 곡률, 9–10주 위상절연체 표면·Weyl | k-공간 3D 곡면 | [P13013](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13013) |
| GSST521 원자구조해석 (2026-1) | 대학원 | 공간군 결정, **3–6주 역격자·키쿠치·zone axis**, 9–14주 HRTEM/STEM 시뮬레이션, TEM 자격 (AMSE512와 같은 강의로 추정) | 정대축 맞추기 | [P15192](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15192) |
| GSST690I 특론: 반도체 소자 수치 해석 입문 (2026-1) | 대학원 | 2주 공간전하, 8–10주 2D/3D 메시, 13주 PN·MOSFET, **14주 FinFET/GAA/2D 소자 TCAD**. MATLAB/Python | 소자 구조 위 전위·전류장(판단) | [P15398](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15398) |
| GSST690O 특론: 최신 반도체 소자 및 특성 이해 (2026-2) | 대학원 | 1–2·6주 평면→FinFET→GAA→CFET, 3주 FinFET 공정, 5주 DTCO | 소자 구조 변천 | [P16428](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16428) |

SEMI·GSST 관찰:
- 학부 2학년 전필 세 과목(SEMI202·203·206)이 결정·결함·밴드를 다룹니다. 수강 인원이 가장 넓은 수요층입니다(판단).
- 3학년 이상은 소자·공정 단면과 적층이 중심입니다.
- 반도체대학원 교과과정 전체(과목명 기준)는 `data/labs_PHYS_SEMI.md` 3절에 있습니다. 출처: https://gradsemi.postech.ac.kr/admissions-academics/curriculum/ , https://semi.postech.ac.kr/semi/department/curriculum.do

### A-5. 물리학과 (PHYS)

| 과목 | 학년(추정) | 구조 관련 주차·장 | 3D 이해가 어려운 개념 | 출처 |
|---|---|---|---|---|
| PHYS201 양자물리학입문 (2026-1) | 2 | Part III 3D 슈뢰딩거, 각운동량, 스핀 | 오비탈 모양, 각운동량 벡터 모형(판단) | [P15744](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15744) |
| PHYS312 전산물리 (2026-1) | 3 | 2주 데이터 시각화, 9주 3D 전기 퍼텐셜, 11주 MC(이징). **Python 실습 50%** | 수요처라기보다 시각화 역량 공급처(판단) | [P15747](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15747) |
| PHYS401 고체물리 (2025-2) | 4 | 진도표 없음. 교재 Simon·Kittel | 역격자·BZ·고대칭 경로·밀러면·포논·밴드(교재 기준 추정) | [P14595](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14595) |
| PHYS521 고체물리학I (2025-2) | 대학원 | 주제 목록: 격자·대칭(공간군), 밴드·페르미 면, 위상 | 페르미 면(판단) | [P14610](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14610) |
| PHYS522 고체물리학II (2026-1) | 대학원 | 주제 목록: 포논, 자성(스핀 배열), 초전도 | 포논 고유벡터, 자기 단위세포(판단) | [P15773](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15773) |
| PHYS651 자성체물리학 (2025) | 대학원 | 강의 1–10 자구·스핀 배열·이방성, 11–18 스커미온 등 위상 스핀 텍스처 | 3D 스핀 벡터장(판단) | [P12501](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12501) |
| PHYS654 양자물질 분광학 (2026-1) | 대학원 | 단원 2–3 밴드·선택규칙, 5 결정 대칭·SHG, **6 결함(NV 센터)·양자점**. 장비 실습 | NV 센터 C3v 결함 축(판단) | [P15197](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15197) |
| PHYS655 위상물질 정보소자 (2026-1) | 대학원 | W2 강결합 밴드, W3 베리 곡률, W7 Haldane, W8 디랙 원뿔, **W9–10 모아레 초격자** | 모아레 회전 겹침, 디랙 원뿔(판단) | [P15198](https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15198) |

PHYS 관찰:
- 계획서가 얇은 과목이 많습니다(PHYS401·521·522·651).
- 학부 고체물리의 역격자·BZ는 AMSE313, SEMI202, CHEB316과 같은 내용입니다. **학과를 가로지르는 공통 난제**입니다.
- 선수 흐름은 PHYS201 → PHYS401 → PHYS521 → PHYS522입니다. PHYS655는 양자화학도 선수로 인정합니다.

### A-6. 학과 공통으로 반복되는 "3D 이해가 어려운 개념"

| 개념 | 근거 과목(주차) | 학과 수 |
|---|---|---|
| 결정구조·단위포·쌓임·틈새 자리 | AMSE201 W3, AMSE208 W3–6, AMSE341 #3, CHEM331 W13, CHEM634 W1–5, BATT531 1–5주, CHEB316 I-3, SEMI206 1–2주 | 4 |
| 대칭·점군·공간군 | AMSE208 W4–9, AMSE721S Day3–5, CHEM211 W11–12, CHEM331 W2–3, CHEM531, BATT713 4–6주, GSST521 | 4 |
| 역격자·브릴루앙 영역·밴드 경로 | AMSE208 W11, AMSE313 W1–2, CHEB316 I-4, SEMI202 4–6주, SEMI621, PHYS401(추정), PHYS655 W3 | 5 |
| 회절(브래그·에발트 구·구조인자·XRD) | AMSE208 W12–15, AMSE407 W3–6, BATT713, CHEB413, SEMI362 3–6주, CHEM634 W5–6 | 4 |
| 3D→2D 투영(스테레오·정대축·키쿠치·STEM) | AMSE208 W7, AMSE721S Day2·4, AMSE512 #3–13, GSST521 3–14주, BATT701 5·11–12주, SEMI362 13–14주 | 3 |
| 점·선·면 결함(공공·도펀트·전위·입계) | AMSE201 W4·7, AMSE441 W3–6, SEMI206 3–5주, SEMI202 9·11주, BATT531 6–7주, BATT701 6·10주, PHYS654 단원 6 | 4 |
| 표면·계면·흡착·박막 성장 | AMSE315 W6–8, AMSE721P W10–13, CHEB201 Ch.25, CHEB313 14–17강, CHEB769, SEMI524, SEMI562 2주, CHEM634 W10 | 4 |
| 분자 대칭·오비탈·MO·결정장 | CHEM101 Ch.5–6, CHEM211 W5–12, CHEM331 W4–11, CHEM510, CHEB202, CHEB469Y, PHYS201 | 3 |
| 소자 단면·3D 적층(FinFET/GAA/3D NAND/BEOL) | AMSE481, CHEB316 III, CHEB770, SEMI203·208·321·322·363·561, GSST690I·690O | 3 |
| 이온 확산 경로(Li 채널 등) | AMSE315 W3–5, AMSE341 #7, CHEB412 6–7주, BATT534 3–5주, BATT713 7주 | 3 |
| 2D 이종구조·모아레 | SEMI321 14주, SEMI421 3–6주, PHYS655 W9–10, CHEB801J | 4 |
| 스핀 배열·자성 구조 | CHEM231 WK11–15, PHYS522, PHYS651 | 2 |

---

## B. 연구실 지도

### B-0. 조사 방법과 한계

- 학과 교수 명단에서 구조 시각화가 핵심일 것 같은 연구실을 학과별 8–13곳 골랐습니다. 연구실 홈페이지, 학과 페이지, 논문·보도자료를 확인했습니다.
- 교수 명단 출처는 다음과 같습니다.
  - 신소재: https://mse.postech.ac.kr/theme/mse/html/proff.php
  - 화학: https://chem.postech.ac.kr/bbs/board.php?bo_table=sub2_1
  - 화학공학: POSTECH 2025 Faculty Directory pp.206–217. 학과 사이트가 봇 확인 페이지를 띄웠습니다.
  - 배터리공학과: https://gift.postech.ac.kr/eng/eng3_2.php
  - 물리: https://physics.postech.ac.kr/physics/research/condensed.do
  - 반도체: https://semi.postech.ac.kr/semi/people/professor.do , https://gradsemi.postech.ac.kr/members/professor/
- **연구실 홈페이지 대부분이 사용 코드(VASP, LAMMPS 등)와 데이터 형식을 명시하지 않습니다.** 도구·형식 열은 출처에 적힌 장비·방법 외에는 대부분 (추정)입니다.
- 일부 연구실 사이트는 자동 접근을 막아 직접 확인하지 못했습니다(403·503·봇 확인). 해당 연구실은 cslab, impd, emrl, dmft, andl입니다.
- 아래 표는 요약입니다. 논문 서지·DOI, 연구실별 메모, 출처 전체는 `data/labs_*.md`에 있습니다.

### B-1. 연구실 요약 표

| 학과 | 연구실·교수 | 물질·구조 | 도구·데이터 형식 | 최근 논문 예 | 출처 |
|---|---|---|---|---|---|
| 신소재(반도체 겸무) | AEFI · 최시영 | 기능성 산화물, 전지 소재, 2D, 계면·결함·변형·분극 | 수차보정 STEM(JEOL ARM200F), DigitalMicrograph + GPA/PPA, 영상 시뮬레이터 Dr. Probe·QSTEM·JEMS(홈페이지 명시) / dm3·dm4, CIF·XYZ 모델(추정) | Science 394, 340 (2026, 조문호 공저) vdW MOSFET; Nat. Mater. (2025) 브라운밀러라이트 강유전성 doi:10.1038/s41563-025-02233-7 | http://aefi.postech.ac.kr , https://aefi.postech.ac.kr/index.php?hCode=Facilities_03_01_LIST |
| 신소재 | CNMD · 이동화 | 산화물 전극, 고엔트로피 합금, 2D Si2Te3, 결함·상전이·계면 | DFT, MD, MC, ML 멀티스케일(학과 페이지 명시) / VASP·POSCAR·CHGCAR(추정) | J. Phys. Chem. C 130, 9523 (2026) doi:10.1021/acs.jpcc.6c00913; Nat. Mater. (2026) doi:10.1038/s41563-026-02792-3 | http://cnmd.postech.ac.kr/ |
| 신소재 | CMSE · 이병주 | 다원계 합금, Li-Mn-O 등 이온계, 확산·응고 | 2NN MEAM 포텐셜(NIST에 LAMMPS용 배포), Thermo-Calc / LAMMPS data·dump(일부 추정) | Comput. Mater. Sci. 275, 115079 (2026) ML 확산계수 | http://cmse.postech.ac.kr , https://www.ctcms.nist.gov/potentials/ |
| 신소재 | AMD · 권순호 | 전기촉매 표면(Cu, Co2P-Pt 등), 촉매-전해질 계면 | grand canonical DFT, MD / POSCAR 슬랩·NEB(추정) | Nature Catalysis (2026) Cu CO 전해; Nat. Commun. (2026) | http://skwon.postech.ac.kr |
| 신소재·배터리 | EMRL · 박규영 | Li/Mn-rich 층상 양극, 고니켈 단결정 양극 | 결정·화학 구조 분석 + 시뮬레이션(학과 페이지) / CIF·XRD 패턴(추정) | Energy Environ. Sci. (2026) doi:10.1039/d6ee03906e; ACS AMI (2024) doi:10.1021/acsami.4c00514 | https://mse.postech.ac.kr/faculty/kyu-young-park |
| 신소재 | ATOM · 한 현 | 에피 산화물 박막(페로브스카이트, 브라운밀러라이트, T-Nb2O5), 산소공공 정렬, 팔면체 기울기 | PLD 6대, 스퍼터(홈페이지) / XRD·RSM(추정) | Adv. Mater. (2026) doi:10.1002/adma.202600031; Nat. Mater. 22, 1128 (2023) 수직 이온 채널 | https://atom.postech.ac.kr |
| 신소재(IBS) | 조문호 / 강종훈 / 김성웅 | 2D vdW 에피, 미러 쌍정 경계, 모아레 양자우물, 트위스트 적층, 일렉트라이드 | 에피 성장·트위스트 제어(학과 페이지) / 모아레 슈퍼셀·CHGCAR/ELF(추정) | Science (2026) ×2; Nat. Nanotech. 19, 955 (2024); Nature (2023); Nat. Commun. (2024) 일렉트라이드 | https://www.ibs.re.kr/vdwqs/ |
| 신소재(반도체 겸무) | SIDP · 황현상 | ReRAM 산소 결함, OTS 셀렉터, HZO 강유전, 3D NAND 채널 결정화 | 소자 제작·측정, DFT 기반 멀티스케일(논문 제목 명시) / 결함 슈퍼셀(추정) | IEEE TED 73(5), 3124 (2026); VLSI (2026) 3D NAND 채널 | http://www.sidp.kr |
| 신소재 | 천동원 | 금속 수소화물 신결정상, 수소취성, Pt-Ni 촉매 | in-situ TEM(가스·액체 홀더, ETEM) / dm4·동영상(추정) | Adv. Mater. (2025, 공저) | https://dongwonlab.postech.ac.kr/ |
| 화학 | XLCR · 김경환 | 과냉각수·비정질 얼음, 초고속 구조 동역학 | PAL-XFEL, X선 산란 / S(q)·g(r), MD 궤적(추정) | Science (2026) doi:10.1126/science.aec0018 | https://www.xlcr.postech.ac.kr |
| 화학 | ecatlab · 최창혁 | 단원자 촉매, Cu 합금 CO2 환원, 전기이중층 | 전해조, 분석 기법 / DFT·POSCAR 슬랩(추정) | JACS 147 (2025) doi:10.1021/jacs.5c14093; Nat. Commun. 17 (2026) EDL 구조 | https://www.ecatlab.com/ |
| 화학 | NMRL · 최희철 | 2D MOF 박막, 분자 공결정 | CVD, PVT / CIF·PXRD(추정) | Inorg. Chem. (2024); Cryst. Growth Des. (2024) | https://nmrl.postech.ac.kr/news-2024 |
| 화학 | 박문정 | 블록공중합체 전해질(double primitive cubic 메조구조) | SAXS(추정) | ACS Nano 19, 1251 (2025) | https://parkgroup.postech.ac.kr |
| 화학 | 류순민 | CrCl3, CrPS4, hBN 2D 결정 | PL·비선형 광학 이미징 / CIF(추정) | APS 2023 초록(CrCl3 엑시톤) | https://meetings-archive.aps.org/mar/2023/b34/6 |
| 화학 | 권도훈 | 막단백질·이온 채널(TRPV4) | Cryo-EM, AI 구조 탐색(홈페이지) / PDB·MRC(추정) | Nat. Commun. (2023) | https://kwonlab.postech.ac.kr/home |
| 화학 | 김희찬 / 심지훈 / 박영욱 | 배위·초분자 / 강상관(DFT+DMFT) / 표면 단분자 | 단결정 XRD·DFT(추정) / DFT+DMFT / STM(추정) | JACS (2025·2026, 서지만) / 미확인 / 미확인 | https://www.chemheechan.com/ , `data/labs_CHEM.md` |
| 화공 | ACHES · 윤창원 | 담지 Pt/Ru 촉매, LOHC·NH3 | TEM·XPS·XAS(추정) / CIF·슬랩(추정) | EES Catalysis (2025) doi:10.1039/D5EY00140D; JACS Au (2026) | https://aches.postech.ac.kr |
| 화공 | 김철주 | 단층 TMD 성장, 결정립계·결함 | CVD·STEM(추정) | Nano Lett. (2023); Nat. Nanotech. (2024, 공저) | http://www.cjkimlab.postech.ac.kr/ |
| 화공 | SEMA · 노용영 | p형 산화물, 비정질 박막, 페로브스카이트 TFT | DFT(논문 초록) / 비정질 구조(추정) | Nature 629, 798 (2024) doi:10.1038/s41586-024-07360-w | http://sema.postech.ac.kr/ |
| 화공 | CRG · 조길원 / SSM · 김영기 | 공액고분자 도핑 구조 / 액정·연성물질 | GIWAXS·MD(추정) / 편광현미경·SAXS(추정) | Adv. Mater. (2025); ACS Nano (2025) | http://crg.postech.ac.kr/ , http://ssm.postech.ac.kr |
| 화공 | PDL · 이상민 | AI 설계 단백질 나노케이지(대칭 깨기) | RFdiffusion, cryo-EM / PDB·mmCIF(추정) | Nature (2024) doi:10.1038/s41586-024-07814-1; Nature (2026) | https://pdl.postech.ac.kr/ |
| 배터리 | IEML · 홍지현 | Li-rich 층상 → 무질서 암염 전이, Na O3 층상 | 열역학 경로 분석 / in-situ XRD·DFT(추정) | EES (2026, 박규영 공동) | https://gift.postech.ac.kr/bbs/board.php?bo_table=eng2_2_new&wr_id=6 |
| 물리 | 염한웅 (IBS CALDES) | In 원자선 솔리톤, 1T-TaS2 CDW | 76 mK UHV-STM, spin-ARPES / SXM·ARPES HDF5(추정) | Adv. Mater. 35 e2300160 (2023); Rev. Sci. Instrum. (2024) | https://caldes.ibs.re.kr |
| 물리 | 김태환 | 위상 에지 상태, 카고메 vdW, 도메인월 | 스핀편극 STM | Sci. Adv. (2026) doi:10.1126/sciadv.aee1472; Adv. Mater. (2025) | https://taehwan.postech.ac.kr/ |
| 물리 | AMEX · 김준성 | 위상 vdW 자성체·반금속 | 단결정 성장, 20 T, DAC / CIF·페르미 면(추정) | Nat. Commun. 15, 3998 (2024); PRL 135, 086901 (2025) | https://amex.postech.ac.kr |
| 물리 | 이길호 | 그래핀-초전도 vdW 소자, 트위스트 접합 | 2D 전사·적층, 극저온 수송 | Nano Lett. 26, 8224 (2026) | https://ghleelab.postech.ac.kr/ |
| 물리 | 이현우 | 오비탈 홀 효과(Ti 박막) | 이론·tight-binding(추정) | Nature 619, 52 (2023) | https://sites.google.com/site/hyunwoolee1/ |
| 물리 | CNPLab · 지승훈 | GST 상변화 메모리, 공공 정렬 | DFT, GAP ML 포텐셜, 대규모 MD / POSCAR·dump(추정) | arXiv:2309.01089 | http://cnpl.postech.ac.kr/ |
| 물리 | 박진수 | 전자-포논 상호작용 | PERTURBO(QE·Wannier90 기반) | PRX (2024, 이전 소속) | `data/labs_PHYS_SEMI.md` |
| 반도체 | TEAM · 백록현 | FinFET, GAA, Forksheet, CFET, 후면 배선 | **Sentaurus TCAD(논문 명시)**, BSIM-CMG + ML / TDR·GDS(추정) | IEDM (2024) Forksheet/CFET; IEDM (2025) | https://sites.google.com/view/team-postech-ac-kr/ |
| 반도체 | 강대환 | 칼코게나이드 OTS, SOM, ALD | ALD, 소자 측정 | 2023 학회(OTS SOM), ACS AMI (2025, 제목 미확인) | https://cslab.postech.ac.kr/ |
| 반도체 | IMPD · 정성웅 | DRAM, high-k, ALD/ALE, 영역선택 증착 | ALD(추정) | 미확인(사이트 403) | https://impd.postech.ac.kr/ |
| 반도체 | 오명철 | 트위스트 양자물질, 2D 소자 | device-STM/SPM | Curr. Appl. Phys. 68, 58 (2024) | https://molab.postech.ac.kr |
| 반도체 | EESL · 이병훈 | 3진 로직 소자, 이종접합 | 소자 모델링(추정) | Nanoscale Adv. (2025) | http://eesl.postech.ac.kr/ |
| 물리·반도체 | 박경덕 | TMD 층간 엑시톤, 결함 국소 엑시톤 | 팁 증강 분광(TEPL/TERS) | Light Sci. Appl. (2023) | https://gradsemi.postech.ac.kr/members/professor/ |

### B-2. 연구실 관찰

1. **데이터 형식이 갈립니다.**
   - 무기 계산 연구실(CNMD, CMSE, AMD, CNPLab)과 전지·2D 연구실은 CIF, POSCAR, XYZ, LAMMPS dump를 쓸 것으로 **추정**합니다.
   - 화학·생명 쪽(권도훈, 이상민)은 PDB/mmCIF와 EM 맵을, 이론·양자화학은 cube 등가면을 쓸 것으로 **추정**합니다.
   - 반도체 소자 연구실(백록현)은 TCAD 메시(TDR)와 레이아웃(GDS)을 쓸 것으로 **추정**합니다.
   - MP 단일 소스로는 대부분 덮을 수 없습니다.
2. **"투영 영상 ↔ 3D 모델" 연결이 반복됩니다.**
   - 최시영 연구실은 3D 모델로 STEM 투영상을 시뮬레이션하고 비교하는 작업흐름을 이미 갖고 있습니다(장비·SW 페이지).
   - 학과 안 여러 연구실과 공저합니다: 조문호와 Science 2026, 이동화와 AFM 2026.
   - STM(염한웅, 김태환, 오명철)과 ARPES(염한웅)도 3D 구조·밴드와 2D 측정 데이터를 대응시키는 일입니다.
3. **"이상적이지 않은 구조"가 연구의 중심입니다.** 슬랩·흡착(권순호, 최창혁, 윤창원), 모아레·트위스트(IBS, 오명철, 이길호, 김철주), 점결함·이온 이동(황현상, 강대환, 박규영), 비정질(노용영, 지승훈), 상전이(홍지현)가 해당합니다.
4. **연구실 주제가 학부 교육 콘텐츠로 이어집니다(판단).**
   - 층상 → 암염 양극 전이(홍지현·박규영)는 CHEB412와 BATT713에 연결됩니다.
   - 모아레(조문호 등)는 PHYS655 W9–10, 브라운밀러라이트 산소공공 정렬(한 현·최시영)은 AMSE441 결함에 연결됩니다.
   - 단백질 나노케이지 대칭(이상민)은 점군 수업에, 물의 수소결합 네트워크(김경환)는 물리화학에 연결됩니다.
5. **대형 원자계는 성능 제약이 큽니다(판단).** MD 궤적과 대형 슈퍼셀은 Quest 독립형의 렌더링 한계에 걸릴 수 있습니다. ChimeraX의 Quest 독립형 모드도 약 100만 삼각형이 한계입니다(`data/tools_comparison.md` [11]).

---

## C. 기존 도구 비교

상세 비교표 3종(데스크톱 / VR·AR·WebXR / AI·LLM)과 출처 79개는 `data/tools_comparison.md`에 있습니다. 아래는 요약입니다. 대괄호 번호는 그 파일의 출처 번호입니다.

### C-1. 요약 비교표

| 도구 | 범주 | 강점 | 수업에서의 빈틈 | 연구에서의 빈틈 | XR | AI |
|---|---|---|---|---|---|---|
| VESTA | 데스크톱 결정 | 결정·체적 데이터 표준, 무료(학술) | 설명·학습 흐름 없음 | 비공개 소스, 자동화 제한 | 없음 | 없음 |
| Materials Studio | 데스크톱 통합 시뮬 | DFT·MD 통합 | 고가·설치형 | 폐쇄형 | 없음 | 없음(추정) |
| Avogadro 2 | 데스크톱 분자 | 오픈소스, 분자 편집 | 결정학 기능 약함(추정) | 대형 주기계 한계(추정) | 없음 | 없음 |
| ChimeraX | 생체분자 | cryo-EM 최강, `xr` 명령(Quest 3), `mcp` 명령으로 Claude 제어(2025.12) [10–13] | 무기 결정 교육용 아님 | Quest 독립형은 정적 장면, VR 안에서 명령 입력 불가 [11][14] | 있음 | 있음(데스크톱 전용) |
| PyMOL | 생체분자 | Python 스크립팅 | 결정학 약함 | — | 구형 OpenVR | 서드파티 MCP |
| OVITO | MD 분석 | 결함·전위 식별, 대규모 원자 | 입문용으로 과함 | — | glTF 내보내기만 [19] | 없음 |
| CrystalMaker + SingleCrystal | 결정·회절 | 회절-구조 연동, 스테레오 투영, 역격자·BZ [22] | 유료, 튜터 없음 | DFT 연동 없음(추정) | 없음 | 없음 |
| Mercury (CCDC) | 분자 결정 | 패킹·수소결합, CSD | 무료판 제한 | 무기 무관 | 없음 | 없음 |
| Jmol/JSmol | 웹 결정·분자 | 대칭 연산, **밀러면 슬라이스** [25][26] | UI 구식 | — | WebXR 미확인 | 없음 |
| MP 웹 뷰어 (Crystal Toolkit) | 웹 | 회절·상평형도·밴드 컴포넌트 | 영문, 설명 없음 | — | 없음 | 웹 챗봇 없음. `mp_api` 0.46.0에 **공식 MCP 서버** [29] |
| Nanome (+MARA) | Quest VR | 협업 분자 편집, XR 내 음성 AI [32][33] | 단백질·신약 중심, 교육 무료 라이선스 없음 | 엔터프라이즈 중심 | 있음 | 있음(상용) |
| NanoVer (구 Narupa) | Quest iMD-XR | 다중 사용자 실시간 MD, 오픈소스 [34][35] | 결정학 콘텐츠 없음 | 수만 원자 한계 | 있음 | 없음 |
| Mol* | 웹 WebXR | 내장 AR/VR, Quest 테스트 [40][41] | 단백질 중심 | XR에서 클리핑 제한 | 있음 | 없음 |
| MolecularWebXR / HandMol (EPFL) | 웹 WebXR | 설치 없는 다중 사용자 교실, 음성 + GPT-4o-mini 함수 호출 [42–45] | 결정학 전용 아님(추정) | 프로토타입 | 있음 | 있음(실험) |
| Stella 2022 / Crystal Vision / Extremera | 결정학 VR 연구물 | 단위포·밀러면·브라베 격자 [46–49] | 공개 배포 불확실, Crystal Vision은 사용성 문제로 PC판 개발 | — | 있음 | 없음 |
| Quest 화학 교육 앱 | Quest | 원자→분자, 가상 실험실 [54] | 결정 격자 기능 확인 안 됨, 고교 수준 | — | 있음 | 불명 |
| ChemCrow / Coscientist | LLM 에이전트 | 합성 계획·자율 실험 [55][56] | 시각화 없음 | 유기·실험 특화 | 없음 | 있음 |
| LLaMP | LLM + MP | MP 근거로 환각 감소 [57][58] | 시각화 없음 | 자체 평가 | 없음 | 있음 |
| MatterChat / CrystaLLM | 구조 멀티모달 / CIF 생성 LLM | 구조를 LLM 입출력으로 [60–62] | 교육 UI 없음 | DFT 검증 필요 | 없음 | 있음 |
| Schrödinger Maestro Assistant | 데스크톱 상용 | 자연어로 3D 작업공간 조작 [64–66] | 고가 | 폐쇄형 | 없음 | 있음 |

### C-2. 빈틈 정리

1. **XR과 AI가 함께 있는 도구는 소수이고 생체분자 중심입니다.**
   - 해당 도구는 Nanome MARA(상용)와 HandMol(실험) 정도입니다.
   - 2026 Protein Science 전망 논문도 VR 안의 AI 비서를 "experimental"로 분류합니다 [36].
   - 무기 결정·재료(밀러면·대칭요소·d-간격·회절), LLM 설명, XR을 한꺼번에 갖춘 도구는 찾지 못했습니다(검색 한계 내 판단).
2. **근거 기반 설명과 3D 장면 상태가 연결되지 않습니다.**
   - LLM의 공간군·대칭 오독은 반복 보고됐습니다 [67][68].
   - LLaMP는 근거 조회는 하지만 시각화가 없습니다.
   - ChimeraX MCP와 Maestro Assistant는 "스타일 명령 실행" 수준입니다. 장면과 함께 이유(왜 조밀면인지, d-간격·2θ 근거)를 설명하는 흐름은 없습니다 [13][64].
3. **교육용 결정학 VR은 연구 프로토타입에 머뭅니다.**
   - 내장 구조가 고정돼 있어(예: CrystalRoom 6개 [50]) 학생이 임의 물질을 불러와 질문할 수 없습니다.
   - 한국어 설명이나 음성 인터페이스를 갖춘 도구는 확인하지 못했습니다(추정).
4. **연구용 XR은 생체분자와 iMD에 집중돼 있습니다.**
   - 표면 슬랩·점결함·계면·반도체 소자 구조를 XR로 보는 범용 도구는 찾지 못했습니다(추정).
   - OVITO는 결함 분석에 강하지만 XR 쪽 기능은 glTF 내보내기뿐입니다.
5. **플랫폼 제약이 있습니다.**
   - Quest 브라우저는 Web Speech API를 지원하지 않습니다 [45]. 그래서 서버 STT가 필요합니다. 현재 앱도 faster-whisper를 씁니다.
   - iPhone Safari의 WebXR 미지원은 저장소 문서 기준이라 (추정)입니다.
   - 카드보드형 입력(탭 1개 + 시선)에 맞춘 결정 뷰어는 찾지 못했습니다(추정).
6. **사용성과 멀미 문제가 있습니다.** Stella 연구에서 20%가 불편감을 보고했습니다. Crystal Vision은 사용성 장벽 때문에 PC판을 따로 만들었습니다 [46][48]. 데스크톱·폰 폴백과 짧은 세션이 필요하다는 근거입니다.

### C-3. 교육·연구 효과 근거 (요약)

| 근거 | 내용 | 강도 |
|---|---|---|
| Crystal Vision, J. Chem. Educ. 2024 (85명) [47][48] | 76% "유용한 보조 도구", 68% 이해 향상 동의, 퀴즈 시간 감소 | 중(대조군 미확인) |
| Stella et al. 2022 (30명) [46] | 사용성 4.67/5. 밀러면 학습 효과는 측정 안 함. 20% 불편감 | 약 |
| 분자 기하 VR vs 시뮬레이션 vs 실물 모형, Chem. Teach. Int. 2020 [71] | **유의차 없음**. 흥미·태도는 향상 | 중 |
| 가상기술과 공간능력 메타분석 [73] | 자연과학·공학에서 공간능력 향상 효과가 더 큼 | 중 |
| HMD 사이버멀미 리뷰 [75] | HMD가 데스크톱보다 멀미가 심함 | 중 |
| O'Connor et al., Sci. Adv. 2018 [77][78] | iMD-VR에서 3D 경로·매듭 과제를 더 빨리 수행 | 중~강(연구 과제) |
| iMD-VR 도킹, JCIM 2020 [79] | 결정구조와 일치하는 유연 도킹 모델 | 중 |

---

## D. 교차 분석과 기능 후보

### D-1. 수업과 연구에 공통으로 걸리는 문제

| # | 공통 문제 | 수업 근거 | 연구 근거 |
|---|---|---|---|
| 1 | **3D 구조와 2D 투영 사이를 오가기 어려움** | AMSE208 W7 "3D→2D", AMSE721S 스테레오그램, AMSE512·GSST521 키쿠치·정대축, BATT701 11–12주, AMSE301 EBSD | 최시영(STEM 시뮬 비교), 천동원(in-situ TEM), STM 연구실(염한웅·김태환·오명철) |
| 2 | **실공간과 역공간의 대응** | AMSE208 W11–13, AMSE313 W1–2, SEMI202 4–6주, SEMI362 3–6주(RSM), CHEB316 I-4, PHYS655 W3, PHYS401 | 한 현(RSM 추정), 염한웅(ARPES), 김준성(페르미 면 추정), 이현우(베리 곡률) |
| 3 | **결함·계면·표면 같은 비이상 구조** | AMSE201 W4·7, AMSE441 W3–6, SEMI206 3–5주, CHEB769, BATT531 6–7주, PHYS654 NV | 황현상·강대환(이온 이동 소자), 권순호·최창혁·윤창원(촉매 표면), 김철주(결정립계), 박규영·홍지현(무질서 양극) |
| 4 | **데이터 형식·도구의 단절** | 구조 SW 실습은 BATT624·713뿐, 나머지는 교과서 그림과 판서(CHEB469Y) | 연구는 CIF·POSCAR·dump·cube·PDB·TDR(추정). 수업에서 배운 시각화가 연구 도구로 이어지지 않음(판단) |
| 5 | **원자에서 소자까지의 스케일 연결** | SEMI203→321(MOSFET→FinFET/GAA), SEMI322 3D NAND, CHEB316(구조→밴드→소자) | 백록현(TCAD), 황현상(원자 결함 → 소자, 3D NAND) |
| 6 | **시간에 따른 구조 변화(확산·상변태·반응 경로)** | AMSE315 W3–5·15, BATT534 3–5주, CHEM532 반응 기하, SEMI206 6–8주 | 지승훈(GST MD), 홍지현(층상→암염), 이병주(확산 MD) |
| 7 | **계산 결과를 읽고 해석하는 부담** | AMSE511 매주 계산 과제, CHEM510 W15, CHEM532 DFT 실습, BATT624 | 계산 연구실 전반. 화공은 계산을 협업으로 쓰는 경우가 많음(추정, `data/labs_CHEB.md`) |

### D-2. XR이 모니터보다 확실히 나을 가능성이 있는 지점

근거 수준을 같이 적습니다. 학습 효과의 우월성은 검증되지 않았습니다(C-3).

1. **3D 방위·투영 과제** (공통 문제 1). 결정을 손으로 돌려 정대축에 맞추고 투영상이 바뀌는 것을 보는 일입니다.
   - 근거: iMD-VR의 3D 경로 과제 이점(Sci. Adv. 2018)
   - 단, 결정학 학습에 직접 적용한 대조 연구는 없습니다(판단).
2. **공간 안의 위치 관계를 깊이로 보기.** 침입형 자리, 배위 다면체, 슬랩 위 흡착 자리, 모아레가 대상입니다. 모니터에서는 회전으로 깊이를 추론해야 하지만 입체시에서는 바로 보입니다(판단).
   - 근거: 공간능력이 낮은 학습자가 더 큰 이득을 본다는 보고 [76]
3. **손으로 하는 조작.** 트위스트 각을 돌리고, 원자를 빼서 공공을 만들고, 면을 밀어 슬랩을 자르는 일입니다(판단).
   - 근거: NanoVer, HandMol의 손 조작
4. **다중 사용자 수업.** 교수가 가리키는 면을 학생이 같은 공간에서 봅니다.
   - 근거: Stella 교사 주도 소그룹, MolecularWebXR 교실
   - 단, Stella에서는 교사가 회전시킬 때 어지럼이 보고됐습니다.
5. **XR이 낫다는 근거가 약하거나 오히려 불리한 지점**: 긴 텍스트·수식 읽기, 정밀한 수치 입력, 장시간 사용(멀미 [75]), 대형 MD(성능 한계). 이런 작업은 데스크톱·폰 화면이 낫다고 봅니다(판단).

### D-3. AI가 단순 질의응답 이상으로 기여할 수 있는 지점

1. **장면 상태와 동기화된 설명.** 현재 보이는 면·축·결함을 AI가 알고, 그 장면을 근거로 설명합니다. 계산값(d-간격, 2θ, 구조인자)은 도구 결과에서 가져옵니다. 현재 앱의 `set_view`가 이 방향의 시작입니다. 이 지점은 도구 빈틈 C-2 #2에 해당합니다.
2. **자연어로 구조 생성·변형.** 예: "(111) 슬랩 4층에 CO 올려줘", "Li 하나 빼서 공공 만들어줘", "1.1° 꼬인 이층 그래핀". AI가 pymatgen·ASE 같은 도구를 호출해 생성합니다.
   - 근거: 연구실이 다루는 비이상 구조(공통 문제 3). LLaMP의 구조 편집 사례 [57]
3. **업로드 파일 해석.** 연구자가 올린 CIF·POSCAR를 AI가 요약합니다(대칭, 배위, 이상 결합, MP 기준상과의 비교·energy above hull). 결과는 3D로 강조합니다.
   - 근거: BATT624 11주 DFT 데이터베이스, 공통 문제 7
4. **수업 진도에 맞춘 시나리오.** 강의계획서 주차(예: AMSE208 W7 → W9 → W11)에 맞춰 순서대로 보여 주고 질문합니다.
   - 근거: A절의 주차 지도. 한국어 교육 도구 부재(C-2 #3)
5. **공간 개념 퀴즈와 오해 진단.** 예: "지금 보이는 면의 밀러 지수는?"에 대한 학생 답을 AI가 장면과 대조해 채점하고 설명합니다. 근거는 C-3입니다. 효과를 측정할 수단도 됩니다(판단).
6. **정확성 장치.** LLM의 대칭·공간군 오독 문헌 [67][68] 때문에, 수치·대칭 판정은 반드시 도구(spglib/pymatgen) 결과로 하고 출처를 표시해야 합니다. 현재 시스템 프롬프트의 "숫자는 도구 결과만" 규칙과 같은 방향입니다.

### D-4. 기능 후보 목록

난이도는 해커톤 규모(4명, 수일) 기준의 대략 추정이며, 현재 저장소 구조(front.py, xr/server.py, xr/crystal.py, three.js 단일 파일)를 전제로 했습니다.
- **하**: 기존 구조 위에 하루 이내
- **중**: 서버·클라이언트 양쪽 작업, 1–3일
- **상**: 새 데이터 형식·렌더링·생성 알고리즘이 필요하거나 범위가 큼

우선순위는 정하지 않았습니다.

| # | 후보 | 수업 근거(과목·주차) | 연구 근거(연구실) | 도구 빈틈 | 난이도 |
|---|---|---|---|---|---|
| F1 | 사용자 구조 파일 로딩(CIF/POSCAR/XYZ, 이후 PDB) | BATT713 13–15주 CIF·VESTA, BATT624 2주 VESTA | 거의 모든 계산·실험 연구실(B-2 #1) | MP 뷰어는 MP 구조만, 결정학 VR 앱은 내장 구조만 | 하~중 (pymatgen/ASE 파싱 → 기존 payload) |
| F2 | 역격자·브릴루앙 영역·고대칭 경로 3D 표시, 실공간과 나란히 보기 | AMSE208 W11, AMSE313 W1–2, SEMI202 4–5주, CHEB316 I-4, PHYS401, SEMI621 | 염한웅(ARPES), 김준성, 이현우 | CrystalMaker에만 있음(유료·XR 없음) | 중 |
| F3 | 에발트 구 + 회절 조건 시각화(역격자점과 구의 교차) | AMSE208 W12, BATT701 2·5주, SEMI362 3–4주 | — | 찾지 못함(추정) | 중 |
| F4 | 정대축(zone axis) 정렬·투영 보기 + 전자회절(SAD) 패턴 시뮬레이션 | AMSE208 W7, AMSE512 #3–5, GSST521 3–6주, BATT701 5·11–12주 | 최시영(STEM), 천동원 | SingleCrystal(데스크톱 유료). XR 없음 | 중 |
| F5 | 스테레오 투영(스테레오그램·울프넷) 연동 | AMSE208 강의목표·W7, AMSE721S Day2·4 | — | CrystalMaker. XR·AI 없음 | 중 |
| F6 | 분말 XRD 패턴 ↔ (hkl) 면 연동(피크 선택 → 면 표시, 구조인자 설명) | AMSE208 W12–15, AMSE407 W3–5, BATT713 8–12주, CHEB413, CHEM634 W5–6 | 박규영·홍지현(XRD 추정) | 현재 앱에 d·2θ·F 계산 있음. 패턴 연동은 없음 | 하~중 (pymatgen XRDCalculator) |
| F7 | 점결함·도핑 슈퍼셀 생성(공공·치환·침입형, Kröger-Vink 표기, NV 센터 예) | AMSE201 W4, AMSE441 W3–6, SEMI202 9·11주, SEMI206 3–5주, BATT713 7주, PHYS654 단원 6 | 황현상, 강대환, 이동화, 지승훈, 박규영 | 결함 XR 도구 찾지 못함 | 중 |
| F8 | 전위·적층결함 모델(칼날·나선, 버거스 벡터·슬립면 표시) | AMSE201 W7, AMSE213 #5–6, SEMI206 3–5주, BATT701 6주 | 이병주(MD), 최시영(결함 영상) | OVITO(분석용, XR 없음) | 중~상 (미리 만든 모델이면 중) |
| F9 | 표면 슬랩 생성 + 흡착 자리(top/bridge/hollow) + 표면 재구성 예시 | CHEB201 Ch.25, CHEB769 2–6·11강, AMSE721P W10–11, CHEM634 W10, SEMI562 2주 | 권순호, 최창혁, 윤창원, 정성웅(ALD) | 찾지 못함(추정) | 중 (pymatgen SlabGenerator·AdsorbateSiteFinder) |
| F10 | Wulff 형상(면에너지 → 나노입자 다면체) | BATT534 13–14주, CHEM231 WK1 | 촉매·나노입자 연구실 | 찾지 못함 | 하~중 (pymatgen WulffShape, MP 표면에너지) |
| F11 | 2D 이종구조·모아레 트위스트 실시간 조작(손으로 각도 돌리기) | PHYS655 W9–10, SEMI421 3–6주, SEMI321 14주, CHEB801J | IBS 조문호·강종훈, 김철주, 오명철, 이길호 | 찾지 못함 | 하~중 (클라이언트 격자 겹침) |
| F12 | 분자 점군 대칭요소(C_n축·σ면·i) 표시 + 진동 모드 애니메이션 | CHEM211 W11–12, CHEM331 W2–3, CHEM510 W10, AMSE207 #2 | 이상민(나노케이지 대칭), 김희찬 | Mercury·Avogadro에 일부. XR·AI 없음 | 중 (현재 결정 점군 기능 확장) |
| F13 | 오비탈·MO·전자밀도 등가면(cube 로딩, 수소 오비탈은 해석식) | CHEM101 Ch.5–6, CHEM211 W5–6·10–11, CHEB202, CHEB469Y, CHEM510 W15, CHEM532 DFT VI | 심지훈, 김성웅(ELF 추정) | VESTA(데스크톱) | 중 (marching cubes) |
| F14 | 배위 다면체·결정장 d-오비탈 분열 연동 | CHEM331 W6–11, CHEM531, AMSE341 #3, AMSE207 #5 | 한 현(팔면체 기울기), CHEB770 (10) | VESTA 다면체(설명 없음) | 하~중 |
| F15 | 이온 확산 경로·채널 표시(Li 등, 빈 자리 네트워크 또는 사전 계산 NEB 경로) | AMSE315 W3–5, AMSE341 #7, CHEB412 6–7주, BATT534 3–5주, BATT713 7주 | 박규영, 홍지현, 강병우, 한 현(수직 이온 채널) | 찾지 못함(추정) | 중 |
| F16 | 상변태 보간 애니메이션(층상→스피넬→암염, 마르텐사이트, 결정↔비정질) | AMSE315 W15, SEMI206 6–8주, AMSE502 | 홍지현·박규영, 지승훈(GST) | 찾지 못함 | 상 |
| F17 | 스핀 배열·자기 단위세포 표시(MP 자기 정렬 데이터) | PHYS522, PHYS651, CHEM231 WK11–15 | 김준성, 이현우 | VESTA(자기 모멘트 화살표) | 중 |
| F18 | 반도체 소자 3D 모델(평면→FinFET→GAA→CFET, 3D NAND, BEOL)과 단면 슬라이스 | SEMI203 11–15주, SEMI321 11–13주, SEMI322 13–14주, SEMI363 1–12주, GSST690O, AMSE481 | 백록현, 황현상(3D NAND), 강대환 | 원자 뷰어는 소자 스케일 없음. TCAD는 설명 없음 | 중~상 (파라메트릭 형상 생성) |
| F19 | 원자 ↔ 소자 스케일 줌(채널 단면 → Si 격자 → 도펀트) | CHEB316 I→III, SEMI202→203, AMSE388 | 황현상(원자 결함 → 소자) | 찾지 못함 | 상 |
| F20 | TCAD·계산장 오버레이(전위·도핑 분포를 소자 위에 3D로) | SEMI208 4·6·14주, GSST690I 14주 | 백록현 | Sentaurus 뷰어(데스크톱) | 상 (TDR 등 형식 변환) |
| F21 | MD 궤적·NEB 경로 재생(XDATCAR/LAMMPS dump/extxyz) | AMSE509, AMSE511 W13–15, CHEM532 반응 경로 | 이동화, 이병주, 지승훈, 권순호 | OVITO·NanoVer. AI 결합 없음 | 중~상 (Quest 성능 고려) |
| F22 | 실험 영상·데이터와 모델 겹쳐 보기(STEM·STM 이미지를 투영 모델 옆·위에) | AMSE512 #9–13, SEMI362 13–15주, AMSE407 W13–15 | 최시영, 염한웅, 김태환, 오명철 | 찾지 못함 | 상 |
| F23 | AI 자연어 구조 생성·변형 에이전트(슬랩·결함·트위스트·슈퍼셀 도구 호출) | F7·F9·F11의 수업 근거 | B-2 #3 연구실 전반 | ChimeraX MCP·Maestro는 스타일 명령 수준 | 중 |
| F24 | AI 업로드 파일 해석·검증(대칭, 배위, 이상 결합, MP 기준상 비교·energy above hull) | BATT624 6–8·11주, AMSE511 | 계산 연구실 전반, 화공 실험실(계산 협업, 추정) | LLaMP는 시각화 없음 | 중 |
| F25 | AI 수업 모드: 강의 주차별 시나리오, 장면 기반 공간 퀴즈·채점, 한국어 음성 | A절 주차 지도 전반(예: AMSE208 W3→W15, SEMI206 1–8주, CHEM331 W2–11) | — | 한국어·결정학 AI 튜터 찾지 못함, 효과 측정 수단 부족(C-3) | 하~중 |
| F26 | 다중 사용자 수업(교수 시점·포인터 공유) | Stella 교사 주도 소그룹 [46], 대형 전필 수업 | 공동연구 회의(최시영 허브 등, 판단) | NanoVer·MolecularWebXR(결정학 없음) | 중~상 |
| F27 | 데스크톱·폰 폴백 + 카드보드 시선 조준점(reticle) | 사용성·멀미 근거 [46][48][75], 수업 전원 HMD 보유 불가(판단) | 연구실 PC 사용 | 카드보드 결정 뷰어 찾지 못함 | 중 (README에 미완 항목으로 기록돼 있음) |
| F28 | Quest 3 패스스루(AR)로 책상 위 모델·실물 모형과 비교 | AMSE721S 실물 모형·종이접기 | — | ChimeraX 패스스루 | 하 (WebXR immersive-ar) |

### D-5. 팀이 판단할 때 참고할 점(판단)

- **대상의 폭과 깊이가 서로 맞섭니다.**
  - 학부 수요: 2학년 전필(AMSE201·208, SEMI202·203·206, CHEM211·331, CHEB316)의 결정·대칭·역공간·결함 쪽이 가장 넓습니다.
  - 연구 수요: F1(파일 로딩)이 없으면 시작할 수 없고, 연구실마다 구조 종류가 달라 F7·F9·F11·F21 중 무엇이 맞는지가 갈립니다.
- **반도체 소자 수요는 원자 뷰어와 성격이 다릅니다.** 대상은 F18–F20입니다. 같은 앱에 넣을지, 별도 모드로 둘지 판단이 필요합니다.
- **화학과 수요의 중심은 결정보다 분자 대칭·오비탈입니다.** 대상은 F12·F13입니다. 생체분자는 ChimeraX·Nanome·Mol*가 강해서 경쟁 부담이 큽니다.
- **아래 항목은 인터뷰·설문으로 확인해야 합니다.**
  1. 연구실이 실제로 쓰는 코드와 파일 형식. B절의 (추정) 항목이 대상입니다.
  2. 진도표가 비어 있는 과목의 실제 수업 내용: PHYS401·521·522·651, CHEM618C·621, CHEB801J, SEMI421·561, GSST690O
  3. 수업에서 HMD를 쓸 수 있는지: 대수, 수업 시간, 멀미
  4. AMSE208 수강생이 실제로 어려워하는 지점. 현재 프로토타입으로 파일럿을 해 볼 수 있습니다.

---

## 출처 목록

### 강의계획서 (PLMS, 로그인 없이 열람)
- 조회 진입점: https://plms.postech.ac.kr/local/ubion/course/lists.php
- 과목별 강의계획서 74건: A절 표의 링크와 `data/syllabus_index.md`

### 학과·교육과정
- 반도체공학과 교육과정: https://semi.postech.ac.kr/semi/department/curriculum.do
- 반도체대학원 교과과정: https://gradsemi.postech.ac.kr/admissions-academics/curriculum/
- 신소재공학과 교수: https://mse.postech.ac.kr/theme/mse/html/proff.php
- 화학과 교수: https://chem.postech.ac.kr/bbs/board.php?bo_table=sub2_1
- 물리학과 응집물질: https://physics.postech.ac.kr/physics/research/condensed.do
- 반도체공학과 교수: https://semi.postech.ac.kr/semi/people/professor.do
- 반도체대학원 교수: https://gradsemi.postech.ac.kr/members/professor/
- 배터리공학과: https://gift.postech.ac.kr/eng/eng3_2.php

### 연구실
- B절 표의 링크
- 연구실별 상세 출처(논문 DOI, 보도자료, 장비 페이지): `data/labs_AMSE.md`, `data/labs_CHEM.md`, `data/labs_CHEB.md`, `data/labs_PHYS_SEMI.md`

### 기존 도구·교육 효과 문헌
- `data/tools_comparison.md` 4절의 출처 79개. 본문 C절의 대괄호 번호가 이 목록의 번호입니다.
- 주요 출처(번호는 `data/tools_comparison.md` 기준)
  - [10] ChimeraX VR: https://www.cgl.ucsf.edu/chimerax/docs/user/vr.html
  - [13] ChimeraX + Claude(MCP): https://www.rbvi.ucsf.edu/chimerax/data/claude-dec2025/claude_mcp.html
  - [29] Materials Project MCP 서버: https://docs.materialsproject.org/services/ml-and-ai-applications/mcp
  - [32] Nanome MARA: https://nanome.ai/mara
  - [34] NanoVer Server (JOSS 2025): https://joss.theoj.org/papers/10.21105/joss.08118
  - [40] Mol* XR: https://molstar.org/xr
  - [47] Crystal Vision (J. Chem. Educ. 2024, 101(3), 973–983) 소개: https://garg.cee.illinois.edu/2024/02/15/new-publication-on-enhancing-learning-outcomes-for-materials-crystallography-via-virtual-reality/
  - [57] LLaMP (EMNLP 2025): https://aclanthology.org/2025.emnlp-main.1280
  - [77] O'Connor et al., Sci. Adv. 2018: https://pmc.ncbi.nlm.nih.gov/articles/PMC6025904
