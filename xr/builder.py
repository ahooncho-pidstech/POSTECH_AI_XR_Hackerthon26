"""구조 만들기·분석 도구 (pymatgen). API 키 없이 동작한다.

- load_file: 사용자 구조 파일(CIF, POSCAR/CONTCAR/.vasp, XYZ) → Structure
- make_supercell / make_defect / make_slab: 연구용 비이상 구조 생성
- xrd_pattern: 분말 XRD 피크와 (hkl)
- analyze: 대칭·격자·밀도·배위수·짧은 원자 간 거리 점검

결과 구조는 crystal.payload(..., standardize=False)로 그린다 (표준화하면 결함·슬랩 방향이 바뀐다).
"""
import io
from pathlib import Path

import numpy as np
from pymatgen.core import Lattice, Molecule, Structure
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

SYMPREC = 0.1
MAX_SITES = 400          # Quest에서 부드럽게 그릴 수 있는 원자 수 상한(대략)
MAX_UPLOAD = 2_000_000   # 바이트


class BuildError(ValueError):
    """사용자에게 그대로 보여줄 수 있는 오류."""


def _check_size(s):
    if len(s) > MAX_SITES:
        raise BuildError(f"원자가 {len(s)}개라 너무 많습니다 (최대 {MAX_SITES}). 초격자 배수나 층 수를 줄이세요.")
    return s


# ---------------------------------------------------------------- 파일 불러오기
FORMAT_HELP = {
    "cif": "CIF를 해석하지 못했습니다. 셀 길이·각도(_cell_length_a, _cell_angle_alpha 등)와 원자 좌표(_atom_site_fract_x 등) 줄이 있는지 확인하세요.",
    "poscar": "POSCAR를 해석하지 못했습니다. 둘째 줄 배율, 셋째–다섯째 줄 격자 벡터, 원소 이름 줄, 원자 수 줄, Direct/Cartesian 좌표 순서인지 확인하세요.",
    "xyz": "XYZ를 해석하지 못했습니다. 첫 줄은 원자 수, 둘째 줄은 설명, 그다음 '원소 x y z' 줄이 원자 수만큼 있어야 합니다.",
}


def load_file(filename, data: bytes):
    """CIF·POSCAR → pymatgen Structure(결정), XYZ → pymatgen Molecule(분자: 셀·주기성 없음).
    실패하면 BuildError(한국어, 무엇을 확인할지). 파이썬 예외 이름은 사용자에게 보이지 않는다."""
    if len(data) > MAX_UPLOAD:
        raise BuildError("파일이 너무 큽니다 (최대 2MB).")
    name = Path(filename or "structure").name
    low = name.lower()
    text = data.decode("utf-8", errors="replace")
    if not text.strip():
        raise BuildError(f"{name}이(가) 비어 있습니다.")
    if low.endswith(".xyz"):
        fmt = "xyz"
    elif low.endswith((".cif", ".mcif")):
        fmt = "cif"
    elif low.endswith(".vasp") or low.startswith(("poscar", "contcar")):
        fmt = "poscar"
    elif "_cell_length_a" in text:
        fmt = "cif"
    elif low.endswith(".txt") or "." not in low:
        fmt = "poscar"
    else:
        raise BuildError(f"{name}: 지원하지 않는 형식입니다. CIF(.cif), POSCAR/CONTCAR(.vasp), XYZ(.xyz)를 올려 주세요.")
    import warnings
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            if fmt == "xyz":
                s = Molecule.from_str(text, fmt="xyz")
            else:
                s = Structure.from_str(text, fmt=fmt)
    except Exception as e:
        print(f"[upload] {name} 읽기 실패: {type(e).__name__}: {e}")      # 원인은 서버 로그에만
        raise BuildError(FORMAT_HELP[fmt])
    if not len(s):
        raise BuildError(f"{name}에서 원자를 찾지 못했습니다. " + FORMAT_HELP[fmt])
    if fmt != "xyz":
        if s.volume < 1e-3 or not np.isfinite(s.lattice.abc).all():
            raise BuildError(f"{name}의 단위격자 부피가 0입니다. 격자 길이·각도를 확인하세요.")
        if not s.is_ordered:
            return s            # 무질서 구조: 서버가 configs.order_disordered로 질서 배치를 만든다
    return _check_size(s)


