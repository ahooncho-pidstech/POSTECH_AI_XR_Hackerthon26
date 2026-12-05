"""치환·공공 엔진 검증: edit.apply_ops → change.summary 를 문헌상 도펀트 거동(test data)과 비교.

실행 (저장소 루트에서): .venv\\Scripts\\python tests\\validation\\validate_sub.py
모체 구조는 mp_structs.json에 저장해 두었다 (없으면 MP_API_KEY로 받아 만든다).
validate_relax.py, investigate_failures.py가 이 파일의 A절 구분 주석 앞부분(준비 코드)을 가져다 쓴다."""
import json, os, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT), str(ROOT / "xr")]
os.chdir(ROOT)
from dotenv import load_dotenv
load_dotenv(ROOT / ".env")
import numpy as np
from pymatgen.core import Structure
import crystal, edit, change, builder

CACHE = Path(__file__).with_name("mp_structs.json")
HOSTS = {"Si": "mp-149", "GaAs": "mp-2534", "GaN": "mp-804", "ZnO": "mp-2133",
         "TiO2": "mp-2657", "CdTe": "mp-406", "NiO": "mp-19009", "Cu2O": "mp-361"}

def load_hosts():
    if CACHE.exists():
        d = json.loads(CACHE.read_text())
    else:
        from mp_api.client import MPRester
        d = {}
        with MPRester(os.environ["MP_API_KEY"]) as m:
            for k, mid in HOSTS.items():
                d[k] = m.get_structure_by_material_id(mid).as_dict()
        CACHE.write_text(json.dumps(d))
    return {k: Structure.from_dict(v) for k, v in d.items()}

S = load_hosts()

def base_of(host):
    cell, _ = crystal.viewer_cell(S[host])
    return dict(lattice=cell.lattice.matrix.tolist(), species=[x.specie.symbol for x in cell],
                frac=cell.frac_coords.tolist(), formula=cell.composition.reduced_formula), cell

def run(host, ops_site, scale=(2, 2, 2)):
    """ops_site: [("sub", from_el, to) | ("vac", el)] — 뿌리 셀에서 해당 원소의 첫 자리를 누른 것처럼."""
    base, cell = base_of(host)
    ops = [dict(op="supercell", scale=list(scale))]
    used = set()
    for k, o in enumerate(ops_site):
        el = o[1]
        i = next(j for j, x in enumerate(base["species"]) if x == el and j not in used)
        used.add(i)
        op = dict(op=o[0], site=i, root=True)
        if o[0] == "sub":
            op["to"] = o[2]
        ops.append(op)
    r = edit.apply_ops(base, ops)
    d = change.summary(edit.root_structure(base), r["structure"], r["changes"])
    return base, cell, r, d

