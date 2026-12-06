"""Crystal XR 서버: XR 웹앱 서빙 + Claude 에이전트 + Materials Project + PubChem + Whisper STT.

    ..\\.venv\\Scripts\\python server.py            # http://localhost:8000
    ..\\.venv\\Scripts\\python server.py --port 8000 --host 0.0.0.0

API 키(ANTHROPIC_API_KEY, MP_API_KEY)는 서버에만 있고 APK/웹앱에는 들어가지 않는다.
APP_TOKEN 환경변수를 설정하면 모든 /api 요청에 X-App-Token 헤더(또는 ?token=)가 필요하다
(서버를 터널 등으로 외부에 열 때 남이 키를 쓰지 못하게).
"""
import argparse, json, os, re, sys, tempfile, threading, time, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))           # front.py
if __name__ == "__main__":
    print("Crystal XR 서버 시작 중… (라이브러리 로딩에 20초쯤 걸립니다)", flush=True)

import front                                    # noqa: E402  (load_dotenv, MP, Agent, STT)
import crystal                                  # noqa: E402
import builder                                  # noqa: E402
import change                                   # noqa: E402
import recipes                                  # noqa: E402
import measure                                  # noqa: E402
import molecule                                 # noqa: E402
from pymatgen.core import Molecule              # noqa: E402

from fastapi import FastAPI, File, Form, Header, HTTPException, Query, Request, UploadFile  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from pydantic import BaseModel  # noqa: E402

WEB = HERE / "web"
APP_TOKEN = os.environ.get("APP_TOKEN", "")

# ---------------------------------------------------------------- 에이전트 확장
XR_SYSTEM = front.SYSTEM + """

XR 화면 규칙 (이 답변은 Meta Quest·휴대폰의 XR 결정구조·분자 뷰어와 함께 나온다):
- get_material로 조회한 결정은 단위격자로, get_molecule로 조회한 분자는 공-막대 모형(이중·삼중 결합 표시)으로
  사용자 눈앞에 자동 표시된다. "화면에 띄운 구조를 보면" 처럼 화면을 가리키며 설명해도 된다.
- 설명에 도움이 되거나 사용자가 요청하면 set_view로 화면을 바꾼다: 대칭 회전축, 거울면, 배위 다면체, Miller 면 (hkl), 2×2×2 초격자, 결합 표시,
  오비탈 (orbitals).
  예) "다면체로 보여줘"/"TiO6 팔면체" → set_view(polyhedra=true) / "거울면 보여줘" → set_view(mirrors=true) / "(110)면" → set_view(plane=[1,1,0]) / 소멸규칙 설명 → plane으로 해당 면을 띄운다.
- 오비탈 보기 (분자, 그리고 다이아몬드·흑연·방해석처럼 C·Si·B 골격이 있는 결정):
  orbitals="hybrid": 혼성 오비탈 로브(초록 sp³·노랑 sp²·하늘 sp)가 결합 방향으로 머리를 맞대 겹치는 σ 결합, 보라색 비공유 전자쌍,
    남은 p 오비탈(파랑/빨강 = 위상 +/−), H의 s 오비탈.  "혼성 오비탈", "σ 결합", "오비탈 겹침" → hybrid
  orbitals="pi": p 오비탈만 위상을 맞춰 보여 옆으로 겹치는 π 결합·공액이 보인다.  "π 결합", "공액", "p 오비탈" → pi
  orbitals="mo", mo=k: Hückel π 분자오비탈 ψk (1이 가장 낮은 에너지)를 p 오비탈 크기(계수 크기)와 색(부호)으로. 마디(node)가 보인다.
    "HOMO 보여줘" → get_molecule 결과의 HOMO 번호로 mo를 넣는다. 분자에만 있다.
  orbitals="off": 끄기.
- 증착 과정을 보여 달라고 하면("HfO2 ALD 과정 보여줘", "스퍼터링 원리 보여줘") show_process로 애니메이션을 띄운다.
  ALD는 먼저 search_recipes로 공정을 찾고 그 process_id를 넣는다 (사용자가 전구체를 말하면 그 조합, 아니면 문헌이 가장 많은 첫 공정).
  화면: 기판의 -OH 자리에 전구체가 흡착하며 리간드가 부산물로 떨어짐(자기제한) → 퍼지 → 반응물이 남은 리간드를 제거하고 막 한 층 → 퍼지, 반복.
  스퍼터링은 원리 그림이다(Ar⁺ 이온이 타깃을 때려 튀어나온 원자가 기판에 쌓임, 반응성 기체를 주면 반응성 스퍼터링).
  공개 레시피가 없으니 조건 수치 없이 원리 애니메이션이라고 말한다. 화면 애니메이션은 개념도이며 시간·크기는 실제 비율이 아니다.
- 두 물질을 비교하거나 같이 띄워 달라면("루타일이랑 아나타제 같이 보여줘", "벤젠과 피리딘 비교") 둘 다 조회한 뒤
  set_view(mp_id=첫째, compare=둘째)로 나란히 띄운다 (왼쪽 ①=첫째, 오른쪽 ②=둘째). 끄려면 compare="". 표시 옵션은 둘에 같이 적용된다.
- 역격자를 물으면("역격자 보여줘", "k 공간에서 보면?") set_view(reciprocal=true)로 결정 옆에 역격자를 띄운다. 점 하나가 (hkl) 면 한 묶음이고
  G_hkl은 그 면에 수직, |G|=1/d임을 실공간 면과 연결해 설명한다 (plane으로 그 면을 함께 고르면 G 벡터가 표시됨). 소멸 점(구조인자 0)은 회색이다.
  전자회절(saed)과 함께 켜면 정대축에 수직인 0차 라우에 영역이 노랗게 보인다. 역격자 길이는 2π 없는 결정학 관례(1/d)로 말한다.
- 측정 결과를 물으면("[110] 정대축 전자회절", "EELS 스펙트럼", "SEM으로 보면 입자 모양은?") simulate_measurement로
  예상 결과를 계산해 차트로 띄운다 (MP 결정만). 분말 XRD 패턴은 아래 xrd_pattern을 쓴다 (업로드·생성 bulk 구조에도 된다). 특정 피크·회절점·면을 설명할 때는 select_hkl로 그 면을 결정에 표시하고 그 면 위의 원자를 강조,
  EELS 흡수단을 설명할 때는 select_element로 그 원소 원자를 강조한다. 숫자는 결과에서만 인용한다.
  차트가 화면에 있으니 점·피크를 다 나열하지 말고 가장 센 두세 개와 원리 하나만 짧게 말한다 (본문 350자 안팎). 화면 조작 도구는 설명을 쓰기 전에 모두 부른다.
  한계를 한 번 밝힌다: XRD·TEM은 운동학적 계산(TEM은 이중회절로 금지 반사가 보일 수 있음), EELS 저손실은 자유전자 추정이고
  코어 손실 모양은 MP의 FEFF 계산 XANES, SEM은 표면 에너지로 만든 Wulff 평형 모양이며 데이터가 없는 물질이 많다. EDS 선 에너지 데이터는 없다.
- 사용자 메시지 앞의 [화면: ...]은 지금 화면에 떠 있는 물질이다. "이거", "이 구조"는 그 물질을 뜻한다. 이미 조회한 물질이면 다시 조회하지 않아도 된다.
- 표시된 셀이 primitive면(원자가 많은 구조) 그렇다고 한 번 말한다.
- 답은 연구자 기준이다: 개념 강의는 하지 않고, 도구 결과의 숫자와 그 숫자를 믿을 수 있는 범위(모델·계산 조건의 한계), 다음에 할 계산·확인(완화, 수렴, 실험값 대조)을 중심으로 화면과 연결해 답한다.
- [기기: 헤드셋]이 붙으면 헤드셋 안에서 듣고 있다. 본문은 2~3문장, 150자 안팎으로 가장 중요한 것 하나만 말하고 나머지는 화면(set_view 등)으로 보여 준다. 이 규칙이 위의 350자 안팎보다 앞선다. 다음 질문 줄은 그대로 쓴다.

연구용 구조 도구 (모든 구조는 id로 가리킨다: MP는 mp-id, 업로드는 upload1, 만든 구조는 mp-149/defect1 같은 id):
- make_supercell / make_defect / make_slab은 기존 구조(base)에서 새 구조를 만들어 화면에 띄운다.
  예) "Si에 P 도핑" → make_defect(base=Si의 mp-id, substitutions=[{from:Si,to:P}]) / "Pt(111) 표면에 CO" → make_slab(miller=[1,1,1], adsorbate=CO)
  base 물질을 아직 조회하지 않았으면 먼저 search_materials → get_material로 가져온다.
- 만든 구조는 원자를 기하학적으로 놓기만 한 모델이다. 구조 완화(DFT relaxation)를 하지 않았으므로 실제 결함·표면에서는 원자 위치가 달라진다고 한 번 밝힌다.
  "원자 위치 풀어줘", "완화해줘", "원자가 어떻게 움직여?" → relax_structure. 결과는 머신러닝 퍼텐셜(결과의 model 이름) 값이지 DFT가 아니고 셀은 고정했다고 밝힌다. 화면에는 크게 움직인 원자에 파란 화살표(6배)가 그려진다.
  농도·원자 수·층 수 같은 숫자는 도구 결과에서만 말한다.
  도핑 결과의 change.carriers는 모두 이온화된 상한이고, change.estimate는 이온화 에너지 표와 전하 중성식으로 푼 300 K 값이다.
  모델 셀 농도는 실제 도핑보다 훨씬 높아 거의 늘 모두 이온화되므로, 얕은·깊은 준위 차이는 estimate.typical(10¹⁷ cm⁻³)의 이온화율로 설명한다.
- xrd_pattern은 Cu Kα 분말 XRD 피크와 (hkl)을 계산하고 화면에 패턴을 띄운다. 피크를 설명할 때 set_view(plane=[h,k,l])로 그 면을 함께 보여 준다.
- make_moire는 꼬인 이중층(그래핀·hBN·MoS₂)을 띄운다. 사용자가 각도를 직접 돌려 보며 무늬 주기가 바뀌는 것을 보게 한다.
  각도를 바꿔 달라고 하면 set_view(twist=각도). 층간 구조 완화(재구성)는 넣지 않은 단순 겹침 모델이라고 한 번 밝힌다.
- analyze_structure는 업로드·생성 구조의 대칭, 밀도, 배위수, 너무 가까운 원자쌍을 계산한다. 사용자가 파일을 올리면 이 결과로 해석하고, 이상한 점(너무 가까운 원자쌍, 낮은 대칭)이 있으면 짚어 준다."""

