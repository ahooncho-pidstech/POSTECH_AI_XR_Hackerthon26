"""구조 예측 검증: MLIP 하나로 endmember(셀까지 완화, MP DFT 대비)와 local(묽은 결함, 셀 고정, 문헌 대비)을 돈다.

실행: .venv\\Scripts\\python tests\\validation\\bench\\run_structure.py --model 7net-mf-ompa [--rattle 0.05] [--only endmember|local]
      (MACE는 .venv-mace\\Scripts\\python)
결과: results/structure_<model>[_r<rattle>].json"""
import argparse
import json
import time

import numpy as np

from common import CASES, base_of, load_hosts, save, site_of

import edit  # noqa: E402
import models  # noqa: E402
from ase.filters import FrechetCellFilter  # noqa: E402
from ase.optimize import FIRE, LBFGS  # noqa: E402
from pymatgen.io.ase import AseAtomsAdaptor  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--model", required=True)
ap.add_argument("--rattle", type=float, default=0.0, help="완화 전 무작위 흔들기 표준편차 Å (대칭 깨기)")
ap.add_argument("--only", default="")
ap.add_argument("--fmax", type=float, default=0.02)
args = ap.parse_args()

C = json.loads((CASES / "structure.json").read_text(encoding="utf-8"))
need = sorted({c[0] for c in C["endmember"]} | {c[2] for c in C["endmember"]} | {c[0] for c in C["local_sub"]} | {c[0] for c in C["local_vac"]})
S, MPID = load_hosts(need)
AD = AseAtomsAdaptor()
t0 = time.time()
calc = models.get(args.model)
print(f"[{args.model}] 불러오기 {time.time() - t0:.1f}s — {models.MODELS[args.model][1]}")


def relax(s, cell=False, steps=400):
    a = AD.get_atoms(s)
    if args.rattle:
        a.rattle(stdev=args.rattle, seed=1)
    a.calc = calc
    obj = FrechetCellFilter(a) if cell else a
    opt = (FIRE if cell else LBFGS)(obj, logfile=None)
    t = time.time()
    opt.run(fmax=args.fmax, steps=steps)
    return AD.get_structure(a), opt.nsteps, time.time() - t


def nn_bond(s):
    """양이온–음이온 최근접 거리의 평균 (원소가 하나면 모든 최근접)."""
    d = s.distance_matrix + np.eye(len(s)) * 99
    els = [x.specie for x in s]
    xs = {e: e.X for e in set(els)}
    if len(xs) == 1:
        return float(d.min(axis=1).mean())
    xmid = np.mean(list(xs.values()))
    out = []
    for i, e in enumerate(els):
        m = [d[i, j] for j, f in enumerate(els) if (xs[e] < xmid) != (xs[f] < xmid)]
        out.append(min(m))
    return float(np.mean(out))


def shell(s, f, skip=None):
    d = [(s.lattice.get_distance_and_image(f, site.frac_coords)[0], j) for j, site in enumerate(s) if j != skip]
    d = [(x, j) for x, j in d if x > 0.1]
    m = min(x for x, _ in d)
    return [j for x, j in d if x < 1.2 * m]


res = dict(model=args.model, note=models.MODELS[args.model][1], rattle=args.rattle, fmax=args.fmax, endmember=[], local=[])

if args.only in ("", "endmember"):
    print("## endmember (셀까지 완화, MP DFT 대비)")
    print(f"{'case':16s} {'V/원자 오차%':>11s} {'완화 안 함%':>10s} {'결합 오차 Å':>11s} 걸음 시간")
    for parent, swap, target in C["endmember"]:
        _, cell = base_of(S[parent])
        s0 = cell.copy()
        s0.replace_species(swap)
        _, ref = base_of(S[target])
        v_ref = ref.volume / len(ref)
        try:
            s1, n, dt = relax(s0, cell=True)
            ev = 100 * (s1.volume / len(s1) / v_ref - 1)
            e0 = 100 * (s0.volume / len(s0) / v_ref - 1)
            eb = nn_bond(s1) - nn_bond(ref)
            res["endmember"].append(dict(case=f"{parent}→{target}", target_mp=MPID[target], vol_err_pct=round(ev, 2),
                                         unrelaxed_vol_err_pct=round(e0, 2), bond_err=round(eb, 4), steps=n, sec=round(dt, 1)))
            print(f"{parent + '→' + target:16s} {ev:+11.2f} {e0:+10.1f} {eb:+11.3f} {n:4d} {dt:5.1f}s")
        except Exception as e:
            res["endmember"].append(dict(case=f"{parent}→{target}", error=f"{type(e).__name__}: {e}"))
            print(f"{parent}→{target}: 실패 {e}")
    ok = [x for x in res["endmember"] if "error" not in x]
    res["endmember_summary"] = dict(n=len(ok), vol_mae_pct=round(float(np.mean([abs(x["vol_err_pct"]) for x in ok])), 2),
                                    bond_mae=round(float(np.mean([abs(x["bond_err"]) for x in ok])), 4))
    print(f"  → 부피 MAE {res['endmember_summary']['vol_mae_pct']}%  결합 MAE {res['endmember_summary']['bond_mae']} Å  ({len(ok)}건)")

