"""validate_sub.py에서 나온 실패의 원인 조사: (1) 누른 원자 → 초격자 위치 매핑 실패 상세, (2) AI 경로(make_defect) 농도 보고.

실행 (저장소 루트에서): .venv\\Scripts\\python tests\\validation\\investigate_failures.py"""
from pathlib import Path
exec((Path(__file__).resolve().parent / "validate_sub.py").read_text(encoding="utf-8").split("# ---------- A.")[0])
import numpy as np, builder

# 1) 매핑 실패 상세
for h in HOSTS:
    base, cell = base_of(h)
    for i in range(len(base["species"])):
        for sc in ([2, 2, 2], [3, 1, 2], [1, 1, 1]):
            r = edit.apply_ops(base, [dict(op="supercell", scale=sc), dict(op="sub", site=i, root=True, to="Xe")])
            st = r["structure"]; j = r["changes"][0]["site"]
            if not np.allclose(st[j].coords, cell[i].coords, atol=1e-6):
                print("MAP", h, i, sc, "root frac", np.round(cell[i].frac_coords, 4), "sc frac", np.round(st[j].frac_coords * sc, 4),
                      "Δcart", np.round(st[j].coords - cell[i].coords, 3))
# 2) AI 경로 농도 보고 (server.py의 n_parent 계산을 그대로 따라 함)
for h, fr, to in [("Si", "Si", "P"), ("GaN", "Ga", "Mg"), ("TiO2", "Ti", "Nb"), ("ZnO", "Zn", "Al")]:
    s = S[h]
    d = builder.make_defect(s, (2, 2, 2), substitutions=[{"from": fr, "to": to}])
    st = d["structure"]
    rep = 100 / (len(builder.conventional(s)) * 8)
    true = 100 / len(st)
    print(f"AI {h}:{to}  MP 셀 {len(s)}원자 → 초격자 {len(st)}원자. 보고 농도 {rep:.2f}%  실제 {true:.2f}% (원자당)")