XR_TOOLS = front.TOOLS + [{
    "name": "set_view",
    "description": "XR 뷰어 표시 옵션을 바꾼다. 바꿀 항목만 넣는다.",
    "input_schema": {"type": "object", "properties": {
        "mp_id": {"type": "string", "description": "보여줄 물질: 이미 조회한 mp-id 또는 분자 id(cid-241 등). 생략하면 현재 물질"},
        "cell": {"type": "boolean", "description": "단위격자 테두리"},
        "bonds": {"type": "boolean", "description": "결합 막대"},
        "supercell": {"type": "boolean", "description": "2×2×2 초격자"},
        "axes": {"type": "boolean", "description": "점군 회전축 표시"},
        "mirrors": {"type": "boolean", "description": "점군 거울면 표시"},
        "polyhedra": {"type": "boolean", "description": "배위 다면체 (양이온 둘레 음이온이 이루는 팔면체·사면체 등). 산화물·이온결정 설명에 좋다"},
        "plane": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                  "description": "Miller 지수 [h,k,l] (각 -3~3). 면을 숨기려면 [0,0,0]"},
        "spin": {"type": "boolean", "description": "자동 회전"},
        "xrd": {"type": "boolean", "description": "XRD 패턴 패널 표시"},
        "twist": {"type": "number", "description": "모아레 구조의 꼬임각(도)을 바꾼다"},
        "compare": {"type": "string", "description": "오른쪽에 나란히 띄울 두 번째 물질 id (이미 조회한 mp-id 또는 cid-…). 비교를 끄려면 \"\""},
        "orbitals": {"type": "string", "enum": ["off", "hybrid", "pi", "mo"],
                     "description": "오비탈 표시: 혼성(σ·비공유쌍·p) / π(p 오비탈) / Hückel π 분자오비탈 / 끄기"},
        "mo": {"type": "integer", "description": "orbitals='mo'일 때 보여줄 ψ 번호 (1부터, 1=가장 낮은 에너지)"},
        "reciprocal": {"type": "boolean", "description": "결정 옆에 역격자(k 공간)를 같은 방향으로 띄우기: 점 = (hkl), 크기 = |F|, 소멸 점은 회색, plane으로 고른 (hkl)의 G 벡터 표시"}}}},
    {"name": "make_supercell",
     "description": "구조를 na×nb×nc 초격자로 늘려 새 구조로 띄운다.",
     "input_schema": {"type": "object", "properties": {
         "base": {"type": "string", "description": "원본 구조 id"},
         "scale": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3}},
         "required": ["base", "scale"]}},
    {"name": "make_defect",
     "description": "bulk 구조로 초격자를 만들고 공공(vacancy)·치환(도핑) 결함을 넣어 띄운다. 결함은 초격자 가운데 자리부터 고른다.",
     "input_schema": {"type": "object", "properties": {
         "base": {"type": "string", "description": "원본 bulk 구조 id"},
         "supercell": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                       "description": "초격자 배수 (기본 [2,2,2])"},
         "vacancies": {"type": "array", "items": {"type": "object", "properties": {
             "element": {"type": "string"}, "count": {"type": "integer"}}, "required": ["element"]}},
         "substitutions": {"type": "array", "items": {"type": "object", "properties": {
             "from": {"type": "string"}, "to": {"type": "string"}, "count": {"type": "integer"}},
             "required": ["from", "to"]}}},
         "required": ["base"]}},
    {"name": "relax_structure",
     "description": "결함·표면 모델의 원자 위치를 범용 머신러닝 퍼텐셜로 풀어(구조 완화, 셀은 고정) 새 구조로 띄운다. "
                    "원자가 얼마나 움직였는지, 결함 둘레 거리 전후, 낮아진 에너지를 돌려준다. 원자 100개 안팎이면 10~30초.",
     "input_schema": {"type": "object", "properties": {
         "base": {"type": "string", "description": "완화할 구조 id (make_defect 등으로 만든 것)"}},
         "required": ["base"]}},
    {"name": "make_slab",
     "description": "bulk 구조에서 (hkl) 표면 슬랩을 만들어 띄운다. 원하면 흡착 분자 하나를 가운데 흡착 자리에 올린다.",
     "input_schema": {"type": "object", "properties": {
         "base": {"type": "string", "description": "원본 bulk 구조 id"},
         "miller": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3},
         "layers": {"type": "integer", "description": "원자층 수 (기본 4, 2~8)"},
         "vacuum": {"type": "number", "description": "진공 두께 Å (기본 12)"},
         "adsorbate": {"type": "string", "enum": list(builder.ADSORBATES)},
         "site": {"type": "string", "enum": ["ontop", "bridge", "hollow"]}},
         "required": ["base", "miller"]}},
    {"name": "xrd_pattern",
     "description": "bulk 구조의 Cu Kα 분말 XRD 피크(2θ, 상대세기, d, hkl)를 계산하고 화면에 패턴 패널을 띄운다.",
     "input_schema": {"type": "object", "properties": {
         "id": {"type": "string", "description": "구조 id. 생략하면 현재 구조"}}}},
    {"name": "make_moire",
     "description": "두 2D 층을 angle(도)만큼 꼬아 겹친 이중층(모아레)을 띄운다. 사용자는 스틱·버튼으로 각도를 직접 돌려 볼 수 있다. "
                    "모아레 주기 L = a/(2 sin(θ/2))를 돌려준다.",
     "input_schema": {"type": "object", "properties": {
         "material": {"type": "string", "enum": list(builder.MOIRE)},
         "angle": {"type": "number", "description": "꼬임각(도), 0~30. 그래핀 매직각은 약 1.08°"}},
         "required": ["material", "angle"]}},
    {"name": "analyze_structure",
     "description": "구조의 공간군, 격자, 밀도, 원소별 배위수, 최단 원자 간 거리, 너무 가까운 원자쌍을 계산한다.",
     "input_schema": {"type": "object", "properties": {
         "id": {"type": "string", "description": "구조 id. 생략하면 현재 구조"}}}},
    {"name": "simulate_measurement",
     "description": "결정의 측정 예상 결과를 계산해 XR 화면에 차트로 띄운다. xrd: Cu Kα1 분말 패턴(2θ, d, hkl, 세기). "
                    "saed: TEM 전자회절 점 패턴(zone=[u,v,w] 정대축, 결정도 그 축을 바라보게 돌아간다). "
                    "eels: 저손실 플라즈몬(자유전자 추정) + 코어 손실 흡수단(MP FEFF XANES). sem: Wulff 평형 입자 모양(표면 에너지).",
     "input_schema": {"type": "object", "properties": {
         "mp_id": {"type": "string", "description": "결정 mp-id (생략하면 지금 화면의 결정)"},
         "kind": {"type": "string", "enum": ["xrd", "saed", "eels", "sem"]},
         "zone": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                  "description": "saed 정대축 [u,v,w] (기본 [0,0,1])"},
         "select_hkl": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                        "description": "강조할 피크/회절점/면의 (h,k,l): 결정에 면을 그리고 면 위 원자를 강조"},
         "select_element": {"type": "string", "description": "EELS: 강조할 원소 (그 원자들이 빛남)"}},
         "required": ["kind"]}},
    {"name": "show_process",
     "description": "증착 공정 애니메이션을 XR 화면에 띄운다. ALD는 search_recipes 결과의 process_id로, 스퍼터링은 원리 그림.",
     "input_schema": {"type": "object", "properties": {
         "method": {"type": "string", "enum": ["ald", "sputter"]},
         "material": {"type": "string", "description": "증착할 막. 예: HfO2, TiN"},
         "process_id": {"type": "integer", "description": "ALD: search_recipes의 process_id"},
         "gases": {"type": "array", "items": {"type": "string"},
                   "description": "스퍼터링 기체. 예: [\"Ar\"], 반응성이면 [\"Ar\", \"O2\"] / [\"Ar\", \"N2\"]"}},
         "required": ["method", "material"]}},
]


