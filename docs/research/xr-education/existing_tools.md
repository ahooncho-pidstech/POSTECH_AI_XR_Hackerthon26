# 기존 결정·분자 시각화 도구 비교 (데스크톱 / VR·AR / 모바일 / 웹) — Crystal XR 관점

조사일: 2026-12-05. 웹 검색 결과(스니펫) 기반. arxiv.org, pmc.ncbi.nlm.nih.gov 는 이 세션 네트워크에서 직접 열람(fetch)이 막혀 본문 확인을 못 했음 → 수치는 초록·스니펫 수준이며, 본문 확인이 필요한 부분은 Gaps에 표시.

## 1. 데스크톱 도구: 결정학 교육 기능 (대칭, Miller 면, 회절 연동, 다면체, 등치면)

### Takeaway
데스크톱 쪽은 이미 매우 성숙함. 특히 CrystalMaker+SingleCrystal+CrystalDiffract 는 "구조를 돌리면 회절 패턴이 같이 돌고, 구조를 바꾸면 분말 회절이 실시간 갱신"되는 구조↔회절 연동을 상용으로 오래 제공해 왔으므로, Crystal XR 이 "XRD↔구조 연동 최초"라고 주장하면 안 됨. 차별점은 연동 그 자체가 아니라 "XR/모바일 + 음성 AI + MP 데이터 + 소멸 반사 설명"의 조합.

