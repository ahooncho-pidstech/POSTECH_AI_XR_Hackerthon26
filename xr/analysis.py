"""셀 분석 (AI·API 키 없이, pymatgen만): 구조 하나를 연구에 쓰는 수준으로 뜯어본다.

analyze(structure) → dict:
  symmetry   symprec를 바꿔 가며 본 공간군 (느슨하게 보면 숨은 상위 대칭이 드러난다), 기본/표준 셀 원자 수
  sites      대칭으로 같은 자리(궤도)마다: 원소, 와이코프, 개수, 배위수, 배위 모양(팔면체·사면체…),
             이웃 원소, 평균 결합 길이, 결합 길이 왜곡 지수(Baur), 결합원자가합(BVS)으로 본 산화수
  per_site   원자마다 배위수·BVS·왜곡 (3D에서 원자를 이 값으로 칠한다)
  bonds      원소 쌍마다 결합 길이 (최소/평균/최대, 개수). 같은 원소끼리 결합(예: Si–Si 이량체)은 따로 표시
  units      결합으로 이어진 묶음의 차원 (0D 분자·이량체 / 1D 사슬 / 2D 층 / 3D 골격, Larsen 방법)과
             2D면 층 방향과 층간 간격(반데르발스 틈)
  rdf        쌍 분포 함수 g(r) (전체 + 원소 쌍별), 0–8 Å
결합은 CrystalNN(이웃 판정, 결합 각도·거리 가중)으로 정한다. 원자 수가 많으면(> MAX_SITES) 국소 환경을 건너뛴다."""
import numpy as np
from pymatgen.analysis.local_env import CrystalNN
from pymatgen.analysis.graphs import StructureGraph
from pymatgen.analysis.dimensionality import get_dimensionality_larsen
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

MAX_SITES = 400
SYMPRECS = (0.001, 0.01, 0.1, 0.3)

# 배위 모양: 이웃 방향 사이 각도 목록(정렬)을 이상적인 다면체의 각도 목록과 견줘 RMS(도)가 가장 작은 것.
# 주기 이미지 이웃도 실제 벡터로 다루므로 작은 셀에서도 맞다. dev = 그 RMS (0이면 이상적인 모양)
def _ideal():
    r3, t = np.sqrt(3), np.radians
    def ring(n, z=0.0, ph=0.0):
        return [(np.cos(2 * np.pi * k / n + ph), np.sin(2 * np.pi * k / n + ph), z) for k in range(n)]
    tp_h = 0.5 * np.sqrt(4 / 3)       # 삼각기둥: 모서리 길이 같게
    G = {
        2: {"직선": [(0, 0, 1), (0, 0, -1)], "굽은": [(1, 0, 0), (np.cos(t(109.5)), np.sin(t(109.5)), 0)]},
        3: {"평면 삼각형": ring(3), "삼각뿔": [(*v[:2], -0.35) for v in ring(3)], "T자": [(1, 0, 0), (-1, 0, 0), (0, 1, 0)]},
        4: {"사면체": [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)], "평면 사각형": ring(4),
            "시소": [(0, 0, 1), (0, 0, -1), (1, 0, 0), (np.cos(t(120)), np.sin(t(120)), 0)]},
        5: {"삼각쌍뿔": ring(3) + [(0, 0, 1), (0, 0, -1)], "사각뿔": ring(4) + [(0, 0, 1)]},
        6: {"팔면체": ring(4) + [(0, 0, 1), (0, 0, -1)], "삼각기둥": ring(3, tp_h) + ring(3, -tp_h),
            "오각뿔": ring(5) + [(0, 0, 1)]},
        7: {"오각쌍뿔": ring(5) + [(0, 0, 1), (0, 0, -1)], "덮인 팔면체": ring(4) + [(0, 0, 1), (0, 0, -1), (1, 1, 1)]},
        8: {"입방체": [(x, y, z) for x in (1, -1) for y in (1, -1) for z in (1, -1)],
            "사각 엇기둥": ring(4, 0.6) + ring(4, -0.6, np.pi / 4), "육각쌍뿔": ring(6) + [(0, 0, 1), (0, 0, -1)]},
        9: {"세 번 덮인 삼각기둥": ring(3, tp_h) + ring(3, -tp_h) + ring(3, 0, np.pi / 3)},
        12: {"입방팔면체": [p for p in {(a, b, 0) for a in (1, -1) for b in (1, -1)} | {(a, 0, b) for a in (1, -1) for b in (1, -1)}
                          | {(0, a, b) for a in (1, -1) for b in (1, -1)}],
             "육방 밀집": ring(6) + [(np.cos(a) / r3, np.sin(a) / r3, z) for z in (np.sqrt(2 / 3), -np.sqrt(2 / 3))
                                for a in np.radians([30, 150, 270])],
             "정이십면체": [(0, a, b * (1 + 5 ** .5) / 2) for a in (1, -1) for b in (1, -1)] + [(a, b * (1 + 5 ** .5) / 2, 0) for a in (1, -1) for b in (1, -1)]
                       + [(b * (1 + 5 ** .5) / 2, 0, a) for a in (1, -1) for b in (1, -1)]},
    }
    return {cn: {k: _angles(np.array(v, float)) for k, v in d.items()} for cn, d in G.items()}


