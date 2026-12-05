"""에너지 순위 시험: 같은 조성 구조들의 원자당 에너지 차이와 순서를 MP GGA 값과 비교 (cases/energy.json).

실행: .venv\\Scripts\\python tests\\validation\\bench\\run_energy.py --model orb-v3   (처음엔 MP에서 받아 energy_ref.json에 저장)
점수:
  - ΔE MAE: 조성마다 MP 바닥 구조 대비 ΔE (meV/원자)의 모델−MP 평균 절대 오차
  - 바닥 구조: 모델이 가장 낮다고 본 구조가 MP의 바닥 구조와 같은 조성 비율
  - 뚜렷한 바닥 구조: MP 1·2등 차이가 dE_min 이상인 조성만 센 바닥 구조 (흑연 적층·SiC 폴리타입·거울상처럼
    몇 meV 안에 모인 조성은 DFT 잡음이라 뺀다). --rescore로 저장된 결과를 다시 매길 수 있다
  - 쌍 순서: |ΔE_MP| ≥ dE_min(10 meV/원자)인 모든 쌍 중 순서를 맞힌 비율 (그보다 작은 차이는 DFT 잡음 수준이라 뺌)
결과: results/energy_<model>.json"""
import argparse
import itertools
import json
import os
import time

import numpy as np

from common import CASES, HERE, save

ap = argparse.ArgumentParser()
ap.add_argument("--model", default="")
ap.add_argument("--fetch-only", action="store_true")
ap.add_argument("--rescore", action="store_true", help="results/energy_<model>.json을 계산 없이 다시 매김")
args = ap.parse_args()

C = json.loads((CASES / "energy.json").read_text(encoding="utf-8"))
REF = HERE / "energy_ref.json"
U_EL = {"Co", "Cr", "Fe", "Mn", "Mo", "Ni", "V", "W"}


def fetch():
    d = json.loads(REF.read_text()) if REF.exists() else {}
    need = [f for f in C["polymorph"] + C["ordering"] if f not in d]
    if not need:
        return d
    from mp_api.client import MPRester
    with MPRester(os.environ["MP_API_KEY"]) as m:
        for f in need:
            th = m.materials.thermo.search(formula=f, thermo_types=["GGA_GGA+U"],
                                           fields=["material_id", "uncorrected_energy_per_atom", "energy_above_hull"])
            th = [x for x in th if x.energy_above_hull is not None and x.energy_above_hull <= C["max_ehull"]]
            ids = [str(x.material_id) for x in th]
            if not ids:
                d[f] = []
                print(f"[ref] {f}: 없음")
                continue
            sm = {str(x.material_id): x for x in m.materials.summary.search(material_ids=ids, fields=["material_id", "structure", "symmetry"])}
            rows = []
            for x in sorted(th, key=lambda x: x.uncorrected_energy_per_atom):
                s = sm.get(str(x.material_id))
                if s is None or len(s.structure) > C["max_sites"]:
                    continue
                if U_EL & {e.symbol for e in s.structure.composition} and ("O" in f or "F" in f):
                    continue
                rows.append(dict(mp=str(x.material_id), sg=s.symmetry.symbol, n=len(s.structure),
                                 e=float(x.uncorrected_energy_per_atom), ehull=float(x.energy_above_hull),
                                 structure=s.structure.as_dict()))
                if len(rows) >= C["max_per"]:
                    break
            d[f] = rows
            print(f"[ref] {f}: {len(rows)}개 " + ", ".join(f"{r['sg']}({r['n']})" for r in rows))
    REF.write_text(json.dumps(d))
    return d




