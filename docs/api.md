# Crystal XR API 명세 (화면 ↔ 서버)

화면(`xr/web/`, 코드는 `xr/web/js/`)과 서버가 주고받는 형식. 이 문서만 보고 양쪽을 맞출 수 있게 정리했다.
서버 쪽 코드: `xr/server.py` (에이전트·엔드포인트), `xr/builder.py` (구조 생성·분석), `xr/crystal.py` (payload),
`xr/measure.py` (측정 시뮬레이션), `molecule.py` (PubChem 분자), `recipes.py` (합성·증착 레시피, 공정 애니메이션).

> 화면(`xr/web/js/`)이 아직 직접 부르지 않는 것은 ⏳로 표시했다 (분자는 AI 답변·파일 올리기로 들어온다). main에서 이식한 기능의 화면 쪽 설명은 `docs/merge-notes.md`.

`APP_TOKEN`이 설정돼 있으면 모든 `/api/*` 요청(health 제외)에 `X-App-Token` 헤더나 `?token=`이 필요하다.

## 1. 엔드포인트

### `POST /api/ask` — 질문 (텍스트)
요청 JSON
```json
{"text": "Si에 P 도핑해서 보여줘", "session": "이전 응답의 session (처음엔 생략)",
 "context": {"id": "mp-149", "formula": "Si", "name": "Si", "mode": "research"}}
```
- `context`는 지금 화면에 떠 있는 구조. `id`는 payload의 `mp` 값을 그대로 넣는다 (예전 필드명 `mp`도 받는다).
- 답 수준 구분(예전 `context.level`/`context.mode`)은 없앴다. 보내도 무시한다.
- `context.device`: 헤드셋 안(XR 세션)에서 물으면 `"xr"`. 서버가 `[기기: 헤드셋]`을 붙이고 AI는 2~3문장, 150자 안팎으로 줄여 답한다 (패널 글은 읽기 힘들고 귀로 듣기 때문).

응답 JSON (아래 "공통 응답")

### `POST /api/upload` — 구조 파일 올리기 (multipart/form-data)
| 필드 | 값 |
|---|---|
| `file` | CIF(.cif), POSCAR/CONTCAR(.vasp 또는 파일명 POSCAR*/CONTCAR*), XYZ(.xyz) — 최대 2MB, 원자 400개 |
| `session` | 세션 id (선택) |
| `explain` | `true`(기본)면 AI 해석까지 한 번에. `false`면 구조만 바로 돌려줌 (빠름) |

응답: 공통 응답 + `analysis` (계산값: 공간군, 격자, 밀도, 배위수, 최단거리, 너무 가까운 원자쌍).
- CIF·POSCAR → `kind: "upload"`. 셀은 파일 그대로(`as_is`) 그리되, **그 셀로 판정한 점군 대칭요소**(`axes`, `mirrors`, `inversion`, `pointgroup`)를 넣는다 (방향만 의미 있음, 화면은 셀 가운데를 지나게 그림).
- XYZ → **분자** (`kind: "molecule"`, PubChem 분자와 같은 payload: `xyz`(Å, 질량중심 원점·주축 정렬), `bonds` = `[[i, j, 결합차수], ...]`, `pointgroup`(쇤플리스, `D*h` = D∞h), 점군 대칭요소, `orb`, `huckel`, `hyb_text`). 셀·공간군·XRD 없음. XYZ에는 결합 정보가 없어 공유반지름으로 결합을, 결합 길이로 결합차수를 추정하고 2주기 원소·H·할로젠은 원자가를 넘지 않게 낮춘다(CO₂ O=C=O, 벤젠 케쿨레). `analysis` = `formula, nsites, molecular_weight, pointgroup, bonds({"C=O": 2}), nbonds, size, shortest_distance, too_close_pairs, fragments, bonds_guessed`.
- 오류 문구는 형식별로 "무엇을 확인할지"를 적는다 (파이썬 예외 이름은 서버 로그에만).
AI 해석이 실패해도(키 오류 등) 구조와 `analysis`는 200으로 돌려주고, `answer`에 실패 사실을 적는다.
잘못된 파일이면 `400` + `{"detail": "한국어 오류 메시지"}` → 그대로 화면에 보여주면 된다.