# ---------- A. 도핑 종류 / 전자 수 (문헌 test data) ----------
# (host, from, to, 기대 전자 수(+n / −p), 근거)
CASES = [
    ("Si", "Si", "P", +1, "얕은 도너"), ("Si", "Si", "As", +1, "얕은 도너"), ("Si", "Si", "Sb", +1, "얕은 도너"),
    ("Si", "Si", "B", -1, "얕은 억셉터"), ("Si", "Si", "Al", -1, "억셉터"), ("Si", "Si", "Ga", -1, "억셉터"),
    ("Si", "Si", "Ge", 0, "등전자"), ("Si", "Si", "C", 0, "등전자"),
    ("GaAs", "Ga", "Si", +1, "Si_Ga 도너"), ("GaAs", "As", "Te", +1, "Te_As 도너"), ("GaAs", "As", "Se", +1, "Se_As 도너"),
    ("GaAs", "Ga", "Zn", -1, "Zn_Ga 억셉터 (p-GaAs 표준)"), ("GaAs", "Ga", "Be", -1, "Be_Ga 억셉터 (MBE)"),
    ("GaAs", "Ga", "Mg", -1, "Mg_Ga 억셉터"), ("GaAs", "As", "C", -1, "C_As 억셉터"), ("GaAs", "Ga", "Cd", -1, "Cd_Ga 억셉터"),
    ("GaAs", "Ga", "Mn", -1, "Mn_Ga 억셉터 (GaMnAs)"), ("GaAs", "Ga", "In", 0, "등전자"),
    ("GaN", "Ga", "Si", +1, "Si_Ga 도너"), ("GaN", "Ga", "Ge", +1, "Ge_Ga 도너"), ("GaN", "Ga", "Mg", -1, "Mg_Ga 억셉터 (p-GaN)"),
    ("GaN", "Ga", "Zn", -1, "Zn_Ga 깊은 억셉터"), ("GaN", "N", "O", +1, "O_N 도너"), ("GaN", "N", "C", -1, "C_N 억셉터"),
    ("GaN", "Ga", "In", 0, "등전자 (InGaN)"),
    ("ZnO", "Zn", "Al", +1, "AZO 도너"), ("ZnO", "Zn", "Ga", +1, "GZO 도너"), ("ZnO", "Zn", "In", +1, "IZO 도너"),
    ("ZnO", "O", "F", +1, "F_O 도너"), ("ZnO", "O", "N", -1, "N_O 억셉터"), ("ZnO", "Zn", "Li", -1, "Li_Zn 억셉터"),
    ("ZnO", "Zn", "Cu", -1, "Cu_Zn 억셉터 (Cu⁺)"), ("ZnO", "Zn", "Mg", 0, "등전자 (MgZnO)"), ("ZnO", "Zn", "Cd", 0, "등전자"),
    ("ZnO", "Zn", "Co", 0, "Co²⁺ 등전자"), ("ZnO", "Zn", "Mn", 0, "Mn²⁺ 등전자"),
    ("TiO2", "Ti", "Nb", +1, "Nb_Ti 도너 (TNO)"), ("TiO2", "Ti", "Ta", +1, "Ta_Ti 도너"), ("TiO2", "Ti", "W", +2, "W⁶⁺ 도너"),
    ("TiO2", "Ti", "Fe", -1, "Fe³⁺ 억셉터"), ("TiO2", "Ti", "Cr", -1, "Cr³⁺ 억셉터"), ("TiO2", "Ti", "Al", -1, "Al³⁺ 억셉터"),
    ("TiO2", "O", "N", -1, "N_O 억셉터"), ("TiO2", "O", "F", +1, "F_O 도너"), ("TiO2", "Ti", "Zr", 0, "등전자"),
    ("TiO2", "Ti", "Sn", 0, "등전자"),
    ("CdTe", "Te", "Cl", +1, "Cl_Te 도너"), ("CdTe", "Cd", "In", +1, "In_Cd 도너"), ("CdTe", "Cd", "Cu", -1, "Cu_Cd 억셉터"),
    ("CdTe", "Te", "As", -1, "As_Te 억셉터"), ("CdTe", "Cd", "Zn", 0, "등전자 (CdZnTe)"),
    ("NiO", "Ni", "Li", -1, "Li_Ni 억셉터 (p-NiO)"), ("NiO", "Ni", "Mg", 0, "등전자"),
]
VAC = [  # (host, element, 기대 전자 수, 근거)
    ("TiO2", "O", +2, "V_O 이중 도너"), ("ZnO", "O", +2, "V_O 이중 도너"), ("GaN", "N", +3, "V_N 도너"),
    ("GaN", "Ga", -3, "V_Ga 삼중 억셉터"), ("CdTe", "Cd", -2, "V_Cd 이중 억셉터"), ("NiO", "Ni", -2, "V_Ni → p-NiO"),
    ("Cu2O", "Cu", -1, "V_Cu → p-Cu2O"), ("Si", "Si", 0, "원소 결정: 세지 않음"),
]

def sign(x):
    return "n" if x > 0 else "p" if x < 0 else "0"

rows, ok_type, ok_n = [], 0, 0
for host, fr, to, exp, why in CASES:
    _, _, r, d = run(host, [("sub", fr, to)])
    got = d["electrons"]
    t = sign(got) == sign(exp); n = got == exp
    ok_type += t; ok_n += n
    rows.append(("치환", f"{host}: {to}→{fr} 자리", exp, got, t, n, why))
for host, el, exp, why in VAC:
    _, _, r, d = run(host, [("vac", el)])
    got = d["electrons"]
    t = sign(got) == sign(exp); n = got == exp
    ok_type += t; ok_n += n
    rows.append(("공공", f"{host}: V_{el}", exp, got, t, n, why))

N = len(rows)
print(f"## A. 도핑 종류·전자 수  ({N}건)")
print(f"종류(n/p/등전자) 정확도: {ok_type}/{N} = {100*ok_type/N:.1f}%   전자 수 정확도: {ok_n}/{N} = {100*ok_n/N:.1f}%")
print("틀린 경우:")
for k, lab, exp, got, t, n, why in rows:
    if not n:
        print(f"  [{k}] {lab:22s} 기대 {exp:+d} ({sign(exp)})  엔진 {got:+d} ({sign(got)})  {'종류 OK' if t else '종류 틀림'}  — {why}")