# ---------------------------------------------------------------- 결합
def parent_bulk_bonds(s):
    """bulk 구조의 결합 차단 거리. 단원소면 같은 원소끼리, 화합물이면 crystal.bond_cutoffs 규칙."""
    import crystal
    return crystal.bond_cutoffs(conventional(s))


def parent_bonds(s):
    return dict(parent_bulk_bonds(s))


# ---------------------------------------------------------------- 생성
def conventional(s):
    return SpacegroupAnalyzer(s, symprec=SYMPREC).get_conventional_standard_structure()


def make_supercell(s, scale):
    scale = [max(1, min(6, int(x))) for x in (list(scale) + [1, 1, 1])[:3]]
    return _check_size(s * scale), scale


def make_defect(s, supercell=(2, 2, 2), vacancies=(), substitutions=()):
    """vacancies: [{"element": "O", "count": 1}], substitutions: [{"from": "Si", "to": "P", "count": 1}].
    결함은 초격자 중심에 가장 가까운 자리부터 고른다 (화면 가운데 보이게)."""
    sc, scale = make_supercell(s, supercell)
    centre = sc.lattice.get_cartesian_coords([0.5, 0.5, 0.5])
    used, changes = set(), []

    def pick(el, n):
        idx = [i for i, site in enumerate(sc) if site.specie.symbol == el and i not in used]
        if len(idx) < n:
            raise BuildError(f"{el} 자리가 {len(idx)}개뿐이라 {n}개를 바꿀 수 없습니다.")
        idx.sort(key=lambda i: np.linalg.norm(sc[i].coords - centre))
        return idx[:n]

    for sub in substitutions:
        for i in pick(sub["from"], int(sub.get("count", 1))):
            used.add(i)
            changes.append(dict(kind="치환", site=i, element=sub["from"], new=sub["to"]))
    for vac in vacancies:
        for i in pick(vac["element"], int(vac.get("count", 1))):
            used.add(i)
            changes.append(dict(kind="공공", site=i, element=vac["element"]))
    if not changes:
        raise BuildError("만들 결함이 없습니다. vacancies나 substitutions를 넣으세요.")
    for c in changes:
        if c["kind"] == "치환":
            sc.replace(c["site"], c["new"])
    vac_sites = sorted((c["site"] for c in changes if c["kind"] == "공공"), reverse=True)
    vac_coords = [dict(element=sc[i].specie.symbol, frac=[round(float(x), 5) for x in sc[i].frac_coords])
                  for i in sorted(vac_sites)]
    sc.remove_sites(vac_sites)
    # 제거 후 인덱스가 당겨지므로 치환 자리 인덱스를 다시 계산
    removed = sorted(vac_sites)
    highlight = [c["site"] - sum(r < c["site"] for r in removed) for c in changes if c["kind"] == "치환"]
    bonds = parent_bonds(s)
    for c in changes:                      # 치환 원소는 원래 원소의 결합 길이를 물려받는다
        if c["kind"] == "치환":
            for k, v in list(bonds.items()):
                a, b = k.split("-")
                for x, y in ((a, b), (b, a)):
                    if x == c["element"]:
                        nk = "-".join(sorted([c["new"], y if y != c["element"] else c["new"]]))
                        bonds.setdefault(nk, v)
                        if y == c["element"]:
                            bonds.setdefault("-".join(sorted([c["new"], c["element"]])), v)
    return dict(structure=sc, scale=scale, changes=changes, highlight=highlight, vacancy_frac=vac_coords,
                bonds=bonds)


ADSORBATES = {   # 흡착 원자가 아래(z=0)에 오도록 정의한 간단한 분자
    "H": [("H", (0, 0, 0))],
    "O": [("O", (0, 0, 0))],
    "N": [("N", (0, 0, 0))],
    "C": [("C", (0, 0, 0))],
    "CO": [("C", (0, 0, 0)), ("O", (0, 0, 1.15))],
    "OH": [("O", (0, 0, 0)), ("H", (0, 0, 0.97))],
    "H2O": [("O", (0, 0, 0)), ("H", (0.76, 0, 0.59)), ("H", (-0.76, 0, 0.59))],
}


