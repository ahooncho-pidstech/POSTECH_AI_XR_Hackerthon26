"""Build crystal data JSON for the XR viewer.

Default: builds structures from standard (experimental) lattice parameters.
With --mp (needs MP_API_KEY env var and `pip install mp-api`): pulls the
conventional standard structure for each mp-id from the Materials Project.

    python build_data.py            # offline standard structures
    MP_API_KEY=... python build_data.py --mp
Writes crystals.json (and injects it into index.html if present).
"""
import json, sys, os, re
import numpy as np
from pymatgen.core import Structure, Lattice
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

L = Lattice
ANIONS = {"O", "F", "Cl", "S"}
MATERIALS = [
    dict(key="Cu", name="구리 (FCC)", mp="mp-30",
         s=lambda: Structure.from_spacegroup("Fm-3m", L.cubic(3.615), ["Cu"], [[0, 0, 0]]),
         desc="면심입방(FCC). 배위수 12, 충진율 74%. 조밀면 {111}이 ABCABC로 쌓임.",
         topics=["결정구조·단위격자", "조밀충진 (ABC)", "FCC 소멸규칙: h,k,l 모두 짝수 또는 모두 홀수"]),
    dict(key="Fe", name="α-철 (BCC)", mp="mp-13",
         s=lambda: Structure.from_spacegroup("Im-3m", L.cubic(2.866), ["Fe"], [[0, 0, 0]]),
         desc="체심입방(BCC). 배위수 8, 충진율 68%. 가장 조밀한 면은 {110}.",
         topics=["결정구조·단위격자", "BCC 소멸규칙: h+k+l 짝수만 회절"]),
    dict(key="Mg", name="마그네슘 (HCP)", mp="mp-153",
         s=lambda: Structure.from_spacegroup("P6_3/mmc", L.hexagonal(3.209, 5.211), ["Mg"], [[1/3, 2/3, 1/4]]),
         desc="육방조밀(HCP). 배위수 12, 충진율 74%. 조밀면이 ABAB로 쌓임. 6₃ 나사축.",
         topics=["조밀충진 (AB)", "육방정계", "나사축 6₃ (공간군)"]),
    dict(key="Si", name="실리콘 (다이아몬드)", mp="mp-149",
         s=lambda: Structure.from_spacegroup("Fd-3m", L.cubic(5.431), ["Si"], [[0, 0, 0]]),
         desc="다이아몬드 입방. FCC 격자 + 2원자 basis (0,0,0),(¼,¼,¼). 사면체 배위(4). 점군 m-3m.",
         topics=["격자 + basis", "점군 m-3m (강의 14 정정 내용)", "다이아몬드 구조인자: 모두 짝수면 h+k+l=4n일 때만"]),
    dict(key="NaCl", name="염화나트륨 (암염)", mp="mp-22862",
         s=lambda: Structure.from_spacegroup("Fm-3m", L.cubic(5.640), ["Na", "Cl"], [[0, 0, 0], [0.5, 0.5, 0.5]]),
         desc="암염 구조. 두 FCC 부격자가 (½,0,0)만큼 어긋남. 8면체 배위(6).",
         topics=["이온결정", "구조인자: 모두 짝수→f_Na+f_Cl, 모두 홀수→f_Cl−f_Na"]),
    dict(key="CsCl", name="염화세슘", mp="mp-22865",
         s=lambda: Structure.from_spacegroup("Pm-3m", L.cubic(4.123), ["Cs", "Cl"], [[0, 0, 0], [0.5, 0.5, 0.5]]),
         desc="단순입방 격자 + 2원자 basis. BCC처럼 보이지만 BCC가 아님! 배위수 8.",
         topics=["격자 vs 구조 구분", "BCC와 달리 h+k+l 홀수도 (약하게) 회절"]),
    dict(key="ZnS", name="섬아연석 ZnS", mp="mp-10695",
         s=lambda: Structure.from_spacegroup("F-43m", L.cubic(5.409), ["Zn", "S"], [[0, 0, 0], [0.25, 0.25, 0.25]]),
         desc="다이아몬드 구조에서 두 자리를 서로 다른 원소로. 반전대칭이 사라져 점군 -43m.",
         topics=["반전중심 유무", "점군 -43m vs m-3m 비교 (Si와 나란히)"]),
    dict(key="ZnO", name="산화아연 (우르짜이트)", mp="mp-2133",
         s=lambda: Structure.from_spacegroup("P6_3mc", L.hexagonal(3.250, 5.207), ["Zn", "O"], [[1/3, 2/3, 0], [1/3, 2/3, 0.382]]),
         desc="육방정 사면체 배위 구조. HCP 부격자 두 개. 극성(polar) 결정, 점군 6mm.",
         topics=["육방정계", "극성 점군 6mm (압전성)"]),
    dict(key="CaF2", name="형석 CaF₂", mp="mp-2741",
         s=lambda: Structure.from_spacegroup("Fm-3m", L.cubic(5.463), ["Ca", "F"], [[0, 0, 0], [0.25, 0.25, 0.25]]),
         desc="Ca는 FCC, F는 모든 사면체 자리를 채움. Ca 배위수 8, F 배위수 4.",
         topics=["침입형 자리 (사면체/8면체)", "AX₂ 구조"]),
    dict(key="SrTiO3", name="티탄산스트론튬 (페로브스카이트)", mp="mp-5229",
         s=lambda: Structure.from_spacegroup("Pm-3m", L.cubic(3.905), ["Sr", "Ti", "O"], [[0, 0, 0], [0.5, 0.5, 0.5], [0.5, 0.5, 0]]),
         desc="ABO₃ 입방 페로브스카이트. Ti가 O 8면체 중심, Sr이 꼭짓점.",
         topics=["다원자 basis", "8면체 배위", "기능성 산화물"]),
    dict(key="Cu2O", name="산화구리(I) Cu₂O", mp="mp-361",
         s=lambda: Structure.from_spacegroup("Pn-3m", L.cubic(4.27), ["O", "Cu"], [[0, 0, 0], [0.25, 0.25, 0.25]]),
         desc="O는 BCC 배열, Cu는 O 사이에 선형(2배위). 강의 14 점군 예시 물질.",
         topics=["점군 예시 (강의 14 정정)", "선형 배위"]),
    dict(key="TiO2", name="루타일 TiO₂", mp="mp-2657",
         s=lambda: Structure.from_spacegroup("P4_2/mnm", L.tetragonal(4.594, 2.959), ["Ti", "O"], [[0, 0, 0], [0.305, 0.305, 0]]),
         desc="정방정계. Ti가 찌그러진 O 8면체 중심. c축 방향으로 8면체가 모서리 공유 사슬.",
         topics=["정방정계", "4₂ 나사축, 미끄럼면 (공간군)"]),
]