def moire_payload(sid, m):
    """모아레는 화면에서 직접 그린다 (원자 수천 개, 각도를 실시간으로 돌림). payload는 재료 정보만 담는다."""
    import numpy as np
    a, c = m["a"], m["interlayer"] * 2
    lattice = [[a, 0, 0], [a / 2, a * np.sqrt(3) / 2, 0], [0, 0, c]]
    els = sorted({b[0] for b in m["basis"]})
    from pymatgen.core import Element
    return dict(id=sid, mp=sid, kind="moire", key=f"{m['material']} 모아레", name=f"꼬인 이중층 {m['name']}",
                formula=m["material"], source=m["source"], cell_kind="as_is",
                lattice=[[round(float(x), 5) for x in r] for r in lattice], abc=[a, a, c], angles=[90, 90, 120],
                species=[b[0] for b in m["basis"]], Z=[Element(b[0]).Z for b in m["basis"]],
                frac=[[b[1], b[2], 0.5 + b[3] / c] for b in m["basis"]], bonds={},
                colors={e: crystal.color_hex(e) for e in els}, radii={e: crystal.draw_radius(e) for e in els},
                **crystal.NO_SYMMETRY, system="육방정", desc="", topics=[], props={}, highlight=[],
                extra=dict(moire=m))


class XRAgent(front.Agent):
    """front.Agent에 결정구조 payload 생성, 화면 제어(set_view), 구조 생성·분석 도구를 더한 것."""

    def __init__(self, mp, pc=None):
        super().__init__(mp, pc)
        self.structures = {}     # id -> payload (이 세션에서 띄운 것: 결정·생성 구조·분자)
        self.objs = {}           # id -> pymatgen Structure (생성 도구·측정 시뮬레이션의 원본)
        self.counter = {}
        self.mol_analysis = {}   # 업로드한 분자 id -> 분석값 (analyze_structure)
        self.current = None      # 화면에 떠 있는 구조 id (클라이언트 context가 우선)
        self.turn_structs, self.turn_view, self.turn_process = [], {}, None

    # ---- 구조 등록
    def _new_id(self, base, kind):
        n = self.counter[kind] = self.counter.get(kind, 0) + 1
        return f"{base}/{kind}{n}" if base else f"{kind}{n}"

    def _show(self, p, obj=None):
        self.structures[p["mp"]] = p
        if obj is not None:
            self.objs[p["mp"]] = obj
        self.turn_structs = [s for s in self.turn_structs if s["mp"] != p["mp"]] + [p]
        self.current = p["mp"]
        return p

    @staticmethod
    def _xrd_as_is(st, extra):
        """편집·완화·결함 구조의 XRD (화면 셀 그대로). 실패해도 구조는 그대로 보낸다."""
        try:
            extra["xrd"] = builder.xrd_pattern(st, top=15, standard=False)
        except Exception as e:
            print(f"[xrd] 실패: {e}")
        return extra

    def _bulk_payload(self, structure, sid, **kw):
        p = crystal.payload(structure, sid, **kw)
        try:
            p["extra"]["xrd"] = builder.xrd_pattern(structure)
        except Exception as e:
            print(f"[xrd] {sid} 실패: {e}")
        return p

    def _material(self, mp_id, raw=None):
        """MP 결정 payload (이 세션에서 처음이면 만들고 원본 Structure도 보관). 화면에 띄우지는 않는다."""
        if mp_id not in self.structures:
            if raw is None:
                raw, _ = self.mp.get(mp_id)
            obj = __import__("pymatgen.core", fromlist=["Structure"]).Structure.from_dict(raw["structure"])
            self.structures[mp_id] = self._bulk_payload(obj, mp_id, props=crystal.props_from_raw(raw))
            self.objs[mp_id] = obj
        return self.structures[mp_id]

    def relax_payload(self, b, s0, relax_cell=False):
        """b: 구조 payload, s0: 그 Structure → 완화한 새 payload (세션에 등록). relax.relax의 ValueError는 그대로 올린다."""
        import relax
        ex = dict(b.get("extra") or {})
        t0 = time.time()
        s1, info = relax.relax(s0, b.get("highlight") or (), ex.get("vacancies") or (), relax_cell=relax_cell)
        info["seconds"] = round(time.time() - t0, 1)
        root = str(b.get("mp") or b.get("id") or "구조")
        pid = self._new_id(root, "relax")
        name = str(b.get("name") or s1.composition.reduced_formula)
        extra = dict(vacancies=ex.get("vacancies") or [], changes=ex.get("changes") or [],
                     delta=ex.get("delta"), relax=info, relaxed_from=root,
                     before=[[round(float(x), 5) for x in f] for f in s0.frac_coords])
        if (b.get("kind") or "bulk") != "slab":      # 완화 전후 피크를 견줄 수 있게 (슬랩은 진공층 때문에 뜻이 없다)
            self._xrd_as_is(s1, extra)
        p = crystal.payload(s1, pid, name=f"{name} {'셀 ' if relax_cell else ''}완화", standardize=False,
                            kind=b.get("kind") or "defect", highlight=b.get("highlight") or [],
                            bonds=b.get("bonds") or {}, source=b.get("source", ""), extra=extra)
        self._show(p, s1)
        print(f"[relax] {root} → {pid} {len(s1)}원자 ({info['model']}, cell={relax_cell}) {info['steps']}걸음 {info['seconds']}s 최대 {info['max_disp']} Å")
        return p, info

    def _obj(self, sid):
        sid = sid or self.current
        if sid and self.structures.get(sid, {}).get("kind") == "molecule":
            raise builder.BuildError(f"{sid}는 분자라 결정 도구(초격자·결함·슬랩·XRD·측정)를 쓸 수 없습니다.")
        if not sid or sid not in self.objs:
            raise builder.BuildError(f"구조 {sid!r}가 없습니다. 먼저 get_material로 조회하거나 파일을 올리세요.")
        return sid, self.objs[sid]

    def add_upload(self, filename, data):
        s = builder.load_file(filename, data)
        sid = self._new_id(None, "upload")
        fname = Path(filename).name
        if isinstance(s, Molecule):          # XYZ = 분자: 셀·공간군·XRD 없음, 점군과 공유결합(거리로 추정)
            rec = molecule.from_xyz([x.specie.symbol for x in s], s.cart_coords.tolist(), sid, fname)
            p = crystal.molecule_payload(rec, name=fname, key=rec["props"]["MolecularFormula"], source=f"업로드: {fname}")
            an = builder.analyze_molecule(s, rec)
            p["analysis"] = an
            self.mol_analysis[sid] = an
            return self._show(p), an
        order = None
        if not s.is_ordered:     # 부분 점유 CIF → 질서 배치 후보를 만들고 MLIP가 있으면 에너지로 골라 가장 낮은 것을 띄운다
            import configs, relax
            try:
                cands, info = configs.order_disordered(s, k=8)
            except ValueError as e:
                raise builder.BuildError(f"{fname}: 부분 점유 자리가 있어 질서 배치를 만들어 봤지만 실패했습니다. {e}")
            ranked = configs.rank([c["structure"] for c in cands]) if len(cands) > 1 else None
            if ranked:
                e0 = ranked[0][1]
                order = dict(info, method=f"{relax.model_name()} (셀 고정 완화 뒤 원자당 에너지)",
                             candidates=[dict(i=i, ewald=round(cands[i]["ewald"], 3), e_meV_atom=round((e - e0) * 1000, 1)) for i, e, _ in ranked])
                s = ranked[0][2]
            else:
                order = dict(info, method="Ewald (이온 전하 정전기 에너지)",
                             candidates=[dict(i=i, ewald=round(c["ewald"], 3)) for i, c in enumerate(cands)])
                s = cands[0]["structure"]
            builder._check_size(s)
        p = self._bulk_payload(s, sid, name=fname, source=f"업로드: {fname}", standardize=False, kind="upload", symmetry=True)
        an = builder.analyze(s)
        if order:
            p.setdefault("extra", {})["order"] = order
            an["ordering"] = dict(order, note="원래 CIF는 부분 점유(무질서) 구조라, 가능한 질서 배치 중 에너지가 가장 낮은 것을 띄웠다.")
        return self._show(p, s), an

    # ---- 도구
    def tool(self, name, args):
        try:
            return self._xr_tool(name, args)
        except builder.BuildError as e:
            return {"error": str(e)}, None
        except Exception as e:
            return {"error": f"{type(e).__name__}: {e}"}, None

    def _xr_tool(self, name, args):
        if name == "show_process":
            return self.show_process(args), None
        if name == "simulate_measurement":
            return self.simulate(args), None
        if name == "set_view":
            v = {k: args[k] for k in ("cell", "bonds", "supercell", "axes", "mirrors", "polyhedra", "plane", "spin", "xrd", "twist",
                                      "orbitals", "mo", "compare", "reciprocal")
                 if k in args}
            sid = args.get("id") or args.get("mp_id")
            if sid:
                if sid not in self.structures:
                    return {"error": f"{sid}는 아직 띄운 적이 없습니다. 먼저 get_material/get_molecule 또는 생성 도구."}, None
                v["mp_id"] = sid
                self.current = sid
            try:
                if "plane" in v:
                    v["plane"] = [max(-3, min(3, int(x))) for x in v["plane"]][:3]
                if "mo" in v:
                    v["mo"] = int(v["mo"])
            except (TypeError, ValueError):
                return {"error": "plane은 정수 3개 [h,k,l], mo는 정수(ψ 번호)여야 합니다."}, None
            if v.get("orbitals") not in (None, "off", "hybrid", "pi", "mo"):
                return {"error": "orbitals는 off/hybrid/pi/mo 중 하나입니다."}, None
            if v.get("compare") and v["compare"] not in self.structures:
                return {"error": f"{v['compare']}는 아직 조회하지 않았습니다. 먼저 get_material/get_molecule."}, None
            self.turn_view.update(v)
            return {"ok": True, "applied": v}, None

        if name == "make_supercell":
            base, s = self._obj(args.get("base"))
            sc, scale = builder.make_supercell(s, args["scale"])
            sid = self._new_id(base, "super")
            p = crystal.payload(sc, sid, name=f"{sc.composition.reduced_formula} {'×'.join(map(str, scale))} 초격자",
                                standardize=False, kind="supercell", bonds=builder.parent_bonds(s), extra=self._xrd_as_is(sc, {}),
                                source=self.structures.get(base, {}).get("source", ""))
            self._show(p, sc)
            return dict(id=sid, scale=scale, nsites=len(sc), formula=sc.composition.formula), None

        if name == "make_defect":
            base, s = self._obj(args.get("base"))
            if self.structures.get(base, {}).get("kind") == "bulk":
                s = crystal.viewer_cell(s)[0]      # 화면 편집(/api/edit)과 같은 셀: 같은 '2×2×2'가 같은 원자 수가 되게
            d = builder.make_defect(s, args.get("supercell") or (2, 2, 2), args.get("vacancies") or (),
                                    args.get("substitutions") or ())
            st, sid = d["structure"], self._new_id(base, "defect")
            n_parent = len(s) * int(__import__("numpy").prod(d["scale"]))   # 실제로 초격자를 만든 셀 기준
            label = ", ".join(f"{c['element']}→{c['new']}" if c["kind"] == "치환" else f"{c['element']} 공공"
                              for c in d["changes"])
            p = crystal.payload(st, sid, name=f"{s.composition.reduced_formula} 결함 ({label})", standardize=False,
                                kind="defect", highlight=d["highlight"], bonds=d["bonds"],
                                extra=self._xrd_as_is(st, dict(vacancies=d["vacancy_frac"], changes=d["changes"],
                                           delta=change.summary(builder.conventional(s), st, d["changes"]))),
                                source=self.structures.get(base, {}).get("source", ""))
            self._show(p, st)
            return dict(id=sid, supercell=d["scale"], parent_sites=n_parent, nsites=len(st),
                        formula=st.composition.formula, changes=d["changes"],
                        concentration_percent=round(100 * len(d["changes"]) / n_parent, 2),
                        change=p["extra"]["delta"],
                        note="기하학적 모델 (구조 완화 안 함)"), None

        if name == "relax_structure":
            import relax
            if not relax.available():
                return None, f"이 서버에는 구조 완화 모델({relax.model_name()})이 설치되어 있지 않다."
            base, s = self._obj(args.get("base"))
            try:
                p, info = self.relax_payload(self.structures.get(base, {}), s)
            except ValueError as e:
                return None, str(e)
            return dict(id=p["mp"], model=f"{relax.model_name()} (머신러닝 퍼텐셜, DFT 아님)", fixed_cell=True, steps=info["steps"],
                        max_displacement_A=info["max_disp"], max_displaced_element=info["max_el"],
                        energy_drop_eV=round(-info["de"], 3),
                        defect_neighbor_distance_A=[{k: q[k] for k in ("label", "n", "before", "after")} for q in info["pairs"]]), None

        if name == "make_slab":
            base, s = self._obj(args.get("base"))
            r = builder.make_slab(s, args["miller"], args.get("layers", 4), args.get("vacuum", 12.0),
                                  args.get("adsorbate"), args.get("site", "ontop"))
            st, sid, info = r["structure"], self._new_id(base, "slab"), r["info"]
            hkl = "".join(str(x) for x in info["miller"])
            name_ = f"{s.composition.reduced_formula}({hkl}) 슬랩" + (f" + {info['adsorbate']}" if info.get("adsorbate") else "")
            p = crystal.payload(st, sid, name=name_, standardize=False, kind="slab", highlight=r["highlight"],
                                bonds=r["bonds"], extra=dict(slab=info, ads_sites=r["ads_sites"]),
                                source=self.structures.get(base, {}).get("source", ""))
            self._show(p, st)
            return dict(id=sid, nsites=len(st), formula=st.composition.formula, lateral_size_A=[
                round(x, 2) for x in st.lattice.abc[:2]], adsorption_site_counts=r["ads_sites"],
                note="기하학적 모델 (구조 완화·표면 재구성 안 함)", **info), None

        if name == "make_moire":
            m = builder.moire_params(args.get("material", "graphene"), args.get("angle", 5.0))
            sid = self._new_id(None, "moire")
            p = moire_payload(sid, m)
            self._show(p)
            self.turn_view["twist"] = m["angle"]
            return dict(id=sid, **{k: v for k, v in m.items() if k != "basis"},
                        note="단순 겹침 모델 (층간 구조 완화·재구성 없음)"), None

        if name == "xrd_pattern":
            sid, s = self._obj(args.get("id"))
            if self.structures.get(sid, {}).get("kind") in ("slab", "defect"):
                return {"error": "슬랩·결함 모델의 분말 XRD는 의미가 없습니다. bulk 구조 id를 쓰세요."}, None
            x = self.structures.get(sid, {}).get("extra", {}).get("xrd") or builder.xrd_pattern(s)
            self.turn_view.update(xrd=True, mp_id=sid)
            return dict(id=sid, **x), None

        if name == "analyze_structure":
            mid = args.get("id") or self.current
            if mid in self.mol_analysis:
                return dict(id=mid, **self.mol_analysis[mid]), None
            sid, s = self._obj(args.get("id"))
            out = dict(id=sid, **builder.analyze(s))
            try:                     # 국소 환경·결합·차원·대칭 정밀도 (analysis.py). g(r)과 원자별 배열은 화면용이라 뺀다
                import analysis
                a = analysis.analyze(s, rdf_pairs=False)
                out.update(symmetry_scan=a["symmetry"]["scan"], primitive_nsites=a["symmetry"]["primitive_nsites"],
                           sites=a.get("sites"), bonds=a.get("bonds"), units=a.get("units"))
            except Exception as e:
                out["local_env_error"] = str(e)
            return out, None

        res, mp_id = super().tool(name, args)
        if name == "get_molecule" and mp_id:
            try:
                if mp_id not in self.structures:
                    rec, _ = self.pc.get(cid=mp_id)
                    self.structures[mp_id] = crystal.molecule_payload(rec, name=args.get("name"))
                p = self._show(self.structures[mp_id])
                res = dict(res, xr_display=f"분자 원자 {len(p['species'])}개로 화면에 표시됨")
            except Exception as e:
                res = dict(res, xr_display=f"구조 표시 실패: {type(e).__name__}: {e}")
            return res, mp_id
        if name == "get_material" and mp_id:
            try:
                p = self._show(self._material(mp_id))
                res = dict(res, xr_display=f"{p['cell_kind']} 셀 {len(p['species'])}원자로 화면에 표시됨")
            except Exception as e:
                res = dict(res, xr_display=f"구조 표시 실패: {type(e).__name__}: {e}")
        return res, mp_id

    def simulate(self, a):
        mp_id = (a.get("mp_id") or self.current or "").strip().lower()
        if not re.fullmatch(r"mp-[0-9a-z]+", mp_id):     # 생성 구조(mp-149/defect1)·업로드·분자는 안 됨
            return {"error": "측정 시뮬레이션은 MP 결정(mp-id)만 됩니다. 먼저 get_material로 결정을 조회하세요."}
        try:
            raw, _ = self.mp.get(mp_id)
            if not raw:
                return {"error": f"{mp_id}를 찾지 못했습니다."}
            zone = [int(z) for z in (a.get("zone") or [0, 0, 1])]
            m = measure.simulate(a["kind"], raw, mp_id, self.mp.mpr, zone)
            self._show(self._material(mp_id, raw))
            sel = {"hkl": [int(x) for x in a["select_hkl"]]} if a.get("select_hkl") else \
                  {"el": a["select_element"]} if a.get("select_element") else None
            self.turn_view.update(mp_id=mp_id, measure=dict(kind=a["kind"], zone=zone, select=sel))
            return dict(measure.digest(m), xr_display="차트로 표시됨" + (" + 결정에 강조" if sel else ""))
        except Exception as e:
            return {"error": f"{type(e).__name__}: {e}"}

    def show_process(self, a):
        method, material = a.get("method"), (a.get("material") or "").strip()
        color = lambda e: crystal.color_hex(e, "Jmol")
        try:
            if method == "ald":
                pr = self.recipes.ald_process(a["process_id"]) if a.get("process_id") else None
                if not pr:
                    found = self.recipes.search_ald(material, 1)["processes"]
                    pr = self.recipes.ald_process(found[0]["process_id"]) if found else None
                if not pr:
                    return {"error": f"{material}의 공개 ALD 공정이 DB에 없어 보여줄 수 없습니다."}
                self.turn_process = recipes.process_payload("ald", pr["m"], pr["r"], pr, color=color)
                return {"ok": True, "shown": f"{pr['m']} ALD: {' / '.join(pr['r'])} (process_id {pr['id']}) 애니메이션 표시"}
            if method == "sputter":
                self.turn_process = recipes.process_payload("sputter", material, gases=a.get("gases"), color=color)
                return {"ok": True, "shown": f"{material} 스퍼터링 원리 애니메이션 표시 (조건 수치 없음)"}
        except Exception as e:
            return {"error": f"{type(e).__name__}: {e}"}
        return {"error": "method는 ald 또는 sputter"}

    def ask_xr(self, text, context=None, on_event=None):
        self.turn_structs, self.turn_view, self.turn_process = [], {}, None
        prefix = ""
        if context:
            cid = context.get("id") or context.get("mp")
            if cid in self.structures:
                self.current = cid
            if context.get("formula"):
                cmp = context.get("compare") or {}
                also = f", 오른쪽 비교: {cmp.get('name')} {cmp.get('mp', '')}" if cmp.get("mp") else ""
                prefix = f"[화면: {context.get('name') or context['formula']} (id {cid or '-'}) 표시 중{also}]\n"
            if context.get("device") == "xr":
                prefix = "[기기: 헤드셋]" + prefix
        out = self.ask(prefix + text, on_event=on_event)
        show = self.turn_view.get("mp_id") or (self.turn_structs[-1]["mp"] if self.turn_structs else None)
        return dict(answer=out["answer"], followups=out["followups"], structures=self.turn_structs,
                    show=show, view={k: v for k, v in self.turn_view.items() if k != "mp_id"},
                    process=self.turn_process)


