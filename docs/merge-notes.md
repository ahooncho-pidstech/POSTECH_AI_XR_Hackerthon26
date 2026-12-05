# main 병합 메모: 화면으로 옮겨야 할 기능

`origin/main`(팀원 커밋 baba01d · 89ab85a · fc73307)은 예전 한 파일 화면(`xr/web/index.html`) 위에 기능을 더했다.
이 브랜치는 화면을 `xr/web/js/` 모듈로 새로 짰으므로, 병합에서는 **서버·에이전트 쪽만** 합쳤고 화면은 이 브랜치 것을 그대로 두었다.
> **④에서 모두 이식했다 (웹·VR·휴대폰).** 역격자·비교 = 결정 오른쪽에 나란히(`scene.js` `sideMode`), 오비탈 = 표시 메뉴·도구 막대(`orbitals.js`), 측정 = 아래 판 탭 XRD·TEM 회절·EELS·SEM(`measure.js`, 차트를 누르면 결정에 면·원소 강조, 전자회절은 정대축이 카메라를 향함), 공정 = 구조 대신 애니메이션 + 단계 띠(`process.js`). 아래 목록은 이식 전 기록이다.

아래는 main 화면에만 있고 아직 새 화면에 없는 기능 목록이었다. 줄 번호는 `git show origin/main:xr/web/index.html` 기준 (923줄).

새 화면 원칙(`docs/design.md`): 과학 소프트웨어 문법, 영역마다 할 일 하나(왼쪽 고르기 · 가운데 보기·조작 · 오른쪽 묻기·자세히), UI는 흑백이고 색은 데이터에만, 자주 안 쓰는 보기는 메뉴 안으로.

## 0. 지금 상태 (서버는 됨, 화면은 아직)
| 기능 | 서버 | 새 화면 |
|---|---|---|
| 측정 시뮬레이션 4종 | `simulate_measurement` 도구, `GET /api/measure/{mp_id}` | 없음. `view.measure`를 무시 |
| 역격자 | `set_view(reciprocal)` | 없음. `view.reciprocal` 무시 |
| 분자·오비탈·Hückel MO | `get_molecule`, `GET /api/molecule/{q}`, payload `kind: molecule` | **분자 payload가 오면 그릴 수 없다** (`lattice` 없음). `view.orbitals`/`mo` 무시 |
| 결정 혼성 오비탈 | bulk payload에 `orb` (다이아몬드·흑연·h-BN·방해석·석영·Si) | 없음 |
| 레시피·공정 애니메이션 | `search_recipes`, `show_process` → 응답 `process` | 없음. `process` 무시 (답변 글만 나옴) |
| 두 물질 비교 | `set_view(compare)`, context `compare` | 없음. `view.compare` 무시 |

그래서 AI가 "벤젠 보여줘"에 `get_molecule`을 부르면 지금 새 화면은 분자 payload를 목록("AI가 띄운 구조")에 넣고 전환하려다 그리지 못한다.
화면 이식 전까지는 (a) `scene.js`·`state.js`에서 `kind === 'molecule'`을 걸러 내거나 (b) 시연에서 분자 질문을 피해야 한다.
`make_presets.py`는 같은 이유로 분자 프리셋을 `--with-molecules`일 때만 넣는다.

## 1. 측정 시뮬레이션 4종 (XRD · TEM 회절 · EELS · SEM)
- **사용자가 보는 것**: 보기 메뉴의 "측정 시뮬레이션" 버튼(끄기/XRD/TEM 회절/EELS/SEM 모양). 3D 아래에 차트 카드(`#meascard`, 웹)·결정 아래 기울인 패널(`CP`, VR).
  XRD 피크·회절점·Wulff 면을 누르면 결정에 그 (hkl) 면과 면 위 원자가 빛나고, EELS 흡수단을 누르면 그 원소 원자가 빛난다. TEM은 결정을 정대축 방향으로 돌리고 정대축 버튼 줄([001], [110]…)이 생긴다. SEM은 오른쪽에 Wulff 입자 모양을 따로 띄운다.
