# POSTECH 물리학과 · 반도체공학과/반도체대학원 연구실 조사 (구조 시각화 관점)

조사일: 2026-12-05 · 조사 방법: 학과 공식 페이지 및 연구실 홈페이지 WebFetch, WebSearch. plms.postech.ac.kr는 직접 접속하지 않았다(검색 결과 제목만 인용).
표기: **(추정)**은 공식 출처에 명시되지 않은 내용을 연구 분야로부터 추론한 것이다. 연락처(이메일·전화)는 기록하지 않았다.
"도구·데이터 형식" 열은 출처에 명시된 장비·코드만 확정으로 적었고, 파일 형식(CIF/POSCAR/cube/GDS/TDR 등)은 모두 **추정**이다.

## 0. 교수진 목록 출처
- 물리학과 응집물질실험 교수 목록(김준성, 김지훈, 김태환, 김희재, 박경덕, 박재훈, 서준호, 송창용, 염한웅, 이길호, 이대수, 최영준 + 김범준): https://physics.postech.ac.kr/physics/research/condensed.do
- 물리학과 응집물리이론 교수 목록(김기석, 박진수, 이현우, 지승훈): https://physics.postech.ac.kr/physics/research/condensed-theory.do
- 반도체공학과 교수 목록(이병훈 학과장, 송재용, 오명철, 이선규, 이지원, 강대환, 정성웅, 겸무 강석형·공병돈·김세영·박경덕·백록현·송호진·신세운·심재윤·이장식·정윤영·최시영·황현상, 겸임 이상설 외): https://semi.postech.ac.kr/semi/people/professor.do
- 반도체대학원 참여교수 34명과 연구실 홈페이지: https://gradsemi.postech.ac.kr/members/professor/
- 반도체대학원 연구분야 19개(New materials and process, Advanced Logic and Power Device, Emerging Memory, Measurement & Inspection, Quantum technology 등): https://gradsemi.postech.ac.kr/research/laboratory-introduction/
- POSTECH-삼성전자 프로그램: 반도체공학과는 삼성전자 채용연계 계약학과다. 2023학년도에 학부생 40명을 처음 선발했고, 2023년 2학기부터 대학원생도 모집했다. 개소식은 2023-09-15에 열렸다. 출처: https://www.kbmaeil.com/article/202309170372086 , https://www.etnews.com/20230417000198
  - 2021 대학원 교과과정 PDF의 목차에 "포스텍-삼성전자 반도체 교육 프로그램" 항목이 있다(검색 결과에서 확인): https://www.postech.ac.kr/_res/postech/kor/etc/graduate_curriculum2021.pdf

## 1. 요약 표

