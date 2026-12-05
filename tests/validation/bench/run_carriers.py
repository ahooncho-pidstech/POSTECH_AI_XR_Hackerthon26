"""캐리어 모델(xr/carriers.py) 검증: 답이 알려진 반도체 통계 사례.

실행: .venv\\Scripts\\python tests\\validation\\bench\\run_carriers.py
기준값은 교과서 수준(Sze, Ioffe NSM)이며 cases 주석에 출처 상태를 적는다. 허용 범위는 넓게(인용값 자체가 퍼져 있음)."""
import math

from common import save

import carriers  # noqa: E402

rows = []


def check(name, got, lo, hi, note):
    ok = lo <= got <= hi
    rows.append(dict(case=name, got=got, lo=lo, hi=hi, ok=ok, note=note))
    print(f"  {'OK' if ok else 'NG'}  {name:44s} {got:.3g}   기대 [{lo:.3g}, {hi:.3g}]  {note}")


print("## 진성 캐리어 농도 n_i (300 K, cm⁻³)")
for h, lo, hi, note in [("Si", 0.9e10, 1.6e10, "Ioffe 1e10, 인용 9.65e9~1.5e10"), ("GaAs", 1.5e6, 3e6, "Ioffe 2.1e6"),
                        ("Ge", 1.5e13, 2.6e13, "Ioffe 2.0e13"), ("InP", 0.9e7, 1.8e7, "Ioffe 1.3e7 (2026-12-05 추가)")]:
    check(f"{h} n_i", carriers.solve(h, [])["ni"], lo, hi, note)

print("## 얕은 도핑·보상 (300 K)")
r = carriers.solve("Si", [dict(el="P", z=1, conc=1e16)])
check("Si:P 1e16 → n", r["n"], 0.98e16, 1.01e16, "완전 이온화")
r = carriers.solve("Si", [dict(el="P", z=1, conc=1e16), dict(el="B", z=-1, conc=5e15)])
check("Si:P 1e16 + B 5e15 → n", r["n"], 4.8e15, 5.1e15, "보상: N_D − N_A")
r = carriers.solve("Si", [dict(el="B", z=-1, conc=1e17)])
check("Si:B 1e17 → p", r["p"], 0.9e17, 1.01e17, "거의 완전 이온화")
r = carriers.solve("GaAs", [dict(el="Si", z=1, conc=1e17)])
check("GaAs:Si 1e17 → n", r["n"], 0.97e17, 1.01e17, "E_i 6 meV")

print("## 깊은 억셉터·저온")
r = carriers.solve("GaN", [dict(el="Mg", z=-1, conc=1e19)])
rows.append(dict(case="GaN:Mg 1e19 → p/N_A (참고, 점수 제외)", got=r["p"] / 1e19,
                 note="'약 1%'는 출처 미확인(리서치 2026-12-05). 실제 시료는 H 패시베이션·보상으로 낮다. 모델은 무보상 상한"))
print(f"  참고 GaN:Mg 1e19 → p/N_A {r['p'] / 1e19:.3f} (기준 '약 1%' 출처 미확인 → 점수 제외; 무보상 상한)")
r = carriers.solve("Si", [dict(el="P", z=1, conc=1e16)], T=30)
check("Si:P 1e16 30 K → 이온화율", r["dopants"][0]["ionized"], 0.0, 0.5, "동결(freeze-out)")
r = carriers.solve("Si", [dict(el="P", z=1, conc=1e15)], T=600)
check("Si:P 1e15 600 K → n/N_D", r["n"] / 1e15, 2.0, 1e3, "고온 진성 영역 (n_i(600 K) > N_D)")

print("## 수소 모형 이온화 에너지 (중심 세포 보정 없음)")
check("GaAs 도너 수소 모형 (eV)", 13.6 * carriers.HOST["GaAs"]["mc"] / carriers.HOST["GaAs"]["eps"] ** 2, 0.005, 0.0065, "실측 5.8 meV")
r_si = 13.6 * carriers.HOST["Si"]["mc"] / carriers.HOST["Si"]["eps"] ** 2
rows.append(dict(case="Si 도너 수소 모형 (참고)", got=r_si, note="실측 39~54 meV: 중심 세포 보정 때문에 수소 모형은 과소"))
print(f"  참고 Si 도너 수소 모형 {1000 * r_si:.1f} meV (실측 39~54 meV → 표가 있으면 표를 쓰는 이유)")

n_ok = sum(x.get("ok", False) for x in rows)
n = sum("ok" in x for x in rows)
print(f"→ 통과 {n_ok}/{n}")
save("carriers", rows)