- **main 코드**: 상태 `S.meas`, `S.zone`, `S.msel` (98–99), 데이터 `MS`·`MEAS`·`measOn` (260–262), `ensureMeasure` 263, `setMeas` 270, `measSelect`/`measPress` 273–281, 원자 강조 `highlighter` 282–288, TEM 방향 `saedOrient` 247–259, Wulff `buildWulff` 289–299, 차트 `CP`·`drawChart`·`finishChart` 300–312, `chartXRD` 314, `chartSAED` 324, `chartEELS` 336, `chartSEM` 353, 캔버스 클릭 360–361, 메뉴 `MODEL` 653–656, `applyView`의 `v.measure` 757–760, CSS `#meascard` 52–55 · HTML 79.
- **API·payload**: `view.measure = {kind, zone, select:{hkl}|{el}}` → 화면이 `GET /api/measure/{mp}?kind=&zone=u,v,w`를 직접 부른다. 응답 형식은 `docs/api.md` §1.
- **VR vs 웹**: 한 캔버스를 웹 카드와 VR 패널 텍스처로 같이 씀. VR에서는 패널 광선 클릭(`CP.hits`), 웹은 캔버스 클릭.
- **새 화면 제안**: 이미 3D 아래에 XRD 판(SVG, 피크 클릭 → 면)이 있으니 **그 판을 "측정" 판으로 넓혀 XRD / TEM / EELS / SEM 탭**을 둔다 (영역 하나 = 측정 결과 하나). XRD는 이미 `extra.xrd`로 되므로 TEM·EELS·SEM만 `/api/measure`에서 받는다. 차트는 SVG로 그려 기존 XRD 판과 글꼴·색(마젠타 = 선택)을 맞춘다. TEM 정대축 고르기는 판 머리의 작은 분절 버튼. SEM Wulff 모양은 3D를 가리지 않게 판 안의 작은 그림으로. VR은 아래 패널(지금 XRD 막대그래프)에 같은 탭. 원자 강조는 기존 `highlight` 후광 방식을 재사용.

## 2. 역격자 (k 공간)
- **보는 것**: 결정 오른쪽에 같은 방향으로 역격자 점들(크기 = |F|, 소멸 점 회색), a*·b*·c* 화살표, 선택한 (hkl)의 G 벡터(분홍), SAED와 함께면 0차 라우에 영역(노랑). 정보 표에 a*, b*, c*, 각.
- **main 코드**: `S.recip`, `recOn`·`setRecip` 365–366, `buildRecip` 368–402, `recipInfo` 403–408, 역격자 계산 `recip` 131, 구조인자 `sfactor` 133, `build()`의 좌우 배치 149–166, 보기 메뉴 642–643, `applyView` 754.
- **API**: `view.reciprocal` (bool). 계산은 전부 화면에서 (payload `lattice`·`frac`·`Z`).
- **VR vs 웹**: 같은 3D 장면 (왼쪽 `mA` 결정, 오른쪽 `mB` 역격자). 비교·SEM과 동시에 못 켬.
- **새 화면 제안**: `science.js`에 이미 d 간격·구조인자가 있으니 역격자 점 계산을 거기 둔다. 3D 도구줄의 "표시" 메뉴에 "역격자" 토글 하나. 켜면 가운데 3D를 좌우로 나눠 왼쪽 결정·오른쪽 역격자 (라벨 "실공간"/"k 공간"만, 굵은 테두리 없이). 선택한 Miller 면 색(마젠타)과 G 벡터 색을 같게 해 "면 ↔ 점" 대응을 색 하나로 보여 준다. VR은 결정 옆에 같은 배치.

