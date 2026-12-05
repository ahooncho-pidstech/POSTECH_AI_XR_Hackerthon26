# 결정학·결정구조·회절 학습의 오개념과 교수 전략 (Crystal XR 기능 설계용)

> 조사 방법 메모: 이 세션은 네트워크 제한으로 journals.iucr.org, pmc.ncbi.nlm.nih.gov, peer.asee.org, ddd.uab.cat 본문을 **직접 열 수 없었다**(WebFetch가 DNS 실패). 따라서 아래 내용은 웹 검색 결과의 초록·발췌문에 근거하며, 수치나 문항 수준 세부는 원문 확인이 필요하다. 검색으로 확인되지 않은 것은 모두 "Gaps"에 적었다. 요청서에 나온 "Smith/Nakhleh", "Kriegner" 같은 이름은 결정학 오개념 연구로는 확인하지 못했다.

## 1. 단위격자·격자 vs 결정구조(격자+기저), 원자 수 세기, 배위수, 충전율, 틈새자리

### Takeaway
가장 근거가 탄탄한 오개념은 (a) "격자점 = 원자"라는 혼동과 단위격자 모양(축·각 관계)에 대한 오해, (b) FCC/BCC의 (100)/(110)/(111) 면 위 원자 배열을 그릴 때 원자 누락·추가·위치 오류·접촉 오류이며, 난이도는 (100)<(110)<(111) 순으로 높아진다. 원자 수 세기(꼭짓점 1/8 등)·배위수에 대한 체계적 오개념 연구는 이번 조사에서 찾지 못했다.

