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

from fastapi import FastAPI, File, Header, HTTPException, Query, Request, UploadFile  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from pydantic import BaseModel  # noqa: E402

WEB = HERE / "web"
APP_TOKEN = os.environ.get("APP_TOKEN", "")

# ---------------------------------------------------------------- 에이전트 확장
XR_SYSTEM = front.SYSTEM + """

XR 화면 규칙 (이 답변은 Meta Quest의 XR 결정구조 뷰어와 함께 나온다):
- get_material로 조회한 물질은 학생 눈앞에 결정구조(단위격자)로 자동 표시된다. "화면에 띄운 구조를 보면" 처럼 화면을 가리키며 설명해도 된다.
- 설명에 도움이 되거나 학생이 요청하면 set_view로 화면을 바꾼다: 대칭 회전축, 거울면, Miller 면 (hkl), 2×2×2 초격자, 결합 표시.
  예) "거울면 보여줘" → set_view(mirrors=true) / "(110)면" → set_view(plane=[1,1,0]) / 소멸규칙 설명 → plane으로 해당 면을 띄운다.
- 사용자 메시지 앞의 [화면: ...]은 지금 화면에 떠 있는 물질이다. "이거", "이 구조"는 그 물질을 뜻한다. 이미 조회한 물질이면 다시 조회하지 않아도 된다.
- 표시된 셀이 primitive면(원자가 많은 구조) 그렇다고 한 번 말한다."""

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
        "plane": {"type": "array", "items": {"type": "integer"}, "minItems": 3, "maxItems": 3,
                  "description": "Miller 지수 [h,k,l] (각 -3~3). 면을 숨기려면 [0,0,0]"},
        "spin": {"type": "boolean", "description": "자동 회전"}}}},
]


class XRAgent(front.Agent):
    """front.Agent에 결정구조 payload 생성과 set_view 도구를 더한 것."""

    def __init__(self, mp):
        super().__init__(mp)
        self.structures = {}     # mp_id -> payload (이 세션에서 조회한 것)
        self.turn_structs, self.turn_view = [], {}

    def tool(self, name, args):
        if name == "set_view":
            v = {k: args[k] for k in ("mp_id", "cell", "bonds", "supercell", "axes", "mirrors", "plane", "spin")
                 if k in args}
            if "mp_id" in v and v["mp_id"] not in self.structures:
                return {"error": f"{v['mp_id']}는 아직 조회하지 않았습니다. 먼저 get_material."}, None
            if "plane" in v:
                v["plane"] = [max(-3, min(3, int(x))) for x in v["plane"]][:3]
            self.turn_view.update(v)
            return {"ok": True, "applied": v}, None
        res, mp_id = super().tool(name, args)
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

    def ask_xr(self, text, context=None):
        self.turn_structs, self.turn_view = [], {}
        prefix = ""
        if context and context.get("formula"):
            prefix = f"[화면: {context.get('name') or context['formula']} {context.get('mp', '')} 표시 중]\n"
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