# Agent 모듈 상수를 XR용으로 교체 (front.Agent.ask가 모듈 전역 SYSTEM/TOOLS를 쓴다)
front.SYSTEM, front.TOOLS = XR_SYSTEM, XR_TOOLS

# ---------------------------------------------------------------- 상태
_mp = None
_pc = None
_sessions = {}          # session id -> (XRAgent, lock, last_used)
_stt = None
_stt_lock = threading.Lock()


def mp(required=True):
    global _mp
    if _mp is None:
        if not os.environ.get("MP_API_KEY"):
            if required:
                raise HTTPException(503, "MP_API_KEY가 .env에 설정되어 있지 않습니다.")
            return None
        _mp = front.MP()
    return _mp


def pc():
    global _pc
    if _pc is None:
        _pc = front.molecule.PubChem(front.OUT)
    return _pc


def session(sid):
    now = time.time()
    for k in [k for k, (_, _, t) in _sessions.items() if now - t > 6 * 3600]:
        _sessions.pop(k, None)
    if sid not in _sessions:
        _sessions[sid] = (XRAgent(mp(required=False), pc()), threading.Lock(), now)
    ag, lock, _ = _sessions[sid]
    _sessions[sid] = (ag, lock, now)
    return ag, lock


def stt():
    global _stt
    with _stt_lock:
        if _stt is None:
            _stt = front.STT(os.environ.get("WHISPER_MODEL", "small"))
    return _stt