def make_slab(s, miller, layers=4, vacuum=12.0, adsorbate=None, site="ontop", min_width=8.0):
    """bulk → (hkl) 표면 슬랩. 옆으로 min_width Å 이상 되게 늘리고, 원하면 흡착 분자를 하나 올린다."""
    from pymatgen.core.surface import SlabGenerator
    miller = tuple(int(x) for x in miller)
    if len(miller) != 3 or not any(miller) or max(abs(x) for x in miller) > 3:
        raise BuildError("Miller 지수는 [h,k,l], 각 -3~3, 전부 0은 안 됩니다.")
    layers = max(2, min(8, int(layers)))
    vacuum = max(5.0, min(25.0, float(vacuum)))
    conv = conventional(s)
    gen = SlabGenerator(conv, miller, min_slab_size=layers, min_vacuum_size=vacuum,
                        in_unit_planes=True, center_slab=True, lll_reduce=True, primitive=True)
    slabs = [x for x in gen.get_slabs(symmetrize=False) if not x.is_polar()] or gen.get_slabs(symmetrize=False)
    if not slabs:
        raise BuildError(f"{miller} 슬랩을 만들지 못했습니다.")
    slab = slabs[0]
    a, b = slab.lattice.abc[:2]
    rep = [max(1, int(np.ceil(min_width / a))), max(1, int(np.ceil(min_width / b))), 1]
    slab = slab.copy()
    slab.make_supercell(rep)
    info = dict(miller=list(miller), layers=layers, vacuum=vacuum, terminations=len(slabs), polar=slab.is_polar())
    highlight, sites_out = [], {}
    bonds = parent_bonds(s)
    if adsorbate:
        from pymatgen.analysis.adsorption import AdsorbateSiteFinder
        key = adsorbate.replace("₂", "2").strip()
        if key not in ADSORBATES:
            raise BuildError(f"흡착종은 {', '.join(ADSORBATES)} 중 하나만 됩니다.")
        asf = AdsorbateSiteFinder(slab)
        found = asf.find_adsorption_sites(distance=2.0, positions=["ontop", "bridge", "hollow"])
        sites_out = {k: len(v) for k, v in found.items() if k in ("ontop", "bridge", "hollow")}
        cands = found.get(site) or found.get("ontop") or found["all"]
        c_xy = slab.lattice.get_cartesian_coords([0.5, 0.5, 0])[:2]
        pos = min(cands, key=lambda p: np.linalg.norm(p[:2] - c_xy))      # 가운데 자리
        sp, xyz = zip(*ADSORBATES[key])
        mol = Molecule(list(sp), list(xyz))
        n0 = len(slab)
        slab = asf.add_adsorbate(mol, pos)
        highlight = list(range(n0, len(slab)))
        info.update(adsorbate=key, site=site if found.get(site) else "ontop")
        ads = ADSORBATES[key]
        for i in range(len(ads)):              # 흡착 분자 안의 결합
            for j in range(i + 1, len(ads)):
                d = float(np.linalg.norm(np.subtract(ads[i][1], ads[j][1])))
                if d < 1.6 and not (ads[i][0] == ads[j][0] == "H"):
                    k = "-".join(sorted([ads[i][0], ads[j][0]]))
                    bonds[k] = max(bonds.get(k, 0), round(d * 1.15, 3))
        bottom = slab[n0]                      # 흡착 원자 ↔ 표면 원자
        dmin = min(slab.get_distance(n0, i) for i in range(n0))
        surf_el = {slab[i].specie.symbol for i in range(n0) if slab.get_distance(n0, i) < dmin * 1.1}
        for el in surf_el:
            k = "-".join(sorted([bottom.specie.symbol, el]))
            bonds[k] = float(max(bonds.get(k, 0), round(float(dmin) * 1.12, 3)))
    s_out = Structure(slab.lattice, slab.species, slab.frac_coords)   # Slab → 일반 Structure (payload용)
    return dict(structure=_check_size(s_out), info=info, highlight=highlight, ads_sites=sites_out, bonds=bonds)