### `POST /api/edit` — 원자 직접 편집 (AI 없이, JSON)
화면에 떠 있는 구조를 사람이 직접 고칠 때 쓴다. 서버는 상태를 갖지 않는다: **뿌리 구조 + 편집 목록 전체**를 받아 매번 처음부터 다시 적용한다. 그래서 같은 요청이면 언제나 같은 구조가 나오고(재현), 되돌리기는 마지막 op를 뺀 목록을 다시 보내면 된다.

| 필드 | 값 |
|---|---|
| `base` | 뿌리 구조 payload에서 `lattice`, `species`, `frac`, `bonds`, `highlight`, `formula`, `mp`, `source` (그대로 보내도 됨) |
| `ops` | 편집 목록 (최대 64개, 순서대로 적용) |
| `id` | 이미 만든 편집 모델을 고쳐 다시 만들 때 그 id. 비우면 `<뿌리>/edit1`처럼 새로 만듦 |
| `session` | 세션 id (선택. 새 구조가 그 세션 AI의 맥락에도 들어감) |

ops:
- `{"op":"supercell","scale":[2,2,2]}` — 맨 앞에만. 이후 `site` 번호는 초격자 기준
- `{"op":"sub","site":i,"to":"P"}` — i번 원자를 P로 (치환)
- `{"op":"vac","site":i}` — i번 원자를 지움 (공공)
- `"root": true`를 붙이면 `site`는 뿌리 구조 번호이고, 초격자 안의 같은 자리(평행이동 0) 원자로 바뀐다. 단위격자에서 누른 원자를 첫 편집에 그대로 쓰려고 있다

응답: `{"structure": payload, "session": "..."}`. payload의 `kind`는 `defect`(치환·공공 있음) 또는 `supercell`, `extra.edit = {"root": "mp-149", "ops": [...], "scale": [2,2,2]}`가 붙는다 (내보내기·되돌리기·새로고침 뒤 복원에 씀). 잘못된 원소·번호, 원자 400개 초과는 `400` + 한국어 `detail`.

### `POST /api/analyze` — 셀 분석 (AI 없이, JSON)
요청 `{base: 구조 payload (lattice, species, frac)}` → `{symmetry: {scan: [{symprec, symbol, number}], nsites, primitive_nsites}, sites: [{el, wyckoff, n, i, sites, cn, cn_range, shape, dev(°), nbrs: {원소: 개수}, bond, baur, ox}], per_site: {cn, baur, ox, shape, wyckoff, orbit}, bonds: [{pair, n, min, mean, max, homo}], units: {dim, label, layers?: {axis, gap, layers}, clusters?}, rdf: {r, g, partial: {"A-B": [...]}}}`. 초격자나 원시 셀에서도 `wyckoff`는 표준 격자 다중도 기준(`8a`, `4f`, `16d`)을 반환한다. 부분 점유 구조는 `400`.

### `POST /api/select` — 원자 고르기 미리보기 (AI 없이, JSON)
요청 `{base, sel (아래 고르기 형식), frac?, count?, mode?, seed?}` → `{total, matched, count, sites: [idx, ...], by_el, by_wyckoff}`. 3D 화면에서 편집 전 선택 원자를 미리 강조할 때 쓴다.

