"""MP structure dict → XR 뷰어가 그리는 결정 데이터(payload).

참고용 crystal-xr/build_data.py 의 로직을 임의의 MP 물질에 쓸 수 있게 일반화한 것.
payload 형식은 web/index.html 의 DATA 항목과 같다.
"""
from functools import lru_cache
from pathlib import Path

import numpy as np
import yaml
from pymatgen.core import Element, Structure
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

SYMPREC = 0.1          # MP와 같은 값
MAX_CONV_SITES = 120   # conventional 셀이 이보다 크면 primitive 셀로 그린다 (Quest 성능)
ANIONS = {"O", "F", "Cl", "Br", "I", "S", "Se", "Te", "N", "P", "As", "H", "C"}


def crystal_system_ko(n):
    return ("삼사정" if n <= 2 else "단사정" if n <= 15 else "사방정" if n <= 74 else
            "정방정" if n <= 142 else "삼방정" if n <= 167 else "육방정" if n <= 194 else "입방정")


@lru_cache(None)
def _vesta_colors():
    import pymatgen.core
    p = Path(pymatgen.core.__file__).parent / "ElementColorSchemes.yaml"
    return yaml.safe_load(p.read_text(encoding="utf-8"))["VESTA"]


def color_hex(el):
    rgb = _vesta_colors().get(el, [200, 200, 200])
    return "#%02x%02x%02x" % tuple(int(v) for v in rgb)


def draw_radius(el):
    """화면용 구 반지름(Å). 원자 반지름을 줄여 결합이 보이게 한다."""
    r = Element(el).atomic_radius or 1.2
    return round(float(min(0.85, max(0.3, 0.45 * float(r)))), 3)


# ---------------------------------------------------------------- 점군 대칭요소
def _rot_order(Rp):
    return {3: 1, -1: 2, 0: 3, 1: 4, 2: 6}.get(round(float(np.trace(Rp))))


def _axis_of(R, val):
    w, v = np.linalg.eig(R)
    a = np.real(v[:, np.argmin(abs(w - val))])
    a /= np.linalg.norm(a)
    for c in a:                      # 부호 통일
        if abs(c) > 1e-6:
            if c < 0:
                a = -a
            break
    return a


def symmetry_elements(conv):
    Lt = conv.lattice.matrix.T
    Linv = np.linalg.inv(Lt)
    ds = SpacegroupAnalyzer(conv, symprec=SYMPREC).get_symmetry_dataset()
    axes, roto, mirrors, inv = {}, {}, [], False
    for R in ds.rotations:
        Rc = Lt @ R @ Linv               # 분수좌표 → 데카르트
        if round(np.linalg.det(Rc)) == 1:
            n = _rot_order(Rc)
            if not n or n == 1:
                continue
            k = tuple(np.round(_axis_of(Rc, 1), 3))
            axes[k] = max(axes.get(k, 0), n)
        else:
            P = -Rc
            n = _rot_order(P)
            if not n:
                continue
            if n == 1:
                inv = True
            elif n == 2:
                k = list(np.round(_axis_of(P, 1), 3))
                if k not in mirrors:
                    mirrors.append(k)
            else:                         # 회전반전 -3, -4, -6
                k = tuple(np.round(_axis_of(P, 1), 3))
                roto[k] = max(roto.get(k, 0), n)
    f = lambda v: [float(x) + 0.0 for x in v]
    return dict(axes=[dict(dir=f(k), n=int(n)) for k, n in axes.items()],
                rotoinv=[dict(dir=f(k), n=int(n)) for k, n in roto.items()],
                mirrors=[f(m) for m in mirrors], inversion=bool(inv),
                spacegroup=ds.international, sg_number=int(ds.number), pointgroup=ds.pointgroup)