# ---------------------------------------------------------------- 분석
def xrd_pattern(s, top=12, wavelength="CuKa1", standard=True):
    """분말 XRD. 세기 상위 top개 피크를 2θ 순으로.
    standard=True: conventional 셀 기준 (MP·업로드 결정). False: 받은 셀 그대로 (편집·완화한 구조는 화면 셀이 곧 이 셀이라
    (hkl)이 화면의 면과 맞는다. 초격자 지수라 (110)이 (220)으로 나온다)."""
    from pymatgen.analysis.diffraction.xrd import XRDCalculator
    pat = XRDCalculator(wavelength=wavelength).get_pattern(conventional(s) if standard else s, two_theta_range=(10, 90))
    peaks = []
    for tt, I, hkls, d in zip(pat.x, pat.y, pat.hkls, pat.d_hkls):
        fam = [list(h["hkl"]) for h in hkls]
        hkl = fam[0]
        if len(hkl) == 4:                          # 육방정 (h k i l) → (h k l)
            hkl = [hkl[0], hkl[1], hkl[3]]
        peaks.append(dict(two_theta=round(float(tt), 2), intensity=round(float(I), 1), d=round(float(d), 4),
                          hkl=[int(x) for x in hkl], multiplicity=int(sum(h["multiplicity"] for h in hkls))))
    best = sorted((p for p in peaks if p["intensity"] >= 0.5), key=lambda p: -p["intensity"])[:top]   # 0으로 보이는 초격자 반사는 뺀다
    return dict(wavelength=wavelength, peaks=sorted(best, key=lambda p: p["two_theta"]))


def analyze(s, max_cn_sites=60):
    """업로드·생성 구조 점검. 숫자는 모두 계산값이다."""
    out = dict(formula=s.composition.reduced_formula, nsites=len(s),
               abc=[round(x, 4) for x in s.lattice.abc], angles=[round(x, 2) for x in s.lattice.angles],
               volume=round(s.volume, 3), density=round(float(s.density), 4))
    try:
        sga = SpacegroupAnalyzer(s, symprec=SYMPREC)
        out.update(spacegroup=sga.get_space_group_symbol(), sg_number=sga.get_space_group_number(),
                   crystal_system=sga.get_crystal_system())
    except Exception:
        out["spacegroup"] = "판정 실패"
    # 최근접 거리와 너무 가까운 원자쌍 (공유반지름 합의 70% 미만)
    dm = s.distance_matrix + np.eye(len(s)) * 1e9
    nn = dm.min(axis=1)
    out["shortest_distance"] = round(float(nn.min()), 3)
    close = []
    for i, j in zip(*np.where(np.triu(dm < 9e8))):
        a, b = s[i].specie, s[j].specie
        ra, rb = (a.atomic_radius or 1.0), (b.atomic_radius or 1.0)
        if dm[i, j] < 0.7 * (ra + rb) * 0.9:
            close.append(dict(i=int(i), j=int(j), pair=f"{a.symbol}-{b.symbol}", d=round(float(dm[i, j]), 3)))
    out["too_close_pairs"] = close[:10]
    # 원소별 배위수 (CrystalNN, 원자가 많으면 생략)
    if len(s) <= max_cn_sites:
        try:
            from pymatgen.analysis.local_env import CrystalNN
            cnn, cn = CrystalNN(), {}
            for i, site in enumerate(s):
                cn.setdefault(site.specie.symbol, []).append(cnn.get_cn(s, i))
            out["coordination"] = {el: sorted(set(v)) for el, v in cn.items()}
        except Exception:
            pass
    return out


