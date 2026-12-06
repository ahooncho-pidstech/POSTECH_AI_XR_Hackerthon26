"""기본 구조(presets.json)의 측정·셀 분석·포논 결과를 미리 계산해 xr/web/offline/ 에 둔다.

서버가 꺼져 있거나 잠든 동안에도 앱(웹·휴대폰·Quest APK)이 기본 구조의 모든 탭을 보여 줄 수 있게 한다.
결과가 서버와 똑같도록 실행 중인 서버에 실제로 요청해서 받은 답을 그대로 저장한다.

    .venv/bin/python xr/server.py --port 8000          # 다른 창에서 (MP 키, 포논은 MLIP 필요)
    .venv/bin/python xr/make_offline.py http://localhost:8000 [--no-phonon]

만드는 것: offline/index.json (종류 → 키 → 파일 이름) 과 결과 파일들.
  measure  키 = 화면의 measKey "mp-149|saed|0,0,1" (agent.js measKey와 같은 규칙)
  analyze  키 = 구조 id (mp 필드)
  phonon   키 = 구조 id. 원자 48개 이하만 (calc.js LIMIT.phonon)
측정 코드나 presets.json을 바꾸면 다시 만든다.
"""
import argparse, json, re, sys, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

WEB = Path(__file__).resolve().parent / "web"
OUT = WEB / "offline"
PHONON_MAX = 48                   # calc.js LIMIT.phonon 과 같게


def call(base, path, body=None, timeout=900):
    data = json.dumps(body).encode() if body is not None else None
    req = Request(base + path, data=data, headers={"Content-Type": "application/json"} if data else {})
    try:
        with urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())
    except HTTPError as e:
        print(f"   실패 {path}: HTTP {e.code} {e.read()[:200]!r}")
        return None
    except (URLError, TimeoutError) as e:
        print(f"   실패 {path}: {e}")
        return None


def fname(kind, key):
    return kind + "/" + re.sub(r"[^A-Za-z0-9._-]+", "_", key) + ".json"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("server")
    ap.add_argument("--no-phonon", action="store_true")
    a = ap.parse_args()
    base = a.server.rstrip("/")
    h = call(base, "/api/health")
    if not h or not h.get("ok"):
        sys.exit("서버에 연결할 수 없습니다.")
    presets = json.loads((WEB / "presets.json").read_text(encoding="utf-8"))
    index = {"made": time.strftime("%Y-%m-%d"), "mlip": h.get("mlip"), "measure": {}, "analyze": {}, "phonon": {}}

    def save(kind, key, obj):
        f = fname(kind, key)
        p = OUT / f
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        index[kind][key] = f

    for d in presets:
        mp, kind = d.get("mp", ""), d.get("kind")
        if kind in ("moire", "molecule") or not isinstance(d.get("lattice"), list):
            continue
        print(f"{mp} {d.get('formula')}")
        # 측정 (MP 결정만, XRD는 화면이 직접 계산)
        if re.fullmatch(r"mp-[0-9a-z]+", mp):
            for mk in ("eels", "sem"):
                r = call(base, f"/api/measure/{mp}?kind={mk}")
                if r is not None:
                    save("measure", f"{mp}|{mk}|", r)
            first = call(base, f"/api/measure/{mp}?kind=saed&zone=0,0,1")
            if first is not None:
                save("measure", f"{mp}|saed|0,0,1", first)
                for z in first.get("zones") or []:
                    zs = ",".join(str(int(v)) for v in z)
                    if zs == "0,0,1":
                        continue
                    r = call(base, f"/api/measure/{mp}?kind=saed&zone={zs}")
                    if r is not None:
                        save("measure", f"{mp}|saed|{zs}", r)
        b = {k: d.get(k) for k in ("mp", "formula", "source", "kind", "lattice", "species", "frac", "bonds")}
        b["highlight"] = d.get("highlight") or []
        r = call(base, "/api/analyze", {"base": b})
        if r is not None:
            save("analyze", mp, r)
        if not a.no_phonon and h.get("phonon") and len(d.get("species") or []) <= PHONON_MAX:
            t = time.time()
            r = call(base, "/api/phonon", {"base": b})
            if r is not None:
                save("phonon", mp, r)
                print(f"   포논 {time.time() - t:.0f}s")

    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
    n = sum(len(v) for v in index.values() if isinstance(v, dict))
    size = sum(p.stat().st_size for p in OUT.rglob("*.json"))
    print(f"\n완료: 결과 {n}개, {size / 1e6:.1f} MB → {OUT}")


if __name__ == "__main__":
    main()
