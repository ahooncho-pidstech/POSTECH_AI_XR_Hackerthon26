# POSTECH 신소재공학과(AMSE) 연구실 조사: 원자·결정 구조 시각화 수요

- 조사일: 2026-12-05
- 목적: AI + XR(Meta Quest / WebXR) 결정·표면·결함·소자 구조 시각화 도구가 학부 수업과 연구실 연구에 어떤 접점을 가질 수 있는지 근거 수집
- 범위: POSTECH 신소재공학과 교수 목록(학과 홈페이지 기준)에서 구조 시각화와 관련이 큰 11개 연구실 선정
- 원칙: 개인 연락처(이메일·전화)는 기록하지 않음. 도구에서 유추한 데이터 형식이나 홈페이지에 명시되지 않은 사용 SW는 **(추정)**으로 표시.

## 0. 학과 교수 목록 (출처)

- 학과 교수 목록: https://mse.postech.ac.kr/theme/mse/html/proff.php (조사 시점 교수 22명: 강병우, 강종훈, 권순호, 김성웅, 김연수, 김용태, 김종규, 김종환, 오승수, 이동화, 이병주, 이장식, 이준민, 정성준, 정운룡, 조문호, 조창순, 천동원, 최시영, 한세광, 한 현, 황현상)
- JA교수 목록: https://mse.postech.ac.kr/theme/mse/html/proff_ja.php (강윤배, 김형섭, 박규영, 서동우, 송재용, 이상민)
- 학과 연구분야: 에너지기술 / 정보기술 / 헬스케어기술 / 분석·전산재료과학 및 구조재료기술 (https://mse.postech.ac.kr/theme/mse/html/research_filed.php)
- 각 교수 소개 페이지 형식: `https://mse.postech.ac.kr/faculty/<이름>` (아래 표의 출처)
- 참고: mse.postech.ac.kr은 일부 자동 수집기(WebFetch)에 403을 반환함. 일반 브라우저 UA로는 열림.

## 1. 요약 표

| 학과 | 연구실·교수 | 물질·구조 | 도구·데이터 형식 | 최근 논문 예 (2023–2026) | 출처 URL |
|---|---|---|---|---|---|
| 신소재 | 전자·원자구조 이미징 해석 연구실 (AEFI) / 최시영 | 기능성 산화물, Li 이온 전지 소재, 2D 소재, 계면·표면·박막. 원자 분해능 구조와 결함, 변형(strain), 분극 | 수차보정 STEM JEOL JEM-ARM200F, JEM-2100F, Dual-EDS. Gatan DigitalMicrograph와 HREM Research 플러그인(GPA, PPA, SmartAlign, HREM Filters). 영상 시뮬레이터 Dr. Probe, QSTEM, JEMS. In-situ 가열·바이어스·인장·나노인덴테이션 홀더. ML 기반 원자 영상 분석. 형식: dm3/dm4 (추정, DigitalMicrograph 기본 형식), 시뮬레이션 입력용 CIF/XYZ 원자 모델 (추정) | ① G. Noh … S.-Y. Choi, "Orbital Engineering through Strain-Induced Spin-Orbit-Lattice Coupling in Sr2FeReO6 Double Perovskites", Adv. Funct. Mater. (2026). ② S.-Y. Min … S.-Y. Choi … M.-H. Jo, "Modular van der Waals MOSFETs through layer-by-layer chalcogen substitutions", Science 394, 340 (2026). ③ 2D 소재 점결함 딥러닝 검출, Mater. Horiz. (2024) https://pubs.rsc.org/en/content/articlehtml/2024/mh/d3mh01500a | https://mse.postech.ac.kr/faculty/si-young-choi · http://aefi.postech.ac.kr · 장비·SW: https://aefi.postech.ac.kr/index.php?hCode=Facilities_03_01_LIST · 논문: https://aefi.postech.ac.kr/index.php?hCode=Achievements_04_01_LIST&name=Publications |
| 신소재 | 전산나노소재 연구실 (CNMD) / 이동화 | 산화물 전극(SOEC), 고엔트로피·내화 합금, 2D 반도체(Si2Te3), 페로브스카이트, 수소취성 강재. 결함·상전이·계면 | DFT, 다체 제일원리, 분자동역학, 몬테카를로, 모델 해밀토니언, ML 기반 멀티스케일 프레임워크 (학과 페이지 명시). GPU·병렬 클러스터 보유. 코드명은 홈페이지에 미기재: VASP 등 평면파 DFT 코드 (추정). 형식: POSCAR/CONTCAR, CIF, XYZ, CHGCAR·cube 전하밀도 (추정) | ① J. Kim … D. Lee, "Acceptor-Enhanced Insulator-to-Metal Transition in 2D Si2Te3 from First-Principles Calculations", J. Phys. Chem. C 130, 9523 (2026) https://doi.org/10.1021/acs.jpcc.6c00913 ② H. Park … B.-J. Lee, D. Lee, H.S. Kim, "Process-intrinsic precipitate cellular networks …", Nat. Mater. (2026) https://doi.org/10.1038/s41563-026-02792-3 | https://mse.postech.ac.kr/faculty/donghwa-lee · http://cnmd.postech.ac.kr/ · 장비: https://cnmd.postech.ac.kr/cnmd/fac/equipment.do · 논문: https://cnmd.postech.ac.kr/cnmd/pub/publication_list.do |
| 신소재 | 전산재료과학 연구실 (CMSE) / 이병주 | 금속 구조재료와 기능재료, 다원계 합금(강, HEA), 이온결합계(Li-Mn-O, Li-Co-O, Si-O, Ti-O). 확산, 응고, 적층제조 | 2NN MEAM 원자간 포텐셜 개발과 원자 시뮬레이션, 열역학 DB(TCFE, Thermo-Calc), Virtual Lab 웹 플랫폼, ML 소스코드 공개. 2NN MEAM 포텐셜은 NIST IPR에 LAMMPS용으로 배포됨. 형식: LAMMPS data/dump, MEAM library/parameter 파일 (일부 추정), XYZ (추정) | ① S.-H. Oh, J. Wang, B.-J. Lee, "Machine learning-accelerated diffusion coefficient calculation from molecular dynamics", Comput. Mater. Sci. 275, 115079 (2026) ② Nat. Mater. (2026) 공저 https://doi.org/10.1038/s41563-026-02792-3 | https://mse.postech.ac.kr/faculty/byeong-joo-lee · http://cmse.postech.ac.kr · 논문: https://cmse.postech.ac.kr/publication · NIST: https://www.ctcms.nist.gov/potentials/entry/2017--Lee-E-Lee-K-R-Lee-B-J--Li-Mn-O/ |
| 신소재 | 증강재료설계연구실 (AMD) / 권순호 | 전기촉매 표면(Cu, Co2P-Pt, Ni-oxalate/FeOOH 등), 촉매-전해질 계면, 반응 경로 | 제일원리계산, 분자동역학, grand canonical DFT(전위 효과), 멀티스케일 원자 시뮬레이션, 계산 노드 보유. 코드명 미기재: VASP(+VASPsol)·JDFTx 계열 (추정). 형식: POSCAR, 슬랩 모델, NEB 경로, MD 궤적 XYZ/extxyz (추정) | ① W. Deng, A. Lee, S. Kwon … W.A. Goddard III, F. Jiao, "Copper-catalysed carbon monoxide electrolysis under dynamic operation", Nature Catalysis (2026) ② Q. Zhang, S. Kwon … "Cationic carbon nanotube modulates surface fields for general acidic CO2 reduction …", Nat. Commun. (2026) | https://mse.postech.ac.kr/faculty/soonho-kwon · http://skwon.postech.ac.kr · 논문: https://skwon.postech.ac.kr/skwon/res/publication0116.do · 시설: https://skwon.postech.ac.kr/skwon/fac/facilities.do |
| 신소재(JA) | 에너지 재료 연구실 (EMRL) / 박규영 | Li 이차전지 양극·음극(Li/Mn-rich 층상 산화물, high-Ni), Li 메탈, Na, 전고체 | 학과 페이지 연구분야에 "재료 결정 및 화학 구조 분석, 시뮬레이션 연구" 명시. 보도자료상 "정밀 소재 분석 + 전산재료과학" 병행. 방사광 XRD·Rietveld, DFT (추정). 형식: CIF, XRD 패턴(.xy/.raw), POSCAR (추정) | G. Lim, H. Lee … J. Hong, K.-Y. Park, Li·Mn-rich 양극 산소 방출과 무질서 구조, Energy Environ. Sci. (2026, Hot Article) DOI 10.1039/d6ee03906e https://www.eurekalert.org/news-releases/1149327 | https://mse.postech.ac.kr/faculty/kyu-young-park · http://emrl.postech.ac.kr/ (봇 차단 페이지) |
| 신소재 | 에너지 & 환경 소재 연구실 (AMEE) / 강병우 | Li 이온 양극(양이온 무질서, Li-rich), LiFePO4, SiO 음극, 산화물 고체전해질(LAGP 등), 전고체 | 홈페이지 장비 메뉴: Synthesis & Analysis. 대표 논문에 제일원리계산과 실험 병행(J. Power Sources 2015). XRD 상분석, DFT (추정). 형식: CIF (추정) | 학과 페이지 대표 업적은 2009–2020. 2023–2026 논문은 이번 조사에서 미확인 | https://mse.postech.ac.kr/faculty/byoungwoo-kang · https://amee.postech.ac.kr |
| 신소재 | 첨단 박막 및 산화물 소재 연구실 (ATOM) / 한 현 | 에피택셜 산화물 박막(페로브스카이트, 브라운밀러라이트 SrCoO2.5, T-Nb2O5, SrRuO3). 강유전·강자성·다강성, 산소공공 정렬, 팔면체 기울기, exsolution 나노입자 | PLD 6대, 스퍼터, 프로브 스테이션, Hall 측정 (홈페이지 시설 목록). 이온 게이팅. XRD/RSM, STEM 협업 (추정). 형식: CIF, 박막 XRD 데이터 (추정) | ① S. Kim … H. Han, "Unveiling Exsolution-Induced Giant Electronic and Magnetic Property Changes in Non-Stoichiometric Titanate Perovskite Thin Films", Adv. Mater. (2026) https://doi.org/10.1002/adma.202600031 ② H. Han et al., "Li iontronics in single-crystalline T-Nb2O5 thin films with vertical ionic transport channels", Nat. Mater. 22, 1128 (2023) ③ "Strain-driven formation of epitaxial nanostructures in brownmillerite strontium cobaltite thin films", PNAS 120 (2023) | https://mse.postech.ac.kr/faculty/hyeon-han · https://atom.postech.ac.kr · 시설: https://atom.postech.ac.kr/facilities · 논문: https://atom.postech.ac.kr/publications |
| 신소재 | IBS 반데르발스 양자물질 연구단 / 조문호 | 2D vdW 물질(MoS2, hBN 등) 대면적 에피 성장, 미러 쌍정 경계(1D), 모아레 양자우물, 칼코젠 치환 | 에피 성장, 원자 수준 격자 조작, 소자 물리. STEM 협업(최시영 교수 공저). 형식: CIF/POSCAR 이종구조·모아레 슈퍼셀 모델 (추정) | ① "Modular van der Waals MOSFETs via layer-by-layer chalcogen substitutions", Science (2026) ② "Highly efficient deep-UV luminescence in hBN moire quantum wells", Science (2026) ③ "Integrated 1D epitaxial mirror twin boundaries for ultrascaled 2D MoS2 FETs", Nat. Nanotech. (2024) ④ "Non-epitaxial single-crystalline 2D material growth by geometrical confinement", Nature (2023) | https://mse.postech.ac.kr/faculty/moon-ho-jo · https://www.ibs.re.kr/vdwqs/ |
| 신소재 | 저차원 양자물질 에피 성장 연구실 (IBS) / 강종훈 | 2D 반도체, 초전도체, 강자성체, high-k 유전체, 위상 반금속. vdW 이종접합, 트위스트(모아레 초격자) | 박막 에피택시, in-situ 수직·측면 적층, 트위스트 각 제어 (학과 페이지 명시). 형식: 트위스트 슈퍼셀 모델 (추정) | 이번 조사에서 개별 논문 미확인 | https://mse.postech.ac.kr/faculty/jong-hoon-kang · https://www.ibs.re.kr/vdwqs/ |
| 신소재 | IBS 반데르발스 양자물질 연구단 (부연구단장) / 김성웅 | 일렉트라이드(Ca2N, Ca24Al28O64, Hf2S, Ti2O), 층상 Zintl 상, 위상 반금속(KZnBi), 열전 소재 | 신물질 합성, 결정구조 차원 조작. 학과 페이지에 도구 미기재. 단결정·분말 XRD, DFT 전자 밀도(음이온 전자층) 시각화 (추정). 형식: CIF, CHGCAR/ELF (추정) | ① "Topological Fermi-arc surface state covered by floating electrons on a two-dimensional electride", Nat. Commun. (2024) ② "Magnetic quasi-atomic electrons driven reversible structural and magnetic transitions between electride and its hydrides", Nat. Commun. (2023) | https://mse.postech.ac.kr/faculty/sung-wng-kim · https://www.ibs.re.kr/vdwqs/ |
| 신소재 | 반도체 집적소자 및 공정연구실 / 황현상 | ReRAM(산소 결함, 이동 이온), NbO2 IMT·Te 기반 OTS 선택소자, HfO2/HZO 강유전, ECRAM. 원자 단위 이온 이동 | 소자 제작·전기 측정, DFT 기반 멀티스케일 모델링(2026 논문 제목에 명시). 형식: 결함 슈퍼셀 POSCAR (추정) | ① D. Kim … H. Hwang, "DFT-Informed Multiscale Modeling of Switching Mechanisms and Design Strategies for Selector-Only Memory Devices", IEEE Trans. Electron Devices 73(5), 3124 (2026) ② M. Habibi … D. Lee, H. Hwang, "Highly Reliable Hf1−xZrxO2 with Ultra-Low Operation Voltage (<1 V) …", Adv. Mater. Technol. (2025) | https://mse.postech.ac.kr/faculty/hyunsang-hwang · http://www.sidp.kr · 논문: http://www.sidp.kr/index.php?hCode=PAPER_LIST&publication_name=papers_J |
| 신소재 | 수소&에너지소재 연구실 / 천동원 | 금속 수소화물(준안정상 신결정구조), 고체 수소저장 합금, 수소취성, 나노 촉매(Pt-Ni) | In-situ 분석(전자현미경, X-ray, XPS). Graphene liquid cell, E-chip, 액체·가스 in-situ TEM 홀더, ETEM (외부 시설 포함), 고압 H2 실험실. 형식: dm4, in-situ 동영상 시퀀스 (추정) | KIST 주도·천동원 공저, 초음파 상온 합성 NiPt 촉매, Adv. Mater. (2025, Back Cover) https://www.eurekalert.org/news-releases/1093485 | https://mse.postech.ac.kr/faculty/dong-won-chun · https://dongwonlab.postech.ac.kr/ · TEM 시설: https://dongwonlab.postech.ac.kr/dwchun/bbs/in-situ-transmission-electron-microscopy-facility.do |
| 신소재 | 스마트 연성 재료 연구실 / 김연수 (고분자 대표) | 서열 제어 다중 블록 공중합체, 자기조립 마이셀, 하이드로젤 3D 네트워크, 온도 응답성 고분자(PNIPAM) | 합성, 이미지 분석, 점탄성 측정 (학과 페이지 명시). 원자 결정구조보다 메조스케일 네트워크 구조가 중심. 형식: PDB/LAMMPS 사슬 모델 (추정, 계산 사용 여부 미확인) | 이번 조사에서 미확인 | https://mse.postech.ac.kr/faculty/youn-soo-kim · http://hydrogel.postech.ac.kr |

## 2. 연구실별 메모: 구조 시각화가 중요한 이유, 불편한 점, XR·AI 기회

### 최시영: 원자 분해능 STEM (AEFI)
- 수차보정 STEM으로 산화물, 2D, 전지 소재의 원자 배열, 계면, 결함을 직접 영상화하는 연구실이다. 장비·SW 목록에 영상 시뮬레이터(Dr. Probe, QSTEM, JEMS)가 있다. 실험 영상을 해석하려면 3D 원자 모델을 만들고, 정대축(zone axis)으로 투영해 시뮬레이션하고, 측정 영상과 비교해야 한다. (출처: https://aefi.postech.ac.kr/index.php?hCode=Facilities_03_01_LIST)
- ML 기반 원자 영상 분석(점결함 검출, 서브픽셀 변형·분극 맵)을 이미 연구하고 있다. (출처: https://pubs.rsc.org/en/content/articlehtml/2024/mh/d3mh01500a)
- XR 기회: 2D STEM 투영 영상과 3D 결정 모델을 겹쳐 보고 정대축을 돌려 볼 수 있다. "[110] 방향에서 보면 어떤 원자열이 겹치나" 같은 질문이 자연스럽게 나온다. GPA 변형 맵을 3D 슈퍼셀에 입히는 기능도 가능하다. (추정)
- 불편한 점 (추정): dm3/dm4 영상, CIF 모델, 시뮬레이션 결과가 각각 다른 프로그램에 흩어져 있다. 정대축과 투영 관계를 2D 화면에서만 설명해야 한다.
- 다른 연구실과의 연결: 조문호(Science 2026), 이동화(AFM 2026)와 공저가 있다. 학과 내 공동 분석 허브 역할을 하므로 공용 시각화 도구가 퍼지는 거점이 될 수 있다.

### 이동화: 전산나노소재 (CNMD)
- DFT, MD, MC, ML을 결합해 구조와 물성의 관계를 만든다. 다룬 시스템이 합금, 산화물 전극, 2D 반도체, 페로브스카이트로 넓다. GPU와 병렬 클러스터 5대를 보유한다. (출처: https://cnmd.postech.ac.kr/cnmd/fac/equipment.do)
- 실험 연구실(최시영, 황현상, 김형섭, 오승수 등)과 공저가 매우 많다. 계산 결과(결함 구조, 전하 밀도)를 실험자에게 설명할 일이 잦다는 뜻이다. (출처: https://cnmd.postech.ac.kr/cnmd/pub/publication_list.do)
- XR 기회: POSCAR/CIF와 전하밀도(cube/CHGCAR) 등치면을 공동 미팅에서 함께 보고 회전할 수 있다. AI가 "이 공공 주변 결합 길이 변화"를 설명해 줄 수 있다. (추정)

### 이병주: 전산재료과학 (CMSE)
- 2NN MEAM 포텐셜을 개발하고 배포하며(NIST IPR), 강·HEA 열역학 DB를 만들고, 적층제조 공정 시뮬레이션까지 한다. 수십만 원자 규모 MD에서 전위, 결정립계, 확산을 다룬다. (출처: https://mse.postech.ac.kr/faculty/byeong-joo-lee, https://www.ctcms.nist.gov/potentials/entry/2017--Lee-E-Lee-K-R-Lee-B-J--Li-Mn-O/)
- 홈페이지에 학부생 대상 전산 소재 공정설계 페이지와 강의 숙제 게시판이 있다. 교육 접점이 분명하다. (출처: https://cmse.postech.ac.kr)
- XR 기회: MD 궤적(LAMMPS dump)을 공간에서 재생하며 전위선·결정립계를 관찰할 수 있다. 다만 원자 수가 커서 Quest 렌더링 한계를 고려해야 한다. (추정)

### 권순호: 증강재료설계 (AMD)
- 촉매 표면, 흡착물, 전해질 계면의 반응 경로와 grand canonical DFT를 다룬다. 최근 Nature Catalysis 2026에 Cu CO 전해의 탄산염 피독 메커니즘을 발표했다. (출처: https://skwon.postech.ac.kr, https://skwon.postech.ac.kr/skwon/res/publication0116.do)
- XR 기회: 슬랩 표면, 흡착 위치(top/bridge/hollow), NEB 반응 경로를 3D로 보여 줄 수 있다. 학부 "표면 Miller 지수 ↔ 실제 원자 배열" 교육과 바로 이어진다. 현 프로젝트의 (hkl) 면 표시 기능을 확장하기 좋은 대상이다. (추정)

### 박규영(JA) / 강병우: 이차전지 전극
- 박규영 연구실은 연구분야에 "재료 결정 및 화학 구조 분석, 시뮬레이션 연구"를 명시한다. Li/Mn-rich 양극에서 산소 방출이 Li 확산 경로를 늘린다는 결과처럼, 결정 무질서와 이온 경로가 연구의 핵심이다. (출처: https://mse.postech.ac.kr/faculty/kyu-young-park, https://www.eurekalert.org/news-releases/1149327)
- 강병우 연구실은 양이온 무질서 양극, 고체전해질, 전고체 전지를 연구한다. (출처: https://mse.postech.ac.kr/faculty/byoungwoo-kang, https://amee.postech.ac.kr)
- XR 기회: 층상, 스피넬, 올리빈 구조에서 Li 확산 채널을 보여 줄 수 있다. 충방전에 따른 격자 변화와 양이온 혼합을 MP 데이터로 비교할 수 있다. Materials Project 연동은 현 프로젝트가 이미 갖춘 기능이다. (추정)

### 한 현: 에피 산화물 박막 (ATOM)
- PLD 6대로 원자 단위 에피 박막을 성장한다. 변형, 계면, 결함 공학과 브라운밀러라이트 산소공공 정렬, 팔면체 기울기, exsolution을 다룬다. (출처: https://mse.postech.ac.kr/faculty/hyeon-han, https://atom.postech.ac.kr/facilities, https://atom.postech.ac.kr/publications)
- XR 기회: 페로브스카이트 ↔ 브라운밀러라이트 상전이, 기판 위 격자 부정합과 변형, 팔면체 기울기(Glazer 표기)는 2D 그림으로 전달하기 어려운 대표 사례다. 강유전 분극 방향 시각화도 이어서 할 수 있다. (추정)

### 조문호 / 강종훈 / 김성웅: IBS 반데르발스 양자물질 연구단
- 2D vdW 에피, 미러 쌍정 경계, 모아레 초격자, 트위스트 이종접합, 일렉트라이드(음이온 전자층)를 다룬다. 모두 층 적층과 비틀림, 층간 공간 같은 3D 기하가 핵심이다. (출처: https://mse.postech.ac.kr/faculty/moon-ho-jo, https://mse.postech.ac.kr/faculty/jong-hoon-kang, https://mse.postech.ac.kr/faculty/sung-wng-kim)
- XR 기회: 트위스트 각에 따른 모아레 패턴을 실시간으로 만들어 보여 줄 수 있다. 일렉트라이드는 층 사이 "떠 있는 전자" 밀도를 등치면으로 표현할 수 있다. 교육 효과와 연구 홍보 효과가 모두 크다. (추정)

### 황현상: 반도체 메모리·뉴로모픽 소자
- ReRAM 산소 결함, 이온 이동, OTS, HfO2/HZO 강유전상을 다룬다. 2026년 논문 제목에 "DFT-Informed Multiscale Modeling"이 있어 원자 결함 모델을 활용한다는 근거가 된다. (출처: http://www.sidp.kr/index.php?hCode=PAPER_LIST&publication_name=papers_J)
- XR 기회: HfO2 단사정 ↔ 사방정(강유전) 상, 산소 공공 필라멘트 형성을 소자 단면 스케일과 함께 보여 줄 수 있다. (추정)

### 천동원: 금속 수소화물, in-situ TEM
- 고압 수소 분위기 합성으로 새로운 결정구조의 준안정 금속 수소화물을 개발한다. Graphene liquid cell, 액체·가스 홀더, ETEM으로 반응을 실시간 관찰한다. (출처: https://mse.postech.ac.kr/faculty/dong-won-chun, https://dongwonlab.postech.ac.kr/dwchun/bbs/in-situ-transmission-electron-microscopy-facility.do)
- XR 기회: fcc → hcp 수소화물처럼 H 침입형 자리(사면체·팔면체 틈새)를 3D로 보여 줄 수 있다. 학부 "틈새 자리" 개념과 직결된다. in-situ 시퀀스를 3D 모델과 동기화하는 기능도 가능하다. (추정)

### 김연수: 고분자·하이드로젤 (고분자 대표)
- 블록 공중합체 자기조립과 하이드로젤 3D 네트워크를 다룬다. 원자 결정이 아니라 메조스케일 구조라서 현재 결정 뷰어의 범위 밖이다. 사슬·네트워크 시각화로 확장할 때의 후보다. (출처: https://mse.postech.ac.kr/faculty/youn-soo-kim)

## 3. 종합 관찰 (기획 반영 포인트)

1. 계산 연구실 3곳(이동화, 이병주, 권순호)은 소재가 각각 결정·결함, MD 대규모 원자계, 촉매 표면으로 다르다. 공통 입력은 POSCAR/CIF/XYZ/LAMMPS dump이다 (추정). 범용 파일 로더(ASE/pymatgen 경유)를 넣는 것이 연구실 활용의 최소 조건이다.
2. 최시영 연구실은 학과의 원자 영상 분석 허브다(다수 연구실과 공저). "STEM 투영 ↔ 3D 모델 ↔ 정대축" 연동 기능은 차별화 포인트가 될 수 있다.
3. 2D·모아레·트위스트(IBS 연구단 3명)와 박막 산화물(한 현), 전지 전극(박규영, 강병우)은 모두 "층·채널·팔면체 기울기"처럼 3D 직관이 필요한 주제다. 학부 소재구조론 교육 콘텐츠와 바로 겹친다.
4. 연구실 홈페이지 대부분은 사용 코드(VASP, LAMMPS 등)를 명시하지 않았다. 이 표의 도구·형식 상당수는 (추정)이므로 인터뷰나 설문으로 확인해야 한다.
5. 학과 웹사이트가 일부 자동 수집을 차단하고, emrl.postech.ac.kr은 봇 검증 페이지를 띄운다. 추가 확인은 사람이 직접 하는 것이 낫다.
