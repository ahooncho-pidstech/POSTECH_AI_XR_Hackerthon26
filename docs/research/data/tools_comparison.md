# 기존 도구 비교 및 공백(Gap) 분석 — AI(LLM) + XR 원자·결정 구조 학습/연구 도구

작성 기준일: 2026-12-05 · 조사 방식: 웹 검색·공식 문서 확인. 각 주장 옆 [번호]는 하단 출처 목록 번호. 출처로 직접 확인하지 못한 내용은 **(추정)** 으로 표시.

대상 프로젝트(Crystal XR) 요약: 물질 이름(음성/텍스트) → Claude 에이전트가 Materials Project(MP) 조회 후 한국어 설명 → WebXR(Quest 3 / 폰+카드보드)에서 결정 구조 표시, "거울면 보여줘", "(110)면은?" 같은 후속 명령으로 보기 변경.

---

## 1. 종합 비교표

범례 — XR: 헤드셋 몰입형 지원 여부 / AI: 자연어·LLM 기능 여부

### 1-1. 데스크톱 결정·분자 시각화/모델링 도구

| 도구 | 플랫폼 | 비용/라이선스 | 강점 | 교육용 공백 | 연구용 공백 | XR | AI |
|---|---|---|---|---|---|---|---|
| **VESTA 3** | Win/macOS/Linux 데스크톱 | 학술·비상업 무료, 비공개 소스, 재배포 금지 [1][2] | 결정·체적 데이터(전자밀도 등) 표준 시각화, 논문 그림 표준 | 설명·안내 없음, 개념 학습 흐름 없음, 한국어 설명 없음 (추정) | 스크립트/자동화 제한, 소스 비공개 [1] | 없음 (VR/glTF 내보내기 확인 안 됨) [3] | 없음 |
| **BIOVIA Materials Studio** (2025/2026) | Windows(+Linux 서버) | 상용, BIOVIA License Pack 필요 [4][5] | DFT·MD·MACE 학습 포텐셜 등 통합 시뮬레이션 [4] | 고가·설치형, 학부 수업 배포 어려움 (추정) | 폐쇄형, 라이선스 비용 | 확인된 XR 없음 | 확인된 LLM 비서 없음 (추정) |
| **Avogadro 2** (2.0) | Win/macOS/Linux | BSD-3 오픈소스, 무료 [6][7] | 분자 편집·최적화, 플러그인, 결정 일부 지원 | 결정학(밀러면·대칭요소) 교육 기능 약함 (추정); 1.x 대비 일부 기능 미이식 [7] | 대형 주기계 분석 한계 (추정) | 없음 | 없음 |
| **UCSF ChimeraX** (1.11) | Win/macOS/Linux | 비상업 무료, 상업 유료(사이트 단위 3년) [8][9] | 생체분자·cryo-EM 최강, `vr`/`xr` 명령(OpenXR, Quest 3 패스스루) [10], LookSee로 Quest 단독 보기 [11], `mcp` 명령으로 Claude 제어 [12][13] | 무기 결정·밀러면 교육용 아님; VR 안에서 명령 입력(가상 키보드) 불가 [14] | 단독 Quest 모드는 정적 GLTF 장면만, 약 100만 삼각형 한계 [11] | **있음** (PC-VR, Quest 독립형은 정적) | **있음**(Claude MCP, 2025.12) — 단 데스크톱 전용, 오류 잦고 느림 [13]; VR 결합 사례 언급 없음 [13] |
| **PyMOL** (3.1) | Win/macOS/Linux | 오픈소스판 + 상용 Incentive판 [15] | 단백질 그림, Python 스크립팅 | 결정학 교육 기능 약함 | — | 오픈소스판 OpenVR(HTC Vive) 지원 기록 [16] | 공식 AI 없음; 서드파티 MCP(ChatMol 등) [12] |
| **OVITO** (Basic/Pro) | Win/macOS/Linux, Python 모듈 | Basic 무료·오픈소스, Pro 연 €395~ (학술 할인) [17][18] | MD 궤적 분석(결함·전위·구조 식별), 대규모 원자 | 학부 입문 개념 학습용으로는 과함 (추정) | — | Pro에서 glTF 장면 내보내기(웹·Blender 등) [19] — 실시간 VR 아님 | 없음 |
| **CrystalMaker + SingleCrystal** | macOS/Windows | 상용(영구/교육 라이선스, SingleCrystal 5 교육가 약 $199/yr 표기) [20][21] | 결정 모델링, X선·중성자·전자 회절 시뮬, 스테레오 투영, 역격자·브릴루앙 영역, 회절-구조 연동 회전 [22] | 유료, 설명형 튜터 없음 | DFT 데이터 연동 없음 (추정) | 확인된 XR 없음 | 없음 |
| **Mercury (CCDC)** | Win/macOS/Linux | 무료판(비상업, CSD 교육용 부분집합) / 유료 전체 [23][24] | 분자 결정·패킹·수소결합, CSD 연동 | 무료판은 기능·DB 제한 [23] | 무기·DFT 데이터와 무관 | 없음 | 없음 |
| **Jmol / JSmol** | Java / HTML5 브라우저 | LGPL 오픈소스 [25] | 단위포, 대칭 연산, **밀러면(hkl) 슬라이스** 지원 [25][26]; 웹 임베드 | UI 구식, 설명 없음 | — | WebXR 지원 확인 안 됨 [27] | 없음 |
| **MP 웹 뷰어 (Crystal Toolkit)** | 웹(Plotly Dash) | 무료(학술 프로젝트, 오픈소스) [28] | MP 프런트엔드, 회절·상평형도·밴드·대칭 분석 컴포넌트 [28] | 영문 데이터 페이지, 개념 설명·질의응답 없음 | — | 없음 | 웹 UI 내 챗봇 없음; 대신 `mp_api` v0.46.0에 **공식 MCP 서버**(search/fetch) 포함 [29] |

