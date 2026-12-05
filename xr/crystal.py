"""MP structure dict → XR 뷰어가 그리는 결정 데이터(payload).

참고용 crystal-xr/build_data.py 의 로직을 임의의 MP 물질에 쓸 수 있게 일반화한 것.
payload 형식은 docs/api.md 에 정리돼 있고 web/js/ 가 그대로 읽는다. 결정은 kind="bulk"(MP)·upload·supercell·defect·slab, 분자는 kind="molecule"(PubChem, molecule.py).
"""
from functools import lru_cache
from pathlib import Path

import numpy as np
import yaml
from pymatgen.core import Element, Structure

import molecule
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


@lru_cache(None)
def _jmol_colors():
    import pymatgen.core
    p = Path(pymatgen.core.__file__).parent / "ElementColorSchemes.yaml"
    return yaml.safe_load(p.read_text(encoding="utf-8"))["Jmol"]


def color_hex(el, scheme="VESTA"):
    rgb = (_jmol_colors() if scheme == "Jmol" else _vesta_colors()).get(el, [200, 200, 200])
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


def classify_rotations(rots):
    """데카르트 점군 연산 행렬들 → 회전축(차수), 회전반전축, 거울면 법선, 반전중심."""
    axes, roto, mirrors, inv = {}, {}, [], False
    for Rc in rots:
        Rc = np.asarray(Rc, float)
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
                mirrors=[f(m) for m in mirrors], inversion=bool(inv))


def symmetry_elements(conv):
    Lt = conv.lattice.matrix.T
    Linv = np.linalg.inv(Lt)
    ds = SpacegroupAnalyzer(conv, symprec=SYMPREC).get_symmetry_dataset()
    return dict(classify_rotations(Lt @ R @ Linv for R in ds.rotations),   # 분수좌표 → 데카르트
                spacegroup=ds.international, sg_number=int(ds.number), pointgroup=ds.pointgroup)


def wyckoff_sites(cell):
    """대칭으로 같은 자리끼리 묶은 목록 (속성 탭 '원자 자리', 계산 탭 배치 나열): [{el, w: '8a', n: 8, i: 대표 원자 번호, idx: 이 자리의 원자 번호 전부}].
    대표는 분수좌표 합이 가장 작은 원자 (0, 0, 0 쪽)."""
    ds = SpacegroupAnalyzer(cell, symprec=SYMPREC).get_symmetry_dataset()
    groups = {}
    for i, e in enumerate(ds.equivalent_atoms):
        groups.setdefault(int(e), []).append(i)
    f = cell.frac_coords % 1.0
    f = np.where(f > 1 - 1e-4, 0.0, f)
    out = []
    for g in groups.values():
        i = min(g, key=lambda j: (round(float(f[j].sum()), 4), tuple(np.round(f[j], 4))))
        out.append(dict(el=cell[i].specie.symbol, w=f"{len(g)}{ds.wyckoffs[i]}", n=len(g), i=int(i), idx=[int(j) for j in g]))
    return sorted(out, key=lambda x: (Element(x["el"]).X, x["el"], x["w"]))  # 화학식 순서 (양이온 먼저)


# ---------------------------------------------------------------- 결합
COVALENT = 1.75        # 음이온끼리라도 이보다 짧으면 공유결합으로 그린다 (CO3의 C-O, C2의 C-C 등)


def bond_cutoffs(s):
    els = sorted({sp.symbol for sp in s.species})
    mind, cov = {}, {}
    for site in s:
        for nb in s.get_neighbors(site, 4.0):
            a, b = sorted([site.specie.symbol, nb.specie.symbol])
            k = f"{a}-{b}"
            if len(els) > 1 and (a == b or (a in ANIONS and b in ANIONS)):
                if nb.nn_distance < COVALENT:
                    cov[k] = min(cov.get(k, 9), nb.nn_distance)
                continue
            mind[k] = min(mind.get(k, 9), nb.nn_distance)
    if len(els) > 1 and mind:            # 가장 짧은 결합보다 훨씬 긴 쌍(2차 이웃)은 버린다
        shortest = min(mind.values())
        mind = {k: v for k, v in mind.items() if v < shortest * 1.45}
    if cov:                              # CO3의 C처럼 공유결합 중심인 원자와 양이온 사이의 먼 쌍(Ca-C)은 버린다
        centers = {e for k in cov for e in k.split('-')}
        near = {}
        for k, v in mind.items():
            for e in k.split('-'):
                if e not in ANIONS:
                    near[e] = min(near.get(e, 9), v)
        mind = {k: v for k, v in mind.items()
                if not any(e in centers for e in k.split('-')) or
                all(v < near[e] * 1.2 for e in k.split('-') if e not in ANIONS)}
    mind.update(cov)
    return {k: round(float(v) * 1.08, 3) for k, v in mind.items()}


# ---------------------------------------------------------------- 혼성 오비탈 (결정)
ORB_CRYSTAL = {"B", "C", "N", "Si", "Ge"}             # 공유결합 골격을 이루는 원소만
NONMETALS = {"H", "B", "C", "N", "O", "F", "Si", "P", "S", "Cl", "Ge", "As", "Se", "Br", "I"}


def _slim(o):
    """뷰어용: 혼성, σ/비공유쌍/p 방향만 (소수 3자리)."""
    if not o:
        return None
    r = lambda vs: [[round(float(x), 3) for x in v] for v in vs]
    return dict(h=o["hyb"], s=r(o["sigma"]), l=r(o["lp"]), p=r(o["p"]))