## 3. 분자 · 오비탈 · Hückel MO
- **보는 것**: 분자 공-막대 모형(이중·삼중 결합 선 여러 줄), 오비탈 보기 끄기/혼성(σ)/π(p)/π MO. 혼성은 sp³ 초록·sp² 노랑·sp 하늘·비공유쌍 보라 물방울 로브, p는 파랑/빨강 위상. MO는 ◀ψ ψ▶ HOMO LUMO 버튼과 에너지 라벨. 정보 표에 분자량·혼성 요약.
- **main 코드**: `isMol` 139, `spanOf`·`buildOne`의 분자 분기 167–246, 결합 차수 `molBonds` 409–424, 색 `ORBC` 425, 로브 `lobeGeometry` 426, `drawOrbitals` 429–453, `moLabel`·`orbLegend`·`setOrb` 454–459, `select`의 MO 초기화 625–626, 메뉴 `MODEL` 628, 642, 645–651, 정보 `infoLines0` 분자 분기 662–670, `applyView` 753, 763–764.
- **API·payload**: 분자 payload (`docs/api.md` "분자 payload"): `xyz`, `bonds [[i,j,차수]]`, `orb`, `huckel`, `hyb_text`, `props`. `view.orbitals`, `view.mo` (1부터; main 화면은 `mo-1`로 0부터 씀).
- **VR vs 웹**: 메뉴·장면 같음. VR은 버튼 격자.
- **새 화면 제안**: 왼쪽 목록에 "분자" 묶음(결정 아래). `scene.js`에 `kind === 'molecule'` 분기(셀·축·면·XRD·다면체 숨김). 오비탈은 3D 도구줄 "표시" 메뉴 안의 한 줄(끄기/혼성/π/MO 분절 버튼). MO 고르기는 가운데 아래 판에 "Hückel 에너지 준위도"(α+xβ 가로선, HOMO/LUMO 표시, 누르면 그 ψ) — 버튼 대신 데이터 그림을 눌러 고르는 방식이 XRD 판과 같은 문법. 로브 색은 "데이터 색"이므로 허용, 범례는 상태줄 한 줄. 정보 탭(속성)에 분자량·점군·혼성 요약.

## 4. 결정 혼성 오비탈
- **보는 것**: 다이아몬드(sp³)·흑연/h-BN(sp²)·방해석 CO₃(sp²)·석영 등에서 분자와 같은 로브.
- **main 코드**: 3의 `drawOrbitals`를 결정에도 씀 (`d.orb`가 있을 때 메뉴 647).
- **payload**: bulk에 `orb` (이 병합에서 `standardize=True` 구조에만 넣음 — 결함·슬랩·업로드는 결합이 끊겨 혼성이 오해를 줄 수 있어서 뺐다). 프리셋 중 Si·다이아몬드·흑연·h-BN·CaCO₃·SiO₂에 있다.
- **새 화면 제안**: 분자와 같은 "표시 → 오비탈" 줄을 `orb`가 있을 때만 보이게. MO는 결정에 없음.

## 5. 합성 레시피 · 공정 애니메이션 (ALD · 스퍼터링)
- **보는 것**: AI가 `show_process`를 부르면 결정 대신 기판 위 ALD 사이클(전구체 펄스 → 퍼지 → 반응물 → 퍼지, 리간드·부산물 날아감, 막이 한 층씩) 또는 스퍼터링 원리(Ar⁺가 타깃을 때려 원자가 기판에 쌓임) 애니메이션. 재생/멈춤/처음부터/구조 보기 버튼, 단계 설명 글, 출처(Atomic Limits DOI).
- **main 코드**: `S.proc`, `PR` 462, `startProcess`/`stopProcess` 470–471, ALD 상수·리간드 배치 473–480, `buildProcess` 481, `aldPhases` 493, `buildALD`/`updateALD` 497–554, `buildSputter`/`updateSputter` 555–590, `updateProc`·`procKey`·`procShort`·`procText`·`procInfo` 591–618, 메뉴 638–640, 정보 661, 출처 문구 renderHTML 안(약 701), `ask`의 `r.process` 처리 744 · 공정 중 context 734–735.
- **API**: 응답 `process` (`docs/api.md` §2). 레시피 검색 결과는 AI 답변 글로만 나온다 (화면 데이터 없음).
- **VR vs 웹**: 같은 3D. 공정 중엔 비교·측정·역격자 끔.
- **새 화면 제안**: 공정은 "구조"가 아니므로 목록에 넣지 않고 가운데 3D를 잠시 공정 보기로 바꾼다. 3D 위 제목줄에 "HfO₂ ALD · HfCl₄ / H₂O" + 닫기, 3D 아래 판(XRD 자리)에 타임라인(사이클·단계 막대, 재생/멈춤)과 단계 설명 한 줄, 출처는 속성 탭. 색은 원소(Jmol 색 — `process.colors`)에만. "개념도이며 시간·크기는 실제 비율이 아님" 문구를 판 아래에 고정.