# ---------------------------------------------------------------- 결합
def bond_cutoffs(s):
    els = sorted({sp.symbol for sp in s.species})
    mind = {}
    for site in s:
        for nb in s.get_neighbors(site, 4.0):
            a, b = sorted([site.specie.symbol, nb.specie.symbol])
            if len(els) > 1 and (a == b or (a in ANIONS and b in ANIONS)):
                continue
            k = f"{a}-{b}"
            mind[k] = min(mind.get(k, 9), nb.nn_distance)
    if len(els) > 1 and mind:            # 가장 짧은 결합보다 훨씬 긴 쌍(2차 이웃)은 버린다
        shortest = min(mind.values())
        mind = {k: v for k, v in mind.items() if v < shortest * 1.45}
    return {k: round(float(v) * 1.08, 3) for k, v in mind.items()}


# ---------------------------------------------------------------- payload
NO_SYMMETRY = dict(axes=[], rotoinv=[], mirrors=[], inversion=False, spacegroup="", sg_number=1, pointgroup="")


def payload(structure, mp_id, name=None, props=None, desc="", topics=(), source="Materials Project",
            standardize=True, kind="bulk", highlight=(), extra=None, bonds=None):
    """standardize=False: 주어진 셀을 그대로 그린다 (결함 초격자·슬랩·업로드 원본).
    이때는 점군 대칭요소를 그리지 않는다 (결함·표면이 대칭을 깨므로).
    mp 필드는 물질 id다: MP면 mp-id, 생성·업로드 구조면 'mp-149/defect1', 'upload1' 같은 세션 내 id."""
    if isinstance(structure, dict):
        structure = Structure.from_dict(structure)
    if standardize:
        sga = SpacegroupAnalyzer(structure, symprec=SYMPREC)
        cell = sga.get_conventional_standard_structure()
        cell_kind = "conventional"
        if len(cell) > MAX_CONV_SITES:
            cell, cell_kind = sga.get_primitive_standard_structure(), "primitive"
        sym = symmetry_elements(cell)
    else:
        cell, cell_kind, sym = structure, "as_is", dict(NO_SYMMETRY)
        try:
            sga = SpacegroupAnalyzer(cell, symprec=SYMPREC)
            sym.update(spacegroup=sga.get_space_group_symbol(), sg_number=sga.get_space_group_number())
        except Exception:
            pass
    els = sorted({sp.symbol for sp in cell.species})
    formula = cell.composition.reduced_formula
    return dict(
        id=mp_id, kind=kind, highlight=[int(i) for i in highlight], extra=extra or {},
        key=formula, name=name or formula, formula=formula, mp=mp_id, source=source, cell_kind=cell_kind,
        lattice=np.round(cell.lattice.matrix, 5).tolist(),
        abc=[round(x, 4) for x in cell.lattice.abc],
        angles=[round(x, 2) for x in cell.lattice.angles],
        species=[sp.symbol for sp in cell.species],
        Z=[int(sp.Z) for sp in cell.species],
        frac=np.round(cell.frac_coords % 1.0, 5).tolist(),
        bonds=bonds if bonds is not None else bond_cutoffs(cell),
        colors={e: color_hex(e) for e in els}, radii={e: draw_radius(e) for e in els},
        system=crystal_system_ko(sym["sg_number"]),
        desc=desc, topics=list(topics), props=props or {}, **sym)


PROP_KEYS = ["band_gap", "is_gap_direct", "is_metal", "density", "energy_above_hull", "is_stable",
             "formation_energy_per_atom", "ordering", "total_magnetization", "theoretical"]


def props_from_raw(raw):
    out = {k: raw.get(k) for k in PROP_KEYS if raw.get(k) is not None}
    for k in ("bulk_modulus", "shear_modulus"):
        v = raw.get(k)
        if isinstance(v, dict) and v.get("vrh") is not None:
            out[k + "_vrh"] = v["vrh"]
    return out


def from_raw(raw, mp_id, **kw):
    """front.MP.get() 이 돌려준 raw summary 문서에서 payload 생성."""
    return payload(raw["structure"], mp_id, props=props_from_raw(raw), **kw)
