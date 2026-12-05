"""치환 후 구조 예측 (relax.py, CHGNet, 셀 고정) 검증: 국소 결합 길이를 문헌 EXAFS/DFT 값과 비교.

실행 (저장소 루트에서, chgnet 필요: requirements-relax.txt): .venv\\Scripts\\python tests\\validation\\validate_relax.py
문헌값은 대표값이며 원 논문을 다시 확인하지 않았다 (보고서 '한계와 주의')."""
import sys, time
from pathlib import Path
exec((Path(__file__).resolve().parent / "validate_sub.py").read_text(encoding="utf-8").split("# ---------- A.")[0])
import numpy as np, warnings
warnings.filterwarnings("ignore")
import relax
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

for h in ("TiO2", "ZnO", "GaAs", "Si"):
    print(h, S[h].composition.reduced_formula, SpacegroupAnalyzer(S[h]).get_space_group_symbol(), len(S[h]))

def host_bond(cell, a, b):
    best = 9
    for i, x in enumerate(cell):
        if x.specie.symbol != a: continue
        for j, y in enumerate(cell):
            if y.specie.symbol == b:
                d = cell.lattice.get_distance_and_image(x.frac_coords, y.frac_coords)[0]
                if 0.1 < d < best: best = d
    return best

# (host, op, scale, 문헌값 Å 또는 부호, 허용, 근거)
SUB = [
    ("Si", ("sub", "Si", "C"), (2, 2, 2), 2.01, 0.04, "C–Si: DFT 1.98–2.05 Å"),
    ("Si", ("sub", "Si", "B"), (2, 2, 2), 2.07, 0.05, "B–Si: DFT 2.02–2.12 Å"),
    ("Si", ("sub", "Si", "P"), (2, 2, 2), 2.35, 0.03, "P–Si: DFT ≈ Si–Si (2.33–2.37)"),
    ("Si", ("sub", "Si", "Ge"), (2, 2, 2), 2.38, 0.02, "Ge–Si: EXAFS (Aubry 1999) 2.37–2.39"),
    ("Si", ("sub", "Si", "As"), (2, 2, 2), 2.41, 0.03, "As–Si: EXAFS/DFT ~2.40–2.43"),
    ("Si", ("sub", "Si", "Sb"), (2, 2, 2), 2.56, 0.05, "Sb–Si: EXAFS/DFT ~2.52–2.60"),
    ("GaAs", ("sub", "Ga", "In"), (2, 2, 2), 2.59, 0.02, "In–As: EXAFS (Mikkelsen&Boyce 1982) ≈2.59 dilute"),
    ("GaAs", ("sub", "Ga", "Al"), (2, 2, 2), 2.45, 0.02, "Al–As: EXAFS ≈ 2.44–2.45"),
]
VAC = [  # 이웃이 안(−)/밖(+)으로
    ("Si", ("vac", "Si"), (2, 2, 2), -1, "V_Si 중성: 이웃 안쪽 이완 (DFT)"),
    ("ZnO", ("vac", "O"), (3, 3, 2), -1, "V_O 중성: Zn 이웃 ~−12% 안쪽 (Janotti&Van de Walle 2005)"),
    ("TiO2", ("vac", "O"), (2, 2, 3), +1, "V_O 중성 루타일: Ti 이웃 밖으로 (DFT)"),
]

def norm_bond(a, b):  # 모체 결합 PBE 과대평가 보정: 문헌 실험 모체 결합 / 엔진 모체 결합
    return a / b

EXP_HOST = {"Si": 2.352, "GaAs": 2.448}
print("\n## D. 치환 후 국소 구조 (CHGNet 완화, 셀 고정)")
print(f"{'case':10s} {'모체':>6s} {'완화 전':>7s} {'완화 후':>7s} {'보정 후':>7s} {'문헌':>6s} {'오차':>7s} 판정  걸음 시간")
res = []
for host, op, sc, ref, tol, why in SUB:
    _, cell, r, d = run(host, [op], sc)
    st = r["structure"]
    t0 = time.time()
    s1, info = relax.relax(st, r["highlight"], r["vacancy_frac"])
    dt = time.time() - t0
    p = info["pairs"][0]
    hb = host_bond(cell, op[1] if host == "Si" else "Ga", "Si" if host == "Si" else "As")
    corr = p["after"] * EXP_HOST[host] / hb       # 모체 격자 오차만큼 비례 보정
    err = corr - ref
    ok = abs(err) <= tol
    res.append(ok)
    print(f"{host}:{op[2]:4s} {hb:6.3f} {p['before']:7.3f} {p['after']:7.3f} {corr:7.3f} {ref:6.2f} {err:+7.3f} {'OK ' if ok else 'NG '}  {info['steps']:3d} {dt:5.1f}s  {why}")
for host, op, sc, sgn, why in VAC:
    _, cell, r, d = run(host, [op], sc)
    st = r["structure"]
    t0 = time.time()
    s1, info = relax.relax(st, r["highlight"], r["vacancy_frac"])
    dt = time.time() - t0
    p = info["pairs"][0]
    rel = (p["after"] - p["before"]) / p["before"] * 100
    ok = np.sign(rel) == sgn and abs(rel) > 0.5
    res.append(ok)
    print(f"{host}:V_{op[1]:3s} 이웃 {p['label']} n={p['n']} {p['before']:.3f} → {p['after']:.3f} ({rel:+.1f}%)  기대 {'안' if sgn < 0 else '밖'}  {'OK' if ok else 'NG'}  {info['steps']}걸음 {dt:.1f}s  ΔE {info['de']:.3f} eV  — {why}")
print(f"\n구조 예측 통과: {sum(res)}/{len(res)}")
