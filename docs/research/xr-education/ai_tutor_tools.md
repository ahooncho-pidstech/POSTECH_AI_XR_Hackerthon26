# 도구를 쓰는 LLM 튜터·에이전트(화학·재료): 학습 효과, 설계 패턴, 위험

> 조사일 2026-12-05. 이 세션에서는 arxiv.org 직접 열람이 막혀 있었습니다(네트워크 허용 목록 밖). 그래서 arXiv 논문 수치는 검색 결과 요약과 초록에서 가져왔습니다. 프리프린트는 [프리프린트]로 표시했습니다.

## 1. LLM 튜터의 학습 효과 근거와 효과를 가른 설계 요소

### 핵심 정리
가드레일이 있는 튜터(교수법을 반영한 프롬프트, 미리 만든 풀이를 근거로 사용, 답을 바로 주지 않음)는 학습 효과가 같거나 더 좋았습니다. 반면 가드레일 없는 GPT-4는 도움을 받는 동안만 성적을 올렸고, 도구를 치운 뒤에는 학습을 떨어뜨렸습니다(-17%). 효과를 가른 것은 모델의 성능보다 "학생이 스스로 생각하게 만드는가"였습니다.

### 근거 자료
- **Kestin, Miller, Klales, Milbourne, Ponti (2025)**, "AI tutoring outperforms in-class active learning: an RCT introducing a novel research-based design in an authentic educational setting", *Scientific Reports*, DOI 10.1038/s41598-025-97652-6
  - 하버드 생명과학 전공자 대상 기초물리 수업(194명)에서 교차설계 RCT로 진행했습니다. 사후시험 중앙값은 AI 4.5, 수업 내 능동학습 3.5였고, 학습 이득 중앙값은 2배를 넘었습니다. AI 조건은 학습 시간이 더 짧았고, 몰입·동기도 더 높았습니다.
  - AI 튜터는 수업과 같은 교수법 원칙을 따르도록 설계했습니다. 저자들은 효과의 원인으로 개인화된 피드백과 자기 속도 학습을 꼽았고, AI가 대신 생각해 주면 오히려 학습을 해칠 수 있다고 경고했습니다.
  - 한계: 한 기관의 한 강좌에서만 진행되었습니다.
  - 출처: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/), [Harvard SERL](https://serl.fas.harvard.edu/publication/ai-tutoring-outperforms-class-active-learning-rct-introducing-novel-research-based), [Harvard Gazette 2024(예비결과)](https://news.harvard.edu/gazette/story/2024/09/professor-tailored-ai-tutor-to-physics-course-engagement-doubled/)
- **Bastani, Bastani, Sungu, Ge, Kabakcı, Mariman (2025)**, "Generative AI without guardrails can harm learning: Evidence from high school mathematics", *PNAS* 122(26), DOI 10.1073/pnas.2422633122
  - 터키 고등학생 약 1,000명을 GPT Base(일반 ChatGPT형)와 GPT Tutor(학습 보호 프롬프트)에 배정했습니다.
  - GPT Base는 접근을 없앤 뒤 시험 성적이 대조군보다 17% 낮았습니다. 연습 중에 GPT-4를 목발처럼 기댔기 때문으로 해석했습니다. GPT Tutor의 안전장치는 이 부정적 효과를 "대부분 완화"했습니다.
  - 공동저자 목록은 기억에 의존해 적은 것이라 확인이 필요합니다. 출처는 저널 서지만 확인했습니다.
  - 출처: [SSRN](https://papers.ssrn.com/abstract=4895486), [RePEc/PNAS 서지](https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html), [Wharton 해설](https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education/)
- **Wang, Ribeiro, Robinson, Loeb, Demszky (2024)**, "Tutor CoPilot: A Human-AI Approach for Scaling Real-Time Expertise", EdWorkingPaper 24-1056 / arXiv 2410.03017 [프리프린트]
  - 사람 튜터에게 실시간으로 교수법 제안을 주는 방식입니다. 학생의 주제 숙달률이 +4%p 올랐고(ITT, p<0.01), 평점이 낮거나 경험이 적은 튜터는 최대 +9%p였습니다. 비용은 튜터 1인당 연 약 20달러입니다.
  - 표본 크기는 자료마다 다릅니다(900명 튜터/1,800명 학생 vs J-PAL 783/1,013).
  - 출처: [arXiv](https://arxiv.org/abs/2410.03017), [Stanford NSSA](https://nssa.stanford.edu/studies/tutor-copilot-human-ai-approach-scaling-real-time-expertise), [J-PAL](https://www.povertyactionlab.org/evaluation/human-ai-cooperation-improve-tutoring-united-states)
- **Google DeepMind·Eedi (2025)**, "AI tutoring can safely and effectively support students: An exploratory RCT in UK classrooms", arXiv 2512.23633 [프리프린트]
  - 영국 중학생(13–15세) 165명을 대상으로 했습니다. LearnLM이 쓴 메시지를 전문 튜터가 검토한 뒤 보냈고, 측정한 모든 결과에서 사람 튜터와 "최소 동등"했습니다. 튜터는 LearnLM 응답의 76.4%를 거의 고치지 않고 승인했습니다.
  - 후속으로 N=1,179명, 10주 규모의 사전등록 RCT 보고서(2026-10)가 있지만 결과는 확인하지 못했습니다.
  - 출처: [arXiv](https://arxiv.org/abs/2512.23633v1), [Stanford SCALE 해설](https://scale.stanford.edu/news/research-notes-two-emerging-strategies-using-ai-tutoring), [LearnLM 기술보고서](https://services.google.com/fh/files/misc/learnlm_oct26.pdf)
  - 시에라리온 Fab AI 사례(1,763명)에서 "사실 오류 메시지 0.1%"라는 수치는 Google 자체 발표입니다. 독립 검증이 아니라는 점에 주의해야 합니다. 출처: [Google Cloud LearnLM](https://cloud.google.com/solutions/learnlm)
- **Anthropic (2025-04-08)**, "Anthropic Education Report: How university students use Claude"
  - 학생 대화 100만 건을 분석했고, 그중 학업 관련은 574,740건이었습니다. 교육 콘텐츠 제작·개선이 39.3%, 과제의 기술적 설명·풀이가 33.5%였습니다. 컴퓨터공학 비중이 36.8%로, 미국 학위 비중 5.4%에 비해 과대 대표되어 있습니다. 직접 답만 받아가는 사용은 학업윤리 문제를 제기한다고 보고했습니다.
  - "Learning mode"는 바로 답하기보다 소크라테스식 질문으로 발견을 이끄는 기능입니다. 다만 효과를 검증한 데이터는 찾지 못했습니다.
  - 출처: [Anthropic 보고서](https://www.anthropic.com/news/anthropic-education-report-how-university-students-use-claude), [교육자 보고서 2025-08](https://www.anthropic.com/news/anthropic-education-report-how-educators-use-claude), [Claude for Education](https://www.anthropic.com/education)

### 추론
- Crystal XR에 바로 적용할 수 있는 패턴은 다음과 같습니다.
  - (a) Kestin처럼 수업 교수법을 시스템 프롬프트에 넣고, 문제별로 미리 검증한 풀이·핵심 개념을 근거로 둡니다.
  - (b) Bastani의 GPT Tutor처럼 "정답을 먼저 말하지 않고 힌트를 단계적으로 주는" 모드를 둡니다. 수업 모드의 기본값으로 쓰는 것이 좋습니다.
  - (c) LearnLM RCT처럼 교사가 검토하는 고리를 둡니다. 연구 모드에서는 바로 답하고, 수업 모드에서는 스캐폴딩을 하도록 나눕니다.
- 현재의 "5–6문장 바로 설명"은 연구·참고용으로는 적절합니다. 하지만 학습 효과 관점에서는 Bastani의 GPT Base에 가까운 위험이 있습니다. 수업 모드에서는 예측 질문을 먼저 던지는 것이 낫습니다(예: "(110)면이 원자를 몇 개 지날지 예상해 보세요" → 그다음 화면으로 확인).

### 남은 공백
- Khanmigo의 학습효과 RCT는 이번 조사에서 확인하지 못했습니다.
- Claude learning mode의 효과 데이터는 찾지 못했습니다.
- Eedi 1,179명 RCT의 결과 수치는 미확인입니다.

## 2. 화학·재료 LLM 에이전트와, 결정학 문제에서의 LLM 정확도

### 핵심 정리
도구를 붙인 에이전트(ChemCrow, Coscientist, LLaMP)는 LLM의 "과잉 확신하는 오답"을 도구 결과로 바로잡는다는 구조를 공유합니다. 하지만 최고 수준 LLM도 재료과학 시험 중 원자구조 영역에서는 정답률이 50–64% 수준이었습니다. 결정학 수치를 LLM 자체 지식에 맡기면 안 된다는 근거입니다.

### 근거 자료
- **Bran, Cox, Schilter, Baldassari, White, Schwaller (2024)**, "Augmenting large language models with chemistry tools" (ChemCrow), *Nature Machine Intelligence*, DOI 10.1038/s42256-024-00832-8
  - GPT-4에 전문가가 설계한 도구 18개를 결합했습니다(프리프린트에서는 17개). RoboRXN 클라우드 랩에서 DEET와 티오우레아 유기촉매 3종을 자율 합성했습니다.
  - 논문은 기반 LLM을 "hyperconfident"하고 자주 틀리는 정보원으로 묘사하고, 도구가 이를 보정한다고 설명합니다.
  - 출처: [Nature MI](https://www.nature.com/articles/s42256-024-00832-8), [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11116106/)
- **Boiko, MacKnight, Kline, Gomes (2023)**, "Autonomous chemical research with large language models" (Coscientist), *Nature* 624, DOI 10.1038/s41586-023-06792-0
  - 로봇·클라우드 랩을 제어해 Suzuki–Miyaura와 Sonogashira 커플링을 계획·수행하고, 반응 조건을 최적화했습니다.
  - 원문은 열람하지 못했고 리뷰를 통해 확인했습니다.
  - 출처: [리뷰 arXiv 2407.01603](https://arxiv.org/pdf/2407.01603), [Nature DOI](https://doi.org/10.1038/s41586-023-06792-0)
- **Chiang, Hsieh, Chou, Chang et al. (2024/2025)**, "LLaMP: Large Language Model Made Powerful for High-fidelity Materials Knowledge Retrieval", arXiv 2401.17244, ICLR 2025 워크숍 / EMNLP 2025 main pp. 25189–25221
  - 상위 감독 에이전트가 요청을 분해한 뒤, Materials Project API와 시뮬레이션을 맡은 ReAct 하위 에이전트에 넘기는 계층형 구조입니다.
  - 고신뢰 재료 데이터에 근거를 두어 환각을 막는 장치로 설계했습니다. 체적탄성률, 밴드갭, 형성에너지에서 LLM 고유의 계통 오차(혼합된 데이터 출처 탓으로 추정)를 완화했다고 보고했습니다.
  - 불확실도와 확신도를 결합해 응답의 자기일관성을 재는 지표를 제안했습니다. 전신은 MAPI-LLM입니다.
  - Crystal XR의 `front.MP`·`Agent` 구조와 가장 가까운 선행 연구입니다.
  - 공저자 목록 일부는 확인이 필요합니다.
  - 출처: [arXiv](https://arxiv.org/abs/2401.17244v3), [EMNLP 2025 PDF](https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.1280.pdf), [ICLR](https://www.iclr.cc/virtual/2025/33002)
- **Mirza, Alampara, Kunchapu, … Jablonka (2025)**, "A framework for evaluating the chemical knowledge and reasoning abilities of large language models against the expertise of chemists" (ChemBench), *Nature Chemistry* 17, DOI 10.1038/s41557-025-01815-x
  - 문항 2,700개 이상으로 화학 전문가 19명과 비교했습니다. 최고 모델은 평균적으로 최고의 인간 화학자보다 나았습니다.
  - 그러나 일부 기초 과제에서 약했고, 예측에 과잉 확신을 보였습니다. 도구를 쓰는 에이전트 2종은 최고 모델을 따라가지 못했습니다.
  - 결정학 세부 점수는 검색 결과에서 확인하지 못했습니다.
  - 출처: [Cambridge repo](https://www.repository.cam.ac.uk/handle/1810/386538), [arXiv 2404.01475](https://arxiv.org/abs/2404.01475v2)
- **MaScQA**(GATE 재료·금속공학 문항 650개, Zaki et al., *Digital Discovery* 2024)
  - 2025년 *Digital Discovery* 평가(LLM 15종)에서 Claude-3.5-Sonnet과 GPT-4o가 전체 정확도 약 84%로 가장 높았습니다. 오픈 모델은 Llama3-70b 약 56%, Phi3-14b 약 43%였습니다.
  - 출처: [RSC Digital Discovery 2025, d4dd00319e](https://pubs.rsc.org/en/content/articlehtml/2025/dd/d4dd00319e), [MaScQA 원논문 d3dd00188a](https://pubs.rsc.org/en/content/articlepdf/2024/dd/d3dd00188a)
  - 2024 LLM 해커톤 보고서(MaSTeA)에 원자구조 영역(100문항)의 주제별 정확도가 있습니다. LLaMA-3-8b 32%, Claude Haiku 40%, Claude Sonnet 49%, GPT-4 59%, Claude Opus 64%였습니다. 동료심사를 거치지 않은 팀 보고입니다. 출처: [arXiv 2411.15221](https://arxiv.org/pdf/2411.15221)
  - 대학원 수준 재료 QA 벤치마크로 MSQA(arXiv 2505.23982 [프리프린트])도 있습니다. 출처: [arXiv](https://arxiv.org/html/2505.23982v1)

### 추론
- 원자구조·결정 문항에서는 "전체 84%"보다 정답률이 크게 낮았습니다. 따라서 공간군, 밀러지수, 구조인자, d-간격, 2θ 같은 값은 반드시 도구(pymatgen, `science.js`, `measure.py`) 결과로 말하게 하는 현재 규칙("숫자는 도구 결과만")이 근거를 가진 설계입니다.
- 한 걸음 더 나아가면, 수치뿐 아니라 판정형 진술도 도구로 검증하게 할 수 있습니다(예: "이 면은 소멸 반사", "거울면 개수"). 예를 들어 소멸 여부는 `science.js`의 구조인자로 판정합니다.
- ChemBench에서 도구 에이전트가 최고 순수 LLM보다 못했다는 결과가 있습니다. 도구를 붙이는 것만으로 충분하지 않고, 도구 선택·호출 품질이 관건이라는 뜻입니다.

### 남은 공백
- "MatAgent", HoneyBee, 결정 생성 LLM(CrystaLLM 등)은 이번 조사 범위 안에서 검색하지 못했습니다.
- LLM4Mat-Bench 수치는 미확인입니다.
- 공간군·밀러지수·구조인자만 따로 모은 정확도 벤치마크는 찾지 못했습니다. 이 영역의 공개 근거는 MaSTeA의 원자구조 영역이 유일했습니다.

## 3. 환각 완화: 도구 근거·검색+인용·수치 근거·검증기의 효과

### 핵심 정리
재료 분야에서 정량 근거가 가장 직접적인 것은 LLaMP입니다. MP 데이터에 근거를 두자 물성값의 계통 오차가 줄었습니다. 다만 "도구를 붙이면 끝"은 아닙니다(ChemBench의 도구 에이전트 결과). 응답의 자기일관성·확신도를 측정하는 검증 층이 함께 제안되고 있습니다.

### 근거 자료
- LLaMP는 MP에 근거를 둔 검색으로 체적탄성률, 밴드갭, 형성에너지의 LLM 계통 편향을 완화했고, 자기일관성 지표(불확실도 × 확신도)를 제안했습니다. — [arXiv 2401.17244](https://arxiv.org/abs/2401.17244v3)
- ChemCrow는 기반 LLM이 과잉 확신하며 자주 틀리고, 도구가 이를 보정한다고 설명합니다. 한편 저자 스스로도 LLM 지식의 공백 때문에 항상 정확하지는 않다고 인정합니다. — [Nature MI](https://www.nature.com/articles/s42256-024-00832-8), [리뷰 2407.01603](https://arxiv.org/pdf/2407.01603)
- ChemBench에서 LLM은 과잉 확신을 보였고, 도구 에이전트가 최고 모델에 못 미쳤습니다. — [Nature Chem / Cambridge repo](https://www.repository.cam.ac.uk/handle/1810/386538)
- LearnLM 사례의 "사실 오류 0.1%"는 Google의 자체 보고입니다. — [Google Cloud](https://cloud.google.com/solutions/learnlm)

### 추론
Crystal XR에 권장하는 방식은 다음과 같습니다.
- (1) 응답에 나오는 모든 숫자를 그 턴의 tool_result에 들어 있는 숫자와 대조합니다. 서버에서 정규식으로 문자열을 맞춰 보고, 없으면 표시하거나 다시 묻는 후처리 검증기를 둡니다.
- (2) MP 값은 mp-id와 "DFT(PBE) 계산값"이라는 출처 태그를 함께 화면에 보여 줍니다(인용 UI).
- (3) 자기일관성이 낮은 질문에는 "도구로 확인하지 못함"이라고 명시합니다.

### 남은 공백
- 일반 도메인의 RAG·검증기 효과를 정량 비교한 메타분석(예: 환각률 감소 %)은 이번에 수집하지 못했습니다.

## 4. AI + 시각화·XR: VR 교육 에이전트, 음성, 읽어주기(모달리티·중복 원리)

### 핵심 정리
VR 속 교육 에이전트는 즐거움을 높였고 지식 습득도 유의했습니다. 다만 에이전트의 외형과 행동이 학습에 영향을 주었고, 메타분석상 효과 크기는 "작지만 유의"한 수준입니다. 음성으로 설명하고 3D를 보여 주는 조합은 Mayer의 모달리티 원리(d≈1.02)와 맞습니다. 그러나 같은 문장을 화면 텍스트로 통째로 겹쳐 보여 주는 것은 중복 원리상 불리할 수 있습니다. 대신 짧은 라벨은 도움이 됩니다.

### 근거 자료
- **Petersen, Mottelson, Makransky (2021)**, "Pedagogical agents in educational VR: An in the wild study", *CHI 2021*, pp. 1–12
  - 바이러스 전시를 다룬 가상 박물관 가이드로, 외형과 행동을 조작한 2×2+1 피험자간 설계입니다. 즐거움이 높았고 지식 습득도 유의했으며, 에이전트의 외형·행동이 사실 지식 획득에 영향을 주었습니다.
  - 출처: [ITU](https://pure.itu.dk/en/publications/pedagogical-agents-in-educational-vr-an-in-the-wild-study/), [HCDS 서지](https://hcds.itu.dk/bibliography/petersen2021pedagogical)
  - 요청에 있던 "Petersen 2021 virtual instructor (Computers & Education)"는 이번 검색에서 찾지 못했습니다.
- 교육 에이전트의 학습 효과에 대한 메타분석은 "작지만 유의"한 효과를 보고했습니다(2차 인용). 컴퓨터 기반과 VR 기반 교육 에이전트를 비교한 학부생 92명 연구도 있습니다 [프리프린트]. — [arXiv 2410.18048](https://arxiv.org/html/2410.18048v1)
- **Mayer의 모달리티 원리**: 그림+말이 그림+글보다 깊은 학습을 낳고, 효과 크기 중앙값은 d=1.02입니다. — [Mayer 원리 정리(UNH)](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf), [Cambridge Multimedia Learning](https://www.cambridge.org/core/books/multimedia-learning/modality-principle/E5CD6E01CEA0B568CE260F66A3CD0D1F)
- **Adesope & Nesbit (2012)**, "Verbal redundancy in multimedia learning environments: A meta-analysis", *Journal of Educational Psychology*
  - "말+글" 조건은 "글만" 조건과 차이가 없었고, "말만" 조건보다는 나았습니다. 엄격한 중복 원리와는 상충하는 결과입니다.
  - 다른 연구에서는 화면 텍스트와 나레이션이 정확히 일치하면 학습이 손상되고, 짧은 라벨은 도움이 된다고 정리합니다. Yue, Bjork & Bjork(2013)는 약간 다른 텍스트가 오히려 이점이 있다고 보고했습니다.
  - 출처: [WSU 서지](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842), [Yue et al. 2013 PDF](https://sites.lifesci.ucla.edu/psych-bjorklab/wp-content/uploads/sites/13/2016/07/YueBjorkBjork2013_redundancy.pdf)

### 추론
- VR(HMD)에서는 TTS로 설명하고, 패널에는 핵심 수치·용어 라벨만 두는 것이 모달리티·중복 원리와 맞습니다(전문 텍스트를 그대로 띄우지 않음).
- 웹·모바일에서 소리 없이 읽는 상황에서는 텍스트가 1차 정보입니다. 따라서 기기별로 기본 설정을 다르게 두는 것이 합리적입니다.
- "보여줘" 요청을 `set_view`로 처리하는 방식은 신호 원리(signaling)와 같은 맥락입니다. 다만 VR에서 LLM 튜터의 효과를 직접 비교한 RCT는 이번 조사에서 찾지 못했습니다.

### 남은 공백
- LLM 기반 VR NPC 튜터(2024–2026)의 학습효과 연구는 이번 검색 횟수 안에서 확보하지 못했습니다.
- 음성 대화 vs 텍스트 대화의 학습효과 비교도 확보하지 못했습니다.

## 5. 범용 기계학습 원자간 퍼텐셜(uMLIP): 결함·이완 정확도와 신뢰성

### 핵심 정리
uMLIP는 벌크 안정성 스크리닝에서는 다른 방법들을 앞섭니다(Matbench Discovery, *Nature MI* 2025). 반면 점결함에서는 다음과 같은 약점이 보고됩니다.
- 퍼텐셜 에너지면(PES)을 부드럽게 만들어 이동 장벽을 과소평가합니다.
- 하전 결함과 결함 바닥상태 재구성을 놓칩니다(Sb₂Se₃).
- 자성 물질에서 크게 실패합니다.

결함 형성에너지는 MACE 계열이 CHGNet보다 낫다는 보고가 많습니다. CHGNet 이완은 "정성적 구조 변화를 보여 주는 용도"로는 적절하지만, 수치를 DFT 대용으로 제시하면 안 됩니다.

### 근거 자료
- **Riebesell et al. (2025)**, "A framework to evaluate machine learning crystal stability predictions" (Matbench Discovery), *Nature Machine Intelligence*
  - 범용 원자간 퍼텐셜(UIP)이 정확도와 강건성 모두에서 다른 모든 방법을 앞섰고, F1은 약 0.57–0.82(논문 시점)였습니다.
  - 출처: [Persson group PDF](https://perssongroup.lbl.gov/papers/Riebesell_et_al-2025-Nature_Machine_Intelligence.pdf), [arXiv 2308.14920](https://arxiv.org/abs/2308.14920v3)
  - 최근 리더보드 1위는 DPA-4.1-MAX-OAM-PFT로, F1 0.935, κSRME 0.08이라고 2차 자료가 인용했습니다. 리더보드에서 직접 확인이 필요합니다. 출처: [ILMlip arXiv 2611.33538](https://arxiv.org/pdf/2611.33538)
  - UMA, MatterSim, ORB의 현재 순위는 미확인입니다.
- **Berger, Bagheri, Komsa (2025)**, "Screening of material defects using universal machine-learning interatomic potentials", *Small* (arXiv 2504.06993)
  - MACE, CHGNet, M3GNet, ALIGNN의 결함 형성에너지를 비교했습니다. MACE는 낮은 에너지 영역에서 정확했고, CHGNet과 M3GNet은 "합리적" 수준이었습니다. MP 물질 86,259개에 대해 공공 계산을 수행했습니다.
  - MAE 수치는 원문 열람이 막혀 확인하지 못했습니다.
  - 출처: [arXiv html](https://arxiv.org/html/2504.06993v2)
- **"Systematic assessment of various universal machine-learning interatomic potentials"** (arXiv 2403.05729 [프리프린트])
  - 형성에너지는 MACE가 가장 신뢰할 만했고, 셀 기하구조는 CHGNet이 가장 좋았습니다.
  - 출처: [arXiv](https://arxiv.org/pdf/2403.05729)
- **Shuang et al. (2025)**, *Mach. Learn.: Sci. Technol.*, 금속·무질서 합금의 결함
  - M3GNet, CHGNet, MACE-MP-0이 PES를 연화시켰습니다(곡률을 계통적으로 과소 예측). 이 때문에 이동 장벽과 고에너지 상태가 영향을 받습니다.
  - 출처: [검색 결과 PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12444831)
  - 이 PMC 항목이 해당 논문인지는 원문으로 확인하지 못했습니다.
- **Wang, Mosquera-Lois, Walsh (2026)**, arXiv 2603.05238 [프리프린트; *PRX Energy* 게재본 언급]
  - 파운데이션 MLIP는 Sb₂Se₃의 결함 물리를 기술하지 못했습니다. 결함을 전자적으로 활성인 중심이 아니라 "입체적 빈자리"로 다뤘고, 결함 바닥상태를 신뢰성 있게 찾지 못했습니다. 저자들은 하전 정보를 넣은 다중 충실도 MLIP를 제안합니다.
  - 출처: [arXiv](https://arxiv.org/html/2603.05238v1), [PRX Energy](https://journals.aps.org/prxenergy/pdf/10.1103/tzwd-cl3y)
- **Kempen et al.** (arXiv 2512.16702 [프리프린트]): 촉매 과제(표면 공공 형성에너지 포함)에서 많은 MLIP가 자성 물질에 대해 크게 실패했습니다. — [arXiv](https://arxiv.org/pdf/2512.16702v1)

### 추론
- 화면에 CHGNet 이완을 보여 줄 때는 다음을 지키는 것이 좋습니다.
  - (1) "ML 퍼텐셜 근사, DFT 아님"이라는 배지를 붙입니다.
  - (2) 하전 결함, 자성(Fe/Co/Ni/Mn 등) 계, 이동 장벽은 경고하거나 수치를 숨깁니다.
  - (3) 학생에게는 "이완으로 주변 원자가 어느 방향으로 움직이는가"라는 정성 정보 위주로 설명합니다.
  - (4) 가능하면 MACE-MP-0이나 리더보드 상위 모델과 교차 비교 옵션을 둡니다. 두 모델이 다르면 불확실성 신호로 씁니다.
- "현재 최고 모델"은 리더보드가 빠르게 바뀌므로 발표 직전에 matbench-discovery.materialsproject.org에서 확인해야 합니다.

### 남은 공백
- UMA(Meta), MatterSim, ORB-v3, MACE-MPA/OMAT의 결함 전용 벤치마크 수치는 확보하지 못했습니다.
- CHGNet 결함 형성에너지 MAE의 정확한 값(eV)도 확보하지 못했습니다(arXiv 원문 접근 불가).

## 6. 위험: 과의존·인지 오프로딩, 메타인지적 게으름, 형평성, 학생 음성 데이터 프라이버시

### 핵심 정리
AI는 "과제 결과물"은 올리지만 지식 이득과 전이는 올리지 못하거나(Fan), 도구를 치우면 성적을 떨어뜨릴 수 있습니다(Bastani). AI를 신뢰할수록 비판적 사고가 줄어든다는 상관도 보고되었습니다(Lee). 사용이 특정 전공에 편중되는 등 형평성 신호도 있습니다(Anthropic).

### 근거 자료
- **Fan, Tang, Le, … Gašević (2024/2025)**, "Beware of metacognitive laziness: Effects of generative artificial intelligence on learning motivation, processes, and performance", *BJET* 56 (arXiv 2412.09315)
  - 대학생 117명을 ChatGPT, 인간 전문가, 쓰기 분석도구, 지원 없음 조건에 무작위 배정한 쓰기 과제 실험입니다. ChatGPT 집단은 에세이 점수 향상이 가장 컸지만, 지식 이득과 전이는 유의한 차이가 없었고 동기도 차이가 없었습니다.
  - 메타인지 평가 활동이 적었고, ChatGPT 텍스트를 복사해 붙이는 경우가 많았습니다(2차 요약).
  - 게재 연도는 자료마다 2024/2025로 엇갈립니다.
  - 출처: [arXiv](https://arxiv.org/abs/2412.09315v1), [ASCD 해설](https://ascd.org/el/articles/when-are-ai-shortcuts-bad-for-student-writing)
- **Lee, Sarkar, Tankelevitch, Drosos, Rintel, Banks, Wilson (2025)**, "The Impact of Generative AI on Critical Thinking", *CHI 2025*, DOI 10.1145/3706598.3713778
  - 지식노동자 319명과 실제 사례 936건을 조사했습니다. GenAI를 신뢰할수록 비판적 사고는 적었고, 자기 확신이 높을수록 많았습니다(자기보고, 상관관계).
  - 노력의 대상이 정보 수집에서 검증으로, 문제 해결에서 AI 응답 통합으로 옮겨 갔습니다.
  - 출처: [PDF](https://advait.org/files/lee_2025_ai_critical_thinking_survey.pdf), [Microsoft Research](https://www.microsoft.com/en-us/research/?p=1135061)
- Bastani 2025(위 1절): 무제한 GPT-4는 이후 성적을 17% 낮췄습니다. — [SSRN](https://papers.ssrn.com/abstract=4895486)
- Anthropic 2025(위 1절): 컴퓨터공학 36.8% 과대 대표, 직접 답 요청 사용에 대한 학업윤리 우려. — [Anthropic](https://www.anthropic.com/news/anthropic-education-report-how-university-students-use-claude)
- Tutor CoPilot은 저소득층 지역 학생을 대상으로 했고, 덜 숙련된 튜터에게 효과가 컸습니다. 이는 형평성에 긍정적인 신호입니다. — [J-PAL](https://www.povertyactionlab.org/evaluation/human-ai-cooperation-improve-tutoring-united-states)

### 추론
Crystal XR의 완화책은 다음과 같습니다.
- (1) 수업 모드에서는 "먼저 예측 → 화면으로 확인 → 설명" 순서로 진행합니다(생성 효과, 메타인지 촉진).
- (2) `다음 질문:` 제안을 "자기 설명형" 질문으로 바꿉니다(예: "왜 (100) 반사가 소멸될까?").
- (3) 학생이 바로 답만 요구하면 힌트 단계를 거치게 합니다(Bastani GPT Tutor 방식).
- (4) 음성 데이터는 STT 후 원본 오디오를 저장하지 않고, 로그(`out/log_*.jsonl`)에는 개인을 식별할 수 없는 세션 id만 남깁니다. 다만 이 부분은 근거 문헌을 수집하지 못했으므로 일반적인 권고입니다.

### 남은 공백
- 학생 음성 데이터 프라이버시를 다룬 실증 연구나 규제 자료(예: FERPA, 한국 개인정보보호법의 음성정보 처리, 미성년자 동의)는 이번 조사에서 수집하지 못했습니다.
- 한국 대학생 대상 LLM 튜터 효과 연구도 확보하지 못했습니다.
- Khanmigo 관련 형평성·효과 데이터도 미확보입니다.