### 1-2. VR/AR·WebXR 도구

| 도구 | 플랫폼 | 비용/라이선스 | 강점 | 교육용 공백 | 연구용 공백 | XR | AI |
|---|---|---|---|---|---|---|---|
| **Nanome** (+MARA) | Meta Quest 2/3/Pro, 웹 시트 | 무료 Starter(웹 시트+MARA 50크레딧), 14일 체험, 학술 유료 시트(8석 구매 시 2석 추가), 상업 견적 [30][31] | 협업 VR 분자 편집, 신약 워크플로 | 단백질·약물 중심, 무기 결정·밀러면 수업용 아님 (추정); 교육용 무료 라이선스 없음 [30] | 엔터프라이즈 중심 | **있음**(Quest 스토어) [32] | **MARA**: 300+ 과학 도구 오케스트레이션, XR 내 음성으로 표현·가시성 변경 [32][33] — 자료 대부분 회사 마케팅 |
| **Narupa → NanoVer** (Bristol) | Quest 3/3S 독립형 + Python 서버 | 오픈소스(MIT 패키지) [34][35] | 다중 사용자 **실시간 대화형 MD(iMD-XR)**, AR↔VR 패스스루 다이얼 [35] | 결정학 개념 교육 콘텐츠 없음; 설정에 서버 필요 | 수만 원자 수준 실시간 한계 [36] | **있음** | 없음 (AI 유도 시뮬 연구는 별도 [37]) |
| **Molecular Rift** (2015) | Oculus Rift + Kinect/Leap Motion | 오픈소스 [38] | 제스처 기반 신약 설계 VR 선구 | 구형 하드웨어, 유지보수 불명 (추정) | 동일 | 있음(구형 PC-VR) | 없음 |
| **VRmol** (2021) | 웹(WebVR→WebXR), Rift/Vive/WMR | 오픈소스 [39] | 설치 없이 브라우저, PDB·UniProt·DrugBank 통합 [39] | 생체분자 중심 | 유지보수 불명 (추정) | 있음(WebXR) | 없음 |
| **Mol\*** (RCSB PDB) | 웹, WebXR | 오픈소스 | 내장 AR/VR 모드, Quest 2/3·Pico·Vision Pro 테스트 [40][41] | 단백질 중심, 무기 결정 교육 기능 없음 | XR에서 클리핑·후처리 제한 [40] | **있음** | 없음 |
| **3Dmol.js** | 웹 라이브러리 | 오픈소스 | 가벼운 웹 임베드 | — | — | 내장 XR 없음(ProteinVR이 VRML 경유 활용) [27] | 없음 |
| **MolecularWebXR / moleculARweb / HandMol** (EPFL, Abriata) | 웹(WebXR), 폰·태블릿·PC·헤드셋 혼합 | 무료 웹 [42][43] | 설치 없는 다중 사용자 몰입 교실, 12~80세 사용 검증 [42]; HandMol은 맨손 조작+실시간 MM+LLM 자연어 입력 [44] | 화학·구조생물 중심, 결정학(밀러면 등) 전용 아님 (추정) | 프로토타입 단계 | **있음** | **있음(실험적)**: 음성(Chrome ASR)+GPT-4o-mini 함수호출 [45]; Quest 브라우저는 Speech API 미지원 이슈 [45] |
| **Stella et al. VR 결정학 교실** | Oculus Go | 학술 연구물 | 단위포·확장 격자·방향·**밀러면**, 교사 주도 소그룹(10~15명) [46] | 공개 배포 확인 안 됨 | — | 있음 | 없음 |
| **Crystal Vision** (UIUC) | VR 게임 → PC판 2.0 | 학술 연구물 | 결정학 기초 게임 학습, 85명 시험 [47][48] | 공개 배포 확인 안 됨, PC판으로 후퇴(사용성 장벽) [48] | — | 있음 | 없음 |
| **Extremera et al. VR/AR 랩** | VR/AR | 학술 | 14 브라베 격자, 방향·면·틈새자리 [49] | Quest 지원 미확인 | — | 있음 | 없음 |
| **CrystalRoom** | Apple Vision Pro | 앱스토어 | 결정계별 6개 내장 구조 [50] | Quest 미지원, 콘텐츠 소량 | — | 있음(visionOS) | 없음 |
| **MoleculAR** (UVic) | iOS(AR), 안드로이드 재개발 중 | 무료 [51] | QR 인쇄물로 분자 AR, J. Chem. Educ. 2024 [51] | 분자 기하 위주, 결정 격자 아님 | — | AR(폰) | 없음 |
| **ARChem (RMIT) / ARchemist (NUS 학생 프로젝트)** | iOS AR / 카드형 AR | 무료 앱 / 미공개 | 유기화학 게임, 반응 체험 [52][53] | 결정 구조 아님 | — | AR | 없음 |
| **Quest 화학 교육 앱** (The VR Chemistry Lab, Explayn Chemistry, Futuclass, VLab, Molecule Builder 등) | Quest | $2.99~ 학교 구독 [54] | 원자→분자, 실험실 체험 | 결정 격자 기능 확인 안 됨 [54]; 대학 재료 과목 수준 아님 (추정) | 해당 없음 | 있음 | 가상 교사 수준(LLM 여부 불명) [54] |