### `POST /api/configs` — 대칭으로 다른 치환/공공 배치 (AI 없이, JSON)
요청 `{base, sel (아래 고르기 형식), op: "sub"|"vac", to?, n (1–4), rank (MLIP 순위, 배치 20개 이하), temp_k (기본 300)}` → `{total, distinct, ops, op, to, n, configs: [{sites, count, distances, wyckoffs, e_meV_atom?, e_meV_cell?, boltzmann?}], truncated, rank?}`. 배치를 열 때는 `/api/edit`에 `{op: "sub"|"vac", sel: {idx: sites}, to?}`. 화면(계산 탭)은 `sel`을 늘 `{idx}`로 보낸다: payload `sites[].idx`를 초격자 번호로 펼친 값 (pymatgen 초격자는 원래 원자 i를 `i*m … i*m+m-1`에 둔다, m = 배수³). `tests/xr/calc_check.js`가 서버가 고른 원자의 원소로 이 규칙을 확인한다.

### 편집 op (v2, `/api/edit`)
`supercell` (`scale` 또는 정수 3×3 `matrix`, 맨 앞만), `sub`/`vac`/`move`(`by` Å) — `site` 하나 또는 `sel` 규칙 (+ `frac`|`count`, `mode`: `spread`|`random`, `seed`), `strain` (`e: [ea, eb, ec]`, ±30%), `insert` (`el`, `frac`). 고르기 `sel`: `{idx}`, `{el}`, `{orbit: i}`, `{wyckoff: "8a" | ["8a","16d"]}`, `{sphere: {at: i|frac, r}}`, `{slab: {axis, from, to}}`, `{plane: {hkl, k, tol}}`, `{cn: {el?, lt|le|eq|ge|gt}}`, `{all|any: [...]}`, `{not: ...}`.

부분 점유(무질서) CIF를 올리면 질서 배치 후보를 만들어 머신러닝 퍼텐셜(없으면 Ewald) 에너지가 가장 낮은 것을 띄운다: `extra.order = {supercell, method, candidates: [{i, ewald, e_meV_atom?}]}`.

### `POST /api/relax` — 원자 위치 풀기 (머신러닝 퍼텐셜 `RELAX_MODEL`, 기본 SevenNet-MF-ompa, 셀 고정 또는 셀도 함께, JSON)
요청 `{base: 구조 payload (lattice, species, frac, bonds, highlight, kind, name, mp, extra.vacancies/changes/delta), relax_cell (기본 false), session}` → `{structure, session}`. 새 구조 id는 `<원본 id>/relaxN`, `extra.relax = {model, fixed_cell, steps, fmax, energy: [처음, 끝], de, max_disp, max_site, max_el, disp: [[dx, dy, dz] Å, ...], pairs: [{label, n, before, after}], cell?: {abc_before, abc_after, angles_before, angles_after, vol_before, vol_after, dvol_pct}, seconds}`, `extra.before` = 완화 전 분수좌표. MLIP가 없으면 `503` (`/api/health`의 `relax`, `mlip` 확인). AI 도구 `relax_structure`도 같은 계산.

### `POST /api/phonon` — 포논 진동 계산 (AI 없이, phonopy + MLIP, JSON)
요청 `{base: 구조 payload, supercell?: [sx, sy, sz], distance?: 0.03}` → `{model, supercell, ndisp, distance, stable, imaginary_count, modes: [{i, freq_thz, freq_cm1, acoustic, imaginary, vecs: [[dx,dy,dz], ...]}], dos?: {freq, val}, thermal?: {temp_k, free_energy_kj_mol, entropy_j_k_mol, cv_j_k_mol, mesh, mesh_imag_points}, seconds}`. `vecs`는 화면 표시 셀 원자 인덱스와 1:1로 맞아 3D 진동 애니메이션에 바로 쓴다.

결함 payload(`make_defect`, `/api/edit`)의 `extra.delta = {electrons, type: 'n' | 'p' | null, carriers (cm⁻³, 모두 이온화될 때), density: [전, 후], items}` = 속성 탭 '바뀐 점'.