def summarize(res, sec):
    for x in res["sets"]:
        d = sorted(y["dE_mp"] for y in x["rows"] if y["dE_ml"] is not None)
        x["gs_clear"] = bool(len(d) > 1 and d[1] - d[0] >= 1000 * C["dE_min"])
    S = [x for x in res["sets"] if not np.isnan(x["mae"])]
    G = [x for x in S if x["gs_clear"]]
    res["summary"] = dict(sets=len(S), gs_ok=sum(x["gs_ok"] for x in S), gs_clear_n=len(G), gs_clear_ok=sum(x["gs_ok"] for x in G),
                          pairs=sum(x["pairs"] for x in S), pairs_ok=sum(x["pairs_ok"] for x in S),
                          mae=round(float(np.mean([x["mae"] for x in S])), 1), sec=sec)
    s = res["summary"]
    print(f"→ 바닥 구조 {s['gs_ok']}/{s['sets']} (뚜렷한 것 {s['gs_clear_ok']}/{s['gs_clear_n']})  "
          f"쌍 순서 {s['pairs_ok']}/{s['pairs']}  ΔE MAE {s['mae']} meV/원자  ({s['sec']}s)")
    save(f"energy_{res['model']}", res)


if args.rescore:
    r = json.loads((HERE / "results" / f"energy_{args.model}.json").read_text(encoding="utf-8"))
    summarize(r, r["summary"]["sec"])
    raise SystemExit

D = fetch()
if args.fetch_only or not args.model:
    raise SystemExit

import models  # noqa: E402
from ase.filters import FrechetCellFilter  # noqa: E402
from ase.optimize import FIRE  # noqa: E402
from pymatgen.core import Structure  # noqa: E402
from pymatgen.io.ase import AseAtomsAdaptor  # noqa: E402

AD = AseAtomsAdaptor()
calc = models.get(args.model)
res = dict(model=args.model, note=models.MODELS[args.model][1], sets=[])
T0 = time.time()
for group in ("polymorph", "ordering"):
    print(f"## {group}")
    for f in C[group]:
        rows = D.get(f) or []
        if len(rows) < 2:
            continue
        E = []
        for r in rows:
            a = AD.get_atoms(Structure.from_dict(r["structure"]))
            a.calc = calc
            try:
                FIRE(FrechetCellFilter(a), logfile=None).run(fmax=0.02, steps=300)
                E.append(float(a.get_potential_energy()) / len(a))
            except Exception as e:      # 모델이 못 다루는 원소 등
                E.append(np.nan)
                print(f"  {f} {r['mp']}: 실패 {type(e).__name__}")
        e_mp = np.array([r["e"] for r in rows])
        e_ml = np.array(E)
        ok = ~np.isnan(e_ml)
        if ok.sum() < 2:
            continue
        g = int(np.argmin(e_mp))
        d_mp = 1000 * (e_mp - e_mp[g])
        d_ml = 1000 * (e_ml - e_ml[g])
        pairs = [(i, j) for i, j in itertools.combinations(np.where(ok)[0], 2) if abs(d_mp[i] - d_mp[j]) >= 1000 * C["dE_min"]]
        right = sum((d_mp[i] - d_mp[j]) * (d_ml[i] - d_ml[j]) > 0 for i, j in pairs)
        gs_ok = bool(ok[g] and np.nanargmin(e_ml) == g)
        rest = ok.copy()
        rest[g] = False             # 바닥 구조 자신(ΔE = 0)은 오차 평균에서 뺀다
        item = dict(group=group, formula=f, n=int(ok.sum()), gs_ok=gs_ok, pairs=len(pairs), pairs_ok=int(right),
                    mae=round(float(np.mean(np.abs(d_ml[rest] - d_mp[rest]))) if ok[g] and rest.any() else float("nan"), 1),
                    rows=[dict(mp=r["mp"], sg=r["sg"], dE_mp=round(float(d_mp[k]), 1), dE_ml=None if np.isnan(d_ml[k]) else round(float(d_ml[k]), 1))
                          for k, r in enumerate(rows)])
        res["sets"].append(item)
        print(f"  {f:8s} 바닥 {'OK' if gs_ok else 'NG'}  쌍 {right}/{len(pairs)}  ΔE MAE {item['mae']:5.1f} meV  "
              + "  ".join(f"{x['sg']}:{x['dE_mp']:.0f}/{x['dE_ml'] if x['dE_ml'] is not None else 'x'}" for x in item["rows"]))

summarize(res, round(time.time() - T0))
