"""Crystal XR 서버: XR 웹앱 서빙 + Claude 에이전트 + Materials Project + PubChem + Whisper STT.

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
import recipes                                  # noqa: E402
import measure                                  # noqa: E402

from fastapi import FastAPI, File, Header, HTTPException, Query, Request, UploadFile  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from pydantic import BaseModel  # noqa: E402

WEB = HERE / "web"
APP_TOKEN = os.environ.get("APP_TOKEN", "")

# ---------------------------------------------------------------- 에이전트 확장
XR_SYSTEM = front.SYSTEM + """

XR 화면 규칙 (이 답변은 XR 결정구조·분자 뷰어와 함께 나온다):
- get_material로 조회한 결정은 단위격자로, get_molecule로 조회한 분자는 공-막대 모형(이중·삼중 결합 표시)으로
  학생 눈앞에 자동 표시된다. "화면에 띄운 구조를 보면" 처럼 화면을 가리키며 설명해도 된다.
- 설명에 도움이 되거나 학생이 요청하면 set_view로 화면을 바꾼다: 대칭 회전축, 거울면, Miller 면 (hkl), 2×2×2 초격자, 결합 표시,
  오비탈 (orbitals).
  예) "거울면 보여줘" → set_view(mirrors=true) / "(110)면" → set_view(plane=[1,1,0]) / 소멸규칙 설명 → plane으로 해당 면을 띄운다.
- 오비탈 보기 (분자, 그리고 다이아몬드·흑연·방해석처럼 C·Si·B 골격이 있는 결정):
  orbitals="hybrid": 혼성 오비탈 로브(초록 sp³·노랑 sp²·하늘 sp)가 결합 방향으로 머리를 맞대 겹치는 σ 결합, 보라색 비공유 전자쌍,
    남은 p 오비탈(파랑/빨강 = 위상 +/−), H의 s 오비탈.  "혼성 오비탈", "σ 결합", "오비탈 겹침" → hybrid
  orbitals="pi": p 오비탈만 위상을 맞춰 보여 옆으로 겹치는 π 결합·공액이 보인다.  "π 결합", "공액", "p 오비탈" → pi
  orbitals="mo", mo=k: Hückel π 분자오비탈 ψk (1이 가장 낮은 에너지)를 p 오비탈 크기(계수 크기)와 색(부호)으로. 마디(node)가 보인다.
    "HOMO 보여줘" → get_molecule 결과의 HOMO 번호로 mo를 넣는다. 분자에만 있다.
  orbitals="off": 끄기.
- 증착 과정을 보여 달라고 하면("HfO2 ALD 과정 보여줘", "스퍼터링 원리 보여줘") show_process로 애니메이션을 띄운다.
  ALD는 먼저 search_recipes로 공정을 찾고 그 process_id를 넣는다 (학생이 전구체를 말하면 그 조합, 아니면 문헌이 가장 많은 첫 공정).
  화면: 기판의 -OH 자리에 전구체가 흡착하며 리간드가 부산물로 떨어짐(자기제한) → 퍼지 → 반응물이 남은 리간드를 제거하고 막 한 층 → 퍼지, 반복.
  스퍼터링은 원리 그림이다(Ar⁺ 이온이 타깃을 때려 튀어나온 원자가 기판에 쌓임, 반응성 기체를 주면 반응성 스퍼터링).
  공개 레시피가 없으니 조건 수치 없이 원리 애니메이션이라고 말한다. 화면 애니메이션은 개념도이며 시간·크기는 실제 비율이 아니다.
- 두 물질을 비교하거나 같이 띄워 달라면("루타일이랑 아나타제 같이 보여줘", "벤젠과 피리딘 비교") 둘 다 조회한 뒤
  set_view(mp_id=첫째, compare=둘째)로 나란히 띄운다 (왼쪽 ①=첫째, 오른쪽 ②=둘째). 끄려면 compare="". 표시 옵션은 둘에 같이 적용된다.
- 역격자를 물으면("역격자 보여줘", "k 공간에서 보면?") set_view(reciprocal=true)로 결정 옆에 역격자를 띄운다. 점 하나가 (hkl) 면 한 묶음이고
  G_hkl은 그 면에 수직, |G|=1/d임을 실공간 면과 연결해 설명한다 (plane으로 그 면을 함께 고르면 G 벡터가 표시됨). 소멸 점(구조인자 0)은 회색이다.
  전자회절(saed)과 함께 켜면 정대축에 수직인 0차 라우에 영역이 노랗게 보인다. 역격자 길이는 2π 없는 결정학 관례(1/d)로 말한다.
- 측정 결과를 물으면("XRD 패턴 보여줘", "[110] 정대축 전자회절", "EELS 스펙트럼", "SEM으로 보면 입자 모양은?") simulate_measurement로
  예상 결과를 계산해 차트로 띄운다 (결정만). 특정 피크·회절점·면을 설명할 때는 select_hkl로 그 면을 결정에 표시하고 그 면 위의 원자를 강조,
  EELS 흡수단을 설명할 때는 select_element로 그 원소 원자를 강조한다. 숫자는 결과에서만 인용한다.
  한계를 한 번 밝힌다: XRD·TEM은 운동학적 계산(TEM은 이중회절로 금지 반사가 보일 수 있음), EELS 저손실은 자유전자 추정이고
  코어 손실 모양은 MP의 FEFF 계산 XANES, SEM은 표면 에너지로 만든 Wulff 평형 모양이며 데이터가 없는 물질이 많다. EDS 선 에너지 데이터는 없다.