# ---------- B. 운반자 농도·밀도: 독립 계산과 비교 ----------
print("\n## B. 운반자 농도·밀도 (독립 계산 대비)")
NA = 6.02214076e23
for host, fr, to in [("Si", "Si", "P"), ("GaAs", "Ga", "Zn"), ("TiO2", "Ti", "Nb"), ("ZnO", "Zn", "Al")]:
    base, cell, r, d = run(host, [("sub", fr, to)])
    st = r["structure"]
    vol = st.lattice.volume * 1e-24
    exp_n = abs(change.valence(to) - change.valence(fr)) / vol  # 엔진 규칙 그대로의 기대값 (구현 일관성)
    true_n = 1 / vol                                              # 물리적 기대 (단일 이온화)
    mass0 = sum(x.specie.atomic_mass for x in cell) / NA / (cell.lattice.volume * 1e-24)
    mass1 = sum(x.specie.atomic_mass for x in st) / NA / vol
    print(f"  {host}:{to}  N={len(st)}  엔진 n={d['carriers']:.3e}  물리 기대 {true_n:.3e} cm⁻³ (비 {d['carriers']/true_n:.2f})"
          f"  밀도 엔진 {d['density']}  독립 [{mass0:.3f}, {mass1:.3f}]")
exp_si = {"Si": 2.329, "GaAs": 5.3176, "GaN": 6.15, "ZnO": 5.606, "TiO2": 4.25, "CdTe": 5.85, "NiO": 6.67, "Cu2O": 6.0}
print("  모체 밀도 (MP DFT 셀 vs 실험, g/cm³):")
for h in HOSTS:
    base, cell = base_of(h)
    print(f"    {h:5s} 엔진 {cell.density:.3f}  실험 {exp_si[h]:.3f}  오차 {100*(cell.density/exp_si[h]-1):+.1f}%")

# ---------- C. 편집 엔진 무결성 ----------
print("\n## C. 편집 엔진 무결성")
fails = 0
for h in HOSTS:
    base, cell = base_of(h)
    for i in range(len(base["species"])):
        for sc in ([2, 2, 2], [3, 1, 2], [1, 1, 1]):
            r = edit.apply_ops(base, [dict(op="supercell", scale=sc), dict(op="sub", site=i, root=True, to="Xe")])
            st = r["structure"]
            j = r["changes"][0]["site"]
            pos_ok = np.allclose(st[j].coords, cell[i].coords, atol=1e-6)
            comp_ok = st.composition["Xe"] == 1 and len(st) == len(cell) * int(np.prod(sc))
            if not (pos_ok and comp_ok and r["changes"][0]["element"] == cell[i].specie.symbol):
                fails += 1
print(f"  root 자리 → 초격자 같은 위치 매핑 + 조성: 실패 {fails}건")
base, cell = base_of("TiO2")
ops = [dict(op="supercell", scale=[2, 2, 2]), dict(op="vac", site=0), dict(op="sub", site=5, to="Nb"), dict(op="vac", site=3)]
a = edit.apply_ops(base, ops); b = edit.apply_ops(base, ops)
print(f"  재현성 (같은 ops 두 번): {'OK' if a['structure'] == b['structure'] else 'FAIL'}")
und = edit.apply_ops(base, ops[:-1])
print(f"  되돌리기 (마지막 op 제외 = 원자 하나 더): {'OK' if len(und['structure']) == len(a['structure']) + 1 else 'FAIL'}")
hl = a["highlight"]; print(f"  공공 뒤 강조 번호 갱신: {'OK' if all(a['structure'][k].specie.symbol == 'Nb' for k in hl) else 'FAIL'} {hl}")
print(f"  결합 상속 키: {sorted(k for k in a['bonds'] if 'Nb' in k)}")
# make_defect (AI 경로)와 /api/edit 경로의 delta 일치
d1 = builder.make_defect(S["Si"], (2, 2, 2), substitutions=[{"from": "Si", "to": "P"}])
dd1 = change.summary(builder.conventional(S["Si"]), d1["structure"], d1["changes"])
_, _, r2, dd2 = run("Si", [("sub", "Si", "P")])
print(f"  AI 경로 vs 편집 경로 delta 일치 (Si:P): {'OK' if dd1 == dd2 else 'DIFF'}  {dd1['carriers']:.3e} / {dd2['carriers']:.3e}")
