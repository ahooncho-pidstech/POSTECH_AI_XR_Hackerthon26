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

import atomsel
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
        return _snap(Structure(Lattice(lat), sp, fr))
    except Exception:
        raise builder.BuildError("편집할 구조 정보가 올바르지 않습니다.")


def _snap(s):
    """분수좌표를 [0, 1)로 정리하고 1에 아주 가까운 값은 0으로 붙인다. pymatgen 초격자는 0이어야 할 좌표를 0.9999…로
    내놓을 때가 있어, 그대로 두면 셀 면 위 원자의 '평행이동 0' 이미지가 반대쪽 면에 놓이고 화면에서 누른 원자 대신
    한 변 떨어진 이미지가 바뀐다."""
    f = np.mod(s.frac_coords, 1.0)
    f[f > 1 - 1e-6] = 0.0
    return Structure(s.lattice, s.species, f, site_properties=s.site_properties or None)


def apply_ops(base, ops):
    """반환: dict(structure, kind, changes, highlight, vacancy_frac, bonds, scale)."""
    if len(ops) > MAX_OPS:
        raise builder.BuildError(f"편집이 너무 많습니다 (최대 {MAX_OPS}개).")
    s = root_structure(base)
    n_root, scale = len(s), [1, 1, 1]
    bonds = dict(base.get("bonds") or {})
    changes, vacancies = [], []
    hl = list(base.get("highlight") or [])        # 뿌리 구조에 이미 강조가 있으면(예: 결함 모델) 그대로 따라간다
    cache = {}
    for k, o in enumerate(ops):
        kind = o.get("op")
        if kind == "supercell":
            if k:
                raise builder.BuildError("초격자는 편집의 맨 처음에만 만들 수 있습니다.")
            if o.get("matrix") is not None:          # 임의 초격자 행렬 (예: √2×√2 회전 셀)
                M = np.array(o["matrix"], int).reshape(3, 3)
                if round(abs(np.linalg.det(M))) < 1:
                    raise builder.BuildError("초격자 행렬의 행렬식이 0입니다.")
                if abs(np.linalg.det(M)) * n_root > builder.MAX_SITES:
                    raise builder.BuildError(f"원자가 {builder.MAX_SITES}개를 넘습니다.")
                s = s.copy(); s.make_supercell(M)
                scale, n_img = [int(x) for x in np.round(np.abs(np.diag(M)))], int(round(abs(np.linalg.det(M))))
                hl = [i * n_img for i in hl] if np.allclose(M, np.diag(np.diag(M))) else []
            else:
                s, scale = builder.make_supercell(s, o.get("scale") or [2, 2, 2])
                n_img = int(np.prod(scale))
                hl = [i * n_img for i in hl]                       # 각 원자의 평행이동 0 이미지
            s = _snap(s)
            cache.clear()
            continue
        if kind == "strain":                                       # 격자 늘이기/줄이기 (분수좌표는 그대로)
            e = [float(x) for x in (o.get("e") or [0, 0, 0])]
            if max(abs(x) for x in e) > 0.3:
                raise builder.BuildError("변형은 ±30% 안에서만 할 수 있습니다.")
            s = s.copy(); s.apply_strain(e)
            changes.append(dict(kind="변형", strain=e))
            cache.clear()
            continue
        if kind == "insert":                                       # 원자 넣기 (틈새 자리 등)
            to = _element(o.get("el"))
            f = [float(x) for x in o.get("frac")]
            s.append(to, f)
            changes.append(dict(kind="삽입", site=len(s) - 1, new=to, frac=f))
            hl.append(len(s) - 1)
            cache.clear()
            continue
        if kind not in ("sub", "vac", "move"):
            raise builder.BuildError(f"모르는 편집입니다: {kind}")
        if o.get("sel") is not None:                               # 규칙으로 여러 원자 한 번에
            try:
                idx = atomsel.resolve(s, o["sel"], cache)
                idx = atomsel.pick(s, idx, o.get("frac"), o.get("count"), o.get("mode", "spread"), o.get("seed", 0))
            except atomsel.SelectError as e:
                raise builder.BuildError(str(e))
            if not idx:
                raise builder.BuildError("고른 원자가 없습니다.")
        else:
            i = int(o.get("site", -1))
            if o.get("root"):
                # pymatgen 초격자는 원래 원자 하나마다 이미지 n개를 연달아 놓고, 그 첫째가 평행이동 0이다
                if not 0 <= i < n_root:
                    raise builder.BuildError("고른 원자 번호가 구조에 없습니다.")
                i = i * int(np.prod(scale))
            if not 0 <= i < len(s):
                raise builder.BuildError("고른 원자 번호가 구조에 없습니다. 화면을 새로 고친 뒤 다시 골라 주세요.")
            idx = [i]
        if kind == "sub":
            to = _element(o.get("to"))
            for i in idx:
                el = s[i].specie.symbol
                if el == to:
                    if len(idx) == 1:
                        raise builder.BuildError(f"이미 {el}입니다.")
                    continue
                s.replace(i, to)
                changes.append(dict(kind="치환", site=i, element=el, new=to))
                if i not in hl:
                    hl.append(i)
        elif kind == "move":
            by = np.array(o.get("by") or [0, 0, 0], float)
            if np.linalg.norm(by) > 5:
                raise builder.BuildError("한 번에 5 Å보다 멀리 옮길 수 없습니다.")
            for i in idx:
                s.translate_sites([i], by, frac_coords=False, to_unit_cell=True)
            changes.append(dict(kind="이동", sites=idx, by=[round(float(x), 4) for x in by]))
        else:
            for i in sorted(idx, reverse=True):
                el = s[i].specie.symbol
                vacancies.append(dict(element=el, frac=[round(float(x) % 1.0, 5) for x in s[i].frac_coords]))
                changes.append(dict(kind="공공", site=i, element=el))
                s.remove_sites([i])
                hl = [h - (h > i) for h in hl if h != i]
        cache.clear()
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
    parts = []
    for c in r["changes"]:
        t = {"치환": lambda: f"{c['element']}→{c['new']}", "공공": lambda: f"{c['element']} 공공",
             "삽입": lambda: f"{c['new']} 삽입", "이동": lambda: "원자 이동", "변형": lambda: "변형"}[c["kind"]]()
        if t not in parts:
            parts.append(t)
    if len(parts) > 3:
        parts = parts[:3] + [f"외 {len(parts) - 3}"]
    return f"{root} 편집 ({', '.join(parts)})"
