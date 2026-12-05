# POSTECH 반도체공학과(SEMI)·반도체대학원(GSST) 강의계획서 분석 — AI+XR 구조 시각화 관점

- 자료: PLMS 강의계획서 17건(이미 내려받은 `syl_SEMI.json`), SEMI 14건 + GSST 3건. 연락처(이메일·전화)는 원문에서 지워져 있고 이 문서에도 넣지 않았다.
- 개설 학기는 계획서가 올라온 학기 기준이다(2026-1·2026-2가 대부분이고, SEMI421·524·561·562·621은 2025년 계획서). 매년 같은 학기에 열린다는 보장은 없다.
- 학년은 학수번호 백의 자리(2xx→2학년, 3xx→3학년, 4xx→4학년, 5xx+→대학원)와 선수과목으로 짐작한 값이다(판단).
- **(판단)** 표시는 계획서에 직접 적혀 있지 않고 분석자가 추정한 내용이다.

## 1. 과목 개요표

| 과목(코드·이름) | 학부/대학원(추정 학년) | 개설 학기 | 교수(연구실 홈페이지) | 교재(+장) | 구조 관련 주차·장 | 실습·과제 형태 | 선수과목 | 출처 |
|---|---|---|---|---|---|---|---|---|
| SEMI202 반도체를 위한 물리 (전필, 영어) | 학부(2학년) | 2026-2 | 이병훈 (http://eesl.postech.ac.kr) | 강의노트. 참고: Beiser *Concepts of Modern Physics*, Pierret *Advanced Semiconductor Fundamentals*, Streetman *Solid State Electronic Devices* (장 번호 없음) | 4주 Crystal Binding & Energy Band, 5주 Bloch 정리·유효질량, 6주 상태밀도, 9주 진성/외인성 반도체, 11주 도핑·이동도 | 과제 10%, 중간 35%, 기말 50%, 출석 5%. PPT 강의 | SEMI100 학과입문 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15964 |
| SEMI203 반도체 소자 I (전필, 한국어) | 학부(2학년) | 2026-1 | 이병훈 (http://eesl.postech.ac.kr) | Streetman & Banerjee *Solid State Electronic Devices* 7판(2015). 참고: Anderson, Pierret (주차별 장 표기 없음) | 2–3주 반도체 소재·에너지 밴드, 5–6주 PN 접합, 9주 접촉(Contacts), 11–12주 MOS 커패시터, 13–15주 장채널/단채널 MOSFET | 과제 30%, 중간·기말 각 30%, 출석 10%, Q&A 10% | SEMI100 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14905 |
| SEMI206 반도체소재개론 (전필, 영어) | 학부(2학년) | 2026-2 | 송재용 (https://sites.google.com/view/hintlab) | Rockett *The Materials Science of Semiconductors*(2008), Gupta *Advanced Semiconducting Materials and Devices*(2016), Callister *MSE* 10판(2020) (장 표기 없음) | 1–2주 결정 격자·결정 성장(벌크/박막), 3–5주 원자구조와 결함(0D/1D/2D), 6–8주 표면·계면, 확산, 상변화, 14–15주 구조·현미경 분석 | 중간 35, 기말 35, 출석 10, 퀴즈 20(팝퀴즈). PPT 강의 | SEMI100 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15979 |
| SEMI208 반도체집적공정개론 II (전필, 한국어, 2-2-3) | 학부(2학년) | 2026-2 | 이지원 (https://pixellab.postech.ac.kr) | 교재 없음. 참고: Wolf & Tauber *Silicon Processing for the VLSI Era* 1–3권, May *Fundamentals of Semiconductor Manufacturing*, Sentaurus TCAD 매뉴얼 | 2주 CMOS 공정 집적, 3주 CMOS·TEG 레이아웃, 4·6주 TCAD로 MOSFET·NINT CMOS 공정 모사, 5·9주 SEM 물리분석, 8–9주 180nm급 첨단 MOSFET 공정, 13주 DRAM/NAND/CIS 공정 | **실습 100%**: NINT 팹 출입, 레이아웃, Sentaurus TCAD, SEM, PN 다이오드·MOSCAP·NMOS/PMOS·인버터/링오실레이터 측정, TCAD 대 측정 비교, 텀프로젝트 발표 | SEMI207 집적공정개론 I(캡스톤디자인) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15977 |
| SEMI321 반도체 소자 II (전선, 한국어) | 학부(3학년) | 2026-1 | 백록현 (https://team.postech.ac.kr) | Yuan Taur *Fundamentals of Modern VLSI Devices*(2–5장). 참고: Colinge *FinFETs and Other Multi-Gate Transistors* | 2–4주 MOSFET(2·3장), 5–6주 CMOS 설계(4장, halo 등), 9주 SOI, 10–11주 strain·HKMG, 11–13주 FinFET(14nm)·GAA(5nm), 14주 저차원 소자(TMDC, CNT, 그래핀) | 과제 30%, 중간·기말 각 30%, 출석 10%. 수강생 토론·발표 | EECE211 반도체전자공학 I, SEMI203 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14910 |
| SEMI322 메모리 소자/공정 (전선, 한국어) | 학부(3학년) | 2026-1 | 정성웅 (https://impd.postech.ac.kr/) | Shimeng Yu *Semiconductor Memory Devices and Circuits*(CRC, 2022) (장 표기 없음) | 3–7주 DRAM 소자·공정 집적, 9–10주 SRAM, 11–12주 NAND flash, **13–14주 3D NAND 공정 집적**, 15주 PRAM·MRAM | 중간 40, 기말 40, 과제·참여 20 | EECE211, SEMI100, SEMI203 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14911 |
| SEMI362 반도체소재분석 (전선, 영어) | 학부(3학년) | 2026-2 | 최시영 (https://aefi.postech.ac.kr) | 강의노트. 참고: Leng *Materials Characterization*(2008), Brandon & Kaplan *Microstructural Characterization*, Cahn 외 Vol.2A/B, Brundle *Encyclopedia of Materials Characterization* | 3–5주 XRD(결정학, 분말·단결정·박막), 6주 XRR·RSM, 9–11주 XPS/XAS/EELS/ARPES, 13–14주 SEM→TEM/STEM 원자 분해능, 15주 STM/AFM/SCM/SSRM | 참여 10, 퀴즈·과제·프로젝트 30, 중간·기말 각 30 | 명시 없음 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15975 |
| SEMI363 BEOL/패키징 (전선, 한국어) | 학부(3학년) | 2026-1 | 송재용 (https://sites.google.com/view/hintlab) | 강의자료. 참고: Shacham-Diamand *Advanced Nanoscale ULSI Interconnects*, Lau *Semiconductor Advanced Packaging*, Tummala, Lu & Wong | **1–5주 BEOL 소재·구조·공정**, 6–7주 와이어본딩·플립칩·TAB, 9–10주 FI/FO, WLP/PLP, 칩 적층, 11–12주 인터포저, 브리지, 마이크로범프, 하이브리드 본딩 | 중간·기말 각 30, 출석 10, **텀프로젝트 30**(패키징·BEOL 이슈 검토 후 해법 제안·발표) | SEMI100, SEMI206(필수) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14917 |
| SEMI421 나노 전자 소자 (전선, 영어) | 학부(4학년) | 2025-1 | 김세영 (http://ace.postech.ac.kr) | 최신 논문·강의자료. 참고: Davies *The Physics of Low-Dimensional Semiconductors*, Datta *Quantum Transport* | 2주 More Moore, **3–6주 2D 전자소재·물리·소자**, 7·9주 신개념 로직 소자, 11–13주 아날로그·AI 컴퓨팅 소자, 14주 NEMS·첨단 패키징 | 중간 35, 기말 40, **텀프로젝트 25** | EECE211, SEMI100, SEMI203 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12638 |
| SEMI422 양자 소자 및 컴퓨팅 (전선, 영어) | 학부(4학년) | 2026-1 | 이문주 (https://sites.google.com/view/postechquantum) | Foot *Atomic Physics*, Scully & Zubairy *Quantum Optics* | 결정 구조 주제는 거의 없음. 이준위 원자, 공진기 QED, 이온 트랩, 조셉슨 접합·초전도 큐비트 | 과제 100%, 이론 강의 | 계획서 문구: 일반물리, 기초 양자역학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14918 |
| SEMI524 반도체박막물성학 (전선, 영어) | 대학원(학부 고학년 수강 가능, 판단) | 2025-1 | 송재용 (https://sites.google.com/view/hintlab) | 강의자료·참고문헌은 수업 중 제공 | 1–2주 박막 성장, 3–6주 표면·확산·박막 내 반응, 7–11주 박막 역학(응력), 11–14주 전기·열 물성, 14–15주 EM/TM·계면 파괴 | 중간 40, 기말 40, 출석 20. 이론 강의·토론 | SEMI202, SEMI323, SEMI208, SEMI206 (계획서 4항에는 "없음") | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12632 |
| SEMI561 반도체 공정 심화 (전선, 영어) | 대학원 | 2025-2 | 강대환 (홈페이지 없음) | 강의노트(주차별 참고문헌) | 1–3주 DRAM 소자·공정, 4–5주 NAND, 6–7주 로직, 9–10주 전력반도체, 11주 진공·글로 방전, 12주 첨단 노광·식각, 13·15주 금속 공정, 14주 세정·CMP | 출석 30, 중간 30, 기말 40 | 명시 없음 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13783 |
| SEMI562 박막공정 (전선, 영어) | 대학원 | 2025-1 | 정성웅 (https://impd.postech.ac.kr/) | 강의노트. 참고: Smith *Thin Film Deposition*, Chapman *Glow Discharge Processes*, Borichevsky *Vacuum Technology*, 최시영 외 *박막공학 기초*(2019) | 2주 박막과 벌크 차이(표면에너지와 결정구조의 관계), 3주 절연박막(isolation, ILD, IMD, 하드마스크), 9–10주 PVD, 금속박막(게이트, 실리사이드, 배선), 11–13주 CVD/ALD, 15주 플라즈마 식각·증착 | 과제 20, 중간 30, 기말 40, 출석 10. **14주 화학반응 시뮬레이션** | SEMI208 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12633 |
| SEMI621 위상물질 정보소자 (전선, 영어) | 대학원 | 2025-1 | 오명철 (https://molab.postech.ac.kr) | 강의노트. Shen *Topological Insulators*, Ezawa *Quantum Hall Effects*, Bernevig *Topological Insulators and Topological Superconductors* | 1–3주 밴드 이론·강결합(그래핀, 2D 반도체), Berry 위상·곡률, 4–7주 SSH 모델, 양자홀, Haldane·Kane-Mele·BHZ 모델, bulk-boundary 대응, 9–10주 3D 위상절연체·위상 준금속, 14–15주 위상 FET·PN 접합 | 과제 55, 기말 리포트 40, 출석 5 | SEMI202 (양자역학, 응집물질 또는 물리전자 기초) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13013 |
| GSST521 원자구조해석 (전선, 영어, 3-1-3) | 대학원(박사·통합과정 우선) | 2026-1 | 최시영, 신소재공학과 (https://aefi.postech.ac.kr) | PPT·핸드아웃. 참고: Williams & Carter *Transmission Electron Microscopy*, 신기삼 외 *투과전자현미경 이론과 응용*, 이정용 *기초전자현미경* | 단위포·평면군·공간군 결정, 3주 시료 틸트와 Kikuchi 패턴, 4–6주 SAED/CBED와 회절 시뮬레이션, 7–8주 BF/DF, 9–11주 HRTEM과 시뮬레이션, 12–14주 HR-STEM, ab-initio 기반 STEM 해석, 전위 등 결함 구조 | 실습 30, 중간(또는 텀페이퍼) 30, 기말(또는 발표) 30, 출석 10. **실제 TEM(JEOL 2100F, Hitachi) 자가훈련으로 사용자 자격 취득** | 명시 없음(TEM을 직접 다룰 학생 권장) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15192 |
| GSST690I 특론: 반도체 소자 수치 해석 입문 (전선, 영어) | 대학원 | 2026-1 | 윤철현, 미래 반도체 시스템 융합 연구센터 (홈페이지 없음) | 교재 없음. 참고: **Selberherr *Analysis and Simulation of Semiconductor Devices***(주차별 장 대응), Sze & Ng, Streetman | 2주 포아송 방정식(1장–2.1), 6주 캐리어 농도(2.4), 7주 이동도·재결합 모델(4.1–4.2), 8–10주 격자·메시·FDM/FEM(6장), 13주 PN 접합 전위, MOSFET 예제(9장), 14주 FinFET·GAA·2D 소자 TCAD 흐름 | 과제 40, 프로젝트 40, 기타 20(시험은 과제·시뮬레이션 실습으로 대체 가능). **MATLAB/Python 예제 코드**, 1D 포아송 솔버 구현, 메시 수렴 분석 | 계획서 문구: 반도체 물리, 미분방정식·벡터 미적분, MATLAB 또는 Python 권장 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15398 |
| GSST690O 특론: 최신 반도체 소자 및 특성 이해 (전선, 영어) | 대학원 | 2026-2 | 백록현 (https://team.postech.ac.kr) | 지정 교재 없음 | 1주 평면 FET 한계, 2주 노드별 FinFET 변천, 3주 FinFET 공정(Fin/PC/SD/RPG+RMG/CNT), 4주 성능 조절 요소, 5주 FinFET 표준셀(DTCO), 6주 GAA 나노시트, CFET, NAND·DRAM 셀 | 리포트·과제 100%. 리포트 기반 토의 | 반도체 소자 I/II 수준 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16428 |

## 2. 과목별 "3D 공간 이해가 어려운 개념"

### SEMI202 반도체를 위한 물리
- **결정 결합과 다이아몬드/섬아연석 구조**: 4주 "Crystal Binding and Energy Band"와 강의목표의 "semiconductor crystals". Si·GaAs 사면체 결합을 다룰 것으로 본다(판단).
- **에너지 밴드, E-k, 브릴루앙 영역, 유효질량**: 4–5주(Bloch 정리, 유효질량). 등에너지면이 비등방 타원체라는 점은 3D로 보는 편이 쉽다(판단).
- **상태밀도**: 6주. k-공간 구껍질을 세는 개념이라 3D 시각화가 도움이 된다(판단).
- **도핑, 도너·억셉터 준위**: 9주 진성/외인성 반도체, 11주 도핑. 격자 안의 치환 원자와 밴드 다이어그램을 함께 보여 주기 좋다(판단).

### SEMI203 반도체 소자 I
- **반도체 결정과 에너지 밴드**: 2–3주. Streetman 1–3장(결정 구조, 밀러 지수, 밴드)에 해당할 것으로 본다(판단).
- **p-n 접합 공핍층**: 5–6주.
- **금속-반도체 접촉(쇼트키·옴 접촉) 밴드 정렬**: 9주.
- **MOS 커패시터 단면과 반전층**: 11–12주.
- **MOSFET 단면, 단채널 효과**: 13–15주.
- 계획서에는 주제명만 있고 장 번호는 없다.

### SEMI206 반도체소재개론 (구조 비중이 가장 큰 학부 과목)
- **결정 격자, 밀러 지수, 결정 성장(벌크·박막)**: 1–2주.
- **점·선·면 결함(공공, 침입형, 전위, 결정립계·적층결함)**: 3–5주 "Atomic structure and defects (0D, 1D, 2D)". 전위선과 버거스 벡터처럼 3D로 이해하기 어려운 대표 개념이다.
- **표면·계면 구조, 확산 경로**: 6–8주.
- **상변화(결정↔비정질)**: 6–8주. PRAM 소재와도 이어진다(판단).
- **구조 분석(XRD·현미경)**: 14–15주.
- 교재 Callister의 결정 구조 장이 XR 단위포 시각화와 직접 맞는다(판단).

### SEMI208 반도체집적공정개론 II
- **CMOS 공정 흐름 단면(웰, STI, 게이트, 스페이서, S/D, 실리사이드, 콘택)**: 2·5주. TCAD 공정 모사는 6주.
- **레이아웃(2D 마스크)과 3D 소자 구조의 대응**: 3주 TEG 레이아웃. 학생이 마스크와 단면을 오가며 추론해야 해서 어렵다(판단).
- **DRAM, NAND, CIS 공정 단면**: 13주.
- **TCAD 결과(도핑 분포, 전위 분포)의 2D/3D 해석**: 4·6·14주.

### SEMI321 반도체 소자 II
- **MOSFET 2D 정전기, halo·LDD 도핑 분포**: 2–6주(Taur 2–4장).
- **SOI 구조 단면**: 9주.
- **변형(strain) 공학, 응력 방향과 결정 방위**: 10주. 웨이퍼 방위와 채널 방향(<110>)을 다룰 것으로 본다(판단).
- **HKMG 게이트 스택 계면**: 10–11주.
- **FinFET, GAA 3D 구조**: 11–13주. XR이 가장 잘 맞는 주제다.
- **2D 소재(TMDC, 그래핀) 원자 구조, CNT**: 14주.

### SEMI322 메모리 소자/공정
- **DRAM 셀(매립 워드라인, 커패시터)의 3D 적층**: 3–7주.
- **SRAM 6T 셀 배치**: 9–10주.
- **NAND 플래시 플로팅게이트·차지트랩 구조**: 11–12주.
- **3D NAND 수직 채널, 워드라인 적층, 계단(staircase)**: 13–14주. 계획서에 "3D"가 명시돼 있다.
- **PRAM 상변화 결정구조, MRAM MTJ 적층**: 15주.

### SEMI362 반도체소재분석
- **역격자, 브래그 조건, 에발트 구**: 3–4주(XRD와 결정학).
- **박막 XRD, XRR, 역공간 맵(RSM)**: 5–6주. 에피 박막의 변형과 역공간을 3D로 보여 주기 좋다(판단).
- **ARPES와 밴드 구조(E-k)**: 11주.
- **TEM/STEM 원자 분해능 영상과 결정 방위(zone axis)**: 13–14주.
- **STM/AFM 표면 원자 배열**: 15주.

### SEMI363 BEOL/패키징
- **배선(BEOL) 다층 적층(Cu 다마신, 비아, low-k, 배리어)**: 1–5주. 계획서에 "BEOL 소재/구조"가 명시돼 있다.
- **플립칩, 와이어본딩 3D 배치**: 6–7주.
- **팬아웃, WLP, 칩 적층(TSV)**: 9–10주.
- **인터포저, 브리지, 마이크로범프, 하이브리드 본딩 계면**: 11–12주.
- 패키지 단면을 손으로 돌려 보는 XR 수요가 클 것으로 본다(판단).

### SEMI421 나노 전자 소자
- **2D 소재 원자구조(그래핀, MoS₂ 등), 반데르발스 적층**: 3–6주.
- **신개념 로직 소자 구조**: 7·9주. 내용 미기재.
- **NEMS, 첨단 패키징**: 14주.
- 계획서는 주제명 수준이다. 세부는 최신 논문에 의존한다.

### SEMI422 양자 소자 및 컴퓨팅
- 계획서가 원자물리와 양자광학 중심이다. 결정·소자 구조 주제는 거의 없다.
- **조셉슨 접합(초전도체/절연막/초전도체) 적층**: 후반부. 3D 구조 수요는 낮다(판단).
- **이온 트랩 전극 배치**: 3D 시각화 여지가 조금 있다(판단).

### SEMI524 반도체박막물성학
- **박막 성장 모드(Frank-van der Merwe, Volmer-Weber, Stranski-Krastanov)**: 1–2주. 성장 모드 이름은 판단으로 보탠 것이다.
- **표면 재구성, 확산 경로, 계면 반응**: 3–6주.
- **박막 응력, 격자 불일치, 변형**: 7–11주. 에피 계면의 미스핏 전위를 시각화할 수 있다(판단).
- **EM(전자이동) 보이드와 계면 파괴**: 14–15주.

### SEMI561 반도체 공정 심화
- **DRAM, NAND, 로직, 전력소자 공정 집적 단면**: 1–10주. 각 2–3주씩 배정돼 있다.
- **고종횡비 식각, 노광 패턴 단면**: 12주.
- **금속 배선과 CMP 후 평탄도**: 13–15주.
- 세부 주제는 계획서에 없다.

### SEMI562 박막공정
- **표면에너지와 결정구조(결정면별 표면)**: 2주. 계획서 개요에 "박막의 표면 에너지와 결정구조의 관계"가 명시돼 있다.
- **소자 분리(isolation), ILD/IMD 적층 단면**: 3주.
- **게이트, 실리사이드, 배선 금속박막**: 10주.
- **ALD 자기제한 반응과 고종횡비 구조의 균일 피복(conformality)**: 11–13주.
- **플라즈마 식각·증착 단면 프로파일**: 15주.

### SEMI621 위상물질 정보소자
- **그래핀·2D 반도체 격자와 강결합 밴드, 디랙 원뿔**: 1–3주.
- **브릴루앙 영역의 Berry 곡률과 위상 불변량**: 1–7주. 추상적인 k-공간 3D 개념이라 시각화 가치가 크다(판단).
- **3D 위상절연체 표면 상태, 위상 준금속(Weyl 점)**: 9–10주.
- **Majorana 나노와이어 구조**: 11–13주.

### GSST521 원자구조해석
- **단위포, 평면군·공간군 결정**: 강의목표. 공간군 대칭 요소를 3D로 보여 주는 기능이 바로 쓰인다.
- **역격자, 회절 패턴, Kikuchi 선, 시료 틸트(zone axis 맞추기)**: 3–6주. 3D 방위 감각이 핵심인 주제다.
- **HRTEM/STEM 원자 열(atomic column) 투영과 시뮬레이션**: 9–14주.
- **전위 등 결함 구조와 나노소재**: 강의목표.
- 결정 모델을 특정 방위에서 투영해 보는 XR 기능과 잘 맞는다(판단).

### GSST690I 반도체 소자 수치 해석 입문
- **도핑 분포에 따른 공간전하·전위 분포**: 2주.
- **PN 접합 전위, MOSFET 전류 흐름 해석**: 13주.
- **2D/3D 메시와 유한요소 분할**: 8–10주.
- **FinFET, GAA, 2D 소자의 TCAD 구조**: 14주. 계산 결과(전위·전류밀도장)를 소자 구조 위에 3D로 겹쳐 보는 활용이 가능하다(판단).

### GSST690O 최신 반도체 소자 및 특성 이해
- **평면 FET에서 FinFET, GAA 나노시트, CFET로 가는 구조 변천**: 1–2·6주.
- **FinFET 공정 단계(Fin, PC, S/D 에피, 대체 게이트 RPG+RMG, 콘택)**: 3주.
- **표준셀 레이아웃과 3D 소자의 대응(DTCO)**: 5주.
- **GAA 기반 NAND, DRAM 셀**: 6주.
- 계획서가 6개 대주제로만 짧게 적혀 있다.

## 3. 과목 간 요약

**반복되는 개념**
- **결정 구조, 밴드**: SEMI202 → SEMI203 → SEMI206 → SEMI362·GSST521 → SEMI621. 결정 결합과 밴드, 브릴루앙 영역, 역격자가 물리·소재·분석 과목 전반에 다시 나온다.
- **결함, 표면·계면**: SEMI206(0D/1D/2D 결함, 표면·계면) → SEMI524(박막 계면, 확산, 응력) → SEMI562(표면에너지와 결정구조) → GSST521(전위 영상).
- **MOSFET, FinFET, GAA 3D 구조**: SEMI203 → SEMI321 → GSST690O, GSST690I(14주). SEMI208·SEMI561에서는 공정 측면으로 다룬다. 학부 3학년부터 대학원까지 가장 자주 나오는 3D 주제다.
- **메모리 셀 적층(DRAM, 3D NAND)**: SEMI208(13주), SEMI322(13–14주 3D NAND), SEMI561(1–5주), GSST690O(6주).
- **박막 증착·식각 단면, 배선(BEOL)**: SEMI562, SEMI561, SEMI363, SEMI524.
- **2D 소재(그래핀, TMDC)**: SEMI321(14주), SEMI421(3–6주), SEMI621(1–3주).

**선수과목 연쇄(계획서 기재 기준)**
- SEMI100 학과입문 → SEMI202 / SEMI203 / SEMI206 (2학년 전필)
- SEMI203(+EECE211) → SEMI321, SEMI322, SEMI421
- SEMI206 → SEMI363(필수 명시)
- SEMI207 → SEMI208 → SEMI562
- SEMI202 + SEMI206 + SEMI208 + SEMI323 → SEMI524
- SEMI202 → SEMI621
- SEMI203/SEMI321 → GSST690O(계획서 문구: "반도체 소자 I/II에 준하는")

**소프트웨어·시뮬레이션·실습을 명시한 과목**
- **SEMI208**: Sentaurus TCAD(공정·소자 모사), NINT 클린룸 팹 실습, SEM 분석, PN·MOSCAP·MOSFET·인버터 측정. 성적이 실습 100%다.
- **GSST690I**: TCAD 개념, MATLAB/Python 예제 코드, 1D 포아송 솔버 구현 프로젝트.
- **GSST521**: 회절·HRTEM·STEM 시뮬레이션, ab-initio 계산, 실제 TEM(JEOL 2100F, Hitachi) 장비 자격 취득.
- **SEMI562**: 14주 화학반응 시뮬레이션.
- **SEMI362**: 퀴즈·과제·프로젝트 30%(소프트웨어 명시는 없음).
- **텀프로젝트·발표형**: SEMI363, SEMI421, GSST690I.
- **리포트·과제 100%**: GSST690O, SEMI422.
- 나머지 과목은 시험 중심 이론 강의다.

**XR 도구 기획 시사점(판단)**
- 학부 2학년 전필(SEMI202, SEMI203, SEMI206)의 결정 격자, 결함, 밴드 주차가 가장 넓은 수요층이다. 현재 Crystal XR(Materials Project 단위포, 밀러면, 대칭)이 그대로 쓰일 수 있다.
- 3학년 이상과 대학원은 결정보다 FinFET/GAA, 3D NAND, BEOL 적층 같은 소자·공정 단면 구조 비중이 크다. 결정 뷰어를 소자 단면·적층 모델로 넓히는 것이 다음 단계가 된다.
- 연구 측면에서는 GSST521(zone axis 투영, 회절)과 SEMI362(역공간, RSM)가 결정 모델과 실험 데이터를 이어 볼 수 있는 접점이다.
- 계획서가 얇은 과목은 GSST690O, SEMI421, SEMI561, SEMI422다. 주제명만 있어서 실제 수업 내용은 교수 인터뷰로 확인할 필요가 있다.