### 1-3. AI/LLM 통합 화학·재료 도구

| 도구 | 형태 | 비용/라이선스 | 강점 | 교육용 공백 | 연구용 공백 | XR | AI |
|---|---|---|---|---|---|---|---|
| **ChemCrow** (Nat. Mach. Intell. 2024) | GPT-4 + 18개 전문 도구 에이전트 | 연구 코드 | 합성 계획, RoboRXN 자동 합성 실행 [55] | 시각화·공간 학습 없음 | 유기합성 중심 | 없음 | 있음 |
| **Coscientist** (Nature 2023) | GPT-4 자율 실험 에이전트 | 연구 코드 | 웹검색·문서·로봇 제어로 Pd 커플링 최적화 [56] | 시각화 없음 | 실험 자동화 특화 | 없음 | 있음 |
| **LLaMP** (EMNLP 2025) | MP 연결 다중 에이전트(ReAct) | 오픈소스(GitHub) | MP 데이터 근거로 환각 감소(Si 부피변형 환각 66.3%→~0), 구조 편집·MLFF MD [57][58] | 시각화·몰입 없음 | 벤치마크 저자 자체 평가 | 없음 | 있음 |
| **MP 공식 MCP 서버** (`mp_api` 0.46.0) | MCP(search/fetch, robocrys 설명) | 무료(API 키) | Claude/Gemini/Codex에서 MP 직접 조회 [29] | UI 없음 | 일부 도구 개발 중 [29] | 없음 | 있음(에이전트용 인프라) |
| **MatChat** (2023) | LLaMA2-7B 미세조정 | 오픈소스 | 무기 합성 경로 QA [59] | 시각화 없음, 정확도 개선 필요 [59] | 동일 | 없음 | 있음 |
| **MatterChat** (Berkeley Lab, 2025) | 구조+텍스트 멀티모달 LLM | 연구 | MP 약 14.3만 구조로 학습, 원자 구조를 LLM 입력으로 [60][61] | 시각화·교육 UI 없음 | 개념증명 단계 [61] | 없음 | 있음 |
| **CrystaLLM** (Nat. Commun. 2024) | CIF 생성 언어모델 | 무료 웹사이트 | 미학습 조성에도 그럴듯한 결정 생성 [62] | 설명 기능 없음 | 생성 구조 DFT 검증 필요 [62] | 없음 | 있음(생성형) |
| **ChatGPT Materials Explorer** (JHU) | 맞춤 GPT + DB 연결 | ChatGPT 사용 | DB 연결로 재료 질의 [63] | 3D 구조 상호작용 없음 (추정) | — | 없음 | 있음 |
| **Schrödinger Maestro Assistant** | 데스크톱 Maestro 내장(2025-3 베타 → 2026-2) | 상용 | 문서 Q&A + 자연어로 3D 작업공간 스타일 명령 실행, Ask/Execute/Auto 모드 [64][65]; MS Maestro에서 AI 프롬프트로 재료 워크플로 [66] | 상용·고가 | 폐쇄형 | 없음 | 있음 |
| **Nanome MARA** | 위 1-2 참조 | 크레딧제 | XR 내 음성 명령 [32] | — | — | 있음 | 있음 |
| **ChimeraX + Claude(MCP)** | 위 1-1 참조 | 무료+Claude 요금 | 약 20개 명령 자동 실행 [13] | VR과 결합 미언급 | 오류·속도 문제 [13] | (별도) | 있음 |