def analyze_molecule(m, rec):
    """업로드한 분자(XYZ) 점검. 결합은 거리로 추정한 것이다 (XYZ에는 결합 정보가 없다)."""
    xyz = np.asarray(rec["xyz"])
    sp = rec["species"]
    dm = np.linalg.norm(xyz[:, None] - xyz[None], axis=2) + np.eye(len(sp)) * 1e9
    bt = {}
    for i, j, o in rec["bonds"]:
        a, b = sorted([sp[i], sp[j]])
        k = f"{a}{'-=≡'[o - 1]}{b}"
        bt[k] = bt.get(k, 0) + 1
    close = []
    for i, j in zip(*np.where(np.triu(dm < 0.7))):
        close.append(dict(i=int(i), j=int(j), pair=f"{sp[i]}-{sp[j]}", d=round(float(dm[i, j]), 3)))
    return dict(formula=rec["props"]["MolecularFormula"], nsites=len(sp), molecular_weight=rec["props"]["MolecularWeight"],
                pointgroup=rec["pointgroup"], bonds=bt, nbonds=len(rec["bonds"]),
                size=[round(float(x), 2) for x in np.ptp(xyz, axis=0)] if len(sp) > 1 else [0, 0, 0],
                shortest_distance=round(float(dm.min()), 3) if len(sp) > 1 else None,
                too_close_pairs=close[:10], fragments=_fragments(len(sp), rec["bonds"]),
                bonds_guessed="XYZ에는 결합 정보가 없어 원자 사이 거리로 결합과 결합차수를 추정했다")


def _fragments(n, bonds):
    """결합으로 이어진 덩어리 수 (2 이상이면 분자 여러 개 또는 결합 판정 실패)."""
    par = list(range(n))
    f = lambda x: x if par[x] == x else f(par[x])
    for i, j, _ in bonds:
        par[f(i)] = f(j)
    return len({f(i) for i in range(n)})


# ---------------------------------------------------------------- 모아레 (꼬인 이중층)
# 육방 격자 a1=(a,0), a2=(a/2, a√3/2). basis는 (원소, f1, f2, z[Å]). 격자상수는 실험값 근사.
MOIRE = {
    "graphene": dict(name="그래핀", a=2.46, interlayer=3.35, source="그래핀 실험 격자상수 근사",
                     basis=[("C", 0, 0, 0.0), ("C", 1 / 3, 1 / 3, 0.0)]),
    "hBN": dict(name="육방정 질화붕소(hBN)", a=2.50, interlayer=3.33, source="hBN 실험 격자상수 근사",
                basis=[("B", 0, 0, 0.0), ("N", 1 / 3, 1 / 3, 0.0)]),
    "MoS2": dict(name="이황화몰리브덴(MoS₂)", a=3.16, interlayer=6.15, source="2H-MoS₂ 실험 격자상수 근사",
                 basis=[("Mo", 0, 0, 0.0), ("S", 1 / 3, 1 / 3, 1.56), ("S", 1 / 3, 1 / 3, -1.56)]),
}
MAGIC_ANGLE = 1.08   # 꼬인 이중층 그래핀 매직각(도), 문헌값 근사


def moire_period(a, angle_deg):
    """모아레 주기 L = a / (2 sin(θ/2)) [Å]. θ=0이면 무한대(None)."""
    t = np.radians(abs(float(angle_deg)))
    return None if t < 1e-6 else float(a / (2 * np.sin(t / 2)))


def moire_params(material="graphene", angle=5.0, radius=None):
    key = {"그래핀": "graphene", "hbn": "hBN", "mos2": "MoS2"}.get(str(material).lower(), material)
    if key not in MOIRE:
        raise BuildError(f"모아레 재료는 {', '.join(MOIRE)} 중 하나만 됩니다.")
    m = MOIRE[key]
    angle = max(0.0, min(30.0, float(angle)))
    radius = float(radius or (50.0 if key == "MoS2" else 60.0))   # 화면에 그릴 원판 반지름(Å), Quest 성능 고려
    L = moire_period(m["a"], angle)
    return dict(material=key, name=m["name"], a=m["a"], interlayer=m["interlayer"], basis=m["basis"],
                angle=round(angle, 2), period=round(L, 2) if L else None, radius=round(radius, 1),
                magic_angle=MAGIC_ANGLE if key == "graphene" else None, source=m["source"])