if args.only in ("", "local"):
    print("## local (2×2×2, 셀 고정, 문헌 대비. 결합은 모체 실험/모델 결합 비로 보정)")
    for host, fr, to, ref, tol, why, verified in C["local_sub"]:
        base, cell = base_of(S[host])
        r = edit.apply_ops(base, [dict(op="supercell", scale=[2, 2, 2]), dict(op="sub", site=site_of(base, fr), root=True, to=to)])
        st, i = r["structure"], r["highlight"][0]
        s1, n, dt = relax(st)
        nb = shell(st, st[i].frac_coords, skip=i)
        host_b = np.mean([st.get_distance(i, j) for j in nb])        # 완화 전 = 모체 결합
        b1 = np.mean([s1.get_distance(i, j) for j in nb])
        corr = b1 * C["exp_host_bond"][host] / host_b
        err = corr - ref
        res["local"].append(dict(kind="sub", case=f"{host}:{to}", after=round(float(b1), 4), corrected=round(float(corr), 4),
                                 ref=ref, tol=tol, err=round(float(err), 4), ok=bool(abs(err) <= tol), steps=n, sec=round(dt, 1),
                                 verified=verified))
        print(f"  {host}:{to:3s} 완화 {b1:.3f} 보정 {corr:.3f} 문헌 {ref:.2f} 오차 {err:+.3f} {'OK' if abs(err) <= tol else 'NG'}  {n}걸음 {dt:.1f}s")
    for host, el, sgn, why in C["local_vac"]:
        base, cell = base_of(S[host])
        sc = [2, 2, 2] if len(cell) <= 8 else [2, 2, 1]
        if host == "TiO2":
            sc = [2, 2, 3]
        if host == "ZnO":
            sc = [3, 3, 2]
        r = edit.apply_ops(base, [dict(op="supercell", scale=sc), dict(op="vac", site=site_of(base, el), root=True)])
        st, f = r["structure"], np.array(r["vacancy_frac"][0]["frac"])
        s1, n, dt = relax(st)
        nb = shell(st, f)
        b0 = np.mean([st.lattice.get_distance_and_image(f, st[j].frac_coords)[0] for j in nb])
        b1 = np.mean([s1.lattice.get_distance_and_image(f, s1[j].frac_coords)[0] for j in nb])
        rel = 100 * (b1 / b0 - 1)
        ok = bool(np.sign(rel) == sgn and abs(rel) > 0.5)
        res["local"].append(dict(kind="vac", case=f"{host}:V_{el}", before=round(float(b0), 4), after=round(float(b1), 4),
                                 rel_pct=round(float(rel), 2), expect_sign=sgn, ok=ok, steps=n, sec=round(dt, 1), verified=True))
        print(f"  {host}:V_{el:2s} 이웃 {b0:.3f} → {b1:.3f} ({rel:+.1f}%) 기대 {'안' if sgn < 0 else '밖'} {'OK' if ok else 'NG'}  {n}걸음 {dt:.1f}s")
    loc = res["local"]
    subs = [x for x in loc if x["kind"] == "sub"]
    ver = [x for x in loc if x["verified"]]
    res["local_summary"] = dict(pass_=sum(x["ok"] for x in loc), n=len(loc),
                                verified_pass=sum(x["ok"] for x in ver), verified_n=len(ver),
                                sub_mae=round(float(np.mean([abs(x["err"]) for x in subs])), 4),
                                verified_sub_mae=round(float(np.mean([abs(x["err"]) for x in subs if x["verified"]])), 4))
    s_ = res["local_summary"]
    print(f"  → 출처 확인된 시험 {s_['verified_pass']}/{s_['verified_n']} (치환 MAE {s_['verified_sub_mae']} Å)   "
          f"전체 {s_['pass_']}/{s_['n']} (치환 MAE {s_['sub_mae']} Å)")

tag = args.model + (f"_r{args.rattle}" if args.rattle else "") + (f"_{args.only}" if args.only else "")
save(f"structure_{tag}", res)
print(f"전체 {time.time() - t0:.0f}s")
