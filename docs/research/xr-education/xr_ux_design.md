# XR(VR/AR/MR) 사용자 경험 설계 원칙과 HCI 실증 연구 — Crystal XR(Quest 3 + 스마트폰)용

> 조사 범위 메모: 이 세션에서 developers.meta.com 은 WebFetch 로 열리지 않았고(네트워크 허용 목록 밖), Apple HIG 페이지는 본문이 비어 있었다. 따라서 Meta·Apple 지침 수치는 검색 결과 요약에서만 확인했고, 원문 확인이 필요한 항목은 각 절의 "Gaps" 에 따로 적었다. 논문 세부 수치도 상당수는 인용 논문을 거친 2차 출처이며, 그런 경우 따로 밝혔다.

## 1. VR 텍스트 가독성과 패널 배치 (각도 크기, 거리, 곡면, 패널 수, 고정 방식)

### Takeaway
VR 텍스트는 px 가 아니라 **시각(視角)** 으로 설계해야 한다. 근거가 있는 기준치는 다음과 같다. 편안한 읽기는 약 1.8°(Dingler 2018, 2차 인용), 가장 편한 거리는 중앙값 약 2.7 m, 상호작용 표적은 3° 이상(Meta, 48dp ≈ 3°), 대비는 4.5:1 이상(WCAG AA). 긴 글은 world-fixed 패널에, 짧은 알림은 head/edge-fixed 에 두거나 RSVP 로 띄우는 편이 낫다(Rzayev 2021).

