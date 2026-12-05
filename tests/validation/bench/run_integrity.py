"""편집 엔진 무결성 + AI 경로/화면 경로 일치 (모델 계산 없음, 수 초).

1) 누른 원자(root) → 초격자의 같은 직교좌표 원자 (모든 모체 × 모든 자리 × 초격자 3종)
2) 재현성 (같은 ops 두 번) / 되돌리기 (마지막 op 빼면 원자 하나 더) / 공공 뒤 강조 번호
3) AI 도구 make_defect(실제 server.XRAgent 코드) 농도 = 실제 초격자 원자당, 화면 편집 경로와 같은 원자 수
실행: .venv\\Scripts\\python tests\\validation\\bench\\run_integrity.py"""
import numpy as np

from common import HOSTS, base_of, load_hosts, save

import edit  # noqa: E402

S, MPID = load_hosts()
out = dict(mapping_fail=[], checks={})

for h in HOSTS:
    base, cell = base_of(S[h])
    for i in range(len(base["species"])):
        for sc in ([2, 2, 2], [3, 1, 2], [1, 1, 1]):
            if len(cell) * np.prod(sc) > 400:
                continue
            r = edit.apply_ops(base, [dict(op="supercell", scale=sc), dict(op="sub", site=i, root=True, to="Xe")])
            st, j = r["structure"], r["changes"][0]["site"]
            if not np.allclose(st[j].coords, cell[i].coords, atol=1e-4):
                out["mapping_fail"].append(dict(host=h, site=i, scale=sc, d=round(float(np.linalg.norm(st[j].coords - cell[i].coords)), 3)))
n_map = sum(len(base_of(S[h])[0]["species"]) for h in HOSTS) * 3
print(f"1) 누른 원자 매핑: 실패 {len(out['mapping_fail'])}건 (약 {n_map}건 중)")
for x in out["mapping_fail"][:10]:
    print("   ", x)

base, cell = base_of(S["TiO2"])
ops = [dict(op="supercell", scale=[2, 2, 2]), dict(op="vac", site=0), dict(op="sub", site=5, to="Nb"), dict(op="vac", site=3)]
a, b = edit.apply_ops(base, ops), edit.apply_ops(base, ops)
und = edit.apply_ops(base, ops[:-1])
out["checks"] = dict(reproducible=a["structure"] == b["structure"],
                     undo=len(und["structure"]) == len(a["structure"]) + 1,
                     highlight_after_vac=all(a["structure"][k].specie.symbol == "Nb" for k in a["highlight"]))
print(f"2) 재현성 {out['checks']['reproducible']}  되돌리기 {out['checks']['undo']}  공공 뒤 강조 {out['checks']['highlight_after_vac']}")

# 3) AI 경로: 실제 서버 코드 (API 호출 없이 도구 함수만)
import server  # noqa: E402
ag = server.XRAgent(mp=None)
rows = []
for h, fr, to in [("Si", "Si", "P"), ("GaN", "Ga", "Mg"), ("TiO2", "Ti", "Nb"), ("ZnO", "Zn", "Al"), ("SrTiO3", "Ti", "Nb")]:
    ag.structures[MPID[h]] = dict(kind="bulk", mp=MPID[h], source="Materials Project")
    ag.objs[MPID[h]] = S[h]
    res, _ = ag.tool("make_defect", dict(base=MPID[h], substitutions=[{"from": fr, "to": to}]))
    if "error" in res:
        rows.append(dict(case=f"{h}:{to}", error=res["error"]))
        print(f"3) {h}:{to} 오류 {res['error']}")
        continue
    true = round(100 / res["nsites"], 2)
    base, cell = base_of(S[h])
    screen = len(cell) * 8
    ok = abs(res["concentration_percent"] - true) < 0.01 and res["nsites"] == screen
    rows.append(dict(case=f"{h}:{to}", reported=res["concentration_percent"], true=true, nsites=res["nsites"], screen_nsites=screen, ok=ok))
    print(f"3) AI {h}:{to}  보고 {res['concentration_percent']}%  실제 {true}%  원자 {res['nsites']} (화면 경로 {screen})  {'OK' if ok else 'FAIL'}")
out["ai_path"] = rows
save("integrity", out)