---

## 2. 공백(Gap) 분석

### 2-1. XR과 AI가 "함께" 있는 도구는 극소수이며, 모두 생체분자 중심
- XR+AI를 동시에 갖춘 사례는 **Nanome MARA**(상용, 신약 중심) [32]와 **EPFL HandMol/MolecularWebXR 음성 프로토타입**(실험적) [44][45] 정도. 2026년 Protein Science 전망 논문도 VR 내 AI 비서를 "experimental, HandMol 프로토타입의 기본 기능만"으로 분류 [36].
- ChimeraX는 VR과 Claude MCP를 각각 지원하지만, Claude 연동 문서에 VR 언급이 없고 VR 안에서는 명령 입력 수단(가상 키보드)이 없음 [13][14] → **"VR 안에서 말로 묻고 바로 보기 변경"은 공식 지원 아님 (조합은 추정상 가능하나 미검증)**.
- **무기 결정·재료(밀러면, 대칭요소, 초격자, d-간격, 회절) + LLM 설명 + XR**을 한꺼번에 제공하는 도구는 조사 범위에서 발견되지 않음(부재의 증거는 검색 한계 내 판단 — 추정).

### 2-2. 근거(grounding) 있는 AI 설명 + 3D 상태 동기화의 공백
- LLM의 결정 대칭·공간군 오독/환각은 반복 보고됨 [67][68]. LLaMP는 MP 근거 조회로 환각을 크게 줄였지만 시각화가 없음 [57].
- MP 공식 MCP 서버가 생기면서 "MP 근거 조회"는 인프라가 됨 [29] → 차별점은 조회 자체가 아니라 **조회 결과(수치)와 3D 장면(어떤 면·축·대칭요소를 보이는지)을 같은 대화 상태로 묶는 것**.
- 기존 LLM 시각화 제어(ChimeraX MCP, Maestro Assistant)는 "스타일 명령 실행"에 머물고, **교육적 설명(왜 이 면이 조밀면인가, d-간격·2θ 계산 근거)을 장면과 함께 제시**하지 않음 [13][64].

### 2-3. 교육 측면 공백
- 결정학 VR 교육 앱은 대부분 **연구용 프로토타입**(Stella, Crystal Vision, Extremera)이고 공개 배포·유지보수가 불확실 [46][47][49]; Quest 스토어 화학 앱은 고교 수준·분자 중심이며 결정 격자 기능은 확인 안 됨 [54].
- 고정된 내장 구조(예: CrystalRoom 6개 [50])만 다루며, **학생이 임의 물질을 불러와 질문**하는 개방형 탐구가 불가.
- **한국어** 설명·음성 인터페이스를 갖춘 도구는 확인되지 않음 (추정).
- Crystal Vision은 사용성 장벽으로 PC판(2.0)을 따로 만듦 [48]; Stella 연구에서 20%가 불편감, 교사 주도 회전 시 어지럼 [46] → **학생 주도 조작, 짧은 세션, 데스크톱 폴백**이 필요.