| 학과 | 연구실·교수 | 물질·구조 | 도구·데이터 형식 | 최근 논문 예 | 출처 URL |
|---|---|---|---|---|---|
| 물리 | 저차원전자구조연구 · 염한웅 (IBS 원자제어 저차원전자계 연구단 CALDES) | 원자선(In 원자선 솔리톤), 1T-TaS2 등 vdW 전하밀도파(CDW) 층, 도메인월·킨크 | 저온 STM, 극저온(76 mK) 희석냉동기 UHV-STM, PLS 방사광 spin-resolved ARPES 엔드스테이션 / STM 이미지·dI/dV 맵(SXM 등), ARPES E–k 데이터(HDF5 등), 계산용 POSCAR (형식은 추정) | "Mobile Kink Solitons in a Van der Waals Charge-Density-Wave Layer", Adv. Mater. 35(29) e2300160 (2023), doi:10.1002/adma.202300160 · "An Approach to Breaking the 100-mK Barrier ... Dilution-Refrigerator UHV STM", Rev. Sci. Instrum. (2024), doi:10.1063/5.0233223 | https://physics.postech.ac.kr/physics/research/condensed.do ; https://arxiv.org/abs/2304.03413 ; https://caldes.ibs.re.kr/html/caldes_en/results/results_040100.html ; https://hsrc.hiroshima-u.ac.jp/symposium/2024/oral/Hiroshima_2024_Yeom.pdf |
| 물리 | 양자상 STM 연구실 · 김태환 (taehwan.postech.ac.kr) | 저차원계의 위상 에지 상태, In 원자선 카이럴 솔리톤, 그래핀·TMD, IrTe2, Ta2NiSe5, 1T-TaS2, 카고메 vdW 반도체 Nb3TeI7 | 스핀편극 STM, 저온 4-probe STM, 저온 STM 장치 개발 / STM 토포·분광 맵, DFT 비교용 POSCAR/CIF (형식은 추정) | "Correlated one-dimensional electron conduction in ferroelastic domain walls through nematic-like charge stripes", Sci. Adv. (2026), doi:10.1126/sciadv.aee1472 · "Flat-band electronic bipolarity in a Janus and Kagome vdW semiconductor Nb3TeI7", Adv. Mater. (2025), doi:10.1002/adma.202415045 | https://taehwan.postech.ac.kr/ ; https://taehwan.postech.ac.kr/research/publications.do |
| 물리 | AMEX(극한조건 신물질 연구실) · 김준성 | 위상 vdW 자성체, 위상 반금속(nodal-line, 카고메), 상관 vdW 물질·이종구조(Mn3Si2Te6, SrAs3, Ni3In2S2) | 단결정 성장(flux, CVT/PVT, Bridgman), FIB·e-beam 리소그래피, 희석냉동기, 20 T 자석, 다이아몬드 앤빌 셀 / 결정 CIF·Laue/XRD, 밴드·Fermi surface 데이터 (형식은 추정) | "High-temperature concomitant metal-insulator and spin-reorientation transitions in a compressed nodal-line ferrimagnet Mn3Si2Te6", Nat. Commun. 15, 3998 (2024) · "Unveiling Three Types of Fermions in a Nodal Ring Topological Semimetal through Magneto-Optical Transitions", PRL 135, 086901 (2025) | https://amex.postech.ac.kr/research ; https://amex.postech.ac.kr/publications |
| 물리 | 양자나노소자 연구실 · 이길호 (ghleelab) | 그래핀–초전도체 하이브리드 소자, hBN/그래핀 vdW 적층, Josephson 접합(트위스트 Bi-2212 포함), 위상 초전도 | 2D 전사·적층, 극저온 양자수송 (구체 장비는 페이지에 명시되지 않음) / 소자 레이아웃(GDS), 적층 순서·트위스트 각 메타데이터 (형식은 추정) | "Thermal detection of single photons using Dirac fermions", Nat. Commun. 17, 3845 (2026), doi:10.1038/s41467-026-70648-0 (DOI는 기사 URL에서 유추) · "Remote CF4 Plasma Fluorination of Graphene for Low-Damage Spin–Orbit Engineering", Nano Lett. 26, 8224 (2026), doi:10.1021/acs.nanolett.6c01475 | https://physics.postech.ac.kr/physics/research/condensed.do ; https://ghleelab.postech.ac.kr/ ; https://ghleelab.postech.ac.kr/ghleelab/pub/publications.do ; https://www.eurekalert.org/news-releases/942880 |
| 물리 | 이현우 이론연구실 (스핀·오비탈 수송) | 전이금속 박막(Ti 등)의 오비탈 홀 효과, 오비트로닉스, 스핀-궤도 결합, 계면 | 이론·제1원리/tight-binding 계산 (추정): Wannier90 기반 모델, 밴드·Berry curvature (추정) | "Observation of the orbital Hall effect in a light metal Ti", Nature 619, 52–56 (2023), doi:10.1038/s41586-023-06101-9 · "Nonlocal electrical detection of reciprocal orbital Edelstein effect", Nat. Commun. (2025), doi:10.1038/s41467-025-61602-7 | https://physics.postech.ac.kr/physics/research/condensed-theory.do ; https://sites.google.com/site/hyunwoolee1/ ; https://pheng.postech.ac.kr/view/eResearchlight/93/ |
| 물리 | CNPLab · 지승훈 | 상변화 메모리(Ge-Sb-Te, GeTe) 비정질·준안정 입방상, 공공(vacancy) 정렬, 저차원 물질, 열전, 위상절연체, 탄소나노소재 | DFT 제1원리 계산, 머신러닝 포텐셜(GAP, 자체 RAG 샘플링), 대규모 MD / POSCAR·OUTCAR, MD 궤적(XYZ/LAMMPS dump) (형식은 추정) | Choi, Ghim, Jhi, "Vacancy ordering and boson peak in metastable cubic Ge-Sb-Te ... machine-learning potentials", arXiv:2309.01089 (v. 2024-01) | https://physics.postech.ac.kr/physics/member/professor.do?mode=view&articleNo=36795 ; http://cnpl.postech.ac.kr/ ; https://arxiv.org/abs/2309.01089 ; https://poasis.postech.ac.kr/handle/2014.oak/121605 |
| 물리 | 양자물질이론연구실 · 박진수 | 양자물질의 전자-포논 상호작용, 수송, 스핀 이완·결맞음 | 제1원리 다체 섭동론, PERTURBO(주 개발자). Quantum ESPRESSO와 Wannier90 기반이다(PERTURBO 구조로부터 추정) / QE 입력·출력, Wannier 함수, 전자-포논 행렬 HDF5 (형식은 추정) | "Data-driven compression of electron-phonon interactions", Phys. Rev. X (2024) (Caltech 시절 공저, arXiv:2401.11393). POSTECH 소속 논문은 확인하지 못함 | https://physics.postech.ac.kr/physics/member/professor.do?mode=view&articleNo=36823 ; https://arxiv.org/abs/2401.11393 |
| 물리·반도체(겸무) | 나노광학(근접장) 연구실 · 박경덕 (nearfield.postech.ac.kr) | TMD 단층·이종이층의 엑시톤·트리온·층간 엑시톤, 결함 국소 엑시톤 | 팁 증강 분광(TEPL/TERS), 약 10–20 nm 분해능, 나노광학 계측 / 하이퍼스펙트럴 맵 (형식은 추정) | "Tunable interlayer excitons and switchable interlayer trions via dynamic near-field cavity", Light Sci. Appl. (2023), doi:10.1038/s41377-023-01087-5 | https://gradsemi.postech.ac.kr/members/professor/ ; https://www.eurekalert.org/news-releases/985115 |
| 반도체 | Chalcogenide Semiconductor Lab · 강대환 (삼성전자 반도체연구소 수석연구원 출신) | 칼코게나이드·산화물 메모리, OTS 셀렉터, selector-only memory(SOM), 2T-0C 셀 구조, 금속 칼코게나이드 ALD, IGZO 접합 | ALD 공정, 소자 제작·전기 측정 / 셀 구조 GDS·TCAD 구조, 비정질 구조 MD 모델 (형식은 추정) | Kang·Hwang 공저, 50 nm OTS selector-only memory의 재료 설계 및 UV 처리 연구 (2023-12, POSTECH 저장소 기록) · 2025 논문 목록에 IGZO 접합 특성 ACS AMI 논문 등 | https://semi.postech.ac.kr/semi/people/professor-view1.do?key=6 ; https://cslab.postech.ac.kr/ ; https://cslab.postech.ac.kr/Paper-2025 ; https://poasis.postech.ac.kr/handle/2014.oak/121005 |
| 반도체 | IMPD(원자층 공정·소자 연구실) · 정성웅 (SK하이닉스 출신) | DRAM 축소, high-k 커패시터, 원자층 공정, 표면 반응, 영역선택 증착(ASD) | ALD/ALE (추정), 표면 반응 DFT (추정) / 표면 slab POSCAR, 공정 시뮬레이션 (형식은 추정) | 2023–2026 논문은 확인하지 못함(연구실 사이트가 자동 접근을 403으로 차단) | https://semi.postech.ac.kr/semi/people/professor.do ; https://impd.postech.ac.kr/Professor ; https://impd.postech.ac.kr/Atomic-Layer-Process |
| 반도체 | TEAM(미래소자 및 회로 연구실) · 백록현 | Fin, GAA nanosheet, Forksheet, CFET, 수직 소자, Flash/DRAM, STT/SOT, 3DIC, 후면전력·후면 신호 배선 | Sentaurus TCAD(논문에 명시), BSIM-CMG 컴팩트 모델 + 멀티태스크 ML 파라미터 추출 / TCAD TDR 메시, GDS, SPICE 모델카드 (TDR·GDS·SPICE는 추정) | "Ultra-stacked Forksheet-FET and Monolithic Complementary-FET for Å7~5 node Visibility", IEDM (2024) · Jeong, Lee, Baek, Si nanosheet FET 전열 거동, Nanomaterials 14(12) 1006 (2024) · "First M3D-Integrated 4K ECRAM Chip ...", IEDM (2025) | https://sites.google.com/view/team-postech-ac-kr/ ; https://team.postech.ac.kr/publication/conferences ; https://mdpi.com/2079-4991/14/12/1006 |
| 반도체 | EESL · 이병훈 (반도체공학과장) | 저전력 신소자, 3진(ternary) 로직 소자(그래핀 barristor, DNTT stack-channel, anti-ambipolar), 이종접합 트랜지스터 | 소자 제작·측정, 소자 모델링 (TCAD 사용은 추정) / 밴드 정렬 다이어그램, 소자 단면 (형식은 추정) | Kim & Lee, ternary stack-channel full adder, Nanoscale Adv. (2025) | http://eesl.postech.ac.kr/ ; https://pubs.rsc.org/en/content/articlehtml/2025/na/d5na00045a |
| 반도체 | Quantum Device Microscopy Lab · 오명철 | 트위스트 양자물질(magic-angle 이층 그래핀 등), 2D 위상·강상관계, 2D 반도체, 소자 동작 중 SPM | device-STM/SPM / 모아레 초격자 모델, STM 맵 (형식은 추정) | Jeon & Oh, "Resolving exotic quantum states using scanning tunneling microscopy" (리뷰), Curr. Appl. Phys. 68, 58–70 (2024), doi:10.1016/j.cap.2024.08.011 (IBS 소속으로 기재) | https://molab.postech.ac.kr/molab/res/research_area.do ; https://pr.ibs.re.kr/handle/8788114/15548 |
| 반도체(겸무, 신소재) | AEFI · 최시영 | 산화물 강유전체(브라운밀러라이트 SrFeO2.5, CaFeO2.5), 계면·결함·도메인, 트위스트 SrTiO3 계면 | 원자분해능 (S)TEM(연구실 소개에 "전자·원자·미세구조 이미징"), DFT 협업 (추정) / STEM 이미지(dm3/dm4), CIF·POSCAR 슈퍼셀 (형식은 추정) | "Sub-unit-cell-segmented ferroelectricity in brownmillerite oxides by phonon decoupling", Nat. Mater. (2025), doi:10.1038/s41563-025-02233-7 | https://semi.postech.ac.kr/semi/people/professor.do ; http://aefi.postech.ac.kr ; https://www.eurekalert.org/news-releases/1085249 |
| 반도체(겸무, 신소재) | SIDP · 황현상 | 원자 규모 이온 이동형 RRAM·CBRAM, OTS/Se 기반 셀렉터, ECRAM, 3D NAND Si 채널 결정화(Ni MILC + 시드층 + 마이크로파 어닐) | 소자 제작·측정, 155층 3D NAND 구조(삼성전자 공동) / 3D NAND 단면 TEM, 결정립 방위(EBSD) 데이터 (형식은 추정) | 3D NAND 채널 결정 성장 방향 제어, VLSI Symposium (2026), Nature Electronics Research Highlight 선정 · Se 기반 selector-only memory(약 10 ns 쓰기), 2023-12 학회 | https://www.khan.co.kr/en/article/202608071059027 ; http://sidp.kr ; https://oasis.postech.ac.kr/handle/2014.oak/121005 |

