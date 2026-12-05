# Crystal XR API 명세 (화면 ↔ 서버)

화면(`xr/web/index.html`)을 새로 만들 때 이 문서만 보고 서버와 맞출 수 있게 정리했다.
서버 쪽 코드: `xr/server.py` (에이전트·엔드포인트), `xr/builder.py` (구조 생성·분석), `xr/crystal.py` (payload).

`APP_TOKEN`이 설정돼 있으면 모든 `/api/*` 요청(health 제외)에 `X-App-Token` 헤더나 `?token=`이 필요하다.

## 1. 엔드포인트

### `POST /api/ask` — 질문 (텍스트)
요청 JSON
```json
{"text": "Si에 P 도핑해서 보여줘", "session": "이전 응답의 session (처음엔 생략)",
 "context": {"id": "mp-149", "formula": "Si", "name": "Si"}}
```
- `context`는 지금 화면에 떠 있는 구조. `id`는 payload의 `mp` 값을 그대로 넣는다 (예전 필드명 `mp`도 받는다).

응답 JSON (아래 "공통 응답")

### `POST /api/upload` — 구조 파일 올리기 (multipart/form-data)
| 필드 | 값 |
|---|---|
| `file` | CIF(.cif), POSCAR/CONTCAR(.vasp 또는 파일명 POSCAR*/CONTCAR*), XYZ(.xyz) — 최대 2MB, 원자 400개 |
| `session` | 세션 id (선택) |
| `explain` | `true`(기본)면 AI 해석까지 한 번에. `false`면 구조만 바로 돌려줌 (빠름) |

응답: 공통 응답 + `analysis` (계산값: 공간군, 격자, 밀도, 배위수, 최단거리, 너무 가까운 원자쌍).
잘못된 파일이면 `400` + `{"detail": "한국어 오류 메시지"}` → 그대로 화면에 보여주면 된다.

### `POST /api/stt` — 음성 → 텍스트
multipart `audio` (webm/mp4) → `{"text": "..."}`. 받은 텍스트로 `/api/ask`를 다시 부른다.

### `GET /api/structure/{mp_id}` — MP 구조 하나 (payload)
### `GET /api/health` — `{"ok": true, "model": "...", "token_required": false}`

## 2. 공통 응답 (`/api/ask`, `/api/upload`)
```json
{
  "answer": "한국어 답변 (마지막 줄 '다음 질문: a | b | c' 포함, 화면에선 그 줄을 빼고 표시)",
  "followups": ["후속 질문 1", "후속 질문 2", "후속 질문 3"],
  "structures": [payload, ...],   // 이번 턴에 새로 만들었거나 다시 띄운 구조들
  "show": "mp-149/defect1",       // 화면에 띄울 구조 id (payload.mp). null이면 그대로
  "view": {"plane": [1,1,1], "xrd": true, "bonds": true, ...},  // 바뀐 표시 옵션만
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
| `plane` | [h,k,l] | Miller 면 표시. `[0,0,0]`이면 숨김 |
| `spin` | bool | 자동 회전 |
| `xrd` | bool | **새로 추가.** XRD 패턴 패널 열기 (데이터는 payload `extra.xrd`) |
| `twist` | number | **새로 추가.** 모아레 꼬임각(도) |

## 3. 구조 payload
기존 필드는 그대로이고, **굵은 필드가 새로 추가**됐다.

| 필드 | 예 | 설명 |
|---|---|---|
| `mp` | `"mp-149"`, `"upload1"`, `"mp-149/defect1"` | 구조 id (목록·전환·context 키). MP가 아닌 구조도 이 필드를 id로 쓴다 |
| **`id`** | 위와 같음 | `mp`와 같은 값 (새 화면에서는 이걸 써도 됨) |
| **`kind`** | `bulk` · `upload` · `supercell` · `defect` · `slab` · `moire` | 구조 종류. 화면 구성·아이콘·설명에 사용 |
| `name`, `formula`, `source` | | 이름·화학식·출처 (`"업로드: x.cif"` 등) |
| `cell_kind` | `conventional` · `primitive` · `as_is` | `as_is`면 받은 셀을 그대로 그림 (결함·슬랩·업로드) |
| `lattice`, `abc`, `angles`, `species`, `Z`, `frac` | | 셀과 원자 (분수좌표) |
| `bonds` | `{"Si-Si": 2.54}` | 원소쌍별 결합 차단 거리(Å) |
| `colors`, `radii` | | VESTA 색, 화면용 반지름 |
| `axes`, `rotoinv`, `mirrors`, `inversion`, `pointgroup` | | 점군 대칭요소. `as_is` 구조는 빈 값 |
| `spacegroup`, `sg_number`, `system` | | 공간군·결정계 |
| `props` | `{"band_gap": 0.6, ...}` | MP 물성 (MP 구조만) |
| **`highlight`** | `[22]` | 강조할 원자 인덱스 (`species`/`frac` 기준): 치환 도펀트, 흡착 분자 |
| **`extra.xrd`** | `{"wavelength":"CuKa","peaks":[{"two_theta":28.47,"intensity":100,"d":3.1356,"hkl":[1,1,1],"multiplicity":8}, ...]}` | bulk·upload 구조의 분말 XRD 상위 12개 피크 (2θ 10–90°, 2θ 순) |
| **`extra.vacancies`** | `[{"element":"Si","frac":[0.375,0.375,0.375]}]` | 공공 자리 (원자는 없고 위치만) |
| **`extra.changes`** | `[{"kind":"치환","element":"Si","new":"P"}, {"kind":"공공","element":"Si"}]` | 결함 목록 |
| **`extra.slab`** | `{"miller":[1,1,1],"layers":4,"vacuum":12,"adsorbate":"CO","site":"hollow","polar":false}` | 슬랩 정보 |

| **`extra.moire`** | `{"material":"graphene","a":2.46,"interlayer":3.35,"basis":[["C",0,0,0],["C",0.333,0.333,0]],"angle":5,"period":28.2,"radius":60,"magic_angle":1.08}` | 모아레: 화면이 직접 원판 두 장을 그리고 위층만 돌린다. `basis`는 (원소, f1, f2, z Å), 육방 격자 a1=(a,0), a2=(a/2, a√3/2). 주기 L = a/(2 sin(θ/2)) |

### 현재 `index.html`이 이미 하는 것 (참고 구현)
- `highlight` 원자: 노란 반투명 껍질
- `extra.vacancies`: 빨간 와이어프레임 구
- `kind: slab`: 진공을 빼고 원자 범위로 크기·중심 맞춤
- `kind: moire`: `buildMoire()`가 원판 두 장(아래 파랑, 위 주황)을 그리고 `setTwist(θ)`로 위층만 돌린다. Quest 오른쪽 스틱 좌우 = 꼬임각
- 프리셋(`presets.json`)에도 `extra.xrd`와 모아레(그래핀 5°)가 들어 있어 AI·네트워크 없이 시연 가능
- XRD 패널은 **아직 없다** → 새 화면에서 만들 것. 피크를 누르면 `plane = peak.hkl`로 면을 띄우는 연동이 핵심 시연 (AMSE208 12–15주차).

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

생성 구조는 구조 완화(DFT)를 하지 않은 기하학적 모델이다. AI는 답변에서 이 점을 한 번 밝힌다.