# ---------------------------------------------------------------- app
app = FastAPI(title="Crystal XR")


# 요청 제한: 제출용 공개 서버에서는 APP_TOKEN 대신 이것으로 남용을 막는다 (사용자에게 토큰을 묻지 않는다).
# 무거운 요청만 센다. 한 IP당 시간당 RATE_PER_HOUR, 서버 전체 하루 RATE_PER_DAY. 0이면 제한 없음.
RATE_PATHS = ("/api/ask", "/api/stt", "/api/upload", "/api/relax", "/api/phonon", "/api/configs")
RATE_PER_HOUR = int(os.environ.get("RATE_PER_HOUR", "120"))
RATE_PER_DAY = int(os.environ.get("RATE_PER_DAY", "3000"))
_rate_ip: dict[str, list[float]] = {}
_rate_day: list[float] = []
_rate_lock = threading.Lock()


def _client_ip(request: Request) -> str:
    # Hugging Face·Funnel 같은 프록시 뒤에서는 X-Forwarded-For의 첫 주소가 실제 사용자
    fwd = request.headers.get("x-forwarded-for", "")
    return (fwd.split(",")[0].strip() if fwd else "") or (request.client.host if request.client else "?")


def _rate_ok(ip: str) -> str:
    now = time.time()
    with _rate_lock:
        hits = [t for t in _rate_ip.get(ip, []) if now - t < 3600]
        _rate_day[:] = [t for t in _rate_day if now - t < 86400]
        if RATE_PER_HOUR and len(hits) >= RATE_PER_HOUR:
            _rate_ip[ip] = hits
            return "요청이 너무 많습니다. 한 시간쯤 뒤에 다시 시도하세요."
        if RATE_PER_DAY and len(_rate_day) >= RATE_PER_DAY:
            return "오늘 서버 사용량이 다 찼습니다. 내일 다시 시도하세요."
        hits.append(now); _rate_ip[ip] = hits; _rate_day.append(now)
        if len(_rate_ip) > 5000:     # 오래된 IP 정리
            for k in [k for k, v in _rate_ip.items() if not v or now - v[-1] > 3600]:
                _rate_ip.pop(k, None)
    return ""


@app.middleware("http")
async def token_guard(request: Request, call_next):
    path = request.url.path
    if request.method != "OPTIONS" and path.startswith("/api/") and path != "/api/health":
        if APP_TOKEN:
            tok = request.headers.get("x-app-token") or request.query_params.get("token")
            if tok != APP_TOKEN:
                return JSONResponse({"error": "invalid token"}, status_code=401)
        if path.startswith(RATE_PATHS):
            why = _rate_ok(_client_ip(request))
            if why:
                return JSONResponse({"error": why}, status_code=429)
    return await call_next(request)


# 화면을 다른 주소(GitHub Pages)에 둘 때: 그 주소만 이 서버를 부를 수 있게 한다. 쉼표로 여러 개
CORS_ORIGINS = [o.strip().rstrip("/") for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
if CORS_ORIGINS:
    from fastapi.middleware.cors import CORSMiddleware
    app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["GET", "POST", "OPTIONS"],
                       allow_headers=["*"], max_age=86400)