def _angles(v):
    v = v / np.linalg.norm(v, axis=1)[:, None]
    c = np.clip(v @ v.T, -1, 1)
    i, j = np.triu_indices(len(v), 1)
    return np.sort(np.degrees(np.arccos(c[i, j])))


_IDEAL = None


def shape_of(vecs):
    """vecs: 중심 → 이웃 벡터 (N×3). → (모양 이름, RMS 각도 편차 °) 또는 (None, None)."""
    global _IDEAL
    if _IDEAL is None:
        _IDEAL = _ideal()
    cands = _IDEAL.get(len(vecs))
    if not cands or len(vecs) < 2:
        return None, None
    a = _angles(np.asarray(vecs, float))
    best = min(((float(np.sqrt(np.mean((a - ref) ** 2))), k) for k, ref in cands.items()))
    return best[1], round(best[0], 1)


DIM_KO = {0: "0차원 (분자·덩어리)", 1: "1차원 (사슬)", 2: "2차원 (층)", 3: "3차원 (골격)"}


def _graph(s):
    cnn = CrystalNN()
    make = getattr(StructureGraph, "from_local_env_strategy", None) or StructureGraph.with_local_env_strategy
    return make(s, cnn)


def _oxidation(s):
    try:
        from pymatgen.analysis.bond_valence import BVAnalyzer
        return BVAnalyzer().get_valences(s)
    except Exception:
        return None


def _symmetry(s):
    out, last = [], None
    for p in SYMPRECS:
        try:
            sga = SpacegroupAnalyzer(s, symprec=p)
            sym, num = sga.get_space_group_symbol(), sga.get_space_group_number()
        except Exception:
            continue
        if sym != last:
            out.append(dict(symprec=p, symbol=sym, number=num))
            last = sym
    prim = None
    try:
        prim = len(SpacegroupAnalyzer(s, symprec=0.01).find_primitive() or s)
    except Exception:
        pass
    return dict(scan=out, nsites=len(s), primitive_nsites=prim)


def rdf(s, rmax=8.0, dr=0.05, pairs=True):
    """g(r): 셀 안 원자 i와 rmax 안 모든 이웃 j(주기 이미지 포함). 원소 쌍별 부분 g(r)도."""
    edges = np.arange(0, rmax + dr, dr)
    r = (edges[:-1] + edges[1:]) / 2
    shell = 4 * np.pi * r ** 2 * dr
    n, V = len(s), s.lattice.volume
    els = sorted({sp.symbol for sp in s.species})
    cnt = {e: sum(1 for x in s.species if x.symbol == e) for e in els}
    tot = np.zeros(len(r))
    part = {}
    ci, cj, _, d = s.get_neighbor_list(rmax)
    for a, b, x in zip(ci, cj, d):
        if x < 1e-6:
            continue
        k = int(x / dr)
        if k >= len(r):
            continue
        tot[k] += 1
        if pairs:
            ea, eb = sorted([s[a].specie.symbol, s[b].specie.symbol])
            part.setdefault(f"{ea}-{eb}", np.zeros(len(r)))[k] += 1
    g = tot / (n * (n / V) * shell)
    out = dict(r=[round(float(x), 3) for x in r], g=[round(float(x), 3) for x in g], partial={})
    for key, h in part.items():
        a, b = key.split("-")      # 이웃 목록은 i→j, j→i를 다 세므로 다른 원소 쌍은 2로 나눈다
        gp = h / (cnt[a] * cnt[b] / V * shell * (2 if a != b else 1))
        out["partial"][key] = [round(float(x), 3) for x in gp]
    return out


def _layers(s, sg):
    """2D 골격이면 층 법선(가장 큰 빈 틈 방향)과 층간 간격(층 사이 가장 가까운 원자 거리)."""
    # 결합 그래프의 연결 성분 = 층. 각 층 원자의 분수좌표에서 층 사이 방향을 찾는다
    import networkx as nx
    g = nx.Graph(sg.graph.to_undirected())
    comps = [sorted(c) for c in nx.connected_components(g)]
    if len(comps) < 1:
        return None
    best = None
    for ax in range(3):
        f = np.sort(s.frac_coords[:, ax] % 1.0)
        gaps = np.diff(np.concatenate([f, [f[0] + 1]]))
        k = int(np.argmax(gaps))
        L = s.lattice.abc[ax]
        # 수직 방향 길이: 그 축 격자벡터를 나머지 두 축이 만드는 면의 법선에 사영
        o = [a for a in range(3) if a != ax]
        nrm = np.cross(s.lattice.matrix[o[0]], s.lattice.matrix[o[1]])
        nrm /= np.linalg.norm(nrm)
        h = abs(float(np.dot(s.lattice.matrix[ax], nrm)))
        gap = float(gaps[k]) * h
        if best is None or gap > best["gap"]:
            best = dict(axis="abc"[ax], gap=round(gap, 3), layers=len(comps))
    return best


