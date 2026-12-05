"""편집으로 '무엇이 달라졌는지' (속성 탭 '바뀐 점'): 원자를 바꾸거나 지운 결과를 숫자로 요약한다.

전자 수는 하나의 원리(형식 전하)로 센다. 결함 하나가 내놓는 전자 = (결함 뒤 그 자리의 형식 전하) − (원래 형식 전하).
- 원래 자리의 형식 전하 q_h: 모체의 산화수 추정 (Ga³⁺, As³⁻, Zn²⁺, O²⁻ …).
- 치환해 들어온 원소의 형식 전하 q_d: 그 원소의 흔한 산화수 중 q_h와 부호가 같고 가장 가까운 값
  (도펀트는 바꾼 자리의 전하를 되도록 따른다. 같은 거리면 낮은 쪽). 예) Zn→GaAs의 Ga 자리: Zn²⁺ − Ga³⁺ = −1 (p형).
- 공공: 자리가 비면 형식 전하 0 → −q_h (O²⁻가 빠지면 전자 2개, Ga³⁺가 빠지면 정공 3개).
- 원소 결정(Si·Ge 등, 산화수 0): 공유결합 그림. 주족 원자가 전자 차이 (P→Si +1, B→Si −1).
- 삽입(틈새): 모체 원소면 모체에서의 산화수, 다른 원소면 숙주 평균보다 전기음성도가 낮으면 양(+)의, 높으면 음(−)의
  산화수 중 크기가 가장 작은 것 (Cu_i⁺, Li_i⁺, H_i⁺ …).
운반자 농도는 '모두 이온화된다고 볼 때'의 최대값: |전자 수 합| / 셀 부피. 깊은 준위·보상·온도는 넣지 않는다.
숫자는 모두 이 모델(초격자 크기, 결함 개수)에 대한 것이다."""
import numpy as np
from pymatgen.core import Element


def closed_d(sym):
    """원자가 전자 수가 고정된 원소: s·p 구역 + d 껍질이 찬 11·12족(Cu, Zn …, d¹⁰을 닫힌 껍질로 본다)."""
    e = Element(sym)
    return not (e.is_lanthanoid or e.is_actinoid) and (e.block in ("s", "p") or e.group in (11, 12))


def valence(sym):
    """닫힌 껍질 바깥 전자 수 (1·2족 = 족 번호, 11~18족 = 족 − 10: Cu 1, Zn 2, Ga 3, P 5).
    d 껍질이 덜 찬 원소는 정해진 값이 없으므로 흔한 산화수 중 가장 낮은 양수로 대신한다."""
    e = Element(sym)
    if not closed_d(sym):
        st = [q for q in (e.common_oxidation_states or e.oxidation_states) if q > 0]
        return min(st) if st else 0
    return e.group - 10 if e.group >= 11 else e.group


def _states(sym, sign):
    """부호(sign)가 맞는 산화수 후보: 흔한 것 → ICSD에 나온 것 → 가능한 것 순으로 처음 비지 않은 목록."""
    e = Element(sym)
    for pool in (e.common_oxidation_states, e.icsd_oxidation_states, e.oxidation_states):
        st = [q for q in (pool or ()) if q * sign > 0]
        if st:
            return st
    return []


def dopant_charge(sym, q_host):
    """q_host 자리에 들어간 원소의 형식 전하: 부호가 같고 q_host에 가장 가까운 흔한 산화수 (같은 거리면 크기가 작은 쪽)."""
    st = _states(sym, 1 if q_host > 0 else -1)
    if not st:
        return 0
    # 같은 거리면: 원자가 전자가 고정된 원소는 족 원자가 상태(Sb⁵⁺, Sn⁴⁺)를, 그 밖에는 크기가 작은 쪽(Mn²⁺)을
    full = valence(sym) * (1 if q_host > 0 else -1) if closed_d(sym) else None
    return min(st, key=lambda q: (abs(q - q_host), q != full, abs(q)))


def interstitial_charge(sym, host_structure, oxi):
    if sym in oxi:                                  # 모체 원소 (Zn_i in ZnO): 모체에서의 산화수
        return oxi[sym]
    xs = [sp.X for sp in host_structure.species if not np.isnan(sp.X)]
    host_x = float(np.mean(xs)) if xs else 2.0
    sign = 1 if Element(sym).X <= host_x else -1            # 같으면 금속 쪽 (Cu와 Si는 둘 다 1.90)
    if sign > 0 and closed_d(sym) and valence(sym) <= 3:   # Li⁺, Na⁺, Cu⁺, Mg²⁺, H⁺: 바깥 전자를 다 내놓는다
        return valence(sym)
    st = _states(sym, sign)
    return min(st, key=abs) if st else 0


def substitution_electrons(old, new, q_h):
    """치환 하나의 전자 수. 둘 다 원자가 전자가 고정된 원소면 그 차이 (모체가 이온 결정이어도 같다: Sn⁴⁺→In³⁺ 자리 +1),
    하나라도 d 껍질이 덜 찬 원소면 형식 전하 차이 (Fe³⁺→Ti⁴⁺ 자리 −1). 원소 결정(q_h=0)은 원자가 전자 차이."""
    if abs(q_h) < 0.5 or (closed_d(old) and closed_d(new)):
        return valence(new) - valence(old), None
    q_d = dopant_charge(new, q_h)
    return int(round(q_d - q_h)), q_d