### Cited Findings
- **VESTA 3** — Momma, K. & Izumi, F. (2011) "VESTA 3 for three-dimensional visualization of crystal, volumetric and morphology data", *J. Appl. Cryst.* 44(6), 1272–1276, DOI 10.1107/S0021889811038970. 결정 구조와 전자 상태 계산 결과(전자·핵 밀도 등 체적 데이터)를 등치면·조감도·2D 맵으로 표시. VESTA 3 에서 외형(morphology) 그리기와 구조·체적 데이터·결정면 중첩이 추가됨. Windows/macOS/Linux 무료 — [Mindat 레퍼런스](https://www.mindat.org/reference.php?id=4671721), [IUCr 소프트웨어 디렉터리](https://www.iucr.org/resources/other-directories/software/vesta-3), [J-STAGE 일본어 리뷰(2010)](https://www.jstage.jst.go.jp/article/gkk/39/4/39_100216/_article), [CiNii](https://cir.nii.ac.jp/crid/1360292617915609984)
- **CrystalMaker 제품군** (https://crystalmaker.com/software/): CrystalMaker = 실시간 인터랙티브 결정 구조 시각화 + 에너지 모델링; 2024년 기준 격자 동역학·포논 시각화·물성/열역학 예측 포함 — [IUCr Newsletter](https://www.iucr.org/news/newsletter/volume-32/number-1/crystalmaker-software), [CrystalMaker software](https://crystalmaker.com/software/)
- **SingleCrystal**: 단결정 X선·중성자·전자 회절 패턴 시뮬레이션, 측정·자동 지수화. CrystalMaker 에서 구조를 회전하면 SingleCrystal 의 회절 패턴과 스테레오 투영이 같이 회전 — [IUCr SingleCrystal 4 항목](https://www.iucr.org/resources/other-directories/software/single-crystal-4), [J. Appl. Cryst. 2020 new commercial products](https://journals.iucr.org/j/issues/2020/03/00/me6078/)
- **CrystalDiffract 7**: 분말 회절, 다상 Rietveld 정련, Phase ID. CrystalMaker 의 "Live Powder Diffraction" 모드로 구조 변경이 실시간 회절 패턴에 반영 — [Softpedia changelog](https://www.softpedia.com/progChangelog/CrystalDiffract-Changelog-46153.html), [IUCr Newsletter](https://www.iucr.org/news/newsletter/volume-32/number-1/crystalmaker-software)
- CrystalMaker 는 상용 라이선스로, 다수 대학(Northwestern, Michigan, Stanford, Georgia Tech)이 사이트 라이선스로 학생에게 배포 — [Northwestern](https://mccormick.northwestern.edu/materials-science/crystalmaker), [U-M](https://software.umich.edu/titles/crystalmaker-suite), [GT MCF 2024](https://mcf.gatech.edu/2024/01/09/crystalmaker-software-suite-for-2024)
- **Mercury (CCDC)** — Macrae, C. F. et al. (2020) "Mercury 4.0: from visualization to analysis, design and prediction", *J. Appl. Cryst.* 53, 226–235, DOI 10.1107/S1600576719014092. 시각화 도구에서 CSD 전체 소프트웨어의 분석·설계·예측 허브로 발전. 대칭 생성 최근접 분자 표시, 공간군(C2/c 예) 대칭 요소를 패킹 다이어그램에 표시. CSD Teaching Subset 제공 — [IUCr 저널](https://journals.iucr.org/j/issues/2020/01/00/gj5232/), [DOI](https://www.doi.org/10.1107/S1600576719014092)
- **Crystal Toolkit (Materials Project)** — Horton, M. et al. (2023 preprint) "Crystal Toolkit: A Web App Framework to Improve Usability and Accessibility of Materials Science Research Algorithms", arXiv:2302.06147. 결정·분자 보기/분석/변환, 회절 시뮬레이션, 상평형(convex hull), Pourbaix, 밴드 구조, 국소 환경·대칭 분석 컴포넌트. MP 웹사이트 프런트엔드를 구동하며 당시 MP 146,000개 구조 이미지 생성. PyPI 2026.7.x rc 까지 릴리스 — [arXiv](https://arxiv.org/pdf/2302.06147), [PyPI](https://pypi.org/project/crystal-toolkit/2026.7.20rc1/)

### Inferences
- "구조 회전 ↔ 단결정 회절 동기 회전"(SingleCrystal)은 Crystal XR 의 "SAED 에서 정대축을 카메라 쪽으로 돌림"과 기능적으로 겹침. "구조 편집 → 회절 실시간 갱신"(Live Powder Diffraction)도 이미 존재. 따라서 Crystal XR 은 "회절 피크 클릭 → 해당 (hkl) 면 하이라이트 + 소멸(ghost) 반사를 점선으로 보여 구조인자 설명" 같은 **교수법적 설명 연결**과 **XR·폰 동일 앱**을 내세우는 것이 정직함.
- Crystal Toolkit 이 MP 데이터 + 회절 + 대칭 분석을 웹에서 이미 제공하므로 "MP 데이터 웹 시각화" 자체는 새롭지 않음. 다만 Crystal Toolkit 은 XR·음성·자연어 대화형 설명은 없음(검색 결과상 언급 없음).

### Gaps
- VESTA 의 격자면(lattice plane, hkl) 표시·다면체·분말 회절 시뮬레이션(RIETAN 연동) 기능, Jmol/JSmol(웹 교육 표준, 대칭 연산 표시), Avogadro(분자 편집·MO 표시), OVITO(MD 후처리·결함 분석, Pro 유료), ASE GUI, Materials Studio(BIOVIA, 고가 상용), Diamond(Crystal Impact, 상용) 의 세부 기능·가격은 이번 검색에서 1차 출처로 확인하지 못함. 일반적으로 알려진 내용이나 인용 근거 없음 → 보고서에 쓰려면 각 공식 사이트(jmol.sourceforge.net, avogadro.cc, ovito.org, wiki.fysik.dtu.dk/ase, 3ds.com/products/biovia/materials-studio, crystalimpact.com/diamond) 확인 필요.
- Mercury 의 Miller 면 표시·BFDH 형태 예측 여부는 스니펫에서 확인 불가.

## 2. VR/AR 연구·교육 도구

### Takeaway
분자(특히 생체분자) VR 은 Nanome, NanoVer(구 Narupa), ChimeraX VR, UnityMol, Mol* XR, MolecularWebXR 등으로 포화 상태이며, 브라우저 WebXR + Quest 조합(Mol*, MolecularWebXR)도 이미 존재. 반면 **무기 결정학(공간군 대칭 요소, Miller 면, 회절 연동) 전용 XR 도구**는 소규모 대학 앱·학위논문 수준(CrystalWalk 웹, Crystal Vision 게임, Politecnico di Milano VR 앱, CMU HoloCrystal, 각종 AR 앱)에 머물러 있음.

### Cited Findings
- **Narupa / iMD-VR** — O'Connor, M., Deeks, H. M., …, Glowacki, D. R. (2018) "Sampling molecular conformations and dynamics in a multiuser virtual reality framework", *Science Advances* 4(6), eaat2731, DOI 10.1126/sciadv.aat2731. 클라우드 서버 원자 시뮬레이션 + 소비자용 VR(HTC Vive), 다중 사용자가 같은 가상 공간에서 상호작용. 컨트롤러가 원자 '핀셋' 역할 — [Bristol 포털](https://research-information.bris.ac.uk/en/publications/sampling-molecular-conformations-and-dynamics-in-a-multiuser-virt/), [arXiv 1801.02884](https://arxiv.org/abs/1801.02884v1)
- **NanoVer** (Narupa 후속, Bristol Intangible Realities Laboratory): 오픈소스, OpenMM·ASE 시뮬레이션 지원, Meta Quest 스토어 등재(2026년 5월 버전), Quest 3/3S 대응(CORDIS 보고서는 Quest 2/3 로 기재 — 출처 간 불일치). 2026 arXiv 프리프린트는 "Quest 3/3S 같은 상용 기기에서 동작하는 유일한 오픈소스 다인 iMD-XR"이라 주장. NanoVer Server 논문: *JOSS* 2025, DOI 10.21105/joss.08118 — [arXiv 2606.30678](https://arxiv.org/pdf/2606.30678), [JOSS](https://joss.theoj.org/papers/10.21105/joss.08118), [Quest Store DB](https://queststoredb.com/app/nanover-imd-xr-33606061302340842/), [NanoVer docs](https://irl2.github.io/nanover-docs/installation.html), [CORDIS](https://cordis.europa.eu/project/id/866559/reporting)
- **ChimeraX VR** — Goddard, T. D. et al. (2018) "Molecular Visualization on the Holodeck", *J. Mol. Biol.* (PubMed 29964044): ChimeraX VR(연구 분석), AltPDB(그룹 토론), Molecular Zoo(어린 학생 교육) 세 앱. 데스크톱/노트북 구동 + 트래킹 컨트롤러 헤드셋. ChimeraX 일반 논문: Goddard et al. (2018) *Protein Science* 27(1):14–25. VR 은 SteamVR 필요, `vr on` 명령 — [PubMed](https://pubmed.ncbi.nlm.nih.gov/29964044/), [ChimeraX VR 가이드](https://www.cgl.ucsf.edu/chimera/data/vr-scorpion-june2018/vrscorpion.html)
- **UnityMol** (Baaden, CNRS, 2013~): UnityMol-APBS 논문 — Laureanti, J. et al. (2020) "Visualizing biomolecular electrostatics in virtual reality with UnityMol-APBS", *Protein Science*, arXiv 1908.11261. 헤드셋 해상도가 정밀도를 제한해 인터페이스 조정 필요(Martinez & Baaden, 2020 포스터) — [arXiv](https://arxiv.org/pdf/1908.11261), [DAGM 2020 초록](https://conferences.mpi-inf.mpg.de/dagm/2020/wp-content/uploads/2020/09/abstract1005.pdf), [APBS 문서](https://apbs.readthedocs.io/en/latest/using/examples/visualization-unitymol.html)
- **Mol\* XR** (WebXR): 뷰포트 XR 아이콘으로 진입, Quest 3 단독/PC 연결 테스트, Quest 2·일부 Pico 동작 보고. 제한: XR 에서 near/far 클리핑 없음, 후처리 효과 기본 꺼짐, visionOS 2 이상 Safari 에서 지원 — [molstar.org/xr](https://molstar.org/xr), [RCSB 도움말](https://rcsb.org/docs/3d-viewers/mol*/support-for-immersive-ar-vr)
- **MolecularWebXR** — Cortés Rodríguez, F., Frattini, G., …, Abriata, L. A. (2023 preprint arXiv 2311.00385; *J. Mol. Graph. Model.* 2025.3 게재, EPFL). 설치 없이 브라우저 WebXR, 고급 헤드셋·폰(카드보드 포함)·PC·태블릿, 아바타 + 음성 대화 다인 세션, 일반/무기/유기화학·구조생물학 프리셋 방, 12–80세 대상 아웃리치·학부·대학원 수업에서 사용. molecularwebxr.org 무료·무가입. 후속 HandMol(맨손 + 실시간 분자역학) 통합 예정(2025.11 ChemRxiv) — [arXiv 2311.00385](https://arxiv.org/abs/2311.00385v1), [EPFL Infoscience](https://infoscience.epfl.ch/items/ecdcf01b-672e-4ab9-ab0d-68648a079d63?ln=en), [arXiv 2509.04056](https://arxiv.org/abs/2509.04056), [ChemRxiv](https://www.cambridge.org/engage/chemrxiv/article-details/6904a393113cc7cfff4c62a1)
- **MiniMol**: 2020–21 실험적 WebXR 분자 뷰어, Oculus Go/Quest 2 테스트 — [MiniMol](https://www.ibiblio.org/e-notes/webxr/mini.htm)
- **VisionMol**: 단백질 구조 VR 시각화·조작 도구 (PMC11947413) — [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11947413/)
- **CrystalWalk** (IPEN-CNEN/SP, USP 연계; Bardella, F., Leal Neto, R. 등): Bardella et al. (2017) "CrystalWalk: crystal structures, step by step", *J. Appl. Cryst.* 50(3) (교육 노트); 아키텍처 논문 *Multimodal Technologies and Interaction* (2018) 2(3):56, DOI 10.3390/mti2030056. 격자·원자 좌표 입력 → 강구 모델로 단위세포 자동 구성, 재료공학 교육용 웹 편집기, MIT 라이선스 오픈소스(GitHub gvcm/CWAPP). *J. Mater. Educ.* 41 (2019) 157–180 항목은 자동 생성 레코드라 검증 필요 — [J. Appl. Cryst.](https://journals.iucr.org/j/issues/2017/03/00/ks5568/), [DOAJ MTI](https://doaj.org/article/b377b65f5f5b44db993b1ad4124458fd), [IUCr 디렉터리](https://www.iucr.org/resources/other-directories/software/crystalwalk), [GitHub](https://github.com/gvcm/cwapp)
- **결정학 전용 VR/AR 교육 앱(소규모)**:
  - Politecnico di Milano VR 앱 (*Multimedia Tools and Applications* 2022, DOI 10.1007/s11042-022-13410-0): 공유 가상 환경 원격 강의 + 결정 구조 라이브러리 탐색, "피험자 긍정적 피드백" 수준 검증만 보고 — [Springer](https://link.springer.com/article/10.1007/s11042-022-13410-0)
  - "Crystal vision" (Univ. Illinois 석사논문, 2023.7) VR 결정학 게임: 76% 가 VR 을 유용한 보조 도구로 평가, 68% 가 개념 이해 향상 자기보고(측정된 학습 효과 아님) — [IDEALS](https://www.ideals.illinois.edu/items/128571)
  - *Crystals* (2020) VR/AR 실험실: 14 Bravais 격자, 단위세포·방향·결정면·틈새 자리 교육 — [DOAJ](https://doaj.org/article/4441b57215054fbc98b07f4923a5a208)
  - CMU HoloCrystal (HoloLens 캡스톤, 2024): 결정 구조 생성·탐색·조작 — [CMU MSE 뉴스](https://mse.engineering.cmu.edu/news/2024/04/30-holocrystal-capstone.html)
  - Crystal View (UiTM, 스마트폰 AR, 단위세포 탐색) — [UiTM IR](https://ir.uitm.edu.my/id/eprint/142997/)
  - CrystalAspect (iPad/Vision Pro 무료 AR, 재료과학 입문용), CrystalRoom (Vision Pro, 내장 구조 6개), Crystalz ($0.99, 14 Bravais 격자, AR 아님) — [CrystalAspect](https://apps.apple.com/jp/app/crystalaspect/id6446104060), [Crystalz](https://apps.apple.com/lc/app/crystalz/id1254864327)
- **AR 분자 교육(J. Chem. Educ.)**: Eriksen, K., Nielsen, B. E. & Pittelkow, M. (2020) "Visualizing 3D Molecular Structures Using an Augmented Reality App", *J. Chem. Educ.* 97(5), 1487–1490, DOI 10.1021/acs.jchemed.9b01033 — 코딩 없이 결정 구조 포함 임의 3D 모델 AR 앱 제작법; BiochemAR (Pomona, JCE) 거대분자 AR; Toronto 의 분자 대칭 AR 앱(De Backere & Zambri) — [레코드](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2406965328), [Pomona](https://www.pomona.edu/node/5912), [U of T Chemistry](https://chemistry.utoronto.ca/node/2309)

### Inferences
- Crystal XR 과 가장 가까운 "형태"(브라우저 WebXR, Quest + 폰 동일 코드, 무설치)는 MolecularWebXR 와 Mol* XR 이 이미 구현 → "WebXR 로 폰·Quest 동시 지원"을 혁신으로 내세우면 과장. 단, 두 도구 모두 결정학(공간군 대칭 요소·Miller 면·XRD) 중심이 아님.
- 결정학 전용 XR 앱은 대부분 고정 프리셋(수~수십 구조), MP 같은 대규모 DB 연결, 회절/측정 연결, 결함 편집이 없음(검색 스니펫 기준). 이 부분이 Crystal XR 의 신빙성 있는 차별점.

### Gaps
- VMD 의 VR 지원(과거 CAVE/OpenXR 실험) 1차 출처 미확보. VRChem, MolecularRift, Elements 4D, ChemAR, MEL Chemistry VR, "VR Chemistry Lab", HoloLens 결정학 데모(CMU 외), PhET, 3Dmol.js AR 은 이번 검색에서 1차 출처 확인 못함(MEL Science 는 VR 화학 수업 앱으로 알려졌으나 현재 서비스 상태 미확인).
- Nanome 의 정확한 가격·Quest 지원 범위(2026)는 회사 블로그 외 독립 출처 없음.

## 3. VR 상호작용 MD 의 효과 근거 (과제 속도·정확도, 다인 협업)

### Takeaway
정량 근거는 Glowacki 연구실(Bristol) 계열에 집중: VR 이 마우스/터치보다 복잡한 3D 구조 변화 과제를 더 빨리 수행(2–10배, 후속 리뷰 수치), 초보자도 전문가와 비슷한 시간에 리간드 결합 자세 재현. 결정학 교육(공간군·Miller 면 이해)에 대한 통제된 학습 효과 연구는 거의 없음.

### Cited Findings
- O'Connor et al. 2018: 메탄을 나노튜브에 꿰기, 나선 screw-sense 바꾸기, 단백질 매듭 묶기 과제에서 VR 사용자가 기존 인터페이스보다 빨리 완료, 특히 복잡한 형태 변화 경로에서 이점. 같은 연구실 후속 리뷰는 이를 마우스·터치스크린 대비 "2–10배 빠름"으로 요약 — [arXiv 1801.02884](https://arxiv.org/pdf/1801.02884.pdf), [Bristol 리뷰 PDF](https://research-information.bris.ac.uk/ws/files/263937590/Biomolecular_Applications_of_InteractiveMolecular_Dynamics_in_Virtual_Reality.pdf)
- Deeks, H., Walters, R., Hare, S., O'Connor, M., Mulholland, A., Glowacki, D. (2020) "Interactive molecular dynamics in virtual reality for accurate flexible protein-ligand docking", *PLOS ONE* 15(3): e0228461 (DOI 10.1371/journal.pone.0228461). Trypsin, neuraminidase, HIV-1 protease 대상. 전문가는 5–10분 내 결정학적 결합 자세 재현; iMD-VR 초보자도 전문가와 비슷한 시간에 해리·재결합 경로 생성, 대다수가 결정 구조 대비 RMSD 2.15 Å 이내 회복. 집단변수 사전 정의 불필요 — [PMC7065745](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7065745/), [arXiv 1908.07395](https://www.arxiv.org/abs/1908.07395), [DOAJ](https://doaj.org/article/aba2e856f8de4d2a823980ea9b1932d7)
- Deeks 박사논문(2020, Bristol): 도킹 중 주요 수소결합 형성을 오디오 신호로 알리는 기법 — [Bristol 리뷰/논문 저장소](https://research-information.bris.ac.uk/ws/files/263937590/Biomolecular_Applications_of_InteractiveMolecular_Dynamics_in_Virtual_Reality.pdf)
- O'Connor et al. 2019 오픈소스 Narupa 논문(arXiv 1902.01827): 단백질-리간드 결합, 반응 탐색 등으로 확장 — [arXiv](https://arxiv.org/pdf/1902.01827)
- 공간능력 VR 훈련(결정학 아님): 3주 VR 공간추론 과정, STEM 학부생 n=24, 사전·사후 검사에서 유의한 공간능력 향상 (2025.8 프리프린트) — [arXiv 2508.10195](https://arxiv.org/abs/2508.10195)
- 결정학 VR: Illinois "Crystal vision" 자기보고 76%/68% (위 2절), Politecnico di Milano "긍정적 피드백"만 보고 — [IDEALS](https://www.ideals.illinois.edu/items/128571), [Springer](https://link.springer.com/article/10.1007/s11042-022-13410-0)

### Inferences
- Crystal XR 이 내세울 수 있는 근거는 "VR 이 3D 공간 과제(경로·형태 변화)에서 빠르다"는 분자 iMD 연구의 간접 근거뿐. "결정학 학습 효과가 입증됐다"고 쓰면 안 되고, 사용자 평가(사전·사후 개념 검사, 예: Miller 면 지수 맞히기 과제 시간·정확도)를 자체 설계해야 함.
- 다인 협업은 Narupa/NanoVer, ChimeraX AltPDB, MolecularWebXR 이 핵심 기능으로 제공 → Crystal XR 에 다인 세션이 없다는 점은 약점이자 향후 과제.

### Gaps
- O'Connor 2018 의 참가자 수·과제별 시간은 본문 미열람으로 미확인(pmc/arxiv fetch 차단).
- 결정학(공간군·Miller 면·역격자) VR 학습 효과를 통제 실험으로 측정한 동료심사 논문은 이번 검색에서 찾지 못함.

## 4. AI/LLM 통합 사례 (~2026)

### Takeaway
LLM + 분자 VR 의 상용 선례는 Nanome MARA(2023.10~)가 대표적이며 Nanome XR 에서 음성 명령으로 표현 방식·가시성 조작까지 지원. 결정 구조 쪽 LLM 에이전트(Crystalyse, CrysTalk, MOFh6, VASPilot, MatAgent)는 생성·DFT 워크플로 중심이고 시각화는 파이프라인의 마지막 단계. "음성 질문 → MP 조회 → 교육용 한국어 설명 → XR 뷰 상태 변경(대칭 요소·면·회절)"을 하나로 묶은 결정학 교육 도구는 찾지 못함.

### Cited Findings
- **Nanome MARA** (Molecular Analysis and Reasoning Assistant): 2023년 10월 출시, 바이오파마 R&D 화학자용 생성형 AI 코파일럿, ChatGPT 형 웹 인터페이스. 초기 RAG(청크·벡터화) + 도구 사용 에이전트. 현재 26개 범주 300+ 과학 도구(도킹, 독성·ADMET, 화학정보학) 오케스트레이션. Nanome XR 에서 MARA 음성 명령으로 표현 변경·렌더링 스타일·가시성 제어. 방화벽 내부 배포 가능(회사 주장) — [VentureBeat](https://venturebeat.com/ai/molecular-science-vr-startup-nanome-launches-ai-copilot-mara), [HLTH](https://hlth.com/insights/news/nanome-s-mara-revolutionising-molecular-science-in-vr-2023-10-26), [Nanome 블로그 MARA](https://nanome.ai/blog/introducing-mara:-a-paradigm-shift-in-ai-assisted-scientific-informatics-workflow-orchestration), [Nanome MARA 2024 Q2](https://nanome.ai/blog/mara-q2-2024-update-blog), [all-new Nanome](https://nanome.ai/all-new-nanome)
- **Crystalyse** (Imperial, 2025.12 프리프린트): 무기 결정 설계 멀티툴 에이전트, 확산 모델 구조 생성, 결정 시각화를 포함한 자동 보고서 — [arXiv 2512.00977](https://www.arxiv.org/pdf/2512.00977)
- **CrysTalk** (2025 LLM 해커톤): 자연어로 결정 구조 편집, CIF/POSCAR 내보내기, GUI 3D 보기 — [2025 LLM Hackathon 결과 arXiv 2605.03205](https://arxiv.org/pdf/2605.03205)
- **MOFh6** (2025, MOF 다중 에이전트, 코딩 없이 결정 시각화), **VASPilot** (2025.8, CrewAI 기반 DFT 워크플로+시각화), **MatAgent** (2025.4, LLM+확산 모델 결정 생성) — [arXiv 2504.18880](https://arxiv.org/pdf/2504.18880v3), [arXiv 2508.07035](https://arxiv.org/html/2508.07035v1), [arXiv 2504.00741](https://arxiv.org/abs/2504.00741)

### Inferences
- CrysTalk 는 "자연어로 결정 편집 + CIF/POSCAR 내보내기"로 Crystal XR 의 편집·내보내기와 겹침(해커톤 수준). Nanome MARA 는 "XR 안 음성 → 뷰 조작"과 겹침. 따라서 "음성 AI 로 XR 뷰를 조작하는 최초 도구"라고 주장하면 안 됨. 차별점은 **교육용(수업/연구 모드), 결정학 개념(대칭·Miller·역격자·소멸 반사) 특화, MP 수치만 인용하는 근거 제한 규칙, 한국어**.

### Gaps
- ChemCrow(Bran et al., *Nat. Mach. Intell.* 2024)의 시각화 기능은 이번 검색에서 확인되지 않음. Mol*/ChimeraX 에 LLM 플러그인(예: ChimeraX 의 AI 명령 보조)이 2025–26 에 생겼는지 미확인.

## 5. 알려진 한계·사용자 불만과 Crystal XR 이 메울 수 있는 공백 (과장하지 말아야 할 점 포함)

### Takeaway
문헌상 확인되는 한계: 헤드셋 해상도/정밀도, PC·SteamVR 의존, 고가 상용 라이선스, 생체분자 편중, 결정학 XR 앱의 소규모·프리셋·자기보고 평가. Crystal XR 이 신빙성 있게 채울 공백은 "XR/폰 공용 무설치 + 결정학 개념 + 측정(XRD·SAED·EELS·SEM) 연결 + 결함 편집·ML 완화 + 대화형 한국어 설명"의 통합이며, 개별 기능 대부분은 어딘가에 이미 있음.

### Cited Findings
- 헤드셋 해상도가 정밀도를 제한해 VR 인터페이스 조정 필요 (UnityMol) — [DAGM 2020 초록](https://conferences.mpi-inf.mpg.de/dagm/2020/wp-content/uploads/2020/09/abstract1005.pdf)
- ChimeraX VR 은 SteamVR·PC 구동 필요 — [ChimeraX VR 가이드](https://www.cgl.ucsf.edu/chimera/data/vr-scorpion-june2018/vrscorpion.html), [PubMed 29964044](https://pubmed.ncbi.nlm.nih.gov/29964044/)
- Mol* XR: 클리핑 없음, 후처리 꺼짐(성능), immersive 지원 브라우저 필요 — [molstar.org/xr](https://molstar.org/xr)
- CrystalMaker 제품군은 상용, 대학 사이트 라이선스로 배포 — [U-M](https://software.umich.edu/titles/crystalmaker-suite)
- 결정학 VR/AR 앱 평가 대부분 자기보고/정성 피드백 — [IDEALS](https://www.ideals.illinois.edu/items/128571), [Springer](https://link.springer.com/article/10.1007/s11042-022-13410-0)
- 공학 학생 다수가 결정 구조 이해에 어려움(Crystal View 연구 동기) — [UiTM IR](https://ir.uitm.edu.my/id/eprint/142997/)
- CrystalWalk 는 자유 소프트웨어·접근성·지식 민주화를 설계 원칙으로 삼은 웹 앱(비XR) — [DOAJ MTI](https://doaj.org/article/b377b65f5f5b44db993b1ad4124458fd)

### Inferences
**이미 다른 곳에 있는 기능 (과장 금지)**
- 구조↔회절 연동(회전 동기, 편집 시 실시간 갱신): CrystalMaker+SingleCrystal/CrystalDiffract.
- MP 데이터 웹 시각화 + XRD + 대칭 분석: Crystal Toolkit(MP 웹사이트).
- 체적 데이터 등치면·결정 외형(morphology): VESTA 3.
- 대칭 요소 패킹 다이어그램 표시: Mercury.
- WebXR 로 Quest + 폰 + PC 무설치, 다인 세션: MolecularWebXR, Mol* XR.
- VR 실시간 MD(원자 끌기), 다인 협업: NanoVer/Narupa (OpenMM/ASE).
- XR 안 음성 AI 로 뷰 조작: Nanome MARA.
- 자연어 결정 편집 + CIF/POSCAR 내보내기: CrysTalk(해커톤).
- 단위세포·Bravais 격자·결정면 AR/VR 교육: 다수 대학 앱(CrystalAspect, Crystal View, HoloCrystal, Crystals 2020 실험실).

**신빙성 있게 주장할 수 있는 공백 (검색 범위 내 동시 제공 도구 없음)**
1. XRD 피크 클릭 ↔ XR 안 (hkl) 면 하이라이트 + 격자는 허용하지만 기저 때문에 소멸하는 "ghost" 반사 표시로 구조인자/소멸 규칙을 시각적으로 설명 — 회절 연동 도구(CrystalMaker)는 시뮬레이션 중심, 교육적 소멸 설명 기능은 검색상 확인 안 됨.
2. 하나의 XR/폰 앱 안에서 XRD·TEM SAED(정대축 정렬)·EELS(원소 하이라이트)·SEM-Wulff 형태를 측정→구조 링크로 연결 — 검색된 XR 도구 중 측정 시뮬레이션을 가진 것 없음.
3. 결함(치환·공공) 편집 + "무엇이 바뀌었나" 요약 + CHGNet 완화 변위 화살표를 XR 에서 — NanoVer 는 MD 는 되지만 결정 결함/ML 퍼텐셜 완화 교육 흐름은 아님(단, NanoVer 의 ASE 지원으로 기술적 가능성은 있음 → "아무도 못 한다"가 아니라 "교육 흐름으로 묶은 도구가 없다"로 표현).
4. 역격자 나란히 보기, 트위스트 이중층 모아레, 혼성/π 궤도·Hückel MO, ALD/스퍼터 공정 애니메이션을 같은 앱에 — 개별적으로는 교육 도구가 있을 수 있으나 통합 사례 미발견.
5. 교육 맥락의 LLM 에이전트: 수치는 MP 도구 결과에서만, DFT 밴드갭 과소평가 고지, 한국어 음성, 수업/연구 모드 — Nanome MARA 는 신약 R&D 대상, 결정 LLM 에이전트는 연구 워크플로 대상.
6. 한국어·국내 교과(소재구조론) 정렬 — 검색된 도구 모두 영어권/일반 화학 중심.

**Crystal XR 의 약점(경쟁 도구 대비)**
- 다인 협업 세션 없음(NanoVer, MolecularWebXR, ChimeraX AltPDB 는 있음).
- 실시간 MD 상호작용 없음(NanoVer). 체적 데이터(전하밀도 등치면) 없음(VESTA).
- iPhone Safari WebXR 미지원으로 iOS 몰입형 불가(Mol* 문서도 visionOS 조건 명시).
- 학습 효과 사용자 연구 없음 → 결정학 VR 분야 전체의 공백이기도 하므로, 소규모라도 사전·사후 검사 기반 평가를 설계하면 기여가 됨.

### Gaps
- 사용자 불만(학습곡선, 텍스트 가독성, 멀미)에 대한 앱스토어 리뷰·포럼 1차 자료는 수집하지 못함.
- "교과과정 정렬 부재"를 직접 지적한 문헌은 찾지 못함(추론).
- 일부 도구(Nanome 가격, VMD VR, OVITO/Materials Studio/Diamond 라이선스)의 최신(2026) 상태 미확인.
