"""편집으로 '무엇이 달라졌는지' (속성 탭 '바뀐 점'): 원자를 바꾸거나 지운 결과를 숫자로 요약한다.

- 치환: 원자가 전자 수 차이로 도너(n형)/억셉터(p형)/같은 족을 가른다 (P→Si 자리 +1, B→Si 자리 −1).
  주족 원소는 족 번호 − 10, 전이 금속은 족 번호를 원자가 전자로 본다.
- 공공: 원래 구조의 산화수 추정으로 남는 전자/정공 수를 센다 (O²⁻ 하나가 빠지면 전자 2개).
  원소 하나뿐인 결정(Si 등)은 산화수가 0이라 세지 않는다.
- 운반자 농도는 '모두 이온화된다고 볼 때'의 최대값: |전자 수 합| / 셀 부피.
숫자는 모두 이 모델(초격자 크기, 결함 개수)에 대한 것이다."""
import numpy as np
from pymatgen.core import Element


def valence(sym):
    g = Element(sym).group
    return g - 10 if g >= 13 else g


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
            d = valence(c["new"]) - valence(c["element"])
            electrons += d
            kinds.append(dict(kind="치환", element=c["element"], new=c["new"], electrons=d))
        elif c["kind"] == "삽입":
            # 틈새 원자: 숙주보다 전기음성도가 낮으면 양이온처럼 전자를 내놓고(+), 높으면 받는다(−)
            from pymatgen.core import Element as E
            host = np.mean([sp.X for sp in root.species]) if len(root) else 2.0
            st = E(c["new"]).common_oxidation_states or (0,)
            q = max(st) if E(c["new"]).X < host else min(st)
            electrons += int(q)
            kinds.append(dict(kind="삽입", new=c["new"], electrons=int(q)))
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
    return out