class AskBody(BaseModel):
    text: str
    session: str | None = None
    context: dict | None = None


@app.get("/api/health")
def health():
    import phonon
    import relax
    return {
        "ok": True,
        "model": front.MODEL,
        "token_required": bool(APP_TOKEN),
        "relax": relax.available(),
        "mlip": relax.model_name() or None,
        "phonon": phonon.available(),
    }


@app.post("/api/ask")
def ask(body: AskBody):
    sid = body.session or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=120):
        raise HTTPException(429, "이전 질문을 처리 중입니다.")
    try:
        t0 = time.time()
        res = ag.ask_xr(body.text.strip(), body.context)
        print(f"[ask] {sid[:6]} {time.time() - t0:.1f}s  {body.text[:40]!r} → show={res['show']} view={res['view']}"
              f"{' process=' + res['process']['method'] if res['process'] else ''}")
        return dict(res, session=sid)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(502, f"{type(e).__name__}: {e}")
    finally:
        lock.release()


@app.post("/api/ask/stream")
def ask_stream(body: AskBody):
    """/api/ask와 같은 일을 하되 한 줄에 JSON 하나씩(NDJSON) 흘려 보낸다.
    {"t":"text","s":단계,"d":조각} 답 글자, {"t":"tool","name":...} 도구 시작,
    {"t":"structs","structures":[...]} 도구가 만든 새 구조 (답보다 먼저 3D를 띄우려고),
    마지막에 {"t":"done", ...ask 결과} 또는 {"t":"error","status":코드,"detail":...}."""
    import queue
    sid = body.session or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=120):
        raise HTTPException(429, "이전 질문을 처리 중입니다.")
    q = queue.Queue()
    sent = [0]

    def on_event(kind, step, val):
        if kind == "text":
            q.put({"t": "text", "s": step, "d": val})
        elif kind == "tool":
            q.put({"t": "tool", "s": step, "name": val})
        elif kind == "tooldone" and len(ag.turn_structs) > sent[0]:
            q.put({"t": "structs", "structures": ag.turn_structs[sent[0]:]})
            sent[0] = len(ag.turn_structs)

    def work():
        try:
            t0 = time.time()
            res = ag.ask_xr(body.text.strip(), body.context, on_event=on_event)
            print(f"[ask] {sid[:6]} {time.time() - t0:.1f}s (stream) {body.text[:40]!r} → show={res['show']} view={res['view']}")
            q.put(dict(res, t="done", session=sid))
        except ValueError as e:
            q.put({"t": "error", "status": 400, "detail": str(e)})
        except Exception as e:
            q.put({"t": "error", "status": 502, "detail": f"{type(e).__name__}: {e}"})
        finally:
            lock.release()
            q.put(None)

    threading.Thread(target=work, daemon=True).start()

    def gen():
        while (m := q.get()) is not None:
            yield json.dumps(m, ensure_ascii=False, default=front.to_jsonable) + "\n"
    return StreamingResponse(gen(), media_type="application/x-ndjson",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/api/stt")
def transcribe(audio: UploadFile = File(...)):
    data = audio.file.read()
    if len(data) < 1000:
        return {"text": ""}
    suffix = Path(audio.filename or "a.webm").suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
        f.write(data)
    try:
        t0 = time.time()
        text = stt()(f.name)
        print(f"[stt] {len(data) // 1024}KB {time.time() - t0:.1f}s → {text!r}")
        return {"text": text}
    finally:
        os.unlink(f.name)


@app.post("/api/upload")
def upload(file: UploadFile = File(...), session_id: str = Form("", alias="session"),
           explain: bool = Form(True)):
    """구조 파일(CIF, POSCAR/CONTCAR/.vasp, XYZ)을 올린다. explain=true면 AI 해석까지 한 번에 돌려준다."""
    sid = session_id or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=120):
        raise HTTPException(429, "이전 질문을 처리 중입니다.")
    try:
        try:
            p, analysis = ag.add_upload(file.filename or "structure", file.file.read())
        except builder.BuildError as e:
            raise HTTPException(400, str(e))
        print(f"[upload] {sid[:6]} {file.filename} → {p['mp']} {len(p['species'])}원자")
        if not explain:
            return dict(answer="", followups=[], structures=[p], show=p["mp"], view={}, process=None, analysis=analysis,
                        session=sid)
        try:
            what = "분자 파일(XYZ, 셀 없음, 결합은 거리로 추정)" if p.get("kind") == "molecule" else "구조 파일"
            res = ag.ask_xr(f"방금 {what} {Path(file.filename or '').name}을(를) 올렸다 (id {p['mp']}). "
                            f"analyze_structure로 확인하고 어떤 {'분자' if p.get('kind') == 'molecule' else '구조'}인지 해석해줘.",
                            dict(id=p["mp"], formula=p["formula"], name=p["name"], mode="research"))
        except Exception as e:     # AI가 실패해도 구조와 계산값은 보여 준다
            print(f"[upload] AI 해석 실패: {type(e).__name__}: {e}")
            return dict(answer=f"구조는 불러왔지만 AI 해석에 실패했습니다 ({type(e).__name__}). 계산값은 정보 탭에서 볼 수 있습니다.",
                        followups=[], structures=[p], show=p["mp"], view={}, analysis=analysis, session=sid)
        res["structures"] = [p] + [s for s in res["structures"] if s["mp"] != p["mp"]]
        res["show"] = res["show"] or p["mp"]
        return dict(res, analysis=analysis, session=sid)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(502, f"{type(e).__name__}: {e}")
    finally:
        lock.release()


class EditReq(BaseModel):
    base: dict                 # 뿌리 구조 payload (lattice, species, frac, bonds, mp, formula, source 등)
    ops: list                  # edit.py 참고. 매번 전체 목록을 보낸다 (재현·되돌리기)
    id: str = ""               # 이미 편집 중인 구조면 그 id (같은 자리에 덮어씀)
    session: str = ""


@app.post("/api/edit")
def edit_structure(req: EditReq):
    """원자 직접 편집 (치환·공공·초격자). AI·API 키 없이 pymatgen만 쓴다."""
    import edit
    sid = req.session or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=60):
        raise HTTPException(429, "이전 요청을 처리 중입니다.")
    try:
        try:
            r = edit.apply_ops(req.base, req.ops)
        except builder.BuildError as e:
            raise HTTPException(400, str(e))
        root = str(req.base.get("mp") or req.base.get("id") or "구조")
        pid = req.id or ag._new_id(root, "edit")
        st = r["structure"]
        p = crystal.payload(st, pid, name=edit.label(req.base, r), standardize=False, kind=r["kind"],
                            highlight=r["highlight"], bonds=r["bonds"], source=req.base.get("source", ""),
                            extra=XRAgent._xrd_as_is(st, dict(vacancies=r["vacancy_frac"], changes=r["changes"],
                                       delta=change.summary(edit.root_structure(req.base), st, r["changes"]),
                                       edit=dict(root=root, ops=req.ops, scale=r["scale"]))))
        ag._show(p, st)          # AI에게 물어볼 때 이 구조를 id로 가리킬 수 있게 세션에 등록
        ag.turn_structs = []
        print(f"[edit] {sid[:6]} {root} ops {len(req.ops)} → {pid} {len(st)}원자")
        return dict(structure=p, session=sid)
    finally:
        lock.release()


class CarriersReq(BaseModel):
    host: str                  # 모체 화학식 (carriers.HOST 키: Si, GaAs, GaN …)
    dopants: list              # [{el, z (+도너/−억셉터 전자 수), conc (cm⁻³), Ei? (eV)}]
    T: float = 300.0


@app.post("/api/carriers")
def carriers_api(req: CarriersReq):
    """캐리어 농도 (AI 없이): 원하는 도핑 농도·온도에서 전하 중성 풀이 → n, p, E_F, 도펀트별 이온화율."""
    import carriers
    if req.host not in carriers.HOST:
        raise HTTPException(400, f"{req.host}의 밴드 매개변수 표가 없습니다. 지원: {', '.join(carriers.HOST)}")
    if not 1 <= req.T <= 2000:
        raise HTTPException(400, "온도는 1~2000 K 범위로 넣어 주세요.")
    try:
        return carriers.solve(req.host, [dict(d) for d in req.dopants][:16], T=req.T)
    except (ValueError, KeyError, TypeError) as e:
        raise HTTPException(400, f"계산할 수 없습니다: {e}")


class RelaxReq(BaseModel):
    base: dict                 # 화면의 구조 payload (lattice, species, frac, bonds, highlight, extra.vacancies/changes/delta, mp, name)
    relax_cell: bool = False   # true면 셀 격자 상수까지 함께 완화 (FrechetCellFilter)
    session: str = ""