def rot_order(Rp):
    t = round(np.trace(Rp))
    return {3: 1, -1: 2, 0: 3, 1: 4, 2: 6}[t]


def axis_of(R, val):
    w, v = np.linalg.eig(R)
    i = np.argmin(abs(w - val))
    a = np.real(v[:, i]); a /= np.linalg.norm(a)
    # canonical sign
    for c in a:
        if abs(c) > 1e-6:
            if c < 0: a = -a
            break
    return a


def symmetry_elements(conv):
    Lt = conv.lattice.matrix.T  # columns a,b,c
    Linv = np.linalg.inv(Lt)
    ds = SpacegroupAnalyzer(conv, symprec=0.05).get_symmetry_dataset()
    rots = ds.rotations
    axes, mirrors, inv = {}, [], False
    roto = {}
    for R in rots:
        Rc = Lt @ R @ Linv
        d = round(np.linalg.det(Rc))
        if d == 1:
            n = rot_order(Rc)
            if n == 1: continue
            a = axis_of(Rc, 1)
            k = tuple(np.round(a, 3))
            axes[k] = max(axes.get(k, 0), n)
        else:
            P = -Rc
            n = rot_order(P)
            if n == 1:
                inv = True
            elif n == 2:
                a = axis_of(P, 1)
                k = tuple(np.round(a, 3))
                if k not in [tuple(m) for m in mirrors]:
                    mirrors.append(list(k))
            else:
                # rotoinversion -3 (n=6 of P), -4, -6 (n=3 of P)
                a = axis_of(P, 1)
                k = tuple(np.round(a, 3))
                bar = n  # -3, -4, -6
                roto[k] = max(roto.get(k, 0), bar)
    return dict(
        axes=[dict(dir=list(k), n=n) for k, n in axes.items()],
        rotoinv=[dict(dir=list(k), n=n) for k, n in roto.items()],
        mirrors=mirrors, inversion=inv,
        spacegroup=ds.international, sg_number=int(ds.number),
        pointgroup=ds.pointgroup,
    )


