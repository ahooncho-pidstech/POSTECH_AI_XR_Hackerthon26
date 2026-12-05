"""원자 직접 편집 (AI 없이): 화면에 떠 있는 구조 + 편집 목록(ops) → 새 구조.

편집은 항상 '뿌리 구조(root) + ops 전체'를 처음부터 다시 적용해 만든다. 그래서 같은 ops면 언제 다시 해도
같은 구조가 나오고(재현), 되돌리기는 마지막 op를 빼고 다시 만들면 된다. ops는 내보낸 CIF에도 적힌다.

ops (순서대로 적용):
  {"op": "supercell", "scale": [2, 2, 2]}   맨 앞에만. 이후 site 번호는 초격자 기준
  {"op": "sub", "site": 5, "to": "P"}        site 원자를 다른 원소로 (치환)
  {"op": "vac", "site": 5}                   site 원자를 지움 (공공)
  {"op": "sub" | "vac", "site": i, "root": true}
      초격자를 만든 직후 첫 편집에서, 뿌리 구조의 i번 원자를 가리킬 때. 초격자 안에서 같은 위치(평행이동 0)의
      원자로 바꿔 준다 (사용자가 단위격자에서 누른 그 원자가 초격자에서도 같은 자리에 있게)."""
import numpy as np
from pymatgen.core import Element, Lattice, Structure

import builder

MAX_OPS = 64


def _element(sym):
    sym = str(sym or "").strip()
    sym = sym[:1].upper() + sym[1:].lower()
    try:
        Element(sym)
    except Exception:
        raise builder.BuildError(f"'{sym}'는 원소 기호가 아닙니다.")
    if sym in ("X", "D", "T") or Element(sym).Z > 103:
        raise builder.BuildError(f"'{sym}'는 쓸 수 없는 원소입니다.")
    return sym


def root_structure(base):
    """클라이언트가 보낸 payload(lattice, species, frac) → pymatgen Structure."""
    try:
        lat, sp, fr = base["lattice"], base["species"], base["frac"]
        if len(sp) != len(fr) or not sp:
            raise ValueError
        return Structure(Lattice(lat), sp, fr)
    except Exception:
        raise builder.BuildError("편집할 구조 정보가 올바르지 않습니다.")


def apply_ops(base, ops):
    """반환: dict(structure, kind, changes, highlight, vacancy_frac, bonds, scale)."""
    if len(ops) > MAX_OPS:
        raise builder.BuildError(f"편집이 너무 많습니다 (최대 {MAX_OPS}개).")
    s = root_structure(base)
    n_root, scale = len(s), [1, 1, 1]
    bonds = dict(base.get("bonds") or {})
    changes, vacancies = [], []
    hl = list(base.get("highlight") or [])        # 뿌리 구조에 이미 강조가 있으면(예: 결함 모델) 그대로 따라간다
    for k, o in enumerate(ops):
        kind = o.get("op")
        if kind == "supercell":
            if k:
                raise builder.BuildError("초격자는 편집의 맨 처음에만 만들 수 있습니다.")
            s, scale = builder.make_supercell(s, o.get("scale") or [2, 2, 2])
            n_img = int(np.prod(scale))
            hl = [i * n_img for i in hl]                       # 각 원자의 평행이동 0 이미지
            continue
        if kind not in ("sub", "vac"):
            raise builder.BuildError(f"모르는 편집입니다: {kind}")
        i = int(o.get("site", -1))
        if o.get("root"):
            # pymatgen 초격자는 원래 원자 하나마다 이미지 n개를 연달아 놓고, 그 첫째가 평행이동 0이다
            if not 0 <= i < n_root:
                raise builder.BuildError("고른 원자 번호가 구조에 없습니다.")
            i = i * int(np.prod(scale))
        if not 0 <= i < len(s):
            raise builder.BuildError("고른 원자 번호가 구조에 없습니다. 화면을 새로 고친 뒤 다시 골라 주세요.")
        el = s[i].specie.symbol
        if kind == "sub":
            to = _element(o.get("to"))
            if to == el:
                raise builder.BuildError(f"이미 {el}입니다.")
            s.replace(i, to)
            changes.append(dict(kind="치환", site=i, element=el, new=to))
            if i not in hl:
                hl.append(i)
        else:
            vacancies.append(dict(element=el, frac=[round(float(x) % 1.0, 5) for x in s[i].frac_coords]))
            changes.append(dict(kind="공공", site=i, element=el))
            s.remove_sites([i])
            hl = [h - (h > i) for h in hl if h != i]
    if not len(s):
        raise builder.BuildError("원자를 모두 지울 수는 없습니다.")
    builder._check_size(s)
    # 치환해 들어온 원소는 원래 원소의 결합 거리를 물려받는다 (생성 도구와 같은 규칙)
    for c in changes:
        if c["kind"] != "치환":
            continue
        for key, v in list(bonds.items()):
            a, b = key.split("-")
            for x, y in ((a, b), (b, a)):
                if x == c["element"]:
                    bonds.setdefault("-".join(sorted([c["new"], c["new"] if y == c["element"] else y])), v)
                    if y == c["element"]:
                        bonds.setdefault("-".join(sorted([c["new"], c["element"]])), v)
    kind = "defect" if changes else "supercell"
    return dict(structure=s, kind=kind, changes=changes, highlight=hl, vacancy_frac=vacancies,
                bonds=bonds, scale=scale)


def label(base, r):
    f = r["structure"].composition.reduced_formula
    if r["kind"] == "supercell":
        return f"{f} {'×'.join(map(str, r['scale']))} 초격자"
    root = base.get("formula") or f
    parts = [f"{c['element']}→{c['new']}" if c["kind"] == "치환" else f"{c['element']} 공공" for c in r["changes"]]
    if len(parts) > 3:
        parts = parts[:3] + [f"외 {len(parts) - 3}"]
    return f"{root} 편집 ({', '.join(parts)})"