def crystal_orbitals(cell, cutoffs):
    """다이아몬드(sp3)·흑연(sp2)·방해석 CO3(sp2) 처럼 공유결합 골격 원자의 혼성을 결합 모양으로 정한다."""
    species = [sp.symbol for sp in cell.species]
    nbrs = []
    for i, site in enumerate(cell):
        nb = []
        if species[i] in ORB_CRYSTAL:
            for n in cell.get_neighbors(site, 3.0):
                k = "-".join(sorted([species[i], n.specie.symbol]))
                if n.nn_distance < cutoffs.get(k, 0):
                    nb.append((n.index, n.coords - site.coords, None))
            if any(cell[j].specie.symbol not in NONMETALS for j, _, _ in nb):
                nb = []
        nbrs.append(nb)
    orb, _ = molecule.analyze(species, nbrs, geometric=True)
    out = [_slim(o) for o in orb]
    return out if any(out) else None


# ---------------------------------------------------------------- payload
NO_SYMMETRY = dict(axes=[], rotoinv=[], mirrors=[], inversion=False, spacegroup="", sg_number=1, pointgroup="")


def viewer_cell(structure):
    """뷰어가 그리는 셀. 측정 시뮬레이션(measure.py)도 같은 셀을 써야 hkl이 화면과 맞는다."""
    sga = SpacegroupAnalyzer(structure, symprec=SYMPREC)
    cell = sga.get_conventional_standard_structure()
    if len(cell) > MAX_CONV_SITES:
        return sga.get_primitive_standard_structure(), "primitive"
    return cell, "conventional"


def payload(structure, mp_id, name=None, props=None, desc="", topics=(), source="Materials Project",
            standardize=True, kind="bulk", highlight=(), extra=None, bonds=None, symmetry=False):
    """standardize=False: 주어진 셀을 그대로 그린다 (결함 초격자·슬랩·업로드 원본).
    이때는 점군 대칭요소와 혼성 오비탈(orb)을 넣지 않는다 (결함·표면이 대칭과 결합을 깨므로).
    mp 필드는 물질 id다: MP면 mp-id, 생성·업로드 구조면 'mp-149/defect1', 'upload1' 같은 세션 내 id.
    kind는 bulk·upload·supercell·defect·slab (분자는 molecule.py가 kind="molecule"로 따로 만든다)."""
    if isinstance(structure, dict):
        structure = Structure.from_dict(structure)
    if standardize:
        cell, cell_kind = viewer_cell(structure)
        sym = symmetry_elements(cell)
        sym["sites"] = wyckoff_sites(cell)
    else:
        cell, cell_kind, sym = structure, "as_is", dict(NO_SYMMETRY)
        try:
            if symmetry:
                sym = symmetry_elements(cell)
                sym["sites"] = wyckoff_sites(cell)
        except Exception:
            pass
        try:
            sga = SpacegroupAnalyzer(cell, symprec=SYMPREC)
            sym.update(spacegroup=sga.get_space_group_symbol(), sg_number=sga.get_space_group_number())
        except Exception:
            pass
    els = sorted({sp.symbol for sp in cell.species})
    formula = cell.composition.reduced_formula
    cut = bonds if bonds is not None else bond_cutoffs(cell)
    orb = crystal_orbitals(cell, cut) if standardize else None
    return dict(
        id=mp_id, kind=kind, highlight=[int(i) for i in highlight], extra=extra or {},
        key=formula, name=name or formula, formula=formula, mp=mp_id, source=source, cell_kind=cell_kind,
        lattice=np.round(cell.lattice.matrix, 5).tolist(),
        abc=[round(x, 4) for x in cell.lattice.abc],
        angles=[round(x, 2) for x in cell.lattice.angles],
        species=[sp.symbol for sp in cell.species],
        Z=[int(sp.Z) for sp in cell.species],
        frac=np.round(cell.frac_coords % 1.0, 5).tolist(),
        bonds=cut, **({"orb": orb} if orb else {}),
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


# ---------------------------------------------------------------- 분자 payload
def molecule_payload(rec, name=None, key=None, desc="", topics=(), source="PubChem"):
    """molecule.PubChem.get() 이 돌려준 레코드 → 뷰어 payload (결합차수·혼성 오비탈·Hückel MO 포함)."""
    sp = rec["species"]
    els = sorted(set(sp))
    props = rec.get("props") or {}
    formula = props.get("MolecularFormula") or "".join(sp)
    hu = rec.get("huckel")
    return dict(
        id=rec["id"], kind="molecule", highlight=[], extra={}, key=key or formula, name=name or props.get("IUPACName") or formula, formula=formula,
        mp=rec["id"], source=source, species=sp, Z=[int(Element(e).Z) for e in sp],
        xyz=rec["xyz"], bonds=rec["bonds"], orb=[_slim(o) for o in rec["orb"]],
        huckel=dict(atoms=hu["atoms"], x=hu["x"], C=hu["C"], ne=hu["ne"], homo=hu["homo"]) if hu else None,
        colors={e: color_hex(e, "Jmol") for e in els}, radii={e: round(draw_radius(e) * 0.8, 3) for e in els},
        system="분자", pointgroup=rec["pointgroup"], hyb_text=molecule.hyb_text(rec),
        props=dict(mw=props.get("MolecularWeight"), iupac=props.get("IUPACName"), smiles=props.get("SMILES"),
                   charge=props.get("Charge")),
        desc=desc, topics=list(topics), **classify_rotations(rec["rotations"]))
