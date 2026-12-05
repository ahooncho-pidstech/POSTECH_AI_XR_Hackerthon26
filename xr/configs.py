"""배치 나열 (AI 없이): 같은 조성이라도 원자를 어디에 두느냐에 따라 다른 구조들을 대칭으로 줄여 나열하고 순위를 매긴다.

1) substitutions(s, sites, to, n): 고른 자리 중 n개를 to로 바꾸는 모든 방법을 공간군 연산으로 묶어
   서로 다른 배치만 남긴다 (예: Si 64개 중 P 2개 → 거리별로 몇 종류). 각 배치의 겹침수(같은 배치 수)와
   도펀트 사이 거리를 붙인다.
2) order_disordered(s, k): 부분 점유(무질서) CIF → 질서 배치 후보 k개 (pymatgen OrderDisorderedStructure
   Transformation, 이온 전하로 본 Ewald 에너지 순). 셀이 작아 정수가 안 되면 가장 작은 초격자로 키운다.
3) rank(structures): CHGNet으로 각 후보를 (셀 고정) 완화해 원자당 에너지 순으로 정렬. 없으면 순위 없이.
조합 수가 MAX_COMBOS를 넘으면 나열하지 않고 오류를 낸다 (그때는 규칙 고르기로 범위를 줄인다)."""
import itertools
from math import comb

import numpy as np
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer

MAX_COMBOS = 300_000
MAX_OUT = 40


def _perms(s, symprec=0.01):
    """공간군 연산마다 원자 번호 순열 (연산 후 같은 자리에 오는 원자). 원소가 맞지 않으면 그 연산은 버린다."""
    ops = SpacegroupAnalyzer(s, symprec=symprec).get_symmetry_operations(cartesian=False)
    f = s.frac_coords
    sp = np.array([x.symbol for x in s.species])
    out = []
    for op in ops:
        g = op.operate_multi(f)
        d = g[:, None, :] - f[None, :, :]
        d -= np.round(d)
        dist = np.linalg.norm(s.lattice.get_cartesian_coords(d.reshape(-1, 3)).reshape(len(f), len(f), 3), axis=2)
        p = dist.argmin(axis=1)
        if dist[np.arange(len(f)), p].max() > 0.2 or not (sp[p] == sp).all() or len(set(p)) != len(p):
            continue
        out.append(p)
    return np.array(out)