### Cited Findings
- **Meta Horizon OS 패널**: 기본 패널은 1024dp × 640dp, 최소 384dp × 500dp. 텍스트는 일반적인 VR 시청 거리에서 읽혀야 하므로 모바일보다 큰 글꼴과 높은 대비를 권한다. 패널이 너무 크면 가장자리를 보려고 머리를 돌려야 한다고 경고한다. — [Meta Horizon OS panel sizing](https://developers.meta.com/horizon/essentials/horizon-os-panel-sizing/), [Meta panels design](https://developers.meta.com/vr/design/panels/)
- **Meta 표적 크기**: 시선(gaze) 표적은 최소 3.0° 시각을 차지해야 한다. 시스템은 앱 창을 일반적인 패널 거리에서 48dp ≈ 3° 가 되도록 스케일한다. — [Meta eyes best practices](https://developers.meta.com/horizon/design/eyes-best-practices/), [Meta Android apps design requirements](https://developers.meta.com/horizon/documentation/android-apps/design-requirements)
- **Meta 글꼴·대비**: 읽을 텍스트는 최소 14px, 편안한 읽기는 18px 이상. 대비는 일반 텍스트 4.5:1, 큰 텍스트와 비텍스트 요소 3:1(WCAG 2.1 AA). — [Meta design requirements](https://developers.meta.com/horizon/documentation/android-apps/design-requirements), [Meta typography](https://developers.meta.com/horizon/design/styles_typography/), [Meta color](https://developers.meta.com/vr/design/styles_color/) (페이지마다 단위(px/dp)가 다르고 각도 기반 글자 크기 규정은 찾지 못함)
- **Google Daydream dmm**: 1 dmm = 1 m 거리에서 1 mm 높이(거리 무관 밀리미터, 사실상 각도 단위). 스티커 시트에서는 1 dmm = 1 px 로 설계한다. 2.5 m 에 둘 UI 는 월드 공간에서 2.5배 키워 dmm 크기를 유지한다. 선행 연구에서 텍스트 각도 크기 약 41 ± 14 dmm(≈ 2.3°)라는 값이 인용된다(공식 Google 값 아님). — [Google VR sticker sheet (2019 보관)](https://developers.google.com/vr/design/sticker-sheet), [Daydream design requirements](https://developers.google.com/vr/distribute/daydream/design-requirements), [arXiv 2004.01545 (TU Berlin)](https://arxiv.org/pdf/2004.01545), [Daydream 가이드 슬라이드](https://fr.slideshare.net/dylsey/better-ux-design-in-virtual-reality)
- **Dingler, Kunze, Outram (2018)**, "VR Reading UIs: Assessing Text Parameters for Reading in VR", CHI EA '18 (ACM). 텍스트 크기, 수렴(convergence), 뷰박스 크기, 위치, 색에 대한 권고. 인용 논문들에 따르면 편안한 글자 크기 1.8°, 가장 편한 거리 중앙값 2.7 m, 산세리프와 negative polarity(어두운 바탕에 밝은 글자) 선호. — 2차 인용: [Rzayev et al. CHI '21 PDF](https://epub.uni-regensburg.de/54943/1/3411764.3445606.pdf), [Frontiers in VR 2023](https://frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2023.1243387/full), [VRDoc arXiv 2211.03001](https://arxiv.org/pdf/2211.03001) (원문은 직접 보지 못함)
- **Dingler 외 (2020) 페이지 넘김**: VR 페이지 넘기기 기법(N=18). 카메라보다 페이지를 움직이는 쪽이 더 편안했다. — [Univ. Melbourne record](https://findanexpert.unimelb.edu.au/scholarlywork/1504065-page-turning-techniques-for-reading-interfaces-in-virtual-environments)
- **Rzayev, Ugnivenko, Graf, Schwind, Henze (2021)**, "Reading in VR: The Effect of Text Presentation Type and Location", CHI '21, DOI 10.1145/3411764.3445606. RSVP 와 문단을 edge-/world-/head-fixed 위치에서 비교했다. 짧은 글은 RSVP 를 edge-fixed 나 head-fixed 에 두는 것이 유망하다. 긴 글은 이동이 적을 때 문단을 world-fixed 나 edge-fixed 로 두는 것이 유망하다. — [PDF](https://epub.uni-regensburg.de/54943/1/3411764.3445606.pdf)
- **Rzayev, Woźniak, Dingler, Henze (2018)**, "Reading on Smart Glasses: The Effect of Text Position, Presentation Type and Walking", CHI '18, DOI 10.1145/3173574.3173619. HoloLens, N=24. 오른쪽 위 배치는 작업부하가 늘고 이해도가 떨어졌다. 앉아서는 RSVP, 걸을 때는 스크롤의 이해도가 높았다. — [PDF](https://teaching.vda.univie.ac.at/hci/20s/materials/Lit-Tests/LT2-Rzayev2018.pdf), [dblp](https://dblp.dagstuhl.de/rec/conf/chi/RzayevWDH18.html)
- **Zhou 외 (CHI 2023)** OHMD 줄간격 연구: 줄간격을 넓히자 이동 중 읽기 속도가 11.9%, 보행 속도가 3.7% 빨라졌다. — [PDF](https://czZoe.github.io/publication/zhou2023not/zhou2023not.pdf)
- **WebXR Layers 로 텍스트 선명도 확보**: quad/cylinder 레이어는 컴포지터 최종 버퍼에 직접 그려 이중 리샘플링을 피하므로 텍스트가 선명하다(Meta 비교 이미지: 일반 렌더는 흐리고 레이어는 선명). W3C 초안에 `quality: "text-optimized"` 힌트가 있지만 컴포지터 비용이 늘 수 있다. — [Meta WebXR Layers](https://developers.meta.com/horizon/documentation/web/webxr-layers/), [Meta 블로그](https://developers.meta.com/horizon/blog/achieve-better-rendering-and-performance-with-webxr-layers-in-oculus-browser/), [W3C WebXR Layers API Level 1 (WD 2026)](https://www.w3.org/TR/webxrlayers)

### Inferences
- Crystal XR 패널(uikit)은 거리 d 에서 글자 높이 h 를 h ≈ d·tan(θ) 로 정하면 된다. 1.8° 라면 1 m 에서 약 3.1 cm, 2 m 에서 약 6.3 cm 다. 본문은 1.5~2°, 보조 라벨(원자 기호, hkl)은 최소 약 1°, 버튼과 클릭 표적은 3° 이상을 기준으로 삼는다. 이 수치들은 위 출처를 조합해 낸 설계 추정이다.
- 오른쪽 AI 답변 패널처럼 긴 글은 world-fixed(또는 몸 기준으로 천천히 따라오는 lazy-follow)가 맞다. "음성 인식 중", "답변 준비됨" 같은 짧은 상태 메시지는 시야 가장자리의 작은 head/edge-fixed 토스트로 충분하다(Rzayev 2021). 오른쪽 위 배치는 피한다(Rzayev 2018).
- 패널 셋(좌·우·하)은 정면 결정 구조를 중심으로 수평 ±30~40° 안에 두면 머리를 크게 돌리지 않아도 된다. 다만 이 각도 범위는 이번 조사에서 1차 출처로 확인하지 못했다(Gaps 참조). Meta 도 큰 패널은 머리를 돌리게 만든다고 경고한다.
- 어두운 패널에 밝은 글자(negative polarity)는 Dingler 연구, 그리고 현재 Horizon 디자인 시스템 다크 테마와 맞는다.
- 텍스트가 흐리면 장기적으로 WebXR Layers(quad)로 답변 패널을 옮기는 방안을 검토할 수 있다. 다만 uikit 은 메시 기반이라 레이어로 옮기려면 별도 작업이 필요하다.

### Gaps
- Meta 공식 "패널 권장 거리(m)·수평 FOV 범위·곡면 패널 권장 곡률" 수치는 developers.meta.com 접속이 막혀 원문을 확인하지 못했다. 업계에서 흔히 쓰는 "1~2 m, ±30° 편안 회전" 같은 값은 1차 출처를 찾지 못해 Findings 에 넣지 않았다.
- Apple visionOS HIG 의 최소 표적 60 pt, 권장 배치 거리 수치는 페이지 본문을 받지 못해 검증하지 못했다.
- 곡면 패널 대 평면 패널의 읽기 성능을 비교한 실증 연구는 이번에 찾지 못했다.
- Grout 외(VR 텍스트 가독성) 연구는 검색으로 확인하지 못했다.

## 2. 상호작용: 컨트롤러 대 핸드트래킹, 작은 3D 표적(원자) 선택, 양손 조작, 음성

### Takeaway
레이 포인팅에서는 컨트롤러가 핸드트래킹보다 빠르고 정확하며 덜 피곤하다. 손으로 직접 만지는(touch) 조건에서는 그 차이가 사라진다. 촘촘한 3D 데이터(원자)를 고를 때는 깊이 지각, 가림(occlusion), 시각 피드백이 성능을 좌우하므로(Argelaguet & Andujar 2013) 레이 끝 하이라이트, 점진적 정밀화, 근접 직접 집기를 함께 제공하는 것이 좋다.

### Cited Findings
- **Argelaguet, F. & Andujar, C. (2013)**, "A survey of 3D object selection techniques for virtual environments", *Computers & Graphics* 37(3):121–136, DOI 10.1016/j.cag.2012.12.003. 인간 제어 모델, 선택 성능에 영향을 주는 요인, 기법 분류를 정리했다. 시각 피드백, 깊이 지각, 가림 관리 같은 렌더링 요소가 선택 성능에 영향을 준다. 간접 선택은 다루지 않는다. — [HAL 오픈 사본](https://hal-univ-rennes1.archives-ouvertes.fr/hal-00907787)
- **컨트롤러 대 맨손 피로(N=24)**: 레이캐스트 포인팅에서는 컨트롤러가 체감 노력(exertion)이 낮고 행위 주체감이 높았으며 더 빠르고 정확했다. 직접 터치 조건에서는 차이가 없었다. — [Luong 외 2023 PDF](https://ycheng14799.github.io/files/publications/luong2023controller.pdf) (검색 요약 기반)
- **손 입력의 정확도 저하, "Heisenberg effect"(2026, N=24)**: 손 입력은 컨트롤러보다 최종 선택 정확도가 낮았다(확정 제스처를 하는 순간 포인터가 흔들림). 점수 기반 보정을 쓰면 오류가 줄었고, 손 입력에서 효과가 컸다. — [arXiv 2602.01061](https://arxiv.org/html/2602.01061v1)
- **손 표현의 효과(ISMAR 2025)**: 손을 시각적으로 표시하면 핸드트래킹 정확도가 최대 5.8% 올랐다. — [Carleton ISMAR 2025 PDF](https://www.csit.carleton.ca/~rteather/pdfs/ISMAR2025.pdf)
- **포인팅 기법 리뷰**: 맨손 팔 뻗기 포인팅은 직관적이지만 피로(gorilla arm)를 부른다. 손목 기반은 덜 피곤하지만 먼 표적에서 정밀도가 떨어진다. — [NSF PAR 10437595](https://par.nsf.gov/servlets/purl/10437595)
- **플레이 시간과 입력 방식(2024)**: VR 경험이 많은 참가자일수록 핸드트래킹을 더 권했다. — [arXiv 2404.03337](https://arxiv.org/html/2404.03337v1)
- **Meta 시선 표적 최소 3°**(1절 참조) — [Meta eyes best practices](https://developers.meta.com/horizon/design/eyes-best-practices/)

### Inferences
- 현재 설계(컨트롤러 레이 + 그립 회전 + A/X 푸시투토크)는 근거와 잘 맞는다. 핸드트래킹은 보조 입력으로만 두는 것이 안전하다. 원자를 고르는 레이 선택에서는 확정하는 순간의 흔들림이 문제가 되기 때문이다.
- 원자는 3° 보다 작은 경우가 많다. 그래서 다음 같은 보조가 필요하다. (a) 레이 근처의 가장 가까운 원자로 스냅(bendy ray / 원뿔형 선택), (b) 호버 하이라이트와 라벨, (c) 확정은 트리거를 뗄 때 하고 누를 때의 흔들림은 무시, (d) 결정을 손 가까이 끌어와 직접 잡게 하는 "가까이 가져오기". (a)~(c) 는 Argelaguet 분류와 Heisenberg 효과 연구에서 끌어낸 설계 추론이다.
- 팔 피로를 줄이려면 결정을 허리~가슴 높이에 두고, 팔을 들지 않고도 쓸 수 있는 썸스틱 회전을 유지한다.
- 음성(푸시투토크)은 패널 타이핑을 대신하는 핵심 수단이다. 짧은 상태 피드백(듣는 중, 생각 중)을 head/edge-fixed 로 주는 것이 Rzayev 2021 결과와 맞는다.

### Gaps
- 양손 스케일/회전(two-handed manipulation)의 정량 비교 연구는 이번에 1차 출처로 확인하지 못했다.
- VR 음성 인터페이스(한국어 STT 포함)의 오류율·사용성 실증 연구는 조사하지 못했다.
- Quest 에서 장시간 팔 피로를 직접 측정한 연구는 찾지 못했다.

## 3. 편안함: 사이버멀미, 세션 길이, 연령, 위생

### Takeaway
사이버멀미는 시각 자극, 인공 이동(locomotion), 노출 시간과 관련이 있다(Saredakis 2020 메타분석). Meta 는 13세 이상(10–12세는 보호자 관리 계정, 10세 미만 불가)을 기준으로 하고, 시간과 상관없이 규칙적인 휴식을 권한다. Crystal XR 은 사용자가 이동하지 않고 물체를 돌리는 방식이라 멀미 위험이 원래 낮다. 카메라를 자동으로 움직이는 연출은 피해야 한다.

### Cited Findings
- **Saredakis, D., Szpak, A., Birckhead, B., Keage, H.A.D., Rizzo, A., Loetscher, T. (2020)**, "Factors Associated With Virtual Reality Sickness in Head-Mounted Displays: A Systematic Review and Meta-Analysis", *Frontiers in Human Neuroscience* 14:96, DOI 10.3389/fnhum.2020.00096. SSQ 점수는 시각 자극, 이동 방식, 노출 시간의 영향을 받는다. 평균 연령 35세 이상 표본은 점수가 유의하게 낮았다(젊은 층이 더 취약할 수 있음). 노출 시간을 0–10, 10–20, 20분 초과로 나눈 분석은 2차 인용으로만 확인했다. — [PMC7145389](https://pmc.ncbi.nlm.nih.gov/articles/PMC7145389)
- **Meta Quest 연령·휴식 지침**: 표준 계정은 13세 이상(국가별 상이), Quest 2/3 은 10–12세 보호자 관리 계정 가능, 10세 미만 사용 불가. 세션 길이와 상관없이 규칙적으로 쉬게 하고, 어린 아이일수록 더 자주 더 길게 쉬게 한다. 불편 증상이 나타나면 중단하고 착용 상태를 다시 확인한다. 아동 기본 일일 한도는 2시간(조정 가능). 고정된 "30분마다 휴식" 규정은 확인되지 않았다. — [Meta Quest parent info](https://www.meta.com/quest/parent-info/)
- **장기 영향**: 사이버멀미가 생리적 스트레스와 인지 수행에 미치는 지연 효과("Do Not Immerse and Drive?"). — [arXiv 2506.11536](https://arxiv.org/pdf/2506.11536)
- **자세 정렬**: vection 으로 생기는 멀미를 자세 정렬이 시간에 따라 줄여 주는지 탐구한 연구. — [arXiv 2503.04217](https://arxiv.org/pdf/2503.04217)

### Inferences
- Crystal XR 에서 멀미 위험이 남는 곳은 두 군데다. (1) "결정 내부로 들어가기"처럼 카메라나 월드를 사용자 대신 옮기는 연출(vection), (2) 프레임 드롭(3절과 7절 참조). 장면 전환은 페이드나 텔레포트로 처리하고 연속 이동은 피한다. 결정 회전은 사용자가 직접 조작하는 경우에만 일으킨다.
- 수업용이라면 HMD 체험은 짧게 끊어(예: 10~20분 단위) 쉬는 시간을 끼워 넣는 것이 안전하다. 이 시간 범위는 Saredakis 의 노출 구간과 Meta 의 휴식 권고를 바탕으로 한 추정이며, 공식 상한은 아니다.
- 대학생(POSTECH)은 연령 기준과 충돌하지 않는다.

### Gaps
- 교실 VR 권장 세션 길이(예: "20분")를 규정한 1차 지침이나 연구는 찾지 못했다.
- HMD 위생(페이스 커버 교체, 소독) 관련 실증 연구나 공식 지침은 이번에 조사하지 못했다.
- Meta Health & Safety 문서의 정확한 문구는 확인하지 못했다.

## 4. 과학 데이터에서 몰입형 3D 만의 가치 (스테레오·운동 시차·스케일·체화된 회전)

### Takeaway
스테레오 깊이와 운동 단서(motion parallax, 직접 회전)를 함께 주면 복잡한 3D 연결 구조를 이해하는 데 뚜렷이 도움이 된다(Ware & Mitchell 2005). 결정 구조의 결합망과 다면체도 같은 종류의 과제다. 반면 분자/화학 교육용 VR 연구는 대부분 소표본·자기보고·사전사후 설계라서, 데스크톱 3D 대비 우위를 엄밀하게 보여 주지는 못한다. 몰입형 시각화의 가치는 과제에 따라 갈린다(Kraus 외 2021, Marriott 외 2018).

### Cited Findings
- **Ware, C. & Mitchell, P. (2005)**, "Reevaluating Stereo and Motion Cues for Visualizing Graphs in Three Dimensions", ACM APGV '05, pp. 51–58, DOI 10.1145/1080402.1080411. 운동 단서와 스테레오 단서가 모두 큰 3D 그래프 해석을 돕고, 3D 의 이점이 선행 연구보다 컸다. 두 단서를 함께 주면 비숙련 관찰자도 333노드 그래프에서 노드 간 경로를 오류율 10% 수준으로 찾았다. 선행 Ware & Franck (1996, ACM TOG)는 구조화된 3D 운동과 스테레오가 모두 이해를 돕고, 운동의 종류는 크게 중요하지 않다고 보고했다. — [UNH scholars](https://scholars.unh.edu/ccom/355), [researchr](https://researchr.org/publication/WareM05) (오류율 문구는 검색 요약 기준이며 원문으로 재확인 권장)
- **Kraus, M., Klein, K., Fuchs, J., Keim, D.A., Schreiber, F., Sedlmair, M. (2021)**, "The Value of Immersive Visualization", *IEEE CG&A* 41(4):125–132, DOI 10.1109/MCG.2021.3075258. 평가 전략 현황을 정리하고 몰입형 시각화의 잠재력이 가장 큰 영역을 짚었다. — [Preprint PDF](https://bib.dbvis.de/uploadedFiles/ValueOfImmersiveAnalytics_Preprint.pdf), [Monash](https://research.monash.edu/en/publications/the-value-of-immersive-visualization/)
- **Marriott, K., Schreiber, F., Dwyer, T., Klein, K., Henry Riche, N., Itoh, T., Stuerzlinger, W., Thomas, B.H. (eds.) (2018)**, *Immersive Analytics*, Springer LNCS 11190, DOI 10.1007/978-3-030-01388-2. 장 "Immersive Analytics: Time to Reconsider the Value of 3D for Information Visualisation"(Marriott 외, pp. 25–55)은 어떤 상황에서 3D 가 2D 보다 유리한지 다룬다. 서장(Dwyer 외)은 몰입형 분석을 "체화된(embodied) 분석 도구"로 정의한다. — [Springer](https://www.springer.com/978-3-030-01388-2), [St Andrews 장 정보](https://research-portal.st-andrews.ac.uk/en/publications/immersive-analytics-time-to-reconsider-the-value-of-3d-for-inform/)
- **화학 VR 리뷰(RSC CERP 2022)**: 원자·분자 시각화 VR 연구들 사이에 화학 교육 효과에 대한 불일치가 있다. — [RSC d1rp00317h](https://pubs.rsc.org/en/content/articlehtml/2022/rp/d1rp00317h)
- **협력 iVR 분자 학습(J. Sci. Educ. Technol. 2024)**: 학부생 35쌍이 HMD 로 수행했다. 여러 관점에서 깊이·각도 같은 공간 관계를 살필 수 있었고, 객체 주위를 걸어 다니며 보면 탐색적 개념 토론이 늘었다. — [Springer 10.1007/s10956-024-10103-1](https://link.springer.com/doi/10.1007/S10956-024-10103-1)
- **효소–기질 iVR(RSC CERP 2025)**: 학부생 18쌍, 인터뷰와 그림 분석. 상호작용형 iVR 과제가 복잡한 분자 구조 탐색과 개념 통합에 도움이 되었다. — [RSC d4rp00210e](https://pubs.rsc.org/en/content/articlehtml/2025/rp/d4rp00210e)
- **의대생 헤모글로빈(Nanome, BMC Med Educ 2026)**: N=54. 자기보고 공간 이해는 올랐지만 객관적 학습 성과는 측정하지 않았다. — [Springer s12909-026-08736-4](https://link.springer.com/article/10.1186/s12909-026-08736-4)
- **VR 실시간 분자동역학(J. Chem. Educ., Bristol)**: 3학년 22명. 대부분 기존 방식보다 몰입적이었고 이해가 나아졌다고 보고했다(자기보고). — [Bristol PDF](https://research-information.bris.ac.uk/ws/files/212378688/acs.jchemed.9b00181.pdf)

### Inferences
- XR 의 차별점이 가장 큰 기능은 스테레오와 운동 시차가 직접 효과를 내는 과제다. 대칭축·거울면을 결정 안에서 겹쳐 보기, 다면체 연결, (hkl) 면이 어떤 원자를 자르는지 보기, 역격자와 실격자 대응이 여기에 해당한다. 반대로 XRD 차트, 수치 표, 긴 설명은 2D 가 더 낫다. 이것들은 패널에 두고, 차트와 3D 를 연동하는 하이라이트로 연결하는 지금 구조가 이 논리와 맞는다.
- "결정을 손에 들고 돌리기"(그립 회전)는 Ware 연구가 말하는 운동 단서를 사용자가 직접 만들어 내는 것이다. 자동 회전보다 체화된 이해를 기대할 수 있다(추론).
- 원자 크기 대비 사람 크기로 들어가 보는 "결정 내부 산책"은 몰입형만의 기능이지만, 멀미 위험(3절)과 근거 부족을 함께 고려해야 한다.
- 데스크톱/폰 3D 도 운동 단서(드래그 회전)는 준다. 그러니 스테레오가 없는 폰 모드도 교육적으로 의미가 있다. HMD 의 추가 가치는 주로 스테레오, 머리 추적 시차, 직접 조작이다.

### Gaps
- 결정학(단위세포, 밀러면) 학습에서 HMD 와 데스크톱 3D 를 통제 비교한 연구는 이번 조사 범위에서 찾지 못했다(인접 조사자 범위일 수 있음).
- 분자/결정 과제에서 스테레오 유무와 머리 추적 유무를 분리한 통제 실험은 찾지 못했다.

## 5. 혼합현실 패스스루 / AR (Quest 3): 책상 위 고정, 공동 위치, 협업 학습

### Takeaway
같은 공간에서 HMD 를 쓰고 공유된 3D 분자 모델로 협업하는 연구는 학생 참여를 높이고 교사가 학습을 모니터링할 수 있게 해 준다고 보고한다. 공동 위치 표현과 공통 기반(grounding)은 협업을 돕는다. 반면 터널 시야와 상대방 놓치기는 문제가 된다. 다만 Quest 3 패스스루와 공유 공간 앵커를 쓴 교육 연구는 찾지 못했다.

### Cited Findings
- **공동 위치 협업 분자 학습(IEEE, 시선 추적 HMD)**: 학생들이 같은 물리 공간에서 3D 분자 모델로 입체화학을 연습했다. 감독자는 AR 이나 데스크톱 PC 로 장면을 보고 참여할 수 있었다. 인터뷰에서 학생 참여를 높이고 교사가 학습을 모니터링할 수 있다는 결과가 나왔다. — [IEEE Xplore 10759759](https://ieeexplore.ieee.org/document/10759759/)
- **HoloLens 2 중학 화학 협업 AR(J. Pedagogical Research 2023/2024)**: N=124, 분자 구조 학습. 지식 공유와 협업 저작이 지각된 유용성과 사용 용이성에 영향을 주었다. — [DOAJ](https://doaj.org/article/c05734a6b2584be1bdc11b27305143b9)
- **공동 위치 AR 전자기학(TVCG)**: 쌍 학습자. 공동 위치 표현과 공통 기반이 협업을 돕고, 터널 시야와 운동감각 피드백 누락은 협업을 저해했다. — [Konstanz PDF](https://kops.uni-konstanz.de/bitstreams/15b05635-057b-44e2-9232-6a85baaa272e/download)
- **iVR 쌍 학습(2024)**: 과제 복잡도가 협업 방식을 결정했다. 걸어 다니며 여러 각도에서 보면 탐색적 토론이 늘었다. — [Springer](https://link.springer.com/doi/10.1007/S10956-024-10103-1)

### Inferences
- Quest 3 에서 `immersive-ar`(패스스루)로 결정을 책상 위에 고정하면 주변 사람과 교사가 보이므로 고립감과 멀미가 줄어든다. 수업 대화에도 유리하다(추론. WebXR `hit-test` 와 `anchors` 모듈로 구현 가능).
- 교사 모니터링 경로(감독자가 AR/PC 로 참여)는 Crystal XR 에서 "같은 세션 id 를 폰/PC 로 보기"나 캐스팅으로 대신할 수 있다.
- 터널 시야 문제를 줄이려면 상대가 무엇을 보고 있는지(예: 선택된 (hkl) 면, 하이라이트 원자)를 공유 상태로 보여 주는 장치가 필요하다.

### Gaps
- Quest 3 의 shared spatial anchors 와 WebXR anchors 를 다중 사용자 교육에 쓴 실증 연구는 찾지 못했다. WebXR 에서 공유 앵커 지원 범위도 확인하지 못했다.
- 교사 대시보드나 "classroom VR orchestration" 을 직접 다룬 연구는 이번 검색에서 확인하지 못했다.

## 6. 교실 배치(deployment) 문제와 스마트폰 대안

### Takeaway
교사 관점의 주요 장벽은 비용과 기술, 초기 학습 장벽, 수업 조직과 실행, 교육과정 정합성, 교사 역량이다(Fransson 외 2020). 학교의 기술 접근성이 낮아 VR/AR 잠재력을 활용할 역량도 낮다는 지적이 반복된다.

### Cited Findings
- **Fransson, G., Holmberg, J., Westelius, C. (2020)**, "The challenges of using head mounted virtual reality in K-12 schools from a teacher perspective", *Education and Information Technologies*, DOI 10.1007/s10639-020-10119-1. 디지털 러닝 랩에서 교사 인터뷰·관찰과 고교 역사 교사 프로젝트 자료를 분석했다. 주제는 경제와 기술, 초기 학습 장벽, 조직과 실제 수업 실행, 교육과정과 기대 성과, 교사 역량이다. — [Springer](https://link.springer.com/article/10.1007/s10639-020-10119-1)
- 후속 인용 연구는 학교의 기술 접근성 부족 때문에 VR/AR 활용 역량이 낮다고 지적한다. — [Springer 10.1007/s10639-023-11981-5](https://link.springer.com/doi/10.1007/s10639-023-11981-5)
- **VR 과 학생 참여 비판적 리뷰(2024, 33편)**: VR 은 참여와 학습 성과를 높일 것으로 기대되며 학습장애 학생에게 특히 효과적이라고 보고한다. K-12 HMD 과제로 Fransson 2020 을 인용한다. — [PMC11040080](https://pmc.ncbi.nlm.nih.gov/articles/PMC11040080/)
- **Daydream(폰 VR) 요구사항**: 필수 텍스트는 Daydream Ready 폰에서 읽혀야 한다. 폰 VR 은 해상도 제약이 더 크다. — [Daydream design requirements](https://developers.google.com/vr/distribute/daydream/design-requirements)

### Inferences
- 헤드셋 수가 부족한 수업에서는 같은 URL 로 폰/PC 3D 모드를 쓰는 구조가 그대로 대안이 된다. 소수 HMD + 다수 폰 조합, 그리고 HMD 화면 캐스팅이 현실적이다.
- 초기 학습 장벽을 낮추려면 첫 실행 온보딩(컨트롤러 버튼 안내, "A 를 누르고 말하세요")을 짧은 3D 힌트로 주는 것이 좋다.
- HMD 를 쓸 수 없는 학생(멀미, 안경, 장애)을 위해 모든 기능을 폰/웹 UI 에서도 동등하게 쓸 수 있어야 한다. CLAUDE.md 의 "웹+VR 양쪽 동작" 원칙과 같은 이야기다.

### Gaps
- 설치·준비 시간(분), 학생 대비 헤드셋 비율, 비용 수치를 담은 정량 연구는 찾지 못했다.
- Cardboard 형 폰 VR 의 학습 효과를 HMD 와 비교한 연구는 이번에 조사하지 못했다.

## 7. WebXR 특유의 제약과 모범 사례 (Quest 브라우저 성능, Layers, hit-test 등)

### Takeaway
Quest 브라우저에서는 기기 주사율(72/90/120 Hz)을 꾸준히 유지하는 것이 최우선이다. 주된 CPU 병목은 드로우콜이므로 인스턴싱과 메시 병합으로 줄인다. 텍스트 선명도와 GPU 부하는 WebXR Layers 로 개선할 수 있다(Meta 샘플에서 렌더 2.4 ms 절감, GPU 부하 25% 이상 감소).

### Cited Findings
- **드로우콜**: Quest 에서는 드로우콜(CPU)이 삼각형 수보다 먼저 병목이 된다. 개별 삼각형 1000개를 따로 그리면 72 fps 아래로 떨어질 가능성이 크다. 같은 재질은 인스턴스 렌더링이나 메시 병합으로 묶는다. multiview 도 드로우콜을 줄인다. 렌더링을 끄고 프레임 시간을 보면 정점 병목인지 프래그먼트 병목인지 가릴 수 있다. 한 번에 하나씩 바꾸고 헤드셋에서 확인한다. — [Meta WebXR perf best practices](https://developers.meta.com/horizon/documentation/web/webxr-perf-bp/), [Meta WebXR perf workflow](https://developers.meta.com/horizon/documentation/web/webxr-perf-workflow/)
- **framebufferScaleFactor / fixedFoveation**: NVIDIA CloudXR 가이드는 Quest 급 기기에서 framebufferScaleFactor 1.4–1.5 를 고품질 실용 범위로, fixedFoveation 0.666(중간)을 기본값으로 권한다. Meta 공식 수치는 아니다. — [NVIDIA CloudXR.js performance](https://docs.nvidia.com/cloudxr-sdk/latest/usr_guide/cloudxr_js/performance.html)
- **오래된 PC-VR 예산**: 프레임당 드로우콜 500–1,000, 삼각형/정점 1–2백만. Quest 에는 참고만 한다. — [Meta PC performance guidelines](https://developers.meta.com/horizon/documentation/native/pc/dg-performance-guidelines/)
- **WebXR Layers**: 레이어는 Horizon 타임워프 기능을 확장해 최종 버퍼에 직접 렌더한다. 이중 샘플링과 왜곡이 없어 텍스트·이미지 품질이 좋아진다. Cube Layer 샘플에서 렌더 시간 2.4 ms 절감, GPU 부하 25% 이상 감소, 다른 예에서 GPU bus busy 가 약 50%에서 약 24%로 내려갔다. 일반 WebXR 은 매 프레임 기기 주사율로 그려야 하지만, 레이어는 내용이 바뀔 때만 다시 그리면 된다. — [Meta WebXR Layers](https://developers.meta.com/horizon/documentation/web/webxr-layers/), [Meta 블로그](https://developers.meta.com/horizon/blog/achieve-better-rendering-and-performance-with-webxr-layers-in-oculus-browser/), [W3C WebXR Layers API](https://www.w3.org/TR/webxrlayers) (W3C 문서는 Working Draft, 2026-08 판까지 존재)

### Inferences
- Crystal XR 의 원자(구)와 결합(원통)은 원소별 `InstancedMesh` 로 그리면 드로우콜이 원소 종류 수 정도로 줄어든다. 초격자나 슬랩처럼 원자가 수백 개 이상인 경우 특히 중요하다. uikit 패널도 드로우콜 수를 측정해 볼 필요가 있다.
- 답변 패널처럼 정적인 텍스트는 Layers 로 옮기면 선명도와 성능 모두 이득일 수 있다. 다만 three.js 와 uikit 통합 비용, 깊이 정렬 문제(레이어는 장면 위에 합성됨)를 감안해야 한다(추론).
- DOM overlay 는 휴대폰 AR(immersive-ar)용이고 Quest 에서는 지원이 제한적이다. 따라서 Quest 는 지금처럼 3D 패널을 유지한다. hit-test 와 anchors 는 패스스루 책상 배치(5절)의 구현 기반이다. 이 항목들의 Quest 지원 현황은 이번에 1차 확인하지 못했다.

### Gaps
- Meta 공식 WebXR 페이지가 이 세션에서 열리지 않아 Quest 3 브라우저의 권장 드로우콜·삼각형 예산, 기본 framebufferScaleFactor, 고정 포비에이션 권장값을 원문으로 확인하지 못했다.
- WebXR DOM Overlay, Hand Input, Anchors, Hit Test 모듈의 Quest Browser 지원 상태(2026 기준)는 검증하지 못했다.