## 6. 두 물질 비교
- **보는 것**: 왼쪽 ①·오른쪽 ②에 같은 Å 축척으로 두 구조. "비교 켜기/끄기", "① 왼쪽 고르기 / ② 오른쪽 고르기", "⇄ 바꾸기". 정보 패널은 고른 쪽(`S.side`)을 보여 줌. 표시 옵션은 둘에 같이 적용.
- **main 코드**: `S.j`, `S.side` 98–99, `two`·`cur` 140–141, 좌우 피벗 `pivA/pivB`·`mA/mB` 122–123, `build` 149–166, `select` 625, 메뉴 633–636, `infoLines` 659, `ask` context `compare` 736, `applyView` 755.
- **API**: `view.compare` (id 또는 `""`), 요청 `context.compare = {name, mp}` (서버는 `[화면: … , 오른쪽 비교: …]`로 AI에 전달 — 새 화면 `agent.js`는 아직 보내지 않음).
- **새 화면 제안**: 왼쪽 목록 항목에 "비교에 추가"(오른쪽 클릭·길게 누르기 또는 작은 아이콘) → 가운데 3D를 좌우로 나눔. 오른쪽 속성 탭은 두 열 표(①·②)로 — 같은 행끼리 바로 비교되는 과학 소프트웨어식 표. 측정·역격자와는 배타.

## 7. 그 밖의 main 화면 변경
- `sw.js` CACHE 이름: 새 화면 것 유지 (병합에서 이 브랜치 것을 씀).
- main 화면의 "AI 조교" 문구 → 이 브랜치는 "AI". 서버 프롬프트도 "AI 에이전트"로 맞췄다.

## 8. payload·형식 충돌 (병합에서 정한 것)
1. **`kind`**: main은 MP 결정을 `kind: "crystal"`, 이 브랜치는 `bulk`/`upload`/`supercell`/`defect`/`slab`/`moire`. → 이 브랜치 값 유지, `crystal.payload(kind="bulk")` 기본. 분자만 `molecule` 추가. main 화면 코드(`d.kind||'crystal'`, 736)를 옮길 때 `crystal` → `kindOf(d) !== 'molecule'`로 바꿀 것.
2. **`bonds` 타입**: 결정은 `{"A-B": 차단거리}`, 분자는 `[[i,j,차수]]` 목록. 같은 키에 다른 타입이라 화면은 `kind`로 갈라 읽어야 한다.
3. **분자 payload에 셀이 없음**: `lattice`·`frac`·`abc`·`angles`·`cell_kind`·`spacegroup`·`extra.xrd` 없음 → `state.js`의 `facts()`·`planeView()`, `scene.js` 셀·면·XRD, `science.js`가 분자에서 죽지 않게 막아야 한다. 병합에서 분자 payload에 `id`·`highlight: []`·`extra: {}`만 더해 공통 필드는 맞췄다.
4. **XRD 두 가지**: payload `extra.xrd` (builder, `CuKa`, 필드 `two_theta`/`intensity`/`multiplicity`, 상위 12개) vs `/api/measure?kind=xrd` (`CuKa1`, `tt`/`I`/`mult`/`fam`, 전체). 프롬프트는 분말 XRD에 `xrd_pattern`(→ `extra.xrd`)을 쓰라고 정했다. 측정 판을 만들 때 하나로 합칠지 정해야 한다 (권장: XRD는 `extra.xrd` 그대로, `/api/measure`는 TEM·EELS·SEM).
5. **`mo` 번호**: `view.mo`는 1부터, main 화면 `S.mo`는 0부터.
6. **context**: 새 화면은 `{id, mp, formula, name, mode}`, main은 `{formula, name, mp, kind, compare}`. 서버는 둘 다 받는다 (`id` 우선, `compare` 선택).
7. **측정 대상**: `simulate_measurement`는 `mp-숫자` id만 받는다 (생성 구조 `mp-149/defect1`·업로드·분자는 오류 메시지). 화면 id(`self.current`)를 기본값으로 쓴다.
8. **색**: 결정은 VESTA, 분자·공정은 Jmol 색 (`crystal.color_hex(e, "Jmol")`). 같은 원소가 결정/분자에서 다른 색으로 보일 수 있다.
9. **혼성 오비탈 `orb`**: 이 병합에서 bulk(표준화 셀)에만 넣는다. 그래서 프리셋 Si에 `orb`가 새로 생겼다 (다른 필드는 그대로).