def substitutions(s, sites, to=None, n=2, op="sub"):
    sites = sorted(int(i) for i in sites)
    n = int(n)
    op = "vac" if (op == "vac" or to is None or to == "") else "sub"
    if not 1 <= n <= 4:
        raise ValueError("한 번에 1~4개까지 나열합니다.")
    if op == "vac" and n >= len(s):
        raise ValueError("원자를 모두 비울 수는 없습니다.")
    total = comb(len(sites), n)
    if total == 0:
        raise ValueError(f"고른 자리({len(sites)}개)가 개수({n}개)보다 적습니다.")
    if total > MAX_COMBOS:
        raise ValueError(f"경우의 수가 {total:,}개라 너무 많습니다. 고르는 범위를 줄이거나 개수를 줄이세요.")
    import atomsel
    wy_labels, _, _ = atomsel.wyckoff_info(s)
    P = _perms(s)
    N = len(s)
    combos = np.array(list(itertools.combinations(sites, n)), dtype=np.int64)
    if not len(P):
        P = np.arange(N)[None, :]
    # 배치 하나를 정렬된 번호 묶음 → 정수 하나로 (N진법). 모든 연산을 적용한 값 중 최소가 그 배치의 대표
    w = N ** np.arange(n, dtype=np.int64)[::-1]
    canon = np.full(len(combos), np.iinfo(np.int64).max, dtype=np.int64)
    step = max(1, 4_000_000 // max(1, len(combos)))
    for k in range(0, len(P), step):
        img = np.sort(P[k:k + step][:, combos], axis=2)          # (ops, combos, n)
        canon = np.minimum(canon, (img * w).sum(axis=2).min(axis=0))
    keys, first, counts = np.unique(canon, return_index=True, return_counts=True)
    seen = {int(kk): [tuple(int(x) for x in combos[f]), int(c)] for kk, f, c in zip(keys, first, counts)}
    out = []
    for key, (c, mult) in seen.items():
        d = sorted(round(float(s.get_distance(a, b)), 3) for a, b in itertools.combinations(c, 2))
        wy = [wy_labels[a] for a in c]
        out.append(dict(sites=list(c), count=mult, distances=d, wyckoffs=wy))
    out.sort(key=lambda x: (x["distances"][::-1] if x["distances"] else [], -x["count"]))
    out.sort(key=lambda x: -(min(x["distances"]) if x["distances"] else 0))   # 서로 먼 배치부터
    return dict(total=total, distinct=len(out), ops=int(len(P)), configs=out[:MAX_OUT],
                truncated=len(out) > MAX_OUT, op=op, to=(None if op == "vac" else to), n=n)


def apply_sub(s, sites, to):
    return apply_config(s, sites, to=to, op="sub")


def apply_config(s, sites, to=None, op="sub"):
    t = s.copy()
    if op == "vac" or not to:
        t.remove_sites(sorted((int(i) for i in sites), reverse=True))
    else:
        for i in sites:
            t.replace(int(i), to)
    return t


def boltzmann_weights(configs, T=300.0):
    """대칭 다중도(count)와 셀당 상대 에너지(e_meV_cell)로 온도 T(K)의 볼츠만 확률(0~1)을 계산한다."""
    kB_meV = 0.08617333262 * float(T)
    e = np.array([float(c["e_meV_cell"]) for c in configs], dtype=float)
    g = np.array([float(c.get("count", 1)) for c in configs], dtype=float)
    w = g * np.exp(-(e - e.min()) / max(kB_meV, 1e-6))
    p = w / w.sum()
    return [round(float(x), 4) for x in p]


def order_disordered(s, k=8, max_cell=8):
    """부분 점유 → 질서 후보. 반환: (후보 Structure 목록, 정보)."""
    from pymatgen.transformations.standard_transformations import OrderDisorderedStructureTransformation
    t = s.copy()
    # 점유율 × 자리 수가 정수가 되는 가장 작은 배수
    fracs = []
    for site in t:
        for sp, x in site.species.items():
            fracs.append(float(x))
    mult = None
    for m in range(1, max_cell + 1):
        if all(abs(x * m - round(x * m)) < 0.02 for x in fracs):
            mult = m
            break
    if mult is None:
        raise ValueError("점유율이 정수 비가 되는 작은 초격자를 찾지 못했습니다 (최대 8배).")
    if mult > 1:
        # 가장 짧은 축부터 키운다
        scale = [1, 1, 1]
        while np.prod(scale) < mult:
            ax = int(np.argmin([t.lattice.abc[i] * scale[i] for i in range(3)]))
            scale[ax] += 1
        t.make_supercell(scale)
    else:
        scale = [1, 1, 1]
    try:
        t.add_oxidation_state_by_guess()
    except Exception:
        pass
    tr = OrderDisorderedStructureTransformation(algo=OrderDisorderedStructureTransformation.ALGO_FAST)
    try:
        res = tr.apply_transformation(t, return_ranked_list=int(k))
    except Exception as e:
        raise ValueError(f"질서 배치를 만들지 못했습니다: {type(e).__name__}")
    cands = []
    for r in res:
        st = r["structure"].copy()
        try:
            st.remove_oxidation_states()
        except Exception:
            pass
        cands.append(dict(structure=st, ewald=float(r.get("energy", 0.0))))
    # 대칭으로 같은 후보는 하나만
    from pymatgen.analysis.structure_matcher import StructureMatcher
    sm, uniq = StructureMatcher(), []
    for c in cands:
        if not any(sm.fit(c["structure"], u["structure"]) for u in uniq):
            uniq.append(c)
    return uniq, dict(supercell=scale, candidates=len(uniq))


def rank(structs, relax_steps=30, fmax=0.08):
    """MLIP 완화(셀 고정, 빠른 기준) 뒤 원자당 에너지. 반환: [(index, e_per_atom, 완화 Structure)] 에너지 순."""
    import relax
    if not relax.available():
        return None
    out = []
    for i, st in enumerate(structs):
        s1, e_list = relax.relax_ase(st.copy(), fmax=fmax, steps=relax_steps, relax_cell=False)
        e = float(e_list[-1]) / len(s1)
        out.append((i, e, s1))
    out.sort(key=lambda x: x[1])
    return out
