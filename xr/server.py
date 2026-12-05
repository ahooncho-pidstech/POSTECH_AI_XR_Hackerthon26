"""Crystal XR 서버: XR 웹앱 서빙 + Claude 에이전트 + Materials Project + Whisper STT.

    ..\\.venv\\Scripts\\python server.py            # http://localhost:8000
    ..\\.venv\\Scripts\\python server.py --port 8000 --host 0.0.0.0

API 키(ANTHROPIC_API_KEY, MP_API_KEY)는 서버에만 있고 APK/웹앱에는 들어가지 않는다.
APP_TOKEN 환경변수를 설정하면 모든 /api 요청에 X-App-Token 헤더(또는 ?token=)가 필요하다
(서버를 터널 등으로 외부에 열 때 남이 키를 쓰지 못하게).
"""
import argparse, json, os, sys, tempfile, threading, time, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))           # front.py
if __name__ == "__main__":
    print("Crystal XR 서버 시작 중… (라이브러리 로딩에 20초쯤 걸립니다)", flush=True)

import front                                    # noqa: E402  (load_dotenv, MP, Agent, STT)
import crystal                                  # noqa: E402
import builder                                  # noqa: E402

from fastapi import FastAPI, File, Form, Header, HTTPException, Query, Request, UploadFile  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from pydantic import BaseModel  # noqa: E402

WEB = HERE / "web"
APP_TOKEN = os.environ.get("APP_TOKEN", "")

# ---------------------------------------------------------------- 에이전트 확장
XR_SYSTEM = front.SYSTEM + """

XR 화면 규칙 (이 답변은 Meta Quest의 XR 결정구조 뷰어와 함께 나온다):
- get_material로 조회한 물질은 학생 눈앞에 결정구조(단위격자)로 자동 표시된다. "화면에 띄운 구조를 보면" 처럼 화면을 가리키며 설명해도 된다.
- 설명에 도움이 되거나 학생이 요청하면 set_view로 화면을 바꾼다: 대칭 회전축, 거울면, 배위 다면체, Miller 면 (hkl), 2×2×2 초격자, 결합 표시.
  예) "다면체로 보여줘"/"TiO6 팔면체" → set_view(polyhedra=true) / "거울면 보여줘" → set_view(mirrors=true) / "(110)면" → set_view(plane=[1,1,0]) / 소멸규칙 설명 → plane으로 해당 면을 띄운다.
- 사용자 메시지 앞의 [화면: ...]은 지금 화면에 떠 있는 물질이다. "이거", "이 구조"는 그 물질을 뜻한다. 이미 조회한 물질이면 다시 조회하지 않아도 된다.
- 표시된 셀이 primitive면(원자가 많은 구조) 그렇다고 한 번 말한다.
- [모드: 수업]이면 학부생 눈높이로 개념(대칭, 면, 회절 조건)을 화면과 연결해 설명한다. [모드: 연구]면 대학원 연구자 기준으로 짧게, 숫자·모델의 한계·다음에 할 계산(완화, 수렴 확인 등)을 중심으로 답한다.

연구용 구조 도구 (모든 구조는 id로 가리킨다: MP는 mp-id, 업로드는 upload1, 만든 구조는 mp-149/defect1 같은 id):
- make_supercell / make_defect / make_slab은 기존 구조(base)에서 새 구조를 만들어 화면에 띄운다.
  예) "Si에 P 도핑" → make_defect(base=Si의 mp-id, substitutions=[{from:Si,to:P}]) / "Pt(111) 표면에 CO" → make_slab(miller=[1,1,1], adsorbate=CO)
  base 물질을 아직 조회하지 않았으면 먼저 search_materials → get_material로 가져온다.
- 만든 구조는 원자를 기하학적으로 놓기만 한 모델이다. 구조 완화(DFT relaxation)를 하지 않았으므로 실제 결함·표면에서는 원자 위치가 달라진다고 한 번 밝힌다.
  농도·원자 수·층 수 같은 숫자는 도구 결과에서만 말한다.
- xrd_pattern은 Cu Kα 분말 XRD 피크와 (hkl)을 계산하고 화면에 패턴을 띄운다. 피크를 설명할 때 set_view(plane=[h,k,l])로 그 면을 함께 보여 준다.
- make_moire는 꼬인 이중층(그래핀·hBN·MoS₂)을 띄운다. 학생이 각도를 직접 돌려 보며 무늬 주기가 바뀌는 것을 보게 한다.
  각도를 바꿔 달라고 하면 set_view(twist=각도). 층간 구조 완화(재구성)는 넣지 않은 단순 겹침 모델이라고 한 번 밝힌다.
- analyze_structure는 업로드·생성 구조의 대칭, 밀도, 배위수, 너무 가까운 원자쌍을 계산한다. 사용자가 파일을 올리면 이 결과로 해석하고, 이상한 점(너무 가까운 원자쌍, 낮은 대칭)이 있으면 짚어 준다."""