- 사용자 메시지 앞의 [화면: ...]은 지금 화면에 떠 있는 물질이다. "이거", "이 구조"는 그 물질을 뜻한다. 이미 조회한 물질이면 다시 조회하지 않아도 된다.
- 표시된 셀이 primitive면(원자가 많은 구조) 그렇다고 한 번 말한다."""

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
        "plane": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                  "description": "Miller 지수 [h,k,l] (각 -3~3). 면을 숨기려면 [0,0,0]"},
        "spin": {"type": "boolean", "description": "자동 회전"},
        "compare": {"type": "string", "description": "오른쪽에 나란히 띄울 두 번째 물질 id (이미 조회한 mp-id 또는 cid-…). 비교를 끄려면 \"\""},
        "orbitals": {"type": "string", "enum": ["off", "hybrid", "pi", "mo"],
                     "description": "오비탈 표시: 혼성(σ·비공유쌍·p) / π(p 오비탈) / Hückel π 분자오비탈 / 끄기"},
        "mo": {"type": "integer", "description": "orbitals='mo'일 때 보여줄 ψ 번호 (1부터, 1=가장 낮은 에너지)"},
        "reciprocal": {"type": "boolean", "description": "결정 옆에 역격자(k 공간)를 같은 방향으로 띄우기: 점 = (hkl), 크기 = |F|, 소멸 점은 회색, plane으로 고른 (hkl)의 G 벡터 표시"}}}},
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


class XRAgent(front.Agent):
    """front.Agent에 결정구조 payload 생성과 set_view 도구를 더한 것."""

    def __init__(self, mp, pc=None):
        super().__init__(mp, pc)
        self.structures = {}     # mp_id -> payload (이 세션에서 조회한 것)
        self.turn_structs, self.turn_view, self.turn_process = [], {}, None
        self.screen_mp = ""

    def tool(self, name, args):
        if name == "show_process":
            return self.show_process(args), None
        if name == "simulate_measurement":
            return self.simulate(args), None
        if name == "set_view":
            v = {k: args[k] for k in ("mp_id", "cell", "bonds", "supercell", "axes", "mirrors", "plane", "spin",
                                      "orbitals", "mo", "compare", "reciprocal") if k in args}
            if "mp_id" in v and v["mp_id"] not in self.structures:
                return {"error": f"{v['mp_id']}는 아직 조회하지 않았습니다. 먼저 get_material."}, None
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
        res, mp_id = super().tool(name, args)
        if name == "get_molecule" and mp_id:
            try:
                if mp_id not in self.structures:
                    rec, _ = self.pc.get(cid=mp_id)
                    self.structures[mp_id] = crystal.molecule_payload(rec, name=args.get("name"))
                p = self.structures[mp_id]
                self.turn_structs = [s for s in self.turn_structs if s["mp"] != mp_id] + [p]
                res = dict(res, xr_display=f"분자 원자 {len(p['species'])}개로 화면에 표시됨")
            except Exception as e:
                res = dict(res, xr_display=f"구조 표시 실패: {type(e).__name__}: {e}")
            return res, mp_id
        if name == "get_material" and mp_id:
            try:
                if mp_id not in self.structures:
                    raw, _ = self.mp.get(mp_id)
                    self.structures[mp_id] = crystal.from_raw(raw, mp_id)
                p = self.structures[mp_id]
                self.turn_structs = [s for s in self.turn_structs if s["mp"] != mp_id] + [p]
                res = dict(res, xr_display=f"{p['cell_kind']} 셀 {len(p['species'])}원자로 화면에 표시됨")
            except Exception as e:
                res = dict(res, xr_display=f"구조 표시 실패: {type(e).__name__}: {e}")
        return res, mp_id

    def simulate(self, a):
        mp_id = (a.get("mp_id") or self.screen_mp or "").strip().lower()
        if not mp_id.startswith("mp-"):
            return {"error": "측정 시뮬레이션은 결정(mp-id)만 됩니다. 먼저 get_material로 결정을 조회하세요."}
        try:
            raw, _ = self.mp.get(mp_id)
            if not raw:
                return {"error": f"{mp_id}를 찾지 못했습니다."}
            zone = [int(z) for z in (a.get("zone") or [0, 0, 1])]
            m = measure.simulate(a["kind"], raw, mp_id, self.mp.mpr, zone)
            if mp_id not in self.structures:
                self.structures[mp_id] = crystal.from_raw(raw, mp_id)
            self.turn_structs = [x for x in self.turn_structs if x["mp"] != mp_id] + [self.structures[mp_id]]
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

    def ask_xr(self, text, context=None):
        self.turn_structs, self.turn_view, self.turn_process = [], {}, None
        self.screen_mp = (context or {}).get("mp") or ""
        prefix = ""
        if context and context.get("formula"):
            cmp = context.get("compare") or {}
            also = f", 오른쪽 비교: {cmp.get('name')} {cmp.get('mp', '')}" if cmp.get("mp") else ""
            prefix = f"[화면: {context.get('name') or context['formula']} {context.get('mp', '')} 표시 중{also}]\n"
        out = self.ask(prefix + text)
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


def mp():
    global _mp
    if _mp is None:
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
        _sessions[sid] = (XRAgent(mp(), pc()), threading.Lock(), now)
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
        print(f"[ask] {sid[:6]} {time.time() - t0:.1f}s  {body.text[:40]!r} → show={res['show']} view={res['view']}"
              f"{' process=' + res['process']['method'] if res['process'] else ''}")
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


@app.get("/api/structure/{mp_id}")
def structure(mp_id: str):
    raw, digest = mp().get(mp_id)
    if not raw:
        raise HTTPException(404, digest.get("error"))
    return crystal.from_raw(raw, digest["material_id"])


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
    rec, digest = pc().get(cid=q) if q.lower().removeprefix("cid-").isdigit() else pc().get(name=q)
    if not rec:
        raise HTTPException(404, digest.get("error"))
    return crystal.molecule_payload(rec)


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