### 2-4. 연구 측면 공백
- 연구용 XR은 생체분자(ChimeraX, Nanome)와 iMD(NanoVer)에 집중, **표면·결함·반도체 소자 구조(슬랩, 점결함, 계면, 도핑)를 XR에서 다루는 범용 도구는 부재** (추정). OVITO는 결함 분석에 강하나 XR은 glTF 내보내기뿐 [19].
- 독립형 헤드셋 성능 한계(ChimeraX Quest 독립형 100만 삼각형 [11], 실시간 시뮬 수만 원자 [36]) → 대형 초격자·결함 모델은 서버 렌더/LOD 필요 (추정).
- 2D 인터페이스 대비 표준 벤치마크 부재, 재현성(손 조작 기록) 문제 [36].

### 2-5. 접근성·플랫폼 공백
- WebXR 기반만 설치 없이 교차 플랫폼 접근 가능 [36]; 그러나 **iPhone Safari는 WebXR immersive-vr 미지원** (프로젝트 CLAUDE.md 기준, 추정 — 별도 출처 미확인), Quest 브라우저는 Web Speech API 미지원 [45] → 음성은 서버 STT(Whisper 등)로 우회해야 함.
- 카드보드형(컨트롤러 없음, 화면 탭 1개) 입력에 맞춘 분자/결정 뷰어는 확인되지 않음 (추정).

### 2-6. Crystal XR의 포지셔닝 시사점 (조사 결과 기반 제안)
1. **"MP 근거 + 한국어 설명 + 결정학 전용 뷰 명령(밀러면·대칭요소·초격자·d-간격/2θ) + WebXR"** 조합은 비교 대상에 없음 → 핵심 차별점.
2. 생체분자 영역(ChimeraX, Nanome, Mol*)과 경쟁하지 말고 **무기 결정/재료·반도체 교육**에 집중.
3. 확장 방향: 표면 슬랩·점결함·도핑 구조 생성(pymatgen) → XR 표시, NanoVer식 다중 사용자 수업 모드, 회절/스테레오 투영(SingleCrystal 기능 대응).
4. 공식 MP MCP 서버 [29] 채택 고려(유지보수 부담 감소), 단 숫자 출처 표시·검증 규칙 유지(환각 문헌 [67][68]).

---

## 3. 교육 효과 근거 (VR/AR × 결정·공간 화학)

| 연구 | 대상/설계 | 결과 | 근거 강도 |
|---|---|---|---|
| Bejjarapu et al., *J. Chem. Educ.* 2024, 101(3) 973–983 (Crystal Vision) [47][48] | 학부생 85명, 7세션, 강의→VR 전후 퀴즈·설문 | 지식 유지·이해 향상 가능성, 퀴즈 소요시간 크게 감소; 76% "유용한 보조도구", 68% 개념 이해 향상 동의. 후속으로 사용성 장벽 때문에 PC판 2.0(82명) | 중 — 대조군 설계·효과크기는 논문 본문 미확인 |
| Stella et al., *Multimed. Tools Appl.* 2022 [46] | 30명(공학도+일반인), Oculus Go | 사용성 높음(전체 4.67/5), 밀러면·대칭 학습 효과는 직접 측정 안 함; 사전지식 없는 참가자는 대칭·절단면 이해 어려움; 20% 불편감 | 약 — 사용성 위주 |
| Extremera et al., *Crystals* 2020 [49] | VR/AR 브라베 격자·면·방향 환경 | 개발·평가 보고 | 약 (세부 미확인) |
| Holo-MSE (ASEE 2018) [69] | 입문 재료과목, 결정구조·밀러지수 혼합현실 | 공간시각화 예비 결과만, 진행 중 연구 | 약 |
| Dogutan et al., *Acta Cryst. E* 2025 [70] | 3D 프린팅 + VR(Quest 3, Nanome) 구조화학 수업 | 75%가 학습 향상 응답; 대칭요소·점군 이해 개선 보고 | 약 — 자기보고 |
| 분자 기하 VR vs 시뮬 vs 실물모형, *Chem. Teach. Int.* 2020 [71] | 대학 화학, 편의표집 3집단 | **유의차 없음**, VR은 흥미·태도↑ | 중 — 부정적/중립 증거 |
| VR vs 전통·실물모형(공학도), 2025 IEEE 인덱스 연구 [72] | 분자 기하 | VR이 전통 대비 +11.15점, 실물모형 대비 +6.35점(p<0.001) | 설계 불명 (추정 수준) |
| MoleculAR, *J. Chem. Educ.* 2024 [51] | 무료 AR 앱 | 도구 보고(효과 연구 아님) | — |
| 가상기술과 공간능력 메타분석 (DOI 10.1007/s11423-022-10082-3) [73] | 다분야 | 자연과학·공학에서 공간능력 향상 효과 더 큼, AR이 가장 효과적 | 중 |
| Song et al., 화학 가상기술 3수준 메타분석, *Educ. Inf. Technol.* 30 (2025) [74] | 화학 | 효과크기 본문 미확인 | (확인 필요) |
| HMD 사이버멀미 리뷰 [75] | — | HMD가 데스크톱보다 멀미 악화 보고, 학습에 부정적 영향 가능 | 중 |