### `POST /api/carriers` — 캐리어 농도 (AI 없이, JSON)
요청 `{host (Si, Ge, GaAs, InP, GaP, GaN, AlN, ZnO, ZnSe, CdTe), dopants: [{el, z (+1 도너 / −1 억셉터), conc (cm⁻³), Ei? (eV)}] (최대 16), T (1–2000 K, 기본 300)}` → `{EF, Eg, n, p, ni, Nc, Nv, type, degenerate, dopants: [{el, Ei, Ei0, src, mott, metallic, ionized}], src}`. 전하 중성식을 페르미-디랙(F½)으로 풀고, 이온화 에너지는 출처가 확인된 표(없으면 수소 모형), 농도가 높으면 차폐로 낮추고 Mott 농도를 넘으면 금속적(완전 이온화)으로 본다. 표에 없는 모체는 `400`. 결함 모델의 `extra.delta.estimate`도 같은 계산 (공공은 깊은 준위라 생략).

### `POST /api/ask/stream` — `/api/ask`와 같은 요청, 답을 흘려 보냄 (NDJSON)
한 줄에 JSON 하나: `{"t":"text","s":단계,"d":"조각"}` (단계가 바뀌면 앞 글은 버림), `{"t":"tool","s":단계,"name":"get_material"}`, `{"t":"structs","structures":[...]}` (도구가 만든 구조, 답보다 먼저 3D에), 마지막 `{"t":"done", ...ask 결과}` 또는 `{"t":"error","status":502,"detail":"..."}`. 화면(`agent.js` `ask`)은 이것을 먼저 쓰고, 404면 `/api/ask`로.

### `POST /api/stt` — 음성 → 텍스트
multipart `audio` (webm/mp4) → `{"text": "..."}`. 받은 텍스트로 `/api/ask`를 다시 부른다.

### `GET /api/search?q=` — 물질 찾기 (AI 없이, Materials Project)
`q`: 화학식(`GaN`, 소문자 `gan`·`tio2`, 아래첨자 `SiO₂`도 됨), 원소계(`Ga-N`), mp-id(`mp-804`), 자주 쓰는 한국어 이름(`질화갈륨`, `루타일` — 서버 `KO_NAMES`, 다형체 이름은 그 상을 맨 위로 `KO_PIN`).
응답 `{"query": {"kind": "formula|chemsys|mp", "value": "GaN", "via": "질화갈륨"?}, "total": 44, "candidates": [{"mp_id", "formula", "spacegroup", "sg_number", "system", "e_hull"(eV/atom), "stable", "theoretical", "nsites", "band_gap", "named"}]}` — E_hull 순 최대 12개, 서버 메모리에 캐시. 해석할 수 없는 검색어는 `400`(예시를 담은 한국어 안내), MP 연결 실패는 `502`.

### `GET /api/structure/{mp_id}` — MP 구조 하나 (payload, `extra.xrd` 포함)
### `GET /api/measure/{mp_id}?kind=xrd|saed|eels|sem&zone=u,v,w` — 측정 시뮬레이션 (MP 결정만)
- `xrd`: `{kind, wavelength:1.5406, range:[10,90], peaks:[{tt, I, d, hkl, fam, mult}], note}` (Cu Kα1. payload `extra.xrd`와 필드 이름이 다르다: `tt`/`I`/`mult` ↔ `two_theta`/`intensity`/`multiplicity`)
- `saed`: `{kind, zone, zone_cart, zones:[[u,v,w],...], voltage_kV, gmax, spots:[{hkl, g:[x,y] Å⁻¹, I, d}], note}`
- `eels`: `{kind, plasmon, edges:[{el, edge, onset_eV, x, y}], missing, note}`
- `sem`: `{kind, wulff:{tri, facets} | null, note}` (MP 표면에너지가 없으면 `wulff` 없음)
- hkl은 모두 뷰어 셀(`crystal.viewer_cell`) 기준이라 화면의 Miller 면과 맞는다.
### ⏳ `GET /api/molecule/{query}` — 분자 payload (`cid-241` / `241` / 영어 이름). PubChem 접속 실패면 `502`
### `GET /api/health` — `{"ok": true, "model": "...", "token_required": false, "relax": true, "mlip": "SevenNet-MF-ompa", "phonon": true}`

