"""도핑 종류·전자 수 검증 (엔진: edit.apply_ops → change.summary, 화면 편집 경로 그대로).

실행: .venv\\Scripts\\python tests\\validation\\bench\\run_doping.py [--tag 이름]
결과: results/doping_<tag>.json + 화면 요약 (base / holdout 따로, ambiguous 제외)."""
import argparse
import json

from common import CASES, base_of, load_hosts, save, site_of

import change  # noqa: E402
import edit  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--tag", default="current")
args = ap.parse_args()

C = json.loads((CASES / "doping.json").read_text(encoding="utf-8"))
names = sorted({c[0] for k in ("sub", "vac", "int") for c in C[k]})
S, MPID = load_hosts(names)


def run(host, op):
    base, cell = base_of(S[host])
    ops = [dict(op="supercell", scale=[2, 2, 2])]
    if op[0] == "sub":
        ops.append(dict(op="sub", site=site_of(base, op[1]), root=True, to=op[2]))
    elif op[0] == "vac":
        ops.append(dict(op="vac", site=site_of(base, op[1]), root=True))
    else:
        ops.append(dict(op="insert", el=op[1], frac=[0.371, 0.413, 0.437]))
    if len(cell) * 8 > 380:          # 큰 셀(In2O3 등)은 1×1×1
        ops[0]["scale"] = [1, 1, 1]
    r = edit.apply_ops(base, ops)
    return change.summary(edit.root_structure(base), r["structure"], r["changes"])


def sign(x):
    return 0 if x == 0 else (1 if x > 0 else -1)


rows = []
for kind in ("sub", "vac", "int"):
    for c in C[kind]:
        amb = len(c) > (6 if kind == "sub" else 5) and c[-1] is True
        if kind == "sub":
            host, fr, to, exp, st, why = c[:6]
            label, op = f"{host}: {to}→{fr}", ("sub", fr, to)
        else:
            host, el, exp, st, why = c[:5]
            label, op = (f"{host}: V_{el}", ("vac", el)) if kind == "vac" else (f"{host}: {el}_i", ("int", el))
        try:
            got = run(host, op)["electrons"]
            err = None
        except Exception as e:
            got, err = None, f"{type(e).__name__}: {e}"
        rows.append(dict(kind=kind, label=label, host=host, mp=MPID[host], expect=exp, got=got, set=st, why=why,
                         ambiguous=amb, error=err,
                         type_ok=got is not None and sign(got) == sign(exp), n_ok=got == exp))

save(f"doping_{args.tag}", rows)


def score(sel):
    r = [x for x in rows if sel(x) and not x["ambiguous"]]
    return f"종류 {sum(x['type_ok'] for x in r)}/{len(r)} ({100 * sum(x['type_ok'] for x in r) / max(1, len(r)):.0f}%)  " \
           f"전자 수 {sum(x['n_ok'] for x in r)}/{len(r)} ({100 * sum(x['n_ok'] for x in r) / max(1, len(r)):.0f}%)"


print(f"## 도핑 판정 [{args.tag}]  (ambiguous {sum(x['ambiguous'] for x in rows)}건 제외)")
for st in ("base", "holdout", "holdout2"):
    for k, nm in (("sub", "치환"), ("vac", "공공"), ("int", "삽입")):
        if any(x["set"] == st and x["kind"] == k for x in rows):
            print(f"  {st:7s} {nm}: {score(lambda x: x['set'] == st and x['kind'] == k)}")
print(f"  전체        : {score(lambda x: True)}")
print("틀린 경우:")
for x in rows:
    if not x["n_ok"]:
        tag = " (ambiguous)" if x["ambiguous"] else ""
        print(f"  [{x['set']}] {x['label']:18s} 기대 {x['expect']:+d}  엔진 {x['got'] if x['error'] is None else x['error']}"
              f"  {'종류OK' if x['type_ok'] else '종류X'}  {x['why']}{tag}")
