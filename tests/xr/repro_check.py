"""재현성 검사: AI 없는 계산 API를 같은 입력으로 두 번 (서로 다른 세션으로) 불러 결과가 같은지 본다.
python tests/xr/repro_check.py http://localhost:8011
같음 = 모든 값이 완전히 같음. 다르면 가장 크게 다른 숫자와 그 위치를 보여 준다.
"""
import json, sys, time, urllib.request, urllib.error

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000").rstrip("/")
P = json.load(open("xr/web/presets.json", encoding="utf-8"))
pre = {d.get("key"): d for d in P}


def call(path, body=None):
    req = urllib.request.Request(BASE + path, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    t = time.time()
    try:
        r = json.loads(urllib.request.urlopen(req, timeout=600).read())
    except urllib.error.HTTPError as e:
        r = {"_http": e.code, "_detail": e.read().decode()[:200]}
    return r, time.time() - t


SKIP = {"seconds", "session", "time", "elapsed"}       # 걸린 시간 등은 비교하지 않는다


def diff(a, b, at=""):
    """(다른 곳 수, 가장 큰 숫자 차이, 그 위치, 숫자 아닌 다른 곳 예)"""
    if isinstance(a, dict) and isinstance(b, dict):
        n, m, w, ex = 0, 0.0, "", []
        for k in set(a) | set(b):
            if k in SKIP: continue
            if k not in a or k not in b: n += 1; ex.append(f"{at}.{k} 한쪽에만"); continue
            r = diff(a[k], b[k], f"{at}.{k}"); n += r[0]; ex += r[3]
            if r[1] > m: m, w = r[1], r[2]
        return n, m, w, ex
    if isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b): return 1, 0.0, "", [f"{at} 길이 {len(a)}≠{len(b)}"]
        n, m, w, ex = 0, 0.0, "", []
        for i, (x, y) in enumerate(zip(a, b)):
            r = diff(x, y, f"{at}[{i}]"); n += r[0]; ex += r[3]
            if r[1] > m: m, w = r[1], r[2]
        return n, m, w, ex
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        d = abs(a - b)
        return (1 if d > 0 else 0), d, at, []
    return (0, 0.0, "", []) if a == b else (1, 0.0, "", [f"{at}: {str(a)[:40]} ≠ {str(b)[:40]}"])


def base(d):
    return {k: d[k] for k in ("mp", "formula", "source", "kind", "lattice", "species", "frac", "bonds", "highlight", "name") if k in d}


cases = []
for key in ["Si", "TiO2", "NaCl", "SrTiO3", "ZnO"]:
    b = base(pre[key])
    cases += [
        (f"{key} 셀 분석", "/api/analyze", {"base": b}),
        (f"{key} 측정 XRD", f"/api/measure/{pre[key]['mp']}?kind=xrd", None),
        (f"{key} 측정 TEM [001]", f"/api/measure/{pre[key]['mp']}?kind=saed&zone=0,0,1", None),
        (f"{key} 측정 EELS", f"/api/measure/{pre[key]['mp']}?kind=eels", None),
        (f"{key} 편집 2x2x2 + 치환", "/api/edit", {"base": b, "ops": [{"op": "supercell", "scale": [2, 2, 2]}, {"op": "sub", "site": 0, "to": "Ge" if key == "Si" else "Fe", "root": True}]}),
        (f"{key} 편집 규칙 무작위(씨앗 7)", "/api/edit", {"base": b, "ops": [{"op": "supercell", "scale": [2, 2, 2]}, {"op": "vac", "sel": {"el": b["species"][-1]}, "count": 2, "mode": "random", "seed": 7}]}),
        (f"{key} 배치 나열 공공 2개", "/api/configs", {"base": b, "sel": {"el": b["species"][-1]}, "op": "vac", "n": 2}),
    ]
cases += [
    ("Si 원자 위치 풀기 (치환 모델)", "/api/relax", "edit:Si 편집 2x2x2 + 치환"),
    ("SrTiO3 배치 나열 치환 2개 (Sr 2개 이상 필요 → 400 이 맞음)", "/api/configs", {"base": base(pre["SrTiO3"]), "sel": {"el": "Sr"}, "op": "sub", "to": "Ca", "n": 2}),
    ("Si 포논", "/api/phonon", {"base": base(pre["Si"])}),
    ("TiO2 포논", "/api/phonon", {"base": base(pre["TiO2"])}),
    ("검색 Ti-O", "/api/search?q=Ti-O", None),
    ("검색 루타일", "/api/search?q=%EB%A3%A8%ED%83%80%EC%9D%BC", None),
]

first = {}
bad = 0
for name, path, body in cases:
    if isinstance(body, str) and body.startswith("edit:"):
        body = {"base": first[body[5:]][0]["structure"]}
    r1, t1 = call(path, body)
    r2, t2 = call(path, body)
    first[name] = (r1, body)
    if "_http" in r1 and "400 이 맞음" in name and r1["_http"] == 400 and r1 == r2:
        print(f"같음  {name}: {r1['_detail'][:60]}"); continue
    if "_http" in r1:
        print(f"!  {name}: HTTP {r1['_http']} {r1['_detail'][:120]}"); bad += 1; continue
    n, m, w, ex = diff(r1, r2)
    if n == 0:
        print(f"같음  {name}  ({t1:.1f}s, {t2:.1f}s)")
    else:
        bad += 1
        print(f"다름  {name}: {n}곳, 가장 큰 숫자 차이 {m:.3g} at {w}  {'; '.join(ex[:3])}")

# 동시 요청: 계산기(MLIP)를 함께 쓰는 포논 둘을 동시에 보내도 따로 보낸 것과 같아야 한다
# (잠금이 없을 때 안정한 TiO2에 허수 모드 3개가 생긴 적이 있다)
import threading
ref = first["TiO2 포논"][0]
got = {}
ts = [threading.Thread(target=lambda k=k, n=n: got.__setitem__(n, call("/api/phonon", {"base": base(pre[k])})[0])) for n, k in [("a", "TiO2"), ("b", "SrTiO3"), ("c", "TiO2")]]
[t.start() for t in ts]; [t.join() for t in ts]
for n in "ac":
    d = diff(ref, got[n])
    bad += d[0] > 0
    print(("같음  " if d[0] == 0 else f"다름  ({d[0]}곳, 최대 {d[1]:.3g}) ") + f"TiO2 포논, SrTiO3 포논과 동시에 ({n})")
print(f"\n{len(cases) + 2}개 중 다름·오류 {bad}개")