**종합**: 결정학 VR 교육 연구는 대부분 소규모·사용성·자기보고 중심이며, 데스크톱 3D 대비 **엄밀한 무작위 비교 근거는 부족**. 분자 기하 영역에서는 "유의차 없음"과 "큰 향상"이 혼재. 정서적 효과(흥미·동기)는 일관되게 긍정적. 공간능력이 낮은 학습자가 더 큰 이득을 볼 수 있다는 보고 있음 [76]. → 해커톤 보고서에서는 "VR이 학습을 향상시킨다"보다 **"공간 개념(밀러면·대칭)의 탐색 비용을 낮추고, AI가 설명을 즉시 연결한다"** 는 가설로 제시하고, 소규모 전후 비교 파일럿을 제안하는 것이 안전.

### 3-1. 연구 현장에서의 VR 근거
- O'Connor et al., *Science Advances* 2018: 다중 사용자 iMD-VR(Narupa 전신)에서 메탄의 나노튜브 통과, 나선 방향 전환, 단백질 매듭 묶기 과제를 기존 인터페이스보다 빠르게 수행, 3D 경로·구조 전이에서 이점이 가장 큼 [77][78].
- Deeks/Walters et al., *J. Chem. Inf. Model.* 2020: iMD-VR로 SARS-CoV-2 Mpro–억제제/기질 유연 도킹, 결정구조와 일치하는 모델 생성 [79]; 선행 PLoS One 2020 유연 도킹 [79].
- 재료 사례: 제올라이트 내 촉진제 분자 확산에서 "3점 회전" 운동을 iMD-VR로 발견 [36].
- NanoVer(2026 arXiv): Quest 3/3S 독립형에서 다중 사용자 iMD-XR [35]; JOSS 2025 서버 논문 [34].
- 한계: 2D 대비 표준 벤치마크 부재, 손 조작 재현성, 헤드셋 해상도·무게, 팔 피로 [36].

---

## 4. 출처 목록