참고 후보(상세 조사 안 함):
- 김지훈: 위상물질·초전도
- 최영준: 트위스트·능면체 다층 그래핀
- 이대수: 이종구조
- 이장식: 신소재 메모리 (http://neml.postech.ac.kr/)
- 이상설: 반도체공학과 겸임. X선 회절 광학, 3D 이미징, 방사광 기반 재료 연구. PAL 빔라인과 연계되는 후보이며, 방사광 연계는 추정.

출처: https://physics.postech.ac.kr/physics/research/condensed.do , https://semi.postech.ac.kr/semi/people/professor.do

## 2. 연구실별 메모 (구조 시각화가 중요한 이유와 XR·AI 기회)

- **염한웅 / 김태환 (STM·ARPES 표면물리)**: 원자선 솔리톤, CDW 도메인월, 킨크는 원자 배열과 국소 전자상태가 결합된 3D 구조다. 그런데 STM 결과는 2D 높이맵으로만 볼 수 있다. 연구자는 STM 맵 위에 DFT 원자모델을 겹쳐 비교한다. **XR 기회**: STM 높이맵, 원자모델(POSCAR), ARPES 밴드와 브릴루앙 영역 컷을 한 공간에 겹쳐 보여줄 수 있다. **AI 기회**: STM 결함·도메인 자동 분류. (추정)
- **김준성 (AMEX)**: 위상 반금속의 nodal line과 ring은 k-공간 3D 곡선이라 2D 그림으로 전달하기 어렵다. 카고메와 Janus 층 구조도 마찬가지다. **기회**: 실공간 결정구조와 BZ 및 nodal ring을 동시에 3D로 보여주는 XR 수업 자료. 소재구조론의 역격자·BZ 내용과 바로 연결된다. (추정)
- **이길호 (vdW 소자)**: hBN/그래핀/초전도체 적층 순서와 트위스트 각이 물성을 결정한다. **기회**: 적층과 모아레를 XR로 조립해 보는 "가상 스태킹" 도구. 실제 전사 공정 전에 계획 단계로 쓸 수 있다. (추정)
- **이현우 / 박진수 (이론)**: 오비탈 홀 효과, Berry curvature, 전자-포논 결합은 k-공간 스칼라·벡터장이라 슬라이스 단면만으로는 보기 어렵다. **기회**: Wannier90과 PERTURBO 출력을 BZ 위 3D 등위면으로 렌더링. LLM 에이전트가 계산 입력 파일 생성을 보조할 수 있다. (추정)
- **지승훈 (ML 포텐셜, 상변화 물질)**: 수만 원자 규모의 GST MD 궤적에서 공공 정렬과 비정질 링 통계를 봐야 한다. 기존 OVITO 같은 2D 화면 도구로는 내부를 보기 어렵다. **기회**: XR에서 MD 궤적을 재생하고 단면을 잘라 보기. 강대환·황현상의 칼코게나이드 메모리 연구와도 접점이 있다. (추정)
- **박경덕 (근접장 분광)**: TMD 이종이층의 국소 변형과 결함을 나노 분해능 분광 맵으로 측정한다. **기회**: 분광 맵과 결정·적층 모델을 겹쳐 보기. 반도체 계측·검사 교육 자료로도 쓸 수 있다. (추정)
- **백록현 (TEAM)**: GAA, Forksheet, CFET, 후면 배선은 본질적으로 3D 집적 구조다. TCAD 결과는 단면 컷으로 보는 경우가 많다. **기회**: TCAD 구조와 메시(TDR)를 3D로 XR에 띄워 게이트·채널·배선을 분해해 보는 학부 교육. "반도체소자II", "고급 로직 반도체 소자" 수업과 연결된다. **AI**: 이미 ML 기반 컴팩트 모델 추출을 하고 있다. (기회 부분은 추정)
- **황현상 / 강대환 / 정성웅 (메모리·공정)**: 155층 3D NAND 채널의 결정립 방향, OTS 비정질 국소 구조, DRAM high-k 커패시터 ALD 막은 모두 원자 규모와 셀 규모를 넘나드는 다중 스케일 구조다. **기회**: 원자(ALD 표면반응) → 셀 → 어레이로 이어지는 줌 가능한 XR 뷰어. "메모리 소자/공정", "박막공정" 수업 자료로 쓸 수 있다. (추정)
- **최시영 (STEM)**: 원자분해능 STEM 이미지와 결정 모델(브라운밀러라이트 산소 공공 채널)을 대조하는 작업이 핵심이다. **기회**: STEM 투영 방향을 XR에서 결정 모델 회전과 연동해 보여주기. 이는 지금 Crystal XR의 정대축(zone axis)·밀러면 기능과 직접 연결된다. (추정)
- **오명철 (device SPM)**: 모아레 초격자의 주기와 국소 꼬임은 3D 원자모델이 없으면 직관적으로 파악하기 어렵다. **기회**: 트위스트 각을 슬라이더로 조절하는 모아레 XR 데모. (추정)

## 3. 반도체공학과 · 반도체대학원 교과목 (기존 과목 리스트에 없던 것)

### 3-1. 반도체공학과 학부 교육과정
출처: https://semi.postech.ac.kr/semi/department/curriculum.do
- 페이지에는 한글 과목명만 있고 과목코드는 없다.
- 학년 구분은 페이지 레이아웃 기준이며, 같은 과목이 여러 학년에 중복 표기된 경우가 있다.

- **1학년**: 새내기연구참여, 반도체 입문, 반도체 산업 경영 세미나
- **2학년**: 반도체 소자, 반도체 공업수학, 반도체 소자I, 반도체 전기/자기학, 반도체집적공정개론I·II, 반도체 회로의 이해, 반도체공학실험, 반도체 지적재산권, 반도체 전자기학개론, 반도체를 위한 물리, 반도체 소재개론, 연구참여A, 글로벌 기술 전문가 강의
- **3학년**: 반도체소자II, 메모리 소자/공정, BEOL/패키징, 초집적회로설계, 반도체 테스트 및 신뢰성, 반도체 소재 분석, 반도체 전자회로II, 컴퓨터 구조 설계, 해외 현장 연수, 연구참여B·C
- **4학년**: 나노 전자 소자, 양자 소자 및 컴퓨팅, RF/아날로그 회로 설계, 풀커스텀 집적회로, 전력반도체 회로, 이미지 센서, 반도체 계측 및 검사의 기초, 국내 현장 연수, 연구참여D

검색 결과에서 확인한 과목코드(plms 강의계획서 제목, 직접 접속하지 않음):
- SEMI208 반도체집적공정개론II (2025 가을)
- SEMI690D 특론: 메모리 반도체 (2025-2)

### 3-2. 반도체대학원 교과과정
출처: https://gradsemi.postech.ac.kr/admissions-academics/curriculum/ (2026학년도 요람 기준, 한글명만 있음)

- **핵심필수**: 반도체기술생태계(2학점)
- **연구학점**: 반도체산업기술세미나(1), 산학협력 R&D 프로젝트 연구 I·II, 인턴십, 석사·박사논문연구
- **회로설계/시스템**: 고급 컴퓨터설계, 아날로그 집적회로, Chip-to-chip IO 설계, 초고주파공학, 초고주파능동회로, RF회로설계, 전력 관리 집적 회로 설계, 고급전자기학I, 통계통신이론, 컴퓨테이셔널인텔리전스, 초집적회로해석 및 설계소프트웨어, VLSI 신호처리, 특론: 밀리미터파 송수신기 설계, 특론: 통계적 추론 및 러닝 알고리즘, 특론: 효율적인 인공지능 모델
- **반도체소자/소재** (구조 시각화와 관련성이 높음): **원자구조해석**, **고급 로직 반도체 소자**, 메모리 반도체와 통계, **반도체박막물성학**, 반도체 공정 심화, **박막공정**, 반도체 수송 이론, 프린팅 기술의 원리와 응용, 양자컴퓨터와 반도체, 광집적회로, **위상물질 정보소자**, 양자물질 분광학, 특론: 메모리반도체, 특론: 나노전자재료및소자, 특론: 반도체 소자와 인공지능 연산, 특론: 진공 및 박막공학: 이론과 실제, 특론: 스트레쳐블 유연 전자공학, **특론: 반도체 소자 수치 해석 입문**(TCAD 관련, 추정)
- **공정/패키징/테스트**: BEOL 회로 설계, 특론: 광계측 특론, 특론: 반도체 8대 공정과 제품 개발 (검색 결과상 코드 GSST690G)
- **융합선택**: 학부 300·400단위 과목, 타 학과 대학원 과목
- **이수학점**: 석사 28, 박사 32, 석박통합 60

관련 타학과 과목(검색 결과 제목만 확인):
- PSEP502 CMOS Fabrication Laboratory
- DISU301 반도체공정실습
- AMSE742D 특론: 메모리반도체
- CHEB770 반도체 소재 및 소자 특론
- EECE490E 특강: 반도체공정

출처: WebSearch 결과에 나온 plms 강의계획서 제목(예: https://plms.postech.ac.kr/local/ubion/course/syllabusV.php?id=13155 , id=15860, id=13498, id=13623, id=15817). 직접 열람하지 않음

## 4. 한계
- cslab.postech.ac.kr와 impd.postech.ac.kr는 자동 접근을 403으로 막아서 논문 목록을 직접 확인하지 못했다.
- 박진수 교수의 POSTECH 소속 논문, 정성웅 교수의 최근 논문, 황현상 교수 3D NAND 연구의 정식 논문 DOI는 확인하지 못했다.
- 데이터 형식 열은 전부 추정이다. 각 연구실에 실제 사용 형식을 확인하는 인터뷰가 필요하다.