## 2. 공통 응답 (`/api/ask`, `/api/upload`)
```json
{
  "answer": "한국어 답변 (마지막 줄 '다음 질문: a | b | c' 포함, 화면에선 그 줄을 빼고 표시)",
  "followups": ["후속 질문 1", "후속 질문 2", "후속 질문 3"],
  "structures": [payload, ...],   // 이번 턴에 새로 만들었거나 다시 띄운 구조들
  "show": "mp-149/defect1",       // 화면에 띄울 구조 id (payload.mp). null이면 그대로
  "view": {"plane": [1,1,1], "xrd": true, "bonds": true, ...},  // 바뀐 표시 옵션만
  "process": null,                // 공정 애니메이션 (show_process). 아래 참고
  "session": "세션 id"
}
```
- 클라이언트는 `structures`를 목록에 추가하고(같은 `mp`면 덮어쓰기), `show`로 전환한 뒤 `view`를 적용한다.

### `view` 키
| 키 | 타입 | 의미 |
|---|---|---|
| `cell` | bool | 단위격자 테두리 |
| `bonds` | bool | 결합 막대 |
| `supercell` | bool | 2×2×2 반복 표시 (화면용. 실제 초격자 구조는 `kind: supercell`) |
| `axes` / `mirrors` | bool | 점군 회전축 / 거울면 (`kind: bulk`만 데이터 있음) |
| `polyhedra` | bool | 배위 다면체 (중심 원자 둘레 반대 이온 4~8개를 꼭짓점으로 한 다면체, 셀 안에 드는 것만. 켜면 양이온–음이온 결합은 숨김). 음이온(O·F·Cl·S 등)이 있는 구조만 |
| `plane` | [h,k,l] | Miller 면 표시. `[0,0,0]`이면 숨김 |
| `spin` | bool | 자동 회전 |
| `xrd` | bool | **새로 추가.** XRD 패턴 패널 열기 (데이터는 payload `extra.xrd`) |
| `twist` | number | **새로 추가.** 모아레 꼬임각(도) |
| `orbitals` | `off`·`hybrid`·`pi`·`mo` | 오비탈 보기 (payload `orb`, 분자는 `huckel`도) |
| `mo` | int | `orbitals: mo`일 때 ψ 번호 (1부터) |
| `compare` | id 또는 `""` | 오른쪽에 나란히 띄울 두 번째 구조 (`""`면 끄기) |
| `reciprocal` | bool | 결정 옆에 역격자(k 공간) |
| `measure` | `{kind, zone, select: {hkl:[h,k,l]} \| {el:"Ti"} \| null}` | 측정 차트 열기. 데이터는 화면이 `/api/measure`로 받는다 |

### `process` (공정 애니메이션)
- ALD: `{method:"ald", material, process_id, steps:[{kind:"metal"|"co"|..., name, center, ligands, lig_el, byproducts, plasma...}], film, metal, refs, source, colors}`
- 스퍼터링: `{method:"sputter", material, target, gases, reactive, film, colors}` (조건 수치 없음, 원리 그림)

## 3. 구조 payload
기존 필드는 그대로이고, **굵은 필드가 새로 추가**됐다.