def _oxi(structure):
    try:
        g = structure.composition.oxi_state_guesses(max_sites=-50)
        return g[0] if g else {}
    except Exception:
        return {}


def summary(root, s, changes):
    """root: 편집 전 구조 (단위격자 그대로도 됨, 밀도 비교용), s: 편집 후 구조, changes: [{kind, element, new?}]."""
    if not any(c["kind"] in ("치환", "공공", "삽입") for c in changes):
        return dict(electrons=0, type=None, carriers=0, density=[round(float(root.density), 3), round(float(s.density), 3)], items=[])
    oxi = _oxi(root)
    electrons, kinds = 0, []
    for c in changes:
        if c["kind"] == "치환":
            q_h = oxi.get(c["element"], 0)
            d, q_d = substitution_electrons(c["element"], c["new"], q_h)
            electrons += d
            kinds.append(dict(kind="치환", element=c["element"], new=c["new"], electrons=d,
                              oxidation=[round(float(q_h), 2), q_d]))
        elif c["kind"] == "삽입":
            q = int(round(interstitial_charge(c["new"], root, oxi)))
            electrons += q
            kinds.append(dict(kind="삽입", new=c["new"], electrons=q))
        elif c["kind"] in ("이동", "변형"):
            continue
        else:
            q = oxi.get(c["element"], 0)
            d = -int(round(q))        # O²⁻(q=−2)가 빠지면 전자 2개가 남는다, Ti⁴⁺가 빠지면 정공 4개
            electrons += d
            kinds.append(dict(kind="공공", element=c["element"], electrons=d, oxidation=q))
    # 같은 종류는 묶는다: [{kind, element, new, electrons(하나당), count}]
    agg = {}
    for x in kinds:
        key = (x["kind"], x.get("element"), x.get("new"))
        if key in agg:
            agg[key]["count"] += 1
        else:
            agg[key] = dict(x, count=1)
    kinds = list(agg.values())
    vol_cm3 = s.lattice.volume * 1e-24
    out = dict(
        electrons=electrons,
        type="n" if electrons > 0 else "p" if electrons < 0 else None,
        carriers=round(abs(electrons) / vol_cm3, -17) if electrons else 0,   # cm⁻³
        density=[round(float(root.density), 3), round(float(s.density), 3)],
        items=kinds,
    )
    out["estimate"] = carrier_estimate(root.composition.reduced_formula, kinds, vol_cm3)
    return out


TYPICAL = 1e17       # 비교용 '흔한 도핑 농도' (cm⁻³)


def carrier_estimate(host, kinds, vol_cm3, T=300.0):
    """이 모델 농도에서 반도체 통계로 본 실제 캐리어 (carriers.py). 재료 값 표에 없는 모체이거나 준위를 모르는
    결함(공공 등)이 있으면 None과 이유. 모델 셀 농도는 대개 10²⁰ cm⁻³ 이상이라 Mott 전이를 넘어 '모두 이온화'가 된다."""
    import carriers
    if host not in carriers.HOST:
        return dict(skipped=f"{host}의 밴드 매개변수(밴드갭·유효질량·유전상수) 표가 없어 계산하지 않음")
    ds = []
    for x in kinds:
        if not x["electrons"]:
            continue
        if x["kind"] == "공공":
            return dict(skipped="공공의 전자 준위는 깊고 물질마다 달라 표가 없음 (형식 전자 수만 보임)")
        ds.append(dict(el=x["new"], z=x["electrons"], conc=x["count"] / vol_cm3))
    if not ds:
        return None
    try:
        r = carriers.solve(host, ds, T=T)
        # 모델 셀 농도는 실제 도핑보다 훨씬 높아 늘 '금속적'이 된다 → 흔한 도핑 10¹⁷ cm⁻³에서의 이온화율도 같이 본다
        tot = sum(d["conc"] for d in ds)
        r17 = carriers.solve(host, [dict(d, conc=d["conc"] * TYPICAL / tot) for d in ds], T=T)
    except ValueError as e:
        return dict(skipped=str(e))
    return dict(T=T, n=float(f"{r['n']:.3g}"), p=float(f"{r['p']:.3g}"), EF=round(r["EF"], 3), Eg=round(r["Eg"], 3),
                degenerate=r["degenerate"], params=r["src"],
                dopants=[dict(el=d["el"], conc=float(f"{d['conc']:.3g}"), Ei0=round(d["Ei0"], 4), level_src=d["src"],
                              ionized=round(d["ionized"], 4), metallic=d["metallic"]) for d in r["dopants"]],
                typical=dict(conc=TYPICAL, n=float(f"{r17['n']:.3g}"), p=float(f"{r17['p']:.3g}"),
                             ionized=[round(d["ionized"], 4) for d in r17["dopants"]]))
