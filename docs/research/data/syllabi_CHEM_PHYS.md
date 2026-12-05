# POSTECH 화학과(CHEM)·물리학과(PHYS) 강의계획서 분석: 원자·결정·분자·표면·결함 구조 관점

- 자료: PLMS 강의계획서 21건(CHEM 13, PHYS 8). 미리 내려받은 `syl_CHEM.json`, `syl_PHYS.json`만 사용했고 다시 수집하지 않았다.
- 개설 학기 표기: `sem 10` = 1학기, `sem 20` = 2학기. 연도는 계획서에 적힌 연도다(일부는 2025년판).
- 학부·대학원 구분은 학수번호로 정했다(1xx–4xx 학부, 5xx 이상 대학원). 추정 학년은 번호 첫 자리 기준이다.
- 연락처(이메일·전화)는 원문에서 이미 지워져 있고, 이 문서에도 넣지 않았다. 교수 이름과 공개된 연구실 홈페이지만 적었다. 조교 이름도 적지 않았다.
- **(판단)** 표시는 계획서에 없는 분석자 의견이다. 그 외 내용은 계획서에서 확인한 근거다.

---

## 1. 과목 개요표

| 과목(코드·이름) | 학부/대학원(추정 학년) | 개설 학기 | 교수(연구실 홈페이지) | 교재(+장) | 구조 관련 주차·장 | 실습·과제 형태 | 선수과목 | 출처 URL |
|---|---|---|---|---|---|---|---|---|
| CHEM101 일반화학I (기초필수) | 학부(1학년) | 2026-2학기 | 조승환 (http://chogroup.postech.ac.kr/) | Oxtoby/Gillis/Campion, *Principles of Modern Chemistry* 8e: Ch.1,3,4,5,6,12,13,14,18 | 2주 Ch.3 원자껍질·고전적 결합 모형, 4–5주 Ch.5 양자역학과 원자구조(오비탈), 6–7주 Ch.6 양자역학과 분자구조(MO, 혼성), 15주 응용(단백질 구조 기반 신약개발) | 숙제, 퀴즈, 중간·기말 (학점 3-1-3, 연습 1시간 포함) | 고교 화학 I·II 또는 Remedial course | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15615 |
| CHEM211 물리화학I (전공필수) | 학부(2학년) | 2026-2학기 | 심지훈 (http://dmft.postech.ac.kr/) | McQuarrie & Simon, *Physical Chemistry: A Molecular Approach*: Ch.1–9, 12–13 | W3 3D 상자 속 입자·축퇴, W5 강체회전자·구면조화함수, W6 수소원자 각부분 해와 오비탈 모양, W10–11 LCAO-MO·이핵/동핵 이원자 MO 도표(Ch.9), W11–12 대칭조작·점군·지표표·분자진동(Ch.12), W13–15 회전·진동·라만·전자 분광(Ch.13) | 격주 퀴즈 6회 20%, 판서 발표(W9~, 1인 10분) 20%, 중간·기말 각 30%. 수요일 수업에 Python(NumPy/Matplotlib) 시각화 데모(W1 설치, W4 조화진동자) | 공식 선수과목 없음. 고전·양자역학, 미적분, 선형대수, 미분방정식 지식 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15601 |
| CHEM231 나노화학개론 (전공선택) | 학부(2학년) | 2026-2학기 | 김성지 (http://www.nanotrio.com/) | 강의 노트(Hand-outs). 참고서: Kuno, Cao, Ozin 등 | WK1 구조와 길이 척도, WK8–10 양자점·금속 나노입자·풀러렌·탄소나노튜브·리소그래피, WK11–15 응용(나노플라즈모닉스, 나노 자성, 스핀트로닉스) | 중간·기말 각 35%, 숙제/프로젝트 발표 20% | 일반화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15626 |
| CHEM311 물리화학II (전공필수) | 학부(3학년) | 2026-1학기 | 류순민 (http://sunryu.postech.ac.kr/) | McQuarrie & Simon (같은 책; 통계역학·열역학·반응속도 부분) | W1 양자역학 복습, W2 분자분광·NMR. 나머지(W3–14)는 기체·분배함수·열역학·상평형·반응속도라서 구조와의 관련이 약함 | 숙제 25%(일부는 Matlab 필요), 중간시험 2회·기말 각 25% | 물리화학I, 양자역학 또는 교수 허가 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14869 |
| CHEM331 무기화학 (전공필수) | 학부(3학년) | 2026-1학기 | 이인수 (http://npml.postech.ac.kr/) | (참고) Miessler & Tarr, *Inorganic Chemistry* 5e | W1 원자구조·단순 결합론(Ch.2–3), W2–3 대칭과 군론(Ch.4), W4–5 분자 오비탈(Ch.5), W6–11 배위화학 I–IV(Ch.9–12), W13 결정성 고체(Ch.7), W14 유기금속 반응·촉매(Ch.13–15) | 숙제 10%, 출석 10%, 중간·기말 각 40%, W15 논문 5분 발표 | 일반화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14868 |
| CHEM342 기기분석 (전공선택) | 학부(3학년) | 2025-2학기 | 최창혁 (https://www.ecatlab.com/) | Skoog/Holler/Crouch, *Principles of Instrumental Analysis* 7e | 구조와 직접 관련된 주차는 거의 없음. 후반부 광학기기, FT 광학측정 정도 | 퀴즈 35%, 시험 3회 각 15%, 숙제 15% | 화학분석(CHEM243) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13701 |
| CHEM510 양자화학 (전공필수) | 대학원(학부 고학년 수강 가능) | 2026-1학기 | 주태하 (http://femto.postech.ac.kr/) | Levine, *Quantum Chemistry* 7e | W5 강체회전자, W6 각운동량, W7 수소원자, W10 분자 대칭·군론, W11 이원자 MO, W12 다원자 분자 ab initio, W13 분자 전자구조, W14 엑시톤·분자 조립체·고체, W15 분자의 양자화학 계산 | 숙제·출석 30%, 중간 30%, 기말 40%. Matlab 과제, 양자화학 소프트웨어 계산 실습 | 고전·양자역학, 미적분, 선형대수, 미분방정식 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14878 |
| CHEM531 고등무기화학I (전공필수) | 대학원 | 2026-1학기 | 서대하 (홈페이지 미기재) | 지정 교재 없음. 참고: Albright/Burdett/Whangbo *Orbital Interactions in Chemistry*, Hoffmann *Solids and Surfaces* | (주차 미표기, 순서만 있음) 이원자 결합 → 대칭조작·점군·표현·지표표·SALC → 전이금속 착물의 σ/π 결합·진동분광 → 전자분광·Tanabe–Sugano 도표·대칭 낮춤·Hückel → 고체의 결합·전자 성질 | 시험 2회 각 30%, 발표 30%, 출석·참여 10% | 무기화학, 물리화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14979 |
| CHEM532 고등무기화학II (전공선택) | 대학원(학부 4학년 권장) | 2025-2학기 | 황승준 (https://www.hwanggroup.org/) | 지정 교재 없음. 참고: *Exploring Chemistry with Electronic Structure Methods*, Hartwig *Organotransition Metal Chemistry* 등 | W2 리간드 치환, W3 산화적 첨가·환원적 제거, W4 σ-결합 메타테시스·이동 삽입, W5 카벤·메탈로사이클, W9–10 핵심 반응 메커니즘. DFT 실습 I–VI: 구조 최적화, 진동수, 전이상태, IR/UV/NMR 분광 시뮬레이션, MO 그림 | 개인 노트북으로 DFT 계산 실습(클러스터 사용), 프로젝트 초록 10%와 JACS Communication 형식 최종보고서 25%, DFT 숙제 10%, 챕터 리뷰 발표 25%, 중간 30% | 학부 무기·유기화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13693 |
| CHEM618C ST: X-ray and Electron Spectroscopy (전공선택) | 대학원 | 2026-2학기 | Anders Nilsson (홈페이지 미기재) | Stöhr, *The Nature of X-rays and their Interaction with Matter*, 강의 슬라이드·논문 | 진도표 없음. 강의목표에 내각 준위 생성·붕괴, 선택규칙, 편광 의존성, 공명 기법, 표면·촉매·전기화학·액체 연구 적용, 방사광·X선 레이저 활용이 있음 | 배점 10/50/40(항목 대응 불명확) | 고급 물리화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=16417 |
| CHEM619 나노화학 (전공선택) | 대학원 | 2026-1학기 | 김성지 (http://www.nanotrio.com/) | 지정 교재 없음. 참고: Cao, Ozin | WK4–8 양자점·금속 나노구조·풀러렌·CNT·리소그래피, WK9–15 응용(플라즈모닉스, 나노 전자소자, 나노 자성, 스핀트로닉스). CHEM231의 대학원판 | 프로젝트 발표 40%, 기말 50%, 출석 10% | 일반화학(권장: 물리화학, 무기화학) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14988 |
| CHEM621 유기금속화학 (전공선택) | 대학원 | 2026-2학기 | 김현우 (https://lexontkfu.wixsite.com/scnspostech) | 최신 논문. 참고: Hegedus, *Transition Metals in the Synthesis of Complex Organic Molecules* 2e | 9–10월 강의, 이후 논문 발표. 주제: 비대칭 수소화, C–H 활성화, 금속-비닐리덴, 알카인 활성화, 엔아인 고리이성질화, π-알릴 착물 | 발표·최종보고서 80%, 출석 25%(원문 합계가 100%를 넘음) | 유기·무기·물리화학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15607 |
| CHEM634 고체화학 (전공선택) | 대학원 | 2026-2학기 | 최희철 (http://choigroup.wix.com/nmrl) | Smart & Moore, *Solid State Chemistry: An Introduction* 4e(편집 PDF 제공). 참고: Kittel(결정구조·격자), Callister(고체 결합), Atkins(고체 표면) 등 | W1–3 대칭과 쌓임(packing)·결정구조, W4–5 결정성 고체·고체 결합, W5–6 고체 분석법, W6–7 결함과 비화학량론, W9–10 규산염·다공성 물질, W10 표면화학·불균일 촉매, W12 전자 성질, W13 광학 성질·초전도, W13–14 유기 고체, W14–15 나노과학 | 시험 2회 60%, 숙제와 실험 20%(YBCO 초전도체 합성 또는 그래핀 박리 중 1개를 NMRL에서 수행), 출석 20% | 무기화학 수강 강력 권장 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15609 |
| PHYS201 양자물리학입문 (전공선택) | 학부(2학년) | 2026-2학기 | 이현우 (https://sites.google.com/site/hwllab/) | French & Taylor, *An Introduction to Quantum Physics* | Part III 3차원 슈뢰딩거 방정식: 다입자계와 스핀, 원자의 각운동량, 궤도 각운동량 연산자·고유값, 수소 지름 파동함수 | 퀴즈 2회 40%, 기말 30%, 숙제 20%, 참여 10%. 주 2회 강의와 1회 연습(recitation) | 뉴턴역학, 파동·편광, 기초 미적분 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15744 |
| PHYS312 전산물리 (전공선택) | 학부(3학년) | 2026-2학기 | 김도욱 (홈페이지 미기재) | 김범준 외, 『전산물리학』(교문사, 2022) | 직접 관련된 결정구조 내용은 없음. 2주 데이터 시각화, 9주 전기 퍼텐셜, 10–11주 브라운 운동·몬테카를로, 12–13주 퍼셉트론·홉필드 모형 | 이론 50%·실습 50%(Python 코딩), 실습 25%, 과제 15%, 중간 25%, 기말 35% | 일반물리, 미적분, 미분방정식 권장(필수 아님) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15747 |
| PHYS401 고체물리 (전공선택) | 학부(4학년) | 2026-1학기 | 이대수 (홈페이지 미기재) | Simon, *The Oxford Solid State Basics*. Kittel, *Introduction to Solid State Physics*. 참고: Ashcroft/Mermin | 진도표가 비어 있음. 교재 목차로 보면 결정격자, 역격자, 회절, 포논, 밴드가 다뤄질 것으로 보임 **(판단)** | 중간 35%, 기말 45%, 숙제 10%, 출석 10% | 양자물리(사실상 필수), 열물리, 전자기학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14595 |
| PHYS521 고체물리학I (전공선택) | 대학원 | 2026-1학기 | 최영준 (홈페이지 미기재) | Girvin & Yang, *Modern Condensed Matter Physics*. Kaxiras & Joannopoulos, *Quantum Theory of Materials*. 참고: Ashcroft/Mermin | 주차 없이 주제만 있음: 격자와 대칭, 결정의 전자구조, 수송 이론, (정수 양자홀 효과), (위상). 대상은 비상호작용 전자 | 배점 30/30/5/35(항목 대응 불명확). 연구논문 읽기·토론 | 학부 양자역학, 통계역학 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=14610 |
| PHYS522 고체물리학II (전공선택) | 대학원 | 2026-2학기 | 최영준 (홈페이지 미기재) | PHYS521과 같은 교재 | 주제: 포논, 정수 양자홀 효과와 위상, 상호작용 전자와 분수 양자홀 효과, 자성, 초전도 | 배점 30/30/5/35(항목 대응 불명확) | 학부 양자역학, 통계역학(사실상 PHYS521 다음 과목) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15773 |
| PHYS651 자성체물리학 (전공선택) | 대학원 | 2025-1학기 | 김지훈 (http://phome.postech.ac.kr/user/pheng/index.html, 연구실 MFM.POSTECH.AC.KR) | Cullity, *Introduction to Magnetic Materials*. Shen, *Topological Insulators*. Tinkham, *Introduction to Superconductivity* | 강의 1–10 자성물리 기초, 11–18 위상물질·위상자성체, 19–25 초전도와 자성체, 26–30 양자기술 응용 | 중간 40%, 기말 50%, 출석 10% | 미기재 | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=12501 |
| PHYS654 양자물질 분광학 (전공선택) | 대학원 | 2026-1학기 | 박경덕 (http://nearfield.postech.ac.kr) | 지정 교재 없음(TBA). 참고: Fox *Optical Properties of Solids*, Kittel, Bose | 2. 광자 성질과 밴드구조, 3. 선택규칙·전자-포논 상호작용, 5. 진동분광·SHG, 6. 결함·불순물의 역할, 양자점, 다이아몬드 NV 센터 | 중간 40%, 기말 발표 20%, 기말 텀페이퍼 40%. 7단원에 실험장비 시연과 직접 실습 | 강한 선수조건 없음(전자기학·광학 기초) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15197 |
| PHYS655 위상물질 정보소자 (전공선택) | 대학원 | 2026-1학기 | 오명철 (https://molab.postech.ac.kr) | Vanderbilt *Berry Phases in Electronic Structure Theory*, Stanescu, Bernevig, Pachos | W2 밴드이론·블로흐 해밀토니안·강결합 모형, W3 베리 위상·베리 곡률, W5 대칭(TRS/PHS/chiral), W7 Haldane 모형·벌크-가장자리 대응, W8 Z2 위상절연체·스핀-운동량 잠금, W9–10 모아레(Moiré) 계, W13 Kitaev 사슬 | 100% 대면 강의. 배점 미기재 | 양자역학, 응집물질물리 또는 물리전자공학(양자화학도 인정) | https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=15198 |

---

## 2. 과목별 "3D 공간 이해가 어려운 개념"

### CHEM101 일반화학I
- **원자 오비탈 모양(s, p, d 등가면, 마디면)**: 4–5주 Ch.5 "Quantum Mechanics and Atomic Structure".
- **분자 기하(VSEPR), 혼성 오비탈, 분자궤도 모양**: 6–7주 Ch.6 "Quantum Mechanics and Molecular Structure". 계획서는 장 제목만 있어서 VSEPR라는 말이 직접 나오지는 않는다. Oxtoby Ch.6에 VSEPR와 혼성이 들어 있다는 점에 근거한 추정이다 **(판단)**.
- **단백질 3차 구조(신약개발 응용)**: 강의목표와 15주 Application.
- (판단) 1학년은 교과서의 2D 투영 그림만으로 등가면 겹침이나 결합각을 상상해야 한다. 그래서 XR로 돌려보는 효과가 가장 큰 과목이다.

### CHEM211 물리화학I
- **3D 상자 속 입자의 축퇴(파동함수 마디 배치)**: W3 Ch.3.
- **구면조화함수 Y_lm과 수소원자 오비탈 모양(각·지름 마디)**: W5 Ch.5, W6 Ch.6 "Angular Solutions & Orbital Shapes".
- **LCAO-MO, 결합성·반결합성 오비탈의 위상과 모양**: W10–11 Ch.9.
- **대칭조작·점군·지표표, 분자진동 모드(정상 모드)**: W11–12 Ch.12.
- **회전·진동-회전·라만 분광의 기하학적 기원(편극률 타원체)**: W13–14 Ch.13.
- 근거: 계획서가 Python 시각화 데모(W4 Hermite 다항식 등)를 명시한다. 시각화에 대한 수요가 이미 있다는 뜻이다.
- (판단) 대칭조작을 머릿속으로 적용하고 진동모드를 동시에 보는 것이 어렵다. 거울면과 회전축을 분자 위에 겹쳐 보여주고 진동 애니메이션을 함께 보여주면 도움이 된다.

### CHEM231 나노화학개론 / CHEM619 나노화학
- **풀러렌·탄소나노튜브(키랄 벡터 (n,m) 말림)·버키볼 구조**: CHEM231 WK8–10, CHEM619 WK4–8.
- **나노입자 패싯(facet)과 표면/부피 비, 길이 척도**: CHEM231 WK1 "Structure and Length Scale".
- **나노 자성·스핀 배열(스핀트로닉스)**: CHEM231 WK11–15, CHEM619 WK9–15.
- 계획서가 주제 목록 수준이라 주차별 세부 내용은 얇다.
- (판단) CNT 말림 방향에 따라 금속성과 반도체성이 갈리는 점, 나노입자 표면 원자 비율은 3D로 보면 바로 이해된다.

### CHEM311 물리화학II
- 구조 관련 내용은 **W1 양자역학 복습, W2 분자분광·NMR** 정도다. 나머지는 열역학·통계역학·반응속도다.
- 3D 구조 수요는 낮다. 기체분자 운동론(W13)과 반응 동역학 퍼텐셜 에너지면(W14)은 3D 시각화 후보다 **(판단)**.

### CHEM331 무기화학
- **대칭요소·점군 판별(대칭과 군론)**: W2–3 Ch.4.
- **다원자 분자의 MO, SALC 모양**: W4–5 Ch.5.
- **배위 기하(팔면체·사면체·평면사각), 결정장 d-오비탈 분열, 이성질체(기하·광학 이성질체, 키랄성)**: W6–11 Ch.9–12.
- **결정성 고체(조밀쌓임, 단위세포, 이온결정 구조)**: W13 Ch.7.
- (판단) 학부 화학에서 3D 이해 부담이 가장 큰 과목이다. 점군 판별에는 C_n 축과 σ 면을 직접 찾아야 하고, d-오비탈 로브가 리간드 방향을 향하는지 판단해야 한다.

### CHEM342 기기분석
- 계획서가 전자회로·신호·광학기기 중심이라 원자 구조 관련 내용이 거의 없다(얇음).
- (판단) 광학기기 내부 광경로(단색화 장치, 간섭계)는 3D 시각화 대상이 될 수 있지만, 이 프로젝트의 범위 밖이다.

### CHEM510 양자화학
- **각운동량과 구면조화함수**: W5–6.
- **수소원자 오비탈**: W7.
- **분자 대칭·군론**: W10.
- **이원자·다원자 분자 MO와 전자구조**: W11–13.
- **엑시톤, 분자 조립체, 고체로의 확장**: W14.
- **양자화학 계산 결과(MO 등가면, 전자밀도)**: W15. 수업운영란에 "quantum chemistry software" 실습이 명시되어 있다.
- (판단) 계산 결과인 큐브 파일 등가면을 2D 화면에서 해석하기가 어렵다. VR에서 등가면을 띄워 비교하는 수요가 있다.

### CHEM531 고등무기화학I
- **점군·표현·지표표·SALC**: 1번째 주제 묶음.
- **전이금속 착물의 σ/π 결합(d-오비탈과 리간드 오비탈 겹침)**: 2번째 주제 묶음.
- **Tanabe–Sugano 도표, 대칭 낮춤(Jahn–Teller 변형 등)**: 3번째 주제 묶음.
- **고체의 결합, 확장 구조의 전자 성질(Hoffmann *Solids and Surfaces*: 밴드, 표면)**: 4번째 주제 묶음.
- 주차 번호 없이 주제 순서만 있다.
- (판단) 대칭 낮춤에서 축 하나만 늘어난 팔면체와 d-오비탈 분열을 같이 보면 이해가 빠르다. 분자 오비탈에서 고체 밴드로 넘어가는 지점도 같은 도구로 연결할 수 있다.

### CHEM532 고등무기화학II
- **반응 메커니즘의 기하 변화(산화적 첨가 cis/trans, 이동 삽입, 메탈로사이클)**: W2–5.
- **전이상태 구조와 진동 모드(허수 진동수)**: DFT 실습 II, IV.
- **MO 그림**: DFT 실습 VI "Figures and MOs".
- (판단) 반응 경로를 따라 원자 배위가 바뀌는 모습은 정지 그림으로 보기 어렵다. 3D 애니메이션(IRC 경로)으로 보는 효과가 크다.

### CHEM618C ST: X-ray and Electron Spectroscopy
- **편광 의존성(흡착 분자의 배향과 전기장 방향 사이 각도, 오비탈 방향성)**과 **표면·촉매 흡착 구조**: 강의목표.
- 진도표가 비어 있어 근거가 얇다.
- (판단) NEXAFS 편광 의존성은 표면에 놓인 분자 π* 오비탈의 3D 방향과 X선 편광의 관계라서 공간 직관이 꼭 필요하다.

### CHEM621 유기금속화학
- **비대칭 수소화(키랄 리간드, 입체화학), π-알릴 착물의 배위 기하, C–H 활성화 전이상태**: 논문 발표 주제 목록.
- 강의 주차는 미기재다(얇음).
- (판단) 거울상 선택성은 키랄 리간드 포켓의 3D 모양에서 나오기 때문에, 2D 구조식으로는 설명이 잘 안 된다.

### CHEM634 고체화학
- **대칭과 쌓임(조밀쌓임, 팔면체·사면체 공극), 결정구조·단위세포**: W1–3.
- **결정성 고체 구조형(NaCl, CsCl, 섬아연석, 페로브스카이트 등)과 고체 결합**: W4–5. 구조형 이름은 Smart & Moore 목차 기준 추정이다 **(판단)**.
- **고체 분석(XRD·회절면, 밀러 지수)**: W5–6.
- **점결함(Schottky/Frenkel), 비화학량론**: W6–7.
- **규산염 사면체 연결, 제올라이트 기공**: W9–10.
- **표면화학, 불균일 촉매 흡착 자리**: W10.
- **전자 성질(밴드)**: W12.
- **YBCO 층상 구조(초전도)**: W13과 실험과제.
- 그래핀 박리 실험도 있다.
- (판단) 결정구조, 결함, 다공체, 표면을 모두 한 과목에서 다룬다. Crystal XR의 기존 기능(셀, 결합, 슈퍼셀, 거울면, 밀러면)과 가장 잘 맞는다.

### PHYS201 양자물리학입문
- **3차원 슈뢰딩거 방정식, 궤도 각운동량 고유상태(오비탈 모양), 스핀**: Part III.
- (판단) 각운동량 양자화(L_z, L^2)를 원뿔 벡터 모형으로 보여주는 것이 전통적인 시각화 난제다.

### PHYS312 전산물리
- 직접적인 결정·분자 구조 내용은 없다.
- **2주 데이터 시각화, 9주 전기 퍼텐셜(3D 장), 11주 몬테카를로(이징 스핀 격자로 확장 가능)**.
- (판단) 이 과목은 3D 개념의 수요처라기보다 Python 시각화 역량을 공급하는 쪽이다.

### PHYS401 고체물리
- 진도표가 비어 있다(얇음).
- 교재가 Simon과 Kittel이므로 **결정격자, 역격자·브릴루앙 영역, 밀러면과 회절, 포논 분산, 밴드구조** 전반을 다룰 것으로 추정한다 **(판단)**.
- (판단) 역격자와 BZ는 실공간과 쌍대 관계이고, 고대칭점(Γ, X, L, K) 경로는 3D 다면체 위에서 생각해야 한다. 학부 고체물리의 대표적인 3D 난제다.

### PHYS521 고체물리학I
- **격자와 대칭(공간군)**, **결정의 전자구조(밴드, 페르미 면)**, **위상**: 주제 목록. 주차는 미기재다.
- (판단) 페르미 면은 BZ 안의 3D 곡면이라 VR 표시에 적합하다.

### PHYS522 고체물리학II
- **포논(진동 모드, 분산)**, **자성(스핀 배열: 강자성·반강자성 구조)**, **초전도**: 주제 목록.
- (판단) 포논 고유벡터 애니메이션과 자기 단위세포(반강자성 슈퍼셀)는 3D로 보면 바로 이해된다.

### PHYS651 자성체물리학
- **자성 기초(자구, 스핀 배열, 이방성)**: 강의 1–10.
- **위상자성체(스커미온 같은 비공면 스핀 텍스처)**: 강의 11–18.
- 강의 번호 범위만 있다(얇음).
- (판단) 스커미온과 자구벽 같은 3D 스핀 벡터장은 2D 화살표 그림으로 전달하기 어렵다.

### PHYS654 양자물질 분광학
- **밴드구조와 광학 전이(선택규칙)**: 단원 2–3.
- **결정 대칭과 SHG(반전대칭 깨짐)**: 단원 5.
- **결함·불순물(다이아몬드 NV 센터: C3v 결함 구조)**: 단원 6.
- **양자점**: 단원 6.
- (판단) NV 센터는 치환 질소와 이웃 빈자리의 축 방향을 3D로 봐야 이해된다. 이 프로젝트의 "결함" 시연 소재로 좋다.

### PHYS655 위상물질 정보소자
- **강결합 모형과 밴드**: W2.
- **베리 곡률의 BZ 분포**: W3.
- **Haldane 모형(벌집 격자 다음 이웃 호핑), 가장자리 상태**: W7.
- **스핀-운동량 잠금(표면 디랙 원뿔)**: W8.
- **모아레 초격자(꼬인 이층 그래핀)**: W9–10.
- (판단) 모아레 패턴은 두 격자를 회전 겹침하면 바로 드러나서 XR 인터랙션(손으로 각도 돌리기)의 좋은 시연 대상이다. 디랙 원뿔은 E(k_x,k_y)라는 3D 곡면이다.

---

## 3. 과목을 가로지르는 요약

### 반복해서 나오는 개념(등장 과목 수 순)
1. **대칭조작·점군·지표표(군론)**: CHEM211 W11–12, CHEM331 W2–3, CHEM510 W10, CHEM531, CHEM634 W1–3, PHYS521 "Lattices and Symmetries", PHYS655 W5. 화학 학부부터 대학원까지 가장 자주 반복되는 3D 난제다.
2. **원자 오비탈·구면조화함수 모양**: CHEM101 Ch.5, CHEM211 W5–6, CHEM510 W5–7, PHYS201 Part III.
3. **분자 오비탈(LCAO-MO), SALC, MO 등가면**: CHEM101 Ch.6, CHEM211 W10–11, CHEM331 W4–5, CHEM510 W11–13, CHEM531, CHEM532 DFT VI.
4. **배위 기하·결정장 d-오비탈 분열·대칭 낮춤**: CHEM331 W6–11, CHEM531, CHEM532·CHEM621(반응 기하).
5. **결정구조·단위세포·쌓임·결함·표면**: CHEM331 W13, CHEM634 W1–10, PHYS401·521.
6. **밴드구조·역격자·BZ·페르미 면·위상(베리 곡률, 디랙 원뿔)**: CHEM531(고체), CHEM634 W12, PHYS401, PHYS521, PHYS654, PHYS655.
7. **스핀 배열·자성**: CHEM231·CHEM619(스핀트로닉스), PHYS522, PHYS651, PHYS201(스핀).
8. **나노구조(풀러렌·CNT·양자점)와 결함 중심(NV)**: CHEM231·CHEM619, PHYS654.

### 선수과목 연쇄(계획서 기재 기준)
- 화학, 분자 쪽: CHEM101 일반화학 → CHEM211 물리화학I → CHEM311 물리화학II(선수로 물리화학I 명시) → CHEM510 양자화학, CHEM618C(고급 물리화학).
- 화학, 무기·고체 쪽: 일반화학 → CHEM331 무기화학 → CHEM531 고등무기화학I(무기·물리화학) → CHEM634 고체화학(무기화학 권장). CHEM532와 CHEM621도 학부 무기·유기·물리화학을 요구한다.
- 화학, 나노 쪽: 일반화학 → CHEM231 나노화학개론 → CHEM619 나노화학(같은 교수, 같은 주제 목록).
- 물리 쪽: PHYS201 양자물리학입문 → PHYS401 고체물리(양자물리 없이는 수강 불가라고 명시) → PHYS521 → PHYS522(같은 교수, 같은 교재). PHYS651, PHYS654, PHYS655는 이 고체물리 흐름 위의 대학원 응용 과목이다.
- 학과 간 교차: PHYS655는 Quantum Chemistry도 선수로 인정한다. CHEM634는 Kittel을 참고서로 쓴다. 화학과 고체화학과 물리과 고체물리가 같은 결정·밴드 개념을 공유한다는 근거다.

### 소프트웨어·시뮬레이션·실험을 명시한 과목
| 과목 | 명시 내용 |
|---|---|
| CHEM211 물리화학I | Python(NumPy/Matplotlib) 설치와 수요일 시각화 데모 |
| CHEM311 물리화학II | 일부 숙제에 Matlab 등 수학 프로그램 필요 |
| CHEM510 양자화학 | Matlab(W2), 양자화학 소프트웨어 계산 실습(W15) |
| CHEM532 고등무기화학II | DFT 계산 실습 6단계(최적화, 진동수, 전이상태, IR/UV/NMR 시뮬레이션, MO 그림), 계산 클러스터 사용, 계산 기반 최종보고서. 프로그램 이름은 미기재. 참고서 *Exploring Chemistry with Electronic Structure Methods*가 Gaussian 교재라서 Gaussian 계열일 가능성이 높음 **(판단)** |
| CHEM634 고체화학 | NMRL 실험(YBCO 초전도체 합성 또는 그래핀 박리) |
| CHEM618C | 방사광·X선 레이저 분광 활용 교육(실습 여부는 미기재) |
| PHYS312 전산물리 | Python 실습 50%(시각화, 몬테카를로, 퍼셉트론·홉필드) |
| PHYS654 양자물질 분광학 | 분광 장비 시연과 직접 실습(UV-Vis, PL, 시간분해, 라만, SHG) |
- VASP, Quantum ESPRESSO 같은 주기계 DFT를 명시한 과목은 이 두 학과 계획서에 없다.

### 시사점 (판단)
- 학부 수요의 중심은 CHEM211, CHEM331, PHYS401이다. 각각 오비탈·MO·점군, 배위 기하·결정장, 역격자·BZ가 3D 난제다. 대학원·연구 수요는 CHEM634(결정, 결함, 표면, 다공체), CHEM532(DFT 결과 시각화), PHYS654·655(NV 결함, 모아레, 밴드·페르미 면)에 몰려 있다.
- 현재 Crystal XR 기능(단위셀, 거울면, 밀러면)은 CHEM634, CHEM331 W13, PHYS401과 바로 맞는다. 확장 우선순위 후보는 다음과 같다.
  1. 분자 점군(C_n 축, σ 면) 표시
  2. 오비탈·MO 등가면(큐브 파일 로딩)
  3. 역격자·BZ와 고대칭 경로
  4. 점결함·NV 센터와 표면 슬랩
  5. 스핀 배열(자기 단위세포)
  6. 모아레 이층 회전
- 다수 계획서(CHEM618C, CHEM621, PHYS401, PHYS521/522, PHYS651)는 진도표가 비어 있거나 주제 목록뿐이다. 세부 주차 근거가 필요하면 첫 수업 배포 자료로 보완해야 한다.