@app.post("/api/relax")
def relax_structure(req: RelaxReq):
    """원자 위치 풀기: 머신러닝 퍼텐셜(relax.MODEL)로 원자 위치를 완화한다. relax_cell=true면 셀까지 함께. 새 구조로 돌려준다 (원본은 그대로)."""
    import edit
    import relax
    if not relax.available():
        raise HTTPException(503, f"이 서버에는 구조 완화 모델({relax.model_name()})이 설치되어 있지 않습니다.")
    sid = req.session or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=180):
        raise HTTPException(429, "이전 요청을 처리 중입니다.")
    try:
        b = req.base
        try:
            s0 = edit.root_structure(b)
        except builder.BuildError as e:
            raise HTTPException(400, str(e))
        try:
            p, info = ag.relax_payload(b, s0, relax_cell=req.relax_cell)
        except ValueError as e:
            raise HTTPException(400, str(e))
        except Exception as e:
            print(f"[relax] 실패: {type(e).__name__}: {e}")
            raise HTTPException(500, "구조 완화에 실패했습니다.")
        ag.turn_structs = []
        return dict(structure=p, session=sid)
    finally:
        lock.release()


class PhononReq(BaseModel):
    base: dict                       # 화면의 구조 payload (lattice, species, frac)
    supercell: list[int] | None = None
    distance: float = 0.03


@app.post("/api/phonon")
def phonon_api(req: PhononReq):
    """포논 계산 (AI 없이, phonopy + MLIP): 감마점 모드, 허수 모드 경고, 진동 벡터, DOS, 300 K 열역학량."""
    import edit
    import phonon
    if not phonon.available():
        raise HTTPException(503, "phonopy 또는 구조 완화 MLIP 모델이 설치되어 있지 않습니다.")
    try:
        s = edit.root_structure(req.base)
    except builder.BuildError as e:
        raise HTTPException(400, str(e))
    try:
        r = phonon.compute(s, supercell=req.supercell, distance=req.distance)
        print(f"[phonon] {s.composition.reduced_formula} sc={r['supercell']} ndisp={r['ndisp']} "
              f"imag={r['imaginary_count']} {r['seconds']}s")
        return r
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        print(f"[phonon] 실패: {type(e).__name__}: {e}")
        raise HTTPException(500, f"포논 계산에 실패했습니다: {type(e).__name__}")


class AnalyzeReq(BaseModel):
    base: dict                 # 화면의 구조 payload (lattice, species, frac)


@app.post("/api/analyze")
def analyze_structure_api(req: AnalyzeReq):
    """셀 분석 (AI 없이): 대칭 정밀도, 자리별 배위·모양·산화수, 결합 길이, 차원·층, g(r). analysis.py 참고."""
    import analysis
    import edit
    try:
        s = edit.root_structure(req.base)
    except builder.BuildError as e:
        raise HTTPException(400, str(e))
    try:
        return analysis.analyze(s)
    except ValueError as e:
        raise HTTPException(400, str(e))


class SelectReq(BaseModel):
    base: dict                 # 화면의 구조 payload (lattice, species, frac)
    sel: dict                  # atomsel 형식 (idx, el, orbit, wyckoff, sphere, slab, plane, cn, all, any, not)
    frac: float | None = None
    count: int | None = None
    mode: str = "spread"
    seed: int = 0


@app.post("/api/select")
def select_atoms_api(req: SelectReq):
    """원자 고르기 미리보기 (AI 없이): 규칙으로 고른 원자 번호와 와이코프 분포를 돌려준다."""
    import atomsel
    import edit
    try:
        s = edit.root_structure(req.base)
        matched = atomsel.resolve(s, req.sel)
        picked = atomsel.pick(s, matched, req.frac, req.count, req.mode, req.seed)
        wy, _, _ = atomsel.wyckoff_info(s)
    except (builder.BuildError, ValueError) as e:
        raise HTTPException(400, str(e))
    by_el, by_wy = {}, {}
    for i in picked:
        el = s[i].specie.symbol
        by_el[el] = by_el.get(el, 0) + 1
        by_wy[wy[i]] = by_wy.get(wy[i], 0) + 1
    return dict(total=len(s), matched=len(matched), count=len(picked), sites=picked,
                by_el=by_el, by_wyckoff=by_wy)


class ConfigsReq(BaseModel):
    base: dict                 # 화면의 구조 payload (lattice, species, frac)
    sel: dict                  # 바꿀 후보 자리 (atomsel 형식, 예: {"el": "Si"} 또는 {"wyckoff": "8a"})
    op: str = "sub"            # sub(치환) 또는 vac(공공)
    to: str = ""               # 바꿀 원소 (op == "vac"이면 생략)
    n: int = 2                 # 몇 개
    rank: bool = False         # MLIP로 완화해 에너지 순위 (후보 수만큼 시간이 걸림)
    temp_k: float = 300.0      # 볼츠만 확률 온도 (K)


@app.post("/api/configs")
def configs_api(req: ConfigsReq):
    """대칭으로 서로 다른 치환/공공 배치 나열 (+ 선택: MLIP 에너지 순위와 볼츠만 가중치)."""
    import atomsel
    import configs
    import edit
    try:
        s = edit.root_structure(req.base)
        sites = atomsel.resolve(s, req.sel)
        op = "vac" if req.op == "vac" else "sub"
        to = None if op == "vac" else edit._element(req.to)
        r = configs.substitutions(s, sites, to=to, n=req.n, op=op)
    except (builder.BuildError, ValueError) as e:
        raise HTTPException(400, str(e))
    if req.rank:
        import relax
        if not relax.available():
            raise HTTPException(503, f"이 서버에는 구조 완화 모델({relax.model_name()})이 설치되어 있지 않습니다.")
        if len(r["configs"]) > 20:
            raise HTTPException(400, f"배치가 {len(r['configs'])}개라 순위를 매기기엔 많습니다 (최대 20개).")
        t0 = time.time()
        rk = configs.rank([configs.apply_config(s, c["sites"], to=to, op=op) for c in r["configs"]])
        e0 = rk[0][1]
        for i, e, _ in rk:
            ns = len(s) - (req.n if op == "vac" else 0)
            r["configs"][i]["e_meV_atom"] = round((e - e0) * 1000, 2)
            r["configs"][i]["e_meV_cell"] = round((e - e0) * 1000 * ns, 1)
        r["configs"].sort(key=lambda c: c["e_meV_atom"])
        bw = configs.boltzmann_weights(r["configs"], T=req.temp_k)
        for c, p in zip(r["configs"], bw):
            c["boltzmann"] = p
        r["rank"] = dict(model=relax.model_name(), fixed_cell=True, fmax=0.05, temp_k=req.temp_k,
                         seconds=round(time.time() - t0, 1))
    return r


@app.get("/api/structure/{mp_id}")
def structure(mp_id: str):
    raw, digest = mp().get(mp_id)
    if not raw:
        raise HTTPException(404, digest.get("error"))
    p = crystal.from_raw(raw, digest["material_id"])
    try:                                   # 검색으로 연 결정도 XRD 판이 바로 보이게
        from pymatgen.core import Structure
        p["extra"]["xrd"] = builder.xrd_pattern(Structure.from_dict(raw["structure"]))
    except Exception as e:
        print(f"[xrd] {mp_id} 실패: {e}")
    return p