### Cited Findings
- L. Casas, "Common misconceptions in crystallography and crystal optics", *J. Appl. Cryst.* 59, 239–247 (2026), doi:10.1107/S1600576725010635. 6개 오개념을 상세히 다룸. 가장 기본적인 것은 단위격자 계량(metric)과 가능한 모양에 대한 오해로, Brock & Lingafelter(1980)가 이미 지적했으며, 결정계를 a≠b≠c, α≠β≠γ 같은 **부등식**으로 쓰는 오류가 여전하고 생성형 AI도 같은 오류를 낸다고 지적 — [IUCr](https://journals.iucr.org/j/issues/2026/01/00/dv5029/index.html), [mindat 서지](https://www.mindat.org/reference.php?id=19575285), [PubMed](https://pubmed.ncbi.nlm.nih.gov/41647183/)
- 같은 논문: "많은 학생이 격자점과 원자/이온을 혼동하거나, 점들의 병진 동등성(translational equivalence)과 대칭 동등성(symmetry equivalence)을 혼동한다." 또한 trigonal(결정계/대칭) vs rhombohedral(격자)을 구분해야 함 — trigonal 공간군은 rhombohedral 또는 hexagonal 격자에 놓일 수 있음. 그 밖에 XRD 패턴을 "스펙트럼"이라 부르는 오류 등 — [PMC 전문](https://pmc.ncbi.nlm.nih.gov/articles/PMC12871485/)
- C. H. Brock & E. C. Lingafelter, "Common misconceptions about crystal lattices and crystal symmetry", *J. Chem. Educ.* 57(8), 552 (1980), doi:10.1021/ed057p552. 교과서에 나타나는 격자·결정 대칭 관련 오류를 정리 — [서지 레코드](https://opact.sdu.edu.tr/vufind/SummonRecord/FETCH-LOGICAL-a259t-4c555a032b93ac42e2b63ef4645c7190848f0a50a8f5cb50f1dabd7bdc1748813)
- S. Krause & A. Waters(추정 저자 표기), "Uncovering and repairing crystal structure misconceptions in an introductory materials engineering class", IEEE Frontiers in Education (2012). 학생 스케치에서 만든 객관식 설문으로 FCC/BCC 면 위 원자 배열 오개념 범주를 도출: **원자 누락, 원자 추가, 원자 위치 오류, 두 종류의 잘못된 접촉(touching)**. (100)→(110)→(111)로 갈수록 FCC·BCC 모두 어려워짐 — [IEEE Xplore](https://ieeexplore.ieee.org/abstract/document/6462296/similar), [ResearchGate(Krause 프로필 요약)](https://www.researchgate.net/profile/Stephen-Krause)
- 위 연구에서 수업 후 결정 공간시각화 개념이 향상되었으나, 입문 수업 40명 중 상당 비율이 교정되지 않은 오개념을 유지 → 10문항 Crystal Spatial Visualization Survey 개발(사전·사후 검사용 제안) — [ASEE PEER: Development of a Crystal Spatial Visualization Survey](https://peer.asee.org/development-of-a-crystal-spatial-visualization-survey-for-introductory-materials-classes)
- 후속 ASEE 연구: 컴퓨터 기반 인터랙티브 활동(1·2부) 진행 중 오개념이 감소했고, **FCC (110) 면 투영에서 가장 큰 향상** — [ASEE PEER: Measuring Student Learning of Crystal Structures Using Computer-based Visualizations](https://peer.asee.org/board-14-materials-division-measuring-student-learning-of-crystal-structures-using-computer-based-visualizations.pdf), [ASEE PEER: A Computer-based Interactive Activity for Visualizing Crystal Structures (Paper #20127)](https://peer.asee.org/a-computer-based-interactive-activity-for-visualizing-crystal-structures-in-introductory-materials-science-courses.pdf)
- 또 다른 엔지니어링 수업 연구도 학생들이 FCC의 (110)·(111) 면 원자 배열 그리기에서 오류를 낸다고 보고 — [ASEE PEER](https://peer.asee.org/measuring-student-learning-of-crystal-structures-using-computer-based-visualizations.pdf)
- 2002 *CERP* 연구: 구 충전(sphere packing)·결정격자 실물 모형을 쓴 실험군이 입방 구조의 단위격자를 인식하고 모형에서 실험식을 유도할 수 있었음 — [RSC CERP 2002 Issue 2](https://pubs.rsc.org/en/Content/ArticleLanding/2002/RP/B2RP90015G)
- 2026 프레임워크 논문(Making the Invisible Visible): 학생들은 회절 패턴이 원자 위치를 직접 보여준다고 가정하거나, 격자 속 원자를 정적이고 완벽히 배열된 것으로 여긴다고 보고 — [ResearchGate](https://www.researchgate.net/publication/394407944_Making_the_Invisible_Visible_A_Pedagogical_Framework_for_Teaching_Crystallography_through_Modeling_and_Representation)
- 꼭짓점 원자는 8개 단위격자가 공유 → 1/8 기여(NaCl 예제) 같은 표준 설명은 교육 자료 수준에서만 확인 — [RSC Education](https://rsc.li/3nk5PdP), Cornell 신입생 과제는 셀당 원자 수·원자당 결합 수·정투영도 그리기를 핵심 기능으로 제시 — [Cornell Lee lab](https://leelab.chem.cornell.edu/files/2014/05/week6-cognitive-reasoning-1-2013-25ueb62.pdf)

### Inferences
- Crystal XR 기능 매핑: "격자점만 보기 ↔ 기저(원자) 얹기" 토글(격자+기저=구조 분해 애니메이션)은 Casas가 지적한 핵심 혼동을 직접 겨냥한다. 같은 격자(FCC)에 다른 기저(Cu, NaCl, 다이아몬드)를 얹어 비교하는 모드가 유용할 것.
- "면 단면 보기"(Miller 면에 놓인 원자만 남기고 원 크기를 실제 반지름으로 그려 접촉 여부를 보이기)는 Krause의 오개념 범주(누락·추가·위치·접촉)를 그대로 겨냥한다. 특히 (110)·(111)을 우선 지원해야 효과가 큼.
- 원자 수 세기: 셀 경계에서 원자를 잘라 보여주는(꼭짓점 1/8, 면 1/2, 모서리 1/4 조각) "잘린 셀" 렌더링 + 합계 표시가 자연스러운 개입이지만, 효과 근거는 이번 조사에서 확인 못 함.
- 결정계 정의를 부등식이 아닌 "대칭이 요구하는 조건(등식)"으로 표기해야 함 — 앱 문구·Claude 프롬프트에서도 a≠b≠c 식 표기를 피하도록 할 것(Casas: 생성형 AI도 같은 오류).

### Gaps
- 원자 수 세기·배위수·충전율·팔면체/사면체 틈새자리에 대한 실증적 오개념 연구(JCE/CERP)를 찾지 못함. 2002 CERP 논문의 저자명·효과 크기도 미확인.
- Krause 2012 설문의 문항·신뢰도·정확한 비율은 원문 접근 불가로 미확인.

## 2. 대칭 요소·점군·스테레오 투영(3D→2D), 공간능력(심적 회전)과의 관계

### Takeaway
대칭 학습의 핵심 장애는 3D 시각화와 2D 표상(스테레오 투영, Hermann–Mauguin 기호) 간 변환이며, 3D 렌더링·가상 모형이 2D 투영보다 해석이 쉽고 특히 공간능력과 무관하게 도움이 된다는 소규모 근거가 있다. 공간능력과 결정구조 과제 성적의 상관은 중간 정도(r≈0.3)다.

### Cited Findings
- Y. Tuvi-Arad & P. Gorsky, "New visualization tools for learning molecular symmetry: a preliminary evaluation", *Chem. Educ. Res. Pract.* 8, 61–72 (2007), doi:10.1039/B6RP90020H. 웹+Excel 기반 도구로 3D 분자에 대칭 요소를 찾아 그리게 함; 질적 연구에서 3D 그래픽이 3D 시각화 어려움 극복과 복잡한 분자의 대칭 요소 찾기에 도움된 것으로 보임 — [RSC](https://pubs.rsc.org/en/content/articlehtml/2007/rp/b6rp90020h), [Open Univ. Israel](https://cris.openu.ac.il/en/publications/new-visualization-tools-for-learning-molecular-symmetry-a-prelimi-2/)
- Madback & Tuvi-Arad(고급 대칭 과목 학부생 9명): 온라인 도구로 대칭 요소를 **그리는 능력(시각 표상)**과 이를 **말로 설명하는 능력(언어 표상)** 사이에 큰 격차 — [Open Univ. Israel Chais 2025](https://www.openu.ac.il/chais2025_heb_and_eng_web/224/)
- Carlisle, Tyson & Nieswandt, "Fostering spatial skill acquisition by general chemistry students", *CERP* 16 (2015), doi:10.1039/C4RP00228H: 활동 후 대칭면 식별, 분자 시각화, 2D↔3D 표상 변환이 향상 — [RSC](https://pubs.rsc.org/en/Content/ArticleLanding/2015/RP/C4RP00228H)
- *Acta Chimica Slovenica* (2021, 학생 62명): 가상 모형이 실물(구체) 모형보다 대칭 이해를 더 향상시켰고, 고·저 공간능력 학생 모두에서 그러함 — [DOAJ](https://doaj.org/article/a5e358bc7b7f44bfba94e022645596d0)
- IUCr 논문(점군·자기 점군을 3D 렌더 시각화로 교수): 많은 학생이 점군의 스테레오 투영을 어려워하며 모두가 3D 물체의 심적 회전을 할 수 있는 것은 아님; 3D 렌더 시각화가 2D 투영보다 해석이 쉬워 학부생 이해가 좋아졌다고 보고 — [IUCr PDF](https://www.iucr.org/__data/assets/pdf_file/0006/13929/final_23.pdf), [ResearchGate](https://www.researchgate.net/publication/230674410_Teaching_crystallographic_and_magnetic_point_group_symmetry_using_three-dimensional_rendered_visualizations)
- Arribas 등, 32 결정학적 점군의 3D 내장 인터랙티브 PDF(*Computers & Geosciences*, 2014): 레이어 토글 콘솔, Hermann–Mauguin 기호와 스테레오 투영을 색으로 연결 — [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S0098300413002446)
- SPICA(스테레오 투영 인터랙티브 분석): 결정학은 대학 이전에 배우지 않아 1학년에게 낯설고 어렵다; 학생들은 SPICA가 스테레오 투영 실습 준비에 유용하다고 평가. 기존 가상 자료가 Hermann–Mauguin 기호·스테레오 투영 같은 필수적이지만 복잡한 측면을 다루지 않는다는 지적도 있음 — [ResearchGate](https://www.researchgate.net/publication/306124430_SPICA_stereographic_projection_for_interactive_crystallographic_analysis), [Virtual and Printed 3D Models for Teaching Crystal Symmetry and Point Groups](https://www.researchgate.net/publication/276512389_Virtual_and_Printed_3D_Models_for_Teaching_Crystal_Symmetry_and_Point_Groups); 게임형 연습 앱 XtereO — [XtereO](https://xtereo.lionrigstudio.com/)
- 무료 대칭 시각화 도구 리뷰(*J. Appl. Cryst.* 2024) — [PMC11460394](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11460394/)
- 공간능력 상관(Purdue, Bodner 그룹): 입문 화학에서 공간검사 점수와 결정구조 퀴즈 r=0.35, 결정구조 시험문항 r=0.32, 이온성 고체 구조 예측 r=0.29 (공간적이지 않아 보이는 화학양론 문항도 r=0.32) — [Purdue Bodner group PDF](https://chemed.chem.purdue.edu/chemed/bodnergroup/PDF_2008/48%20Pribyl.pdf), [Carter 등](https://chemed.chem.purdue.edu/chemed/bodnergroup/PDF_2008/50%20Carter.pdf); 리뷰: Harle & Towns (2010) — [Harle & Towns 2010](https://www.chem.purdue.edu/towns/Towns%20Publications/Harle%20Towns%202010.pdf)

### Inferences
- XR에서 대칭 요소(거울면·회전축)를 3D로 띄우고, 같은 화면에 **실시간 동기화된 스테레오 투영(2D) 패널**을 두어 축을 잡고 돌리면 투영의 점이 움직이게 하면 "3D→2D 번역" 장벽을 직접 연습시킬 수 있음(Arribas 색 연결 아이디어 차용: 기호의 각 자리 ↔ 3D 요소 ↔ 투영 기호를 같은 색으로).
- Madback & Tuvi-Arad의 시각–언어 격차 → 학생이 찾은 대칭 요소를 음성으로 설명하게 하고 Claude가 피드백하는 "설명하기" 단계가 현재 음성 에이전트 구조와 잘 맞음.
- 공간능력이 낮은 학생에게 가상 모형 이득이 유지된다는 근거(소규모)는 HMD 몰입형 회전·잡기 상호작용의 정당화 근거가 됨.

### Gaps
- 스테레오 투영 학습에 대한 대조군 있는 정량 연구는 찾지 못함(도구 소개·만족도 수준).
- 공간군(나선축·활주면) 학습 오개념 연구는 확인 못 함.

## 3. Miller 지수(면 vs 방향, 음수 지수, 육방정 4지수 Miller–Bravais), d-간격

### Takeaway
Miller 지수 오개념만 다룬 동료심사 연구는 이번 조사에서 찾지 못했다. 간접 근거로는 고지수 면((110),(111)) 위 원자 배열 그리기의 어려움(1절 Krause)과, 2D 위주 교재 때문에 격자면·Miller 지수 개념을 3D로 확장하기 어렵다는 지적이 있다.

### Cited Findings
- EwaldSphere 소프트웨어 논문(*J. Appl. Cryst.* 2018, Teaching and Education): 격자면·Miller 지수, Bragg 작도, 역격자, Ewald 구 작도 같은 기초 개념이 대체로 **2차원으로만 설명**되어 학생이 스스로 3D로 확장해야 한다고 지적 — [IUCr gj5217](https://journals.iucr.org/j/issues/2018/06/00/gj5217/index.html)
- FCC/BCC (100)<(110)<(111) 순으로 면 원자 배열 오류 증가 — [IEEE Xplore (Krause & Waters 2012)](https://ieeexplore.ieee.org/abstract/document/6462296/similar)
- 비동료심사 자료·포럼 수준: 학생들이 Miller 지수를 좌표로 취급, 원점을 지나는 면에서 절편-역수법이 깨짐(원점 이동 필요), 입방정에서 [111] 방향이 (111) 면의 법선인지 확신하지 못함 — [Physics Forums (일화적)](https://www.physicsforums.com/threads/miller-index-planes-and-directions-relationship.572955/), [advancematerialslab](https://advancematerialslab.com/miller-indices/)

### Inferences
- 기능: 면 (hkl)과 방향 [uvw]를 동시에 그려 입방정에서 [hkl]⊥(hkl), 비입방정(예: 육방정)에서는 일반적으로 성립하지 않음을 보여주는 비교 뷰; 절편 1/h,1/k,1/l 표시와 원점 이동 애니메이션; 평행한 면 묶음을 여러 장 그려 d-간격을 눈으로 재게 하기(현재 `science.js` d-spacing과 연동).
- 육방정 4지수 → 3지수 변환은 앱이 이미 하고 있으므로(측정 모듈), 두 표기를 나란히 보여주는 것이 저비용 개입.

### Gaps
- Miller 지수, 음수 지수, Miller–Bravais 4지수, d-간격에 대한 실증 오개념 연구(JCE/J. Mater. Educ./ASEE)를 찾지 못함 — 원문 데이터베이스 직접 검색 필요.

## 4. 역격자와 Ewald 구

### Takeaway
역격자는 "직접격자와 함께 도입하면 학생들이 영원히 혼란스러워한다"는 표현이 나올 만큼 어렵다고 널리 서술되지만, 근거는 대부분 교수자 경험·도구 논문이다. 제안된 개입은 3D 인터랙티브 Ewald 구, 구조를 바꾸면 역공간이 바뀌는 시뮬레이션, 레이저 광학 회절 시연, 코드로 역격자 벡터 직접 계산하기 등이다.

### Cited Findings
- Slebodnick, Julian & Julian, "Teaching the Reciprocal Lattice", *Acta Cryst. A* (2023, 학회 초록 a61889): 직접격자와 역격자를 함께 도입하면 많은 학생이 계속 혼란스러워한다 — [IUCr PDF](https://journals.iucr.org/a/issues/2023/a1/00/a61889/a61889.pdf)
- EwaldSphere(Windows) — 가상 단결정 회절계 위에 Ewald 구를 겹쳐 보여줌; Ewald 작도는 학생이 위압감을 느끼지 않게 가르치기 어렵고 교재가 대부분 2D — [IUCr J. Appl. Cryst. 2018 gj5217](https://journals.iucr.org/j/issues/2018/06/00/gj5217/)
- DoITPoMS "Reciprocal Space" TLP: 인터랙티브 Ewald 구 모듈 포함 — [DoITPoMS](https://www.doitpoms.ac.uk/tlplib/reciprocal_lattice/); EPFL Ewald sphere 애니메이션 — [EPFL](https://epfl.ch/schools/sb/research/iphys/teaching/crystallography/ewald-sphere-animation); IUCr 교육 팜플렛 4 (Authier, The reciprocal lattice) — 수학 배경이 강한 학부 4학년 대상 — [IUCr pamphlet 4](https://www.iucr.org/education/pamphlets/4)
- "Teaching Reciprocal Space to Undergraduates via Theory and Code", *J. Chem. Educ.* 93(12), 2106 (2016), doi:10.1021/acs.jchemed.6b00392: 소그룹이 역격자 벡터를 만들고 제1 브릴루앙 영역을 구성; 물리화학 교재는 고체 내용을 뒤로 미룬다고 지적 — [ACS PDF](https://pubs.acs.org/jceda8/article-pdf/93/12/2106/8749808/ed6b00392.pdf)
- 레이저 회절(Au 마이크로디스크 배열) 광학 시연 논문: 개념이 학부생에게 상당히 어렵다(Radford 1975 인용) — [PMC8805169](https://pmc.ncbi.nlm.nih.gov/articles/PMC8805169/)
- 인터넷 기반 회절 시뮬레이션: 학생이 구조를 직접 만들고 수정하며 역공간 변화를 관찰; 역공간의 형식적 수학 기술 이해가 어렵다 — [ResearchGate: Teaching diffraction using computer simulations over the Internet](https://www.researchgate.net/publication/264278901_Teaching_diffraction_using_computer_simulations_over_the_Internet)
- Glazer, *A Journey into Reciprocal Space*: 결정학자는 회절상→구조로 거꾸로 가고 고체물리학자는 역공간에서 출발 — 관점 차이 — [IOP](https://iopscience.iop.org/book/mono/978-1-6817-4621-0.pdf)

### Inferences
- Crystal XR의 `reciprocal` 사이드 뷰를 "직접격자 면 묶음 (hkl) ↔ 역격자 점 G_hkl(방향=면 법선, 길이=1/d)" 링크 하이라이트로 강화하면 두 공간을 동시에 도입할 때의 혼란을 줄이는 1:1 대응 학습이 가능(동시 하이라이트는 이미 XRD 피크 클릭에서 일부 구현).
- 3D Ewald 구: 파장(λ) 슬라이더와 결정 회전에 따라 구면을 통과하는 역격자점이 빛나고, 그 점의 2θ가 XRD 차트에 찍히는 연동 — 2018 논문의 "2D에만 머무는 교재" 문제를 XR 3D로 직접 해결. 분말 XRD = 역격자점 껍질(구각)과 Ewald 구의 교선으로 보여주는 애니메이션도 가능.
- 구조를 편집(치환·공공)하면 역공간 세기가 바뀌는 것(시뮬레이션 논문)은 이미 있는 `/api/edit`과 결합 가능.

### Gaps
- 역격자·Ewald 구 학습에 대한 인터뷰 기반 PER 연구나 대조군 효과 크기를 찾지 못함. Slebodnick 등의 구체 교수법 내용은 원문 미확인.

## 5. 구조인자·소멸 규칙, XRD 피크↔면 연결, 분말 패턴 지수화

### Takeaway
학생은 Bragg 식을 풀 수 있어도 기하를 그리지 못하고, 고차 회절(n)을 "다른 면에서 나온 빔"으로 오해한다. 또한 회절 패턴이 원자 위치를 직접 보여준다고 생각한다. 구조인자 기반 소멸 규칙 자체에 대한 오개념 실증 연구는 찾지 못했다.

### Cited Findings
- "Taking Bragg's Law to a Higher Cognitive Level: Using Sketches to Assess Misconceptions of X-ray Diffraction Orders", *J. Chem. Educ.* 103(8), 4237 (2026): 학부생은 고차 회절을 서로 다른 각도의 빔이 아니라 **다른 면에서 나오는 빔**으로 그리는 경향; Bragg 문제를 풀 수 있는 학생도 이 오개념을 보였고, 강의에서 세기–2θ 그래프를 보는 것이 일부에게 도움 — [ACS](https://pubs.acs.org/jceda8/article/103/8/4237/5203443/Taking-Bragg-s-Law-to-a-Higher-Cognitive-Level) (저자명 미확인)
- T. E. Weirich, "A new paper-based approach for teaching Bragg's law", *Acta Cryst. E* 81, 1195–1199 (2025, CC BY 4.0): 학생은 공식을 암송하지만 실제 실험 기하를 그리는 데 어려움 → 삼각자 기반 종이 모형으로 보강 간섭 직각 조건을 체험 — [IUCr oi2029](https://journals.iucr.org/e/issues/2025/12/00/oi2029/), [RWTH 저장소](https://publications.rwth-aachen.de/record/1022547); 같은 저자의 구조인자 교수 논문(2026.2) — [IUCr oi2031](https://journals.iucr.org/e/issues/2026/02/00/oi2031/index.html)
- 회절 패턴이 원자 위치를 직접 나타낸다는 가정 — [Making the Invisible Visible (2026)](https://www.researchgate.net/publication/394407944_Making_the_Invisible_Visible_A_Pedagogical_Framework_for_Teaching_Crystallography_through_Modeling_and_Representation)
- XRD 패턴을 "스펙트럼"이라 부르는 용어 오류 — [Casas 2026, IUCr](https://journals.iucr.org/j/issues/2026/01/00/dv5029/index.html)
- 교육 자료 수준: 소멸 = 구조인자 0, P/I/F/C/R 소멸 조건; NaCl·다이아몬드·HCP 허용 피크 조건과 KCl처럼 등전자 이온이 추가 소멸을 만든다는 점은 학생이 자주 놓침 — [Rutgers handout](https://www.physics.rutgers.edu/~eandrei/389/xrays/exp.pdf), [LibreTexts](https://chem.libretexts.org/Courses/Williams_School/Advanced_Chemistry/17:_Crystallography/17.04:_X-ray_Diffraction)

### Inferences
- 현재 앱의 "피크 클릭 → (hkl) 면 하이라이트" + 웹 XRD의 ghost reflection(격자는 허용하나 기저 때문에 소멸한 반사를 점선으로)은 "소멸은 격자가 아니라 기저의 간섭"이라는 점을 보여주는 직접 개입이며, 문헌상 공백을 메우는 기능이다. 원자를 치환해 (예: NaCl→KCl 등전자) 피크가 사라지거나 나타나는 것을 보여주는 "예측-관찰" 과제가 자연스럽다.
- 고차 회절 오개념 대응: (100)의 2차 = (200) 반사가 **같은 면 묶음**에서 다른 각도로 나온다는 것을, 면 하이라이트 시 d/n 간격의 가상 면을 함께 그려 보여주기.
- 구조인자 위상자(phasor) 합 시각화: 셀 내 각 원자의 기여를 화살표로 더해 0이 되는 것을 보여주면 F_hkl=0의 의미를 시각화(근거는 도구 수준 추론).

### Gaps
- 분말 패턴 지수화 오류(예: 입방 격자 판별 오류), 구조인자 계산 오개념에 대한 실증 연구 미발견.

## 6. 결함(점결함, Kröger–Vink 표기)·도핑

### Takeaway
Kröger–Vink 표기 학습 난점에 대한 교육 연구는 찾지 못했다. 재료 개념 인벤토리(MCI) 계열 연구가 결정구조·원자 배열 오개념을 K-12 물리과학 오개념과 연결지어 다루지만, 결함 특화 근거는 확인 못 함.

### Cited Findings
- Purzer, Krause & Kelly, "What lies beneath the materials science and engineering misconceptions of undergraduate students", ASEE (2009, AC 2009-759): MSE 오개념을 K-12 물리과학 오개념(결정 구조의 본성, 단위격자 등)과 연결 — [ASEE PEER](https://peer.asee.org/what-lies-beneath-the-materials-science-and-engineering-misconceptions-of-undergraduate-students.pdf)
- Krause, Tasooji & Griffin, "Origins of misconceptions in a materials concept inventory", ASEE (2004): 포커스 그룹으로 MCI 오개념의 기원 추적 — [ASEE PEER](https://peer.asee.org/origins-of-misconceptions-in-a-materials-concept-inventory.pdf)
- Kröger–Vink 표기 구성: 주 기호(종)·아래첨자(자리)·위첨자(유효 전하 ×, •, ′); 반응식에서 질량·자리·전하 균형 필요 — 교재/강의자료 수준 — [Wikipedia](https://en.wikipedia.org/wiki/Kr%C3%B6ger%E2%80%93Vink_notation), [Norby 강의 (UiO)](https://www.mn.uio.no/smn/english/research/projects/chemistry/236830-electra/Dissemination/Presentation/no16-norby-fundamentals-of-ssi---i-defects---valencia-2015.pdf), [Illinois MatSE584](https://dtrinkle.matse.illinois.edu/MatSE584/kap_2/backbone/r2_4_2.html)

### Inferences
- 유효 전하(실제 전하가 아니라 그 자리의 정상 점유 이온 대비 전하)가 핵심 혼동점일 것으로 추정 — 앱의 원자 편집(치환·공공) 시 해당 결함의 Kröger–Vink 기호와 유효 전하를 자동 표시하고, 전하 보상 결함(예: Y_Zr′ 2개 ↔ V_O•• 1개)을 함께 제시하는 기능은 근거 없는 추론이지만 저비용.

### Gaps
- 점결함·도핑·Kröger–Vink 학습 난점에 대한 실증 연구 미발견. MCI의 결함 관련 문항 내용 미확인.

## 7. 파일럿에 쓸 수 있는 개념 인벤토리·검증된 평가도구

### Takeaway
후보: (1) Materials Concept Inventory(30문항, 사전/사후, 원자 배열·결정구조 영역 포함), (2) Crystal Spatial Visualization Survey(10문항, Krause 등 2012, 결정구조 사전/사후 검사로 제안), (3) 공간능력 검사(PSVT:R / Purdue Visualization of Rotations). 결정학 전용으로 널리 검증된 개념 인벤토리는 찾지 못했다.

### Cited Findings
- MCI: 30문항 객관식 사전/사후, Force Concept Inventory를 모델로 함; 원자 결합, 전자구조·전기적 성질, 반응·단위, 원자 배열·결정구조 영역 — [ASEE PEER 검색 요약](https://peer.asee.org/origins-of-misconceptions-in-a-materials-concept-inventory.pdf); 요인 구조 분석 논문 — [ASEE PEER: Determining the Factor Structure of the MCI](https://peer.asee.org/determining-the-factor-structure-of-the-materials-concept-inventory)
- Crystal Spatial Visualization Survey(10문항) — [ASEE PEER](https://peer.asee.org/development-of-a-crystal-spatial-visualization-survey-for-introductory-materials-classes); 후속 연구에서 이 설문 6문항을 15문항 개념 인벤토리에 포함해 사용 — [ASEE PEER](https://peer.asee.org/board-14-materials-division-measuring-student-learning-of-crystal-structures-using-computer-based-visualizations.pdf)
- 공간능력: Purdue Visualization of Rotations 점수와 고교 화학양론 성취 r=0.341 (n=70); PSVT:R 개정판을 화학 과제 예측에 쓴 ESERA 2025 포스터 — [ESERA 2025 Nickel poster](https://www.chemiedidaktik.phil.fau.de/files/2025/08/Nickel_Poster-ESERA-2025-Kopenhagen.pdf), [Pribyl & Bodner](https://chemed.chem.purdue.edu/chemed/bodnergroup/PDF_2008/48%20Pribyl.pdf)
- 표상 역량 평가 예: ORCA(유기화학 표상 역량 평가, Kozma & Russell 기반, 일요인 모형이 더 적합) — [RSC CERP 2024](https://pubs.rsc.org/en/content/articlehtml/2024/rp/d3rp00188a)

### Inferences
- 파일럿 설계안: 사전 PSVT:R(공간능력 공변량) + Crystal Spatial Visualization Survey/MCI 결정구조 문항 사전·사후 + 앱 로그. 공간능력 하위 집단별 효과(가상 모형 이득이 공간능력 무관하다는 2021 연구 재현)를 보는 것이 의미 있음. 한국어 번역·사용 허가 필요.

### Gaps
- 역격자·회절·대칭 전용 검증 도구 미발견. MCI·CSVS 문항 원문/라이선스 확인 필요. PSVT:R과 결정구조 성적의 직접 상관 데이터 미발견(기존 r≈0.3은 다른 공간검사 기반).

## 8. 효과가 보고된 교수 접근(실물 모형, POGIL, POE, 예제, 다중 표상 DeFT, 표상 역량)과 VR/AR 근거

### Takeaway
다중 표상의 설계 원리는 Ainsworth DeFT(설계 변수·기능·인지 과제)와 Kozma & Russell의 표상 역량이 이론적 틀이다. 결정학 VR/AR·가상 모형 연구는 대부분 긍정적이지만 표본이 작고(n≈20–60) 자기보고 위주다. 결정학 대상 POGIL·POE 실증 연구는 찾지 못했다.

### Cited Findings
- S. Ainsworth, "DeFT: A conceptual framework for considering learning with multiple representations", *Learning and Instruction* 16, 183–198 (2006): 설계 변수, 표상의 기능, 학습자가 수행할 인지 과제의 세 관점 — [Nottingham repository](https://nottingham-repository.worktribe.com/output/23577631/deft-a-conceptual-framework-for-considering-learning-with-multiple-representations)
- R. Kozma & J. Russell, "Students becoming chemists: Developing representational competence", in *Visualization in Science Education* (Gilbert 편, Springer 2005), doi:10.1007/1-4020-3613-2_8 계열; 표상을 단독·함께 성찰적으로 사용해 화학 현상을 사고·소통·행동하는 기능 집합 — [RSC CERP 2024 ORCA](https://pubs.rsc.org/en/content/articlehtml/2024/rp/d3rp00188a), [Kozma affordances 2001](https://ctlweb.sri.com/chemsense/about/papers/KozmaAffordancesAERA2001.pdf)
- Vergara 등, "Virtual and Augmented Reality Environments to Learn the Fundamentals of Crystallography", *Crystals* 10, 456 (2020): 과학 전공 23명, 기존 방법보다 학습 효과 높고 긍정 피드백; AR 마커 위 3D 셀 — [ResearchGate](https://www.researchgate.net/publication/341807283_Virtual_and_Augmented_Reality_Environments_to_Learn_the_Fundamentals_of_Crystallography), [PDF](https://sites.ucmerced.edu/files/ldavila/files/vergara_et_al_2020-crystals-10-00456.pdf)
- Vergara 등 "A Virtual Resource for Enhancing the Spatial Comprehension of Crystal Lattices", *Educ. Sci.* 8, 153 (2018) — [doi:10.3390/educsci8040153](https://doi.org/10.3390/educsci8040153)
- "Learning about the Unit Cell and Crystal Lattice with Computerized Simulations and Games: A Pilot Study", *Simulation & Gaming* (2012): 3D 결정 격자에서 단위격자를 도출하는 VR 시뮬레이션(VUC)+보드게임, 동일 사전·사후 검사로 3D 구조 시각화 향상 보고 — [ERIC EJ958633](https://eric.ed.gov/?id=EJ958633)
- ASEE/CUNY "The Impact of Virtual Reality on Learning in Engineering Materials Courses": SC/BCC/FCC/HCP VR 탐색, 설문에서 강한 지지(자기보고) — [CUNY Academic Works](https://academicworks.cuny.edu/cgi/viewcontent.cgi?article=2302&context=ny_pubs)
- *Chem. Teacher Int.* (2022): 3D 가상 모형 + 맥락 기반 교수가 결정구조 시각화·이해 향상 — [De Gruyter](https://www.degruyterbrill.com/document/doi/10.1515/cti-2022-0047/pdf)
- 가상 > 실물 모형(대칭, n=62, 공간능력 무관) — [DOAJ, Acta Chim. Slov. 2021](https://doaj.org/article/a5e358bc7b7f44bfba94e022645596d0)
- 실물 구 충전 모형으로 단위격자 인식·실험식 유도 가능(CERP 2002) — [RSC](https://pubs.rsc.org/en/Content/ArticleLanding/2002/RP/B2RP90015G)

### Inferences
- DeFT를 기능 설계에 적용: (a) 보완 기능 — 3D 구조 + 2D 면 단면 + XRD 차트 + 스테레오 투영이 서로 다른 정보 제공, (b) 해석 제약 기능 — 익숙한 3D가 낯선 표상(역격자, 투영)의 해석을 제약하도록 **양방향 동기 하이라이트**, (c) 심층 이해 구축 — 학생이 표상 간 번역을 직접 하게 하는 과제(예: "이 피크의 면을 3D에서 찾아 가리키기"). DeFT는 표상 간 연결을 학습자가 하지 못하면 다중 표상이 역효과일 수 있다는 점을 강조하므로 자동 연결 하이라이트가 중요.
- 예측-관찰-설명(POE) 흐름은 결정학 실증 근거는 없지만, 앱의 음성 에이전트로 "먼저 예측 말하기 → 화면 변경 → 설명" 루프를 구현하기 쉬움(예: 치환 전 XRD 변화 예측).
- 기존 VR 연구의 약점(소표본·자기보고)을 고려하면, 우리 파일럿은 검증 도구(7절) 기반 사전·사후 + 비교군 설계가 차별점이 될 수 있음.

### Gaps
- 결정학/고체화학 대상 POGIL·POE·worked example의 실증 효과 연구 미발견. Kozma & Russell 챕터 정확한 서지(책 제목·페이지)는 원문 확인 필요. *J. Materials Education* 논문은 검색에 잡히지 않음.