def analyze(s, rdf_pairs=True):
    s = s.copy()
    if not s.is_ordered:
        raise ValueError("부분 점유(무질서)가 있는 구조입니다. 먼저 질서 배치를 만드세요.")
    out = dict(symmetry=_symmetry(s), formula=s.composition.reduced_formula, nsites=len(s))
    out["rdf"] = rdf(s, pairs=rdf_pairs)
    if len(s) > MAX_SITES:
        out["note"] = f"원자가 {len(s)}개라 국소 환경 분석은 건너뛰었습니다 (최대 {MAX_SITES}개)."
        return out
    sg = _graph(s)
    ox = _oxidation(s)
    eq = SpacegroupAnalyzer(s, symprec=0.01).get_symmetry_dataset()
    wy, equiv = list(eq.wyckoffs), list(eq.equivalent_atoms)
    per = []
    bonds = {}
    for i in range(len(s)):
        nb = sg.get_connected_sites(i)
        cn = len(nb)
        idx = [c.index for c in nb]
        ls = [c.dist for c in nb]
        shape, q = shape_of([c.site.coords - s[i].coords for c in nb]) if cn >= 2 else (None, None)
        lav = float(np.mean(ls)) if ls else None
        baur = float(np.mean([abs(x - lav) for x in ls]) / lav) if ls else None
        per.append(dict(el=s[i].specie.symbol, cn=cn, shape=shape, q=q,
                        nbrs=sorted(c.site.specie.symbol for c in nb),
                        bond=round(lav, 3) if lav else None, baur=round(baur, 4) if baur is not None else None,
                        ox=ox[i] if ox else None))
    # 결합 = 그래프의 변 (주기 이미지 포함, 한 번씩)
    for u, v, dd in sg.graph.edges(data=True):
        ea, eb = sorted([s[u].specie.symbol, s[v].specie.symbol])
        bonds.setdefault(f"{ea}-{eb}", []).append(s.get_distance(u, v, jimage=dd.get("to_jimage")))
    # 대칭 궤도별 요약
    orbits = {}
    for i, e in enumerate(equiv):
        orbits.setdefault(int(e), []).append(i)
    sites = []
    wy_scale = len(eq.std_types) / max(1, len(s))
    wy_per_site = [""] * len(s)
    for rep, members in orbits.items():
        p = per[rep]
        nb_count = {}
        for x in p["nbrs"]:
            nb_count[x] = nb_count.get(x, 0) + 1
        wlabel = f"{max(1, int(round(len(members) * wy_scale)))}{wy[rep]}"
        for j in members:
            wy_per_site[j] = wlabel
        sites.append(dict(el=p["el"], wyckoff=wlabel, n=len(members), i=rep, sites=members, cn=p["cn"],
                          shape=p["shape"], dev=p["q"], nbrs=nb_count, bond=p["bond"], baur=p["baur"], ox=p["ox"],
                          cn_range=[min(per[j]["cn"] for j in members), max(per[j]["cn"] for j in members)]))
    sites.sort(key=lambda x: (x["el"], x["wyckoff"], x["i"]))
    out["sites"] = sites
    out["per_site"] = dict(cn=[p["cn"] for p in per], baur=[p["baur"] for p in per],
                           ox=[p["ox"] for p in per] if ox else None, shape=[p["shape"] for p in per],
                           wyckoff=wy_per_site, orbit=[int(e) for e in equiv])
    out["bonds"] = [dict(pair=k, n=len(v), min=round(min(v), 3), mean=round(float(np.mean(v)), 3), max=round(max(v), 3),
                         homo=k.split("-")[0] == k.split("-")[1])
                    for k, v in sorted(bonds.items())]
    try:
        dim = int(get_dimensionality_larsen(sg))
    except Exception:
        dim = None
    out["units"] = dict(dim=dim, label=DIM_KO.get(dim))
    if dim == 2:
        out["units"]["layers"] = _layers(s, sg)
    if dim == 0:
        import networkx as nx
        comps = list(nx.connected_components(nx.Graph(sg.graph.to_undirected())))
        out["units"]["clusters"] = sorted({_formula([s[j].specie.symbol for j in c]) for c in comps})
    out["oxidation_note"] = None if ox else "결합원자가합으로 산화수를 정하지 못했습니다 (금속·공유결합 물질은 흔합니다)."
    return out


def _formula(els):
    from pymatgen.core import Composition
    return Composition("".join(els)).reduced_formula