XR_TOOLS = front.TOOLS + [{
    "name": "set_view",
    "description": "XR 뷰어 표시 옵션을 바꾼다. 바꿀 항목만 넣는다.",
    "input_schema": {"type": "object", "properties": {
        "mp_id": {"type": "string", "description": "보여줄 물질 (이미 get_material로 조회한 것). 생략하면 현재 물질"},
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
        "twist": {"type": "number", "description": "모아레 구조의 꼬임각(도)을 바꾼다"}}}},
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

    def __init__(self, mp):
        super().__init__(mp)
        self.structures = {}     # id -> payload (이 세션에서 띄운 것)
        self.objs = {}           # id -> pymatgen Structure (생성 도구의 원본)
        self.counter = {}
        self.current = None      # 화면에 떠 있는 구조 id (클라이언트 context가 우선)
        self.turn_structs, self.turn_view = [], {}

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

    def _bulk_payload(self, structure, sid, **kw):
        p = crystal.payload(structure, sid, **kw)
        try:
            p["extra"]["xrd"] = builder.xrd_pattern(structure)
        except Exception as e:
            print(f"[xrd] {sid} 실패: {e}")
        return p

    def _obj(self, sid):
        sid = sid or self.current
        if not sid or sid not in self.objs:
            raise builder.BuildError(f"구조 {sid!r}가 없습니다. 먼저 get_material로 조회하거나 파일을 올리세요.")
        return sid, self.objs[sid]

    def add_upload(self, filename, data):
        s = builder.load_file(filename, data)
        sid = self._new_id(None, "upload")
        p = self._bulk_payload(s, sid, name=Path(filename).name, source=f"업로드: {Path(filename).name}",
                               standardize=False, kind="upload")
        return self._show(p, s), builder.analyze(s)

    # ---- 도구
    def tool(self, name, args):
        try:
            return self._xr_tool(name, args)
        except builder.BuildError as e:
            return {"error": str(e)}, None
        except Exception as e:
            return {"error": f"{type(e).__name__}: {e}"}, None

    def _xr_tool(self, name, args):
        if name == "set_view":
            v = {k: args[k] for k in ("cell", "bonds", "supercell", "axes", "mirrors", "polyhedra", "plane", "spin", "xrd", "twist")
                 if k in args}
            sid = args.get("id") or args.get("mp_id")
            if sid:
                if sid not in self.structures:
                    return {"error": f"{sid}는 아직 띄운 적이 없습니다. 먼저 get_material 또는 생성 도구."}, None
                v["mp_id"] = sid
                self.current = sid
            if "plane" in v:
                v["plane"] = [max(-3, min(3, int(x))) for x in v["plane"]][:3]
            self.turn_view.update(v)
            return {"ok": True, "applied": v}, None

        if name == "make_supercell":
            base, s = self._obj(args.get("base"))
            sc, scale = builder.make_supercell(s, args["scale"])
            sid = self._new_id(base, "super")
            p = crystal.payload(sc, sid, name=f"{sc.composition.reduced_formula} {'×'.join(map(str, scale))} 초격자",
                                standardize=False, kind="supercell", bonds=builder.parent_bonds(s),
                                source=self.structures.get(base, {}).get("source", ""))
            self._show(p, sc)
            return dict(id=sid, scale=scale, nsites=len(sc), formula=sc.composition.formula), None

        if name == "make_defect":
            base, s = self._obj(args.get("base"))
            d = builder.make_defect(s, args.get("supercell") or (2, 2, 2), args.get("vacancies") or (),
                                    args.get("substitutions") or ())
            st, sid = d["structure"], self._new_id(base, "defect")
            n_parent = len(builder.conventional(s)) * int(__import__("numpy").prod(d["scale"]))
            label = ", ".join(f"{c['element']}→{c['new']}" if c["kind"] == "치환" else f"{c['element']} 공공"
                              for c in d["changes"])
            p = crystal.payload(st, sid, name=f"{s.composition.reduced_formula} 결함 ({label})", standardize=False,
                                kind="defect", highlight=d["highlight"], bonds=d["bonds"],
                                extra=dict(vacancies=d["vacancy_frac"], changes=d["changes"]),
                                source=self.structures.get(base, {}).get("source", ""))
            self._show(p, st)
            return dict(id=sid, supercell=d["scale"], parent_sites=n_parent, nsites=len(st),
                        formula=st.composition.formula, changes=d["changes"],
                        concentration_percent=round(100 * len(d["changes"]) / n_parent, 2),
                        note="기하학적 모델 (구조 완화 안 함)"), None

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
            sid, s = self._obj(args.get("id"))
            return dict(id=sid, **builder.analyze(s)), None

        res, mp_id = super().tool(name, args)
        if name == "get_material" and mp_id:
            try:
                if mp_id not in self.structures:
                    raw, _ = self.mp.get(mp_id)
                    obj = __import__("pymatgen.core", fromlist=["Structure"]).Structure.from_dict(raw["structure"])
                    p = self._bulk_payload(obj, mp_id, props=crystal.props_from_raw(raw))
                    self.objs[mp_id] = obj
                else:
                    p = self.structures[mp_id]
                self._show(p)
                res = dict(res, xr_display=f"{p['cell_kind']} 셀 {len(p['species'])}원자로 화면에 표시됨")
            except Exception as e:
                res = dict(res, xr_display=f"구조 표시 실패: {type(e).__name__}: {e}")
        return res, mp_id

    def ask_xr(self, text, context=None):
        self.turn_structs, self.turn_view = [], {}
        prefix = ""
        if context:
            cid = context.get("id") or context.get("mp")
            if cid in self.structures:
                self.current = cid
            if context.get("formula"):
                prefix = f"[화면: {context.get('name') or context['formula']} (id {cid or '-'}) 표시 중]\n"
            if context.get("mode") in ("class", "research"):
                prefix = f"[모드: {'수업' if context['mode'] == 'class' else '연구'}]" + prefix
        out = self.ask(prefix + text)
        show = self.turn_view.get("mp_id") or (self.turn_structs[-1]["mp"] if self.turn_structs else None)
        return dict(answer=out["answer"], followups=out["followups"], structures=self.turn_structs,
                    show=show, view={k: v for k, v in self.turn_view.items() if k != "mp_id"})


# Agent 모듈 상수를 XR용으로 교체 (front.Agent.ask가 모듈 전역 SYSTEM/TOOLS를 쓴다)
front.SYSTEM, front.TOOLS = XR_SYSTEM, XR_TOOLS

# ---------------------------------------------------------------- 상태
_mp = None
_sessions = {}          # session id -> (XRAgent, lock, last_used)
_stt = None
_stt_lock = threading.Lock()


def mp():
    global _mp
    if _mp is None:
        _mp = front.MP()
    return _mp


def session(sid):
    now = time.time()
    for k in [k for k, (_, _, t) in _sessions.items() if now - t > 6 * 3600]:
        _sessions.pop(k, None)
    if sid not in _sessions:
        _sessions[sid] = (XRAgent(mp()), threading.Lock(), now)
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


@app.middleware("http")
async def token_guard(request: Request, call_next):
    if APP_TOKEN and request.url.path.startswith("/api/") and request.url.path != "/api/health":
        tok = request.headers.get("x-app-token") or request.query_params.get("token")
        if tok != APP_TOKEN:
            return JSONResponse({"error": "invalid token"}, status_code=401)
    return await call_next(request)


class AskBody(BaseModel):
    text: str
    session: str | None = None
    context: dict | None = None


@app.get("/api/health")
def health():
    return {"ok": True, "model": front.MODEL, "token_required": bool(APP_TOKEN)}


@app.post("/api/ask")
def ask(body: AskBody):
    sid = body.session or uuid.uuid4().hex
    ag, lock = session(sid)
    if not lock.acquire(timeout=120):
        raise HTTPException(429, "이전 질문을 처리 중입니다.")
    try:
        t0 = time.time()
        res = ag.ask_xr(body.text.strip(), body.context)
        print(f"[ask] {sid[:6]} {time.time() - t0:.1f}s  {body.text[:40]!r} → show={res['show']} view={res['view']}")
        return dict(res, session=sid)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(502, f"{type(e).__name__}: {e}")
    finally:
        lock.release()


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
            return dict(answer="", followups=[], structures=[p], show=p["mp"], view={}, analysis=analysis,
                        session=sid)
        try:
            res = ag.ask_xr(f"방금 구조 파일 {Path(file.filename or '').name}을(를) 올렸다 (id {p['mp']}). "
                            f"analyze_structure로 확인하고 어떤 구조인지 해석해줘.",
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
                            extra=dict(vacancies=r["vacancy_frac"], changes=r["changes"],
                                       edit=dict(root=root, ops=req.ops, scale=r["scale"])))
        ag._show(p, st)          # AI에게 물어볼 때 이 구조를 id로 가리킬 수 있게 세션에 등록
        ag.turn_structs = []
        print(f"[edit] {sid[:6]} {root} ops {len(req.ops)} → {pid} {len(st)}원자")
        return dict(structure=p, session=sid)
    finally:
        lock.release()


@app.get("/api/structure/{mp_id}")
def structure(mp_id: str):
    raw, digest = mp().get(mp_id)
    if not raw:
        raise HTTPException(404, digest.get("error"))
    return crystal.from_raw(raw, digest["material_id"])


@app.get("/")
def index():
    return FileResponse(WEB / "index.html", headers={"Cache-Control": "no-cache"})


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
    mp()
    if a.preload_stt:
        stt()
    import uvicorn
    print(f"\n준비 완료 → 브라우저에서 http://127.0.0.1:{a.port}  (토큰 {'필요' if APP_TOKEN else '없음'})\n", flush=True)
    uvicorn.run(app, host=a.host, port=a.port)


if __name__ == "__main__":
    main()