# ---------------------------------------------------------------- 물질 검색 (AI 없이)
# 화학식(GaN, tio2), 원소계(Ga-N), mp-id(mp-804), 자주 쓰는 한국어 이름(질화갈륨) → MP 후보
KO_NAMES = {
    "실리콘": "Si", "규소": "Si", "게르마늄": "Ge", "갈륨비소": "GaAs", "비화갈륨": "GaAs", "질화갈륨": "GaN", "인화인듐": "InP",
    "산화아연": "ZnO", "황화아연": "ZnS", "섬아연석": "ZnS", "이산화티타늄": "TiO2", "산화티타늄": "TiO2", "루타일": "TiO2", "아나타제": "TiO2",
    "석영": "SiO2", "이산화규소": "SiO2", "알루미나": "Al2O3", "산화알루미늄": "Al2O3", "사파이어": "Al2O3", "다이아몬드": "C", "흑연": "C",
    "그래파이트": "C", "그래핀": "C", "구리": "Cu", "철": "Fe", "금": "Au", "은": "Ag", "알루미늄": "Al", "니켈": "Ni", "티타늄": "Ti",
    "마그네슘": "Mg", "텅스텐": "W", "백금": "Pt", "팔라듐": "Pd", "코발트": "Co", "아연": "Zn", "주석": "Sn", "납": "Pb", "리튬": "Li",
    "염화나트륨": "NaCl", "소금": "NaCl", "암염": "NaCl", "염화세슘": "CsCl", "형석": "CaF2", "플루오린화칼슘": "CaF2", "방해석": "CaCO3",
    "탄산칼슘": "CaCO3", "페로브스카이트": "CaTiO3", "티탄산바륨": "BaTiO3", "티탄산스트론튬": "SrTiO3", "산화하프늄": "HfO2",
    "산화지르코늄": "ZrO2", "지르코니아": "ZrO2", "산화세륨": "CeO2", "질화규소": "Si3N4", "탄화규소": "SiC", "질화붕소": "BN",
    "이황화몰리브덴": "MoS2", "산화철": "Fe2O3", "적철석": "Fe2O3", "자철석": "Fe3O4", "산화마그네슘": "MgO", "산화구리": "Cu2O",
    "산화니켈": "NiO", "리튬코발트산화물": "LiCoO2", "코발트산리튬": "LiCoO2", "인산철리튬": "LiFePO4", "질화티타늄": "TiN",
}
# 다형체 이름은 그 상을 맨 위에 (나머지 같은 화학식 후보는 그 아래)
KO_PIN = {"루타일": "mp-2657", "아나타제": "mp-390", "다이아몬드": "mp-66", "흑연": "mp-48", "그래파이트": "mp-48",
          "섬아연석": "mp-10695", "석영": "mp-7000", "형석": "mp-2741", "방해석": "mp-3953", "암염": "mp-22862",
          "소금": "mp-22862", "염화나트륨": "mp-22862", "질화붕소": "mp-984"}
_search_cache = {}


def _smart_formula(t):
    """대소문자 없이 쓴 화학식(gan, sio2, nacl)을 원소 기호로: 두 글자 원소를 먼저 맞춘다 (co → Co)."""
    from pymatgen.core import Element
    ok = lambda e: Element.is_valid_symbol(e) and e not in ("D", "T")
    if any(c.isupper() for c in t):
        return t
    out, i = "", 0
    while i < len(t):
        if t[i].isdigit() or t[i] in "().":
            out += t[i]; i += 1; continue
        two = t[i:i + 2].capitalize()
        if len(two) == 2 and two[1].isalpha() and ok(two):
            out += two; i += 2
        elif ok(t[i].upper()):
            out += t[i].upper(); i += 1
        else:
            return None
    return out


def parse_query(q):
    q = (q or "").strip()
    if not q:
        return None
    if re.fullmatch(r"(?i)mp-[0-9a-z]+", q):
        return dict(kind="mp", value=q.lower())
    if q in KO_NAMES:
        return dict(kind="formula", value=KO_NAMES[q], via=q)
    t = q.replace(" ", "")
    if "-" in t:
        els = [_smart_formula(e) for e in t.split("-")]
        if all(els) and all(re.fullmatch(r"[A-Z][a-z]?", e) for e in els):
            return dict(kind="chemsys", value="-".join(sorted(set(els))))
        return None
    t = t.translate(str.maketrans("₀₁₂₃₄₅₆₇₈₉", "0123456789"))
    f = _smart_formula(t)
    if f and re.fullmatch(r"([A-Z][a-z]?\d*(\.\d+)?|\(|\)\d*)+", f):
        try:
            from pymatgen.core import Composition
            Composition(f)
            return dict(kind="formula", value=f)
        except Exception:
            return None
    return None


@app.get("/api/search")
def search(q: str = Query("", max_length=60)):
    """MP 물질 검색 (AI 없이). 후보는 E_hull(안정한 것) 순, 최대 12개."""
    pq = parse_query(q)
    if not pq:
        raise HTTPException(400, "화학식(GaN, TiO2), 원소계(Ga-N), mp-id(mp-804), 또는 자주 쓰는 물질 이름(질화갈륨)으로 찾아 주세요.")
    key = (pq["kind"], pq["value"], pq.get("via"))
    if key not in _search_cache:
        try:
            if pq["kind"] == "mp":
                docs = mp().mpr.materials.summary.search(material_ids=[pq["value"]], fields=front.SEARCH_FIELDS)
            else:
                docs = mp().mpr.materials.summary.search(**{pq["kind"]: pq["value"]}, fields=front.SEARCH_FIELDS)
        except Exception as e:
            print(f"[search] {q!r} 실패: {type(e).__name__}: {e}")
            raise HTTPException(502, "Materials Project에 연결하지 못했습니다. 잠시 뒤 다시 시도하세요.")
        pin = KO_PIN.get(pq.get("via"))
        docs = sorted(docs, key=lambda d: (str(d.material_id) != pin,
                                           d.energy_above_hull if d.energy_above_hull is not None else 9e9))
        rows = []
        for d in docs[:12]:
            sym = d.symmetry
            rows.append(dict(mp_id=str(d.material_id), formula=d.formula_pretty,
                             spacegroup=sym.symbol if sym else None, sg_number=sym.number if sym else None,
                             system=crystal.crystal_system_ko(sym.number) if sym else None,
                             e_hull=d.energy_above_hull, stable=d.is_stable, theoretical=d.theoretical,
                             nsites=d.nsites, band_gap=d.band_gap, named=str(d.material_id) == pin))
        _search_cache[key] = dict(query=pq, total=len(docs), candidates=rows)
    return _search_cache[key]


@app.get("/api/measure/{mp_id}")
def measure_view(mp_id: str, kind: str = Query(...), zone: str = "0,0,1"):
    """측정 시뮬레이션 결과 (kind = xrd/saed/eels/sem, zone = u,v,w)."""
    raw, digest = mp().get(mp_id)
    if not raw:
        raise HTTPException(404, digest.get("error"))
    try:
        z = [int(x) for x in zone.split(",")]
        return measure.simulate(kind, raw, digest["material_id"], mp().mpr, z)
    except ValueError as e:
        raise HTTPException(400, str(e))


@app.get("/api/molecule/{query}")
def molecule_view(query: str):
    """분자 payload. query = cid-241 / 241 / 영어 이름."""
    q = query.strip()
    try:
        rec, digest = pc().get(cid=q) if q.lower().removeprefix("cid-").isdigit() else pc().get(name=q)
    except Exception as e:      # PubChem 접속 실패 (네트워크·차단)
        raise HTTPException(502, f"PubChem 조회 실패: {type(e).__name__}")
    if not rec:
        raise HTTPException(404, digest.get("error"))
    return crystal.molecule_payload(rec)


@app.get("/")
def index():
    return FileResponse(WEB / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/quest")
@app.get("/quest/")
def quest_index():
    """Meta Quest 앱 (xr/quest를 빌드한 xr/web/quest/). 시작 화면은 /quest/index.html."""
    f = WEB / "quest" / "index.html"
    if not f.exists():
        raise HTTPException(404, "Quest 앱이 빌드되지 않았습니다. xr/quest에서 npm run build 하세요.")
    return FileResponse(f, headers={"Cache-Control": "no-cache"})


@app.get("/.well-known/assetlinks.json")
def assetlinks():
    """Quest 앱(APK)이 이 사이트의 주인임을 확인하는 파일. xr/apk/build_apk.sh가 xr/apk/assetlinks.json을 만든다.
    몰입형 PWA는 이 확인이 실패하면 실행되지 않는다 (Meta PWA 문서)."""
    f = HERE / "apk" / "assetlinks.json"
    if not f.exists():
        raise HTTPException(404, "assetlinks.json이 없습니다. xr/apk/build_apk.sh로 APK를 만들면 생깁니다.")
    return FileResponse(f, media_type="application/json")


app.mount("/", StaticFiles(directory=WEB), name="web")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--preload-stt", action="store_true", help="시작할 때 Whisper 모델을 미리 로딩")
    a = ap.parse_args()
    import socket
    with socket.socket() as s:
        if s.connect_ex(("127.0.0.1", a.port)) == 0:
            sys.exit(f"포트 {a.port}을 이미 다른 프로그램(이전에 켠 서버일 수 있음)이 쓰고 있습니다. "
                     f"그 창을 닫거나 --port 8001 로 실행하세요.")
    if mp(required=False) is None:
        print("안내: MP_API_KEY가 없어 Materials Project 검색은 비활성화됩니다. 분석, 편집, 완화, 포논은 키 없이 동작합니다.", flush=True)
    if a.preload_stt:
        stt()
    import uvicorn
    print(f"\n준비 완료 → 브라우저에서 http://127.0.0.1:{a.port}  (토큰 {'필요' if APP_TOKEN else '없음'})\n", flush=True)
    uvicorn.run(app, host=a.host, port=a.port)


if __name__ == "__main__":
    main()