| 필드 | 예 | 설명 |
|---|---|---|
| `mp` | `"mp-149"`, `"upload1"`, `"mp-149/defect1"`, `"mp-149/edit1"` | 구조 id (목록·전환·context 키). MP가 아닌 구조도 이 필드를 id로 쓴다 |
| **`id`** | 위와 같음 | `mp`와 같은 값 (새 화면에서는 이걸 써도 됨) |
| **`kind`** | `bulk` · `upload` · `supercell` · `defect` · `slab` · `moire` · `molecule` | 구조 종류. 화면 구성·아이콘·설명에 사용 |
| `name`, `formula`, `source` | | 이름·화학식·출처 (`"업로드: x.cif"` 등) |
| `cell_kind` | `conventional` · `primitive` · `as_is` | `as_is`면 받은 셀을 그대로 그림 (결함·슬랩·업로드) |
| `lattice`, `abc`, `angles`, `species`, `Z`, `frac` | | 셀과 원자 (분수좌표) |
| `bonds` | `{"Si-Si": 2.54}` | 원소쌍별 결합 차단 거리(Å) |
| `colors`, `radii` | | VESTA 색, 화면용 반지름 |
| `axes`, `rotoinv`, `mirrors`, `inversion`, `pointgroup` | | 점군 대칭요소. `as_is` 구조는 빈 값 |
| `sites` | | 와이코프 자리 `[{el, w: "8a", n, i, idx}]` (`i` = 대표 원자 번호, `idx` = 그 자리의 원자 번호 전부). 표준화 셀이나 `symmetry=True`일 때만. 속성 탭 '원자 자리', 계산 탭 배치 나열의 자리 선택지 |
| `spacegroup`, `sg_number`, `system` | | 공간군·결정계 |
| `props` | `{"band_gap": 0.6, ...}` | MP 물성 (MP 구조만) |
| **`highlight`** | `[22]` | 강조할 원자 인덱스 (`species`/`frac` 기준): 치환 도펀트, 흡착 분자 |
| **`extra.xrd`** | `{"wavelength":"CuKa1","peaks":[{"two_theta":28.37,"intensity":100,"d":3.1356,"hkl":[1,1,1],"multiplicity":8}, ...]}` | bulk·upload 구조의 분말 XRD 상위 12개 피크 (2θ 10–90°, 2θ 순, conventional 셀). 편집·완화·결함·초격자 구조(`/api/edit`, `/api/relax`, `make_defect`, `make_supercell`)는 화면 셀 그대로 계산한 상위 15개 (세기 0.5 미만 제외, 초격자 지수라 (110)이 (220)) |
| **`extra.vacancies`** | `[{"element":"Si","frac":[0.375,0.375,0.375]}]` | 공공 자리 (원자는 없고 위치만) |
| **`extra.changes`** | `[{"kind":"치환","element":"Si","new":"P"}, {"kind":"공공","element":"Si"}]` | 결함 목록 |
| **`extra.edit`** | `{"root":"mp-149","ops":[{"op":"supercell","scale":[2,2,2]},{"op":"sub","site":3,"to":"P","root":true}],"scale":[2,2,2]}` | 직접 편집으로 만든 구조: 뿌리 구조 id와 편집 목록 (`/api/edit`) |
| **`extra.slab`** | `{"miller":[1,1,1],"layers":4,"vacuum":12,"adsorbate":"CO","site":"hollow","polar":false}` | 슬랩 정보 |

| `orb` | `[{h:"sp3", s:[[x,y,z],...], l:[...], p:[...]} \| null, ...]` | 원자별 혼성 오비탈 방향 (σ·비공유쌍·p). C·Si·B·N·Ge 공유결합 골격이 있는 `bulk`에만 (없으면 필드 없음) |
| **`extra.moire`** | `{"material":"graphene","a":2.46,"interlayer":3.35,"basis":[["C",0,0,0],["C",0.333,0.333,0]],"angle":5,"period":28.2,"radius":60,"magic_angle":1.08}` | 모아레: 화면이 직접 원판 두 장을 그리고 위층만 돌린다. `basis`는 (원소, f1, f2, z Å), 육방 격자 a1=(a,0), a2=(a/2, a√3/2). 주기 L = a/(2 sin(θ/2)) |

### 분자 payload (`kind: molecule`, `crystal.molecule_payload`)
결정과 달리 `lattice`·`frac`·`abc`·`angles`·`cell_kind`·`spacegroup`이 없다. `xyz`(Å, 질량중심 원점·주축 정렬), `bonds`가 **`[[i, j, 차수], ...]` 목록**(결정의 `{"A-B": 거리}`와 타입이 다름),
`orb`(원자별), `huckel: {atoms, x, C, ne, homo} | null`, `hyb_text`, `props: {mw, iupac, smiles, charge}`, `pointgroup`·`axes`·`mirrors`(분자 점군), Jmol 색, 반지름 0.8배. `mp`/`id`는 `cid-241` 꼴.