SYSTEM = lambda n: ("삼사정" if n <= 2 else "단사정" if n <= 15 else "사방정" if n <= 74 else
                    "정방정" if n <= 142 else "삼방정" if n <= 167 else "육방정" if n <= 194 else "입방정")


def get_structures(use_mp):
    if not use_mp:
        return {m["key"]: m["s"]() for m in MATERIALS}
    from mp_api.client import MPRester
    out = {}
    with MPRester(os.environ["MP_API_KEY"]) as mpr:
        for m in MATERIALS:
            s = mpr.get_structure_by_material_id(m["mp"], conventional_unit_cell=True)
            out[m["key"]] = s
            print("MP", m["mp"], s.composition.reduced_formula, s.lattice.abc)
    return out


def main():
    use_mp = "--mp" in sys.argv
    structs = get_structures(use_mp)
    data = []
    for m in MATERIALS:
        s = structs[m["key"]]
        conv = SpacegroupAnalyzer(s, symprec=0.05).get_conventional_standard_structure()
        sym = symmetry_elements(conv)
        # bond cutoffs: nearest-neighbour shell per species pair (hetero pairs only for compounds)
        els = sorted({sp.symbol for sp in conv.species})
        mind = {}
        for i, site in enumerate(conv):
            for nb in conv.get_neighbors(site, 4.0):
                a, b = sorted([site.specie.symbol, nb.specie.symbol])
                if len(els) > 1 and (a in ANIONS) == (b in ANIONS): continue
                k = f"{a}-{b}"
                mind[k] = min(mind.get(k, 9), nb.nn_distance)
        bonds = {k: round(v * 1.08, 3) for k, v in mind.items()}
        data.append(dict(bonds=bonds,
            key=m["key"], name=m["name"], formula=conv.composition.reduced_formula,
            mp=m["mp"], source="Materials Project" if use_mp else "표준 격자상수",
            lattice=np.round(conv.lattice.matrix, 5).tolist(),
            abc=[round(x, 4) for x in conv.lattice.abc],
            angles=[round(x, 2) for x in conv.lattice.angles],
            species=[str(sp.symbol) for sp in conv.species],
            Z=[int(sp.Z) for sp in conv.species],
            frac=np.round(conv.frac_coords % 1.0, 5).tolist(),
            system=SYSTEM(sym["sg_number"]), desc=m["desc"], topics=m["topics"], **sym))
    js = json.dumps(data, ensure_ascii=False)
    here = os.path.dirname(os.path.abspath(__file__))
    open(os.path.join(here, "crystals.json"), "w").write(js)
    html = os.path.join(here, "index.html")
    if os.path.exists(html):
        t = open(html, encoding="utf-8").read()
        t = re.sub(r"(<script id=\"crystal-data\" type=\"application/json\">)[\s\S]*?(</script>)",
                   lambda mm: mm.group(1) + js + mm.group(2), t)
        open(html, "w", encoding="utf-8").write(t)
    for d in data:
        print(f'{d["key"]:7s} {d["spacegroup"]:10s} #{d["sg_number"]:3d} PG {d["pointgroup"]:6s} '
              f'atoms {len(d["species"]):2d} axes {sorted([a["n"] for a in d["axes"]])} '
              f'mirrors {len(d["mirrors"])} inv {d["inversion"]}')


if __name__ == "__main__":
    main()