1. VESTA 라이선스: https://jp-minerals.org/vesta/en/doc/VESTAli1.html
2. VESTA (IUCr 소프트웨어 디렉터리): https://www.iucr.org/resources/other-directories/software/vesta-3
3. OVITO glTF 문서(VESTA·CrystalMaker VR 내보내기 미발견 근거): https://ovito.org/manual/reference/file_formats/output/gltf.html
4. Materials Studio 2025 What's New: https://www.3ds.com/assets/invest/2025-02/materials-studio-whats-new-2025-ds.pdf
5. BIOVIA License Pack 정책(T27-2025): https://www.3ds.com/support/documentation/t27-2025-biovia-discovery-materials-studio-changes-compatibility-library-policy-licensing
6. Avogadro 2.0.0: https://avogadro.cc/install/versions/v200.html
7. Avogadro 2 주요 기능: https://avogadro.cc/docs/whats-new-in-avogadro-2/major-new-features.html
8. ChimeraX 라이선스: https://www.cgl.ucsf.edu/chimerax/docs/licensing.html
9. ChimeraX 상업 라이선스: https://www.cgl.ucsf.edu/chimera/commercial_license.html
10. ChimeraX VR 문서: https://www.cgl.ucsf.edu/chimerax/docs/user/vr.html
11. ChimeraX Send to Quest / 독립형 계획: https://rbvi.ucsf.edu/chimerax/docs/user/tools/sendtoquest.html , https://www.rbvi.ucsf.edu/chimerax/data/vr-plans-may2023/vr_plans.html
12. ChimeraX mcp 명령: https://rbvi.ucsf.edu/chimerax/docs/user/commands/mcp.html
13. Claude로 ChimeraX 제어(2025.12): https://www.rbvi.ucsf.edu/chimerax/data/claude-dec2025/claude_mcp.html
14. ChimeraX VR 가상 키보드 없음(메일링리스트): https://mail.cgl.ucsf.edu/mailman/archives/list/chimerax-users@cgl.ucsf.edu/thread/OBCOBKCAXB4LB3ZBNL6LRGJWYFCLR3IY/
15. PyMOL 판 비교: https://pymol.org/compare
16. PyMOL 오픈소스 OpenVR: https://docsearch.algolia.com/mcp/docs/repo/schrodinger/pymol-open-source
17. OVITO Pro/Basic: https://ovito.org/manual/ovito_pro.html
18. OVITO 판매/가격: https://ovito.org/sales
19. OVITO glTF 내보내기: https://ovito.org/manual/reference/file_formats/output/gltf.html
20. CrystalMaker 교육 가격: https://crystalmaker.com/cgi-bin/sales/showProducts.cgi?status=edu
21. CrystalMaker 라이선스 유형: https://crystalmaker.com/sales/licence-types/
22. SingleCrystal 5: https://crystalmaker.com/singlecrystal/
23. Free vs Full Mercury: https://www.ccdc.cam.ac.uk/discover/blog/the-difference-between-free-mercury-and-full-licence-mercury/
24. Free Mercury: https://www.ccdc.cam.ac.uk/solutions/software/free-mercury/
25. Jmol (위키백과): https://en.wikipedia.org/wiki/Jmol
26. Jmol 이력(밀러면 슬라이스): https://jmol.sourceforge.net/history/
27. 3Dmol.js 문서: https://3dmol.csb.pitt.edu/doc/ ; ProteinVR: https://pmc.ncbi.nlm.nih.gov/articles/PMC7147804
28. Crystal Toolkit: https://pypi.org/project/crystal-toolkit ; arXiv: https://arxiv.org/abs/2302.06147
29. Materials Project MCP 서버: https://docs.materialsproject.org/services/ml-and-ai-applications/mcp
30. Nanome 가격: https://nanome.ai/pricing/
31. Nanome 학술 라이선스 업데이트: https://nanome.ai/blog/academic-license-update-for-nanome
32. Nanome MARA: https://nanome.ai/mara
33. VentureBeat MARA 출시: https://venturebeat.com/ai/molecular-science-vr-startup-nanome-launches-ai-copilot-mara
34. NanoVer Server (JOSS 2025): https://joss.theoj.org/papers/10.21105/joss.08118
35. NanoVer arXiv 2606.30678: https://arxiv.org/abs/2606.30678
36. Mulholland & Abriata, "Holodeck" 전망, Protein Science 2026: https://pmc.ncbi.nlm.nih.gov/articles/PMC12817468/
37. AI 유도 VR 분자 시뮬: https://arxiv.org/pdf/2409.07189
38. Molecular Rift (JCIM 2015): https://lup.lub.lu.se/search/publication/8539728
39. VRmol (Bioinformatics 2021) GitHub: https://www.github.com/kuixu/VRmol ; https://hub.hku.hk/handle/10722/351420
40. Mol* XR: https://molstar.org/xr
41. RCSB Mol* AR/VR 도움말: https://rcsb.org/docs/3d-viewers/mol*/support-for-immersive-ar-vr
42. MolecularWebXR 프리프린트: https://www.biorxiv.org/content/10.1101/2023.11.01.564623.full.pdf
43. MolecularWeb Universe: https://arxiv.org/abs/2509.04056
44. HandMol: https://www.biorxiv.org/content/10.1101/2023.11.24.568613.full.pdf
45. 음성+LLM 함수호출 AR/VR 분자 그래픽 (arXiv 2603.02901): https://arxiv.org/abs/2603.02901
46. Stella et al. 2022 VR 결정학 교실: https://pmc.ncbi.nlm.nih.gov/articles/PMC9365684/ ; https://link.springer.com/article/10.1007/s11042-022-13410-0
47. Bejjarapu et al. J. Chem. Educ. 2024 (Garg 연구실 소개): https://garg.cee.illinois.edu/2024/02/15/new-publication-on-enhancing-learning-outcomes-for-materials-crystallography-via-virtual-reality/
48. Crystal Vision 학위논문(85명·2.0판): https://www.ideals.illinois.edu/items/128571
49. Extremera et al. Crystals 2020: https://doaj.org/article/4441b57215054fbc98b07f4923a5a208
50. CrystalRoom (App Store): https://apps.apple.com/app/id6759402819
51. MoleculAR: https://web.uvic.ca/~mcindoe/155.pdf ; https://apps.apple.com/app/id1585592102
52. ARChem (RMIT): https://www.rmit.edu.au/news/all-news/2024/june/archem-app
53. ARchemist (NUS): https://uvents.nus.edu.sg/event/18th-steps/module/CS4240/project/3
54. Quest 화학 앱: https://www.meta.com/experiences/the-vr-chemistry-lab/3919613214752680/ , https://www.meta.com/experiences/explayn-chemistry/6113695908674751/ , https://www.meta.com/es-mx/experiences/futuclass-education/3900127736753019/ , https://imex.psu.edu/2024/06/11/featured-experience-molecule-builder
55. ChemCrow: https://www.nature.com/articles/s42256-024-00832-8
56. Coscientist: https://pmc.ncbi.nlm.nih.gov/articles/PMC10733136
57. LLaMP (EMNLP 2025): https://aclanthology.org/2025.emnlp-main.1280
58. LLaMP arXiv: https://arxiv.org/abs/2401.17244v3
59. MatChat: https://arxiv.org/abs/2310.07197
60. MatterChat arXiv: https://arxiv.org/abs/2502.13107
61. MatterChat (LBNL 2026): https://newscenter.lbl.gov/2026/05/18/new-matterchat-model-helps-ai-to-see-the-language-of-science/
62. CrystaLLM: https://pmc.ncbi.nlm.nih.gov/articles/PMC11624194/
63. ChatGPT Materials Explorer: https://hub.jhu.edu/2025/09/19/chatgpt-materials-explorer
64. Schrödinger Release 2025-3 노트: https://www.schrodinger.com/life-science/download/release-notes/release-2025-3/
65. Schrödinger Release 2026-1/2026-2 노트: https://www.schrodinger.com/life-science/download/release-notes/release-2026-1/ , https://www.schrodinger.com/life-science/download/release-notes/release-2026-2/
66. MS Maestro: https://www.schrodinger.com/platform/products/ms-maestro/
67. "Are LLMs Ready for Real-World Materials Discovery?": https://arxiv.org/pdf/2402.05200
68. SCALAR 구조 환각 벤치마크: https://arxiv.org/html/2601.22312
69. Holo-MSE (ASEE 2018): https://peer.asee.org/31189
70. Dogutan et al. Acta Cryst. E 2025: https://journals.iucr.org/e/issues/2025/10/00/oi2021/
71. VR vs 시뮬 vs 모형 (Chem. Teach. Int. 2020): https://www.degruyterbrill.com/document/doi/10.1515/cti-2019-0009/html
72. VR 분자기하 공학도 연구(2025): https://research.tec.mx/vivo-tec/display/AcademicArticleSCO_105007430700
73. 가상기술-공간능력 메타분석: https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2640562020
74. Song et al. 화학 가상기술 메타분석: https://api.crossref.org/works/10.1007%2FS10639-025-13321-1
75. HMD 사이버멀미/학습 관련 리뷰: https://pmc.ncbi.nlm.nih.gov/articles/PMC8294259
76. 낮은 공간능력 학습자 이득(데스크톱 VR): https://pmc.ncbi.nlm.nih.gov/articles/PMC8886867 (추정 — 검색 요약 기반, 본문 미확인)
77. O'Connor et al. Sci. Adv. 2018: https://pmc.ncbi.nlm.nih.gov/articles/PMC6025904
78. 동 arXiv: https://arxiv.org/abs/1801.02884v1
79. Deeks/Walters et al. JCIM 2020 (Mpro iMD-VR): https://research-information.bris.ac.uk/en/publications/interactive-molecular-dynamics-in-virtual-reality-is-an-effective/

### 확인 한계
- 상용 제품 가격(Materials Studio, CrystalMaker 개별가, ChimeraX 상업가)은 공개 페이지에서 정확히 확인 불가.
- Nanome MARA 기능·도구 수는 회사 자료 기반(독립 검증 없음).
- 교육 효과 연구 다수는 초록·학위논문 요약만 확인, 효과크기·통계 미확인.
- "XR+AI+무기결정 통합 도구 부재"는 검색 범위 내 결론(추정).