### 화면이 이 필드를 쓰는 방법 (`xr/web/js/`)
- `highlight` 원자: 노란 후광(깜빡임, 다른 원자에 가려도 보임)
- `extra.vacancies`: 빨간 와이어프레임 구
- `kind: slab`: 진공을 빼고 원자 범위로 크기·중심을 맞추고, 표면 법선(a×b)이 위를 향하게 세운다. 단위격자 테두리는 그리지 않는다
- 그 밖의 구조는 c축이 위를 향하게 그린다 (VESTA 기본 보기와 같음)
- `kind: moire`: 원판 두 장(아래 파랑, 위 주황)을 그리고 위층만 돌린다. 웹은 슬라이더, Quest는 아래 패널 슬라이더나 오른쪽 스틱 좌우
- `extra.xrd`: 웹은 3D 아래 XRD 판(SVG), VR은 아래 패널 막대그래프. 피크를 누르면 `plane = peak.hkl`, 같은 d 간격의 피크가 강조된다. Miller 면·XRD는 `bulk`·`upload`·`supercell`·`defect`에서 보인다 (슬랩·모아레·분자는 없음). 편집·완화한 구조는 바로 앞 구조(`extra.relaxed_from`, `extra.edit.root`)의 피크를 흐린 막대로 겹쳐 그린다 (`state.js` `xrdBefore`). TEM·EELS·SEM은 MP 원본 결정에서만 된다
- 정보 탭(웹)·왼쪽 패널(VR)은 `kind`에 따라 결함 목록, 슬랩 정보, 모아레 주기, 업로드 `analysis`를 보여 준다
- 프리셋(`presets.json`)에는 기본 결정 17개(XRD 포함), 모아레(그래핀 5°), 연구 예시 3개(`demo/...`: Si:P 도핑, TiO₂ 산소 공공, Cu(111)+CO)가 들어 있어 AI·네트워크 없이 시연된다

## 4. 시연용 질문 예시 (AI가 쓰는 도구)
| 말하면 | AI가 부르는 도구 | 화면 |
|---|---|---|
| "실리콘 XRD 보여줘" | get_material → xrd_pattern → set_view(plane) | Si 구조 + XRD 패널, 주 피크 면 |
| "220 피크는 어느 면이야?" | set_view(plane=[2,2,0]) | (220)면 |
| "Si에 P 하나 도핑해줘" | make_defect | 2×2×2 초격자, P 강조 |
| "산소 공공 만들어줘" (TiO2 등) | make_defect(vacancies) | 빈 자리 표시 |
| "Pt(111) 표면에 CO 올려줘" | get_material(Pt) → make_slab | 슬랩 + CO 강조 |
| 파일 올리기 | analyze_structure | 업로드 구조 + 해석 |
| "꼬인 이중층 그래핀 보여줘" / "매직각으로 돌려줘" | make_moire / set_view(twist=1.08) | 모아레 원판 |
| "벤젠 π 오비탈 보여줘" | get_molecule → set_view(orbitals=pi) | 분자 + p 오비탈 |
| "다이아몬드 [110] 전자회절" / "TiO2 EELS" | get_material → simulate_measurement | 측정 차트 |
| "HfO2 ALD 과정 보여줘" | search_recipes → show_process | ALD 애니메이션 |
| "루타일이랑 아나타제 같이" | get_material ×2 → set_view(compare) | 나란히 |
| "역격자 보여줘" | set_view(reciprocal=true) | 결정 옆 역격자 |

생성 구조는 구조 완화(DFT)를 하지 않은 기하학적 모델이다. AI는 답변에서 이 점을 한 번 밝힌다.
