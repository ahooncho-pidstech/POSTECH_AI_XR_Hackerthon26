"""원자 고르기 (atomsel: 표준 모듈 select와 이름이 겹치지 않게) (편집 v2): 규칙으로 원자 묶음을 고른다. 편집 op의 "sel"이 이 형식이다.

고르기 (dict 하나, 조합 가능):
  {"idx": [3, 5]}                          원자 번호
  {"el": "O"} / {"el": ["O", "S"]}         원소
  {"orbit": 5}                             5번 원자와 대칭으로 같은 자리 전부 (현재 구조의 공간군 기준)
  {"wyckoff": "8a"} / {"wyckoff": ["4a","8c"]}  와이코프 기호(다중도+문자 또는 문자)로 고르기
  {"sphere": {"at": 5 | [fx,fy,fz], "r": 3.0}}       점 또는 원자 둘레 r Å 안 (주기 경계 포함)
  {"slab": {"axis": "c", "from": 0.4, "to": 0.6}}    분수좌표 범위 (축 a/b/c, 넘어가면 감아 돈다)
  {"plane": {"hkl": [1,1,1], "k": 0, "tol": 0.3}}     (hkl) 면 묶음 중 k번째 면 위(±tol Å) 원자 (원점 면이 0)
  {"cn": {"el": "Ti", "lt": 6}}            배위수 조건 (lt/le/eq/ge/gt), el은 생략 가능
  {"all": [고르기...]} / {"any": [...]} / {"not": 고르기}
결과는 정렬된 원자 번호 목록. 빈 목록이면 편집이 오류를 낸다."""
import numpy as np

from pymatgen.symmetry.analyzer import SpacegroupAnalyzer


class SelectError(ValueError):
    pass


def wyckoff_info(s, symprec=0.01):
    """각 원자의 결정학적 와이코프 기호(예: '8a', '4f', 초격자/원시셀도 표준 격자 다중도 기준)와 대칭 대표 번호를 반환한다."""
    ds = SpacegroupAnalyzer(s, symprec=symprec).get_symmetry_dataset()
    wy = list(ds.wyckoffs)
    eq = np.array(ds.equivalent_atoms, dtype=int)
    counts = {}
    for e in eq:
        counts[int(e)] = counts.get(int(e), 0) + 1
    scale = len(ds.std_types) / max(1, len(s))
    labels = [f"{max(1, int(round(counts[int(eq[i])] * scale)))}{wy[i]}" for i in range(len(s))]
    return labels, eq, wy


def _frac_dist(s, f0, idx=None):
    """분수좌표 f0와 각 원자의 최소 이미지 거리 (Å)."""
    df = s.frac_coords - np.asarray(f0, float)
    df -= np.round(df)
    d = np.linalg.norm(s.lattice.get_cartesian_coords(df), axis=1)
    return d


def _cn(s):
    from pymatgen.analysis.local_env import CrystalNN
    cnn = CrystalNN()
    out = []
    for i in range(len(s)):
        try:
            out.append(cnn.get_cn(s, i))
        except Exception:
            out.append(-1)
    return np.array(out)


def resolve(s, sel, _cache=None):
    if _cache is None:
        _cache = {}
    n = len(s)
    if not isinstance(sel, dict) or not sel:
        raise SelectError("고르기 조건이 비었습니다.")
    masks = []
    for key, v in sel.items():
        m = np.zeros(n, bool)
        if key == "idx":
            for i in v:
                if not 0 <= int(i) < n:
                    raise SelectError(f"{i}번 원자가 없습니다.")
                m[int(i)] = True
        elif key == "el":
            els = {v} if isinstance(v, str) else set(v)
            m = np.array([sp.symbol in els for sp in s.species])
        elif key == "orbit":
            if "wy" not in _cache:
                _cache["wy"] = wyckoff_info(s)
            eq = _cache["wy"][1]
            if not 0 <= int(v) < n:
                raise SelectError(f"{v}번 원자가 없습니다.")
            m = eq == eq[int(v)]
        elif key == "wyckoff":
            if "wy" not in _cache:
                _cache["wy"] = wyckoff_info(s)
            labels, _, letters = _cache["wy"]
            targets = [v] if isinstance(v, str) else list(v)
            want = {str(x).strip().lower() for x in targets if str(x).strip()}
            if not want:
                raise SelectError("와이코프 기호가 비었습니다.")
            m = np.array([(labels[i].lower() in want) or (letters[i].lower() in want) for i in range(n)])
        elif key == "sphere":
            at, r = v.get("at"), float(v.get("r", 3.0))
            f0 = s[int(at)].frac_coords if isinstance(at, (int, float)) else at
            m = _frac_dist(s, f0) <= r + 1e-6
        elif key == "slab":
            ax = "abc".index(v.get("axis", "c"))
            lo, hi = float(v.get("from", 0)), float(v.get("to", 1))
            f = s.frac_coords[:, ax] % 1.0
            m = (f >= lo - 1e-6) & (f <= hi + 1e-6) if lo <= hi else (f >= lo - 1e-6) | (f <= hi + 1e-6)
        elif key == "plane":
            hkl = np.array(v.get("hkl", [1, 1, 1]), float)
            if not hkl.any():
                raise SelectError("(000)은 면이 아닙니다.")
            d = s.lattice.d_hkl(hkl)
            # 분수좌표 f에서 (hkl)·f = 면 번호(실수). 정수 k에 가까우면 그 면 위
            t = s.frac_coords @ hkl
            k = float(v.get("k", 0))
            off = (t - k) - np.round(t - k) if v.get("periodic", True) else (t - k)
            m = np.abs(off) * d <= float(v.get("tol", 0.3))
        elif key == "cn":
            if "cn" not in _cache:
                _cache["cn"] = _cn(s)
            c = _cache["cn"]
            m = np.ones(n, bool)
            if v.get("el"):
                m &= np.array([sp.symbol == v["el"] for sp in s.species])
            for op, f in (("lt", np.less), ("le", np.less_equal), ("eq", np.equal), ("ge", np.greater_equal), ("gt", np.greater)):
                if op in v:
                    m &= f(c, int(v[op]))
        elif key == "all":
            m = np.ones(n, bool)
            for x in v:
                m &= _mask(s, x, _cache)
        elif key == "any":
            for x in v:
                m |= _mask(s, x, _cache)
        elif key == "not":
            m = ~_mask(s, v, _cache)
        else:
            raise SelectError(f"모르는 고르기 조건입니다: {key}")
        masks.append(m)
    m = np.logical_and.reduce(masks)
    return [int(i) for i in np.where(m)[0]]


def _mask(s, sel, cache):
    m = np.zeros(len(s), bool)
    m[resolve(s, sel, cache)] = True
    return m


def pick(s, idx, frac=None, count=None, mode="spread", seed=0):
    """고른 원자 중 일부만: frac(비율) 또는 count(개수). mode = random(시드 고정) | spread(서로 가장 멀게, 결정적)."""
    idx = list(idx)
    if count is None and frac is None:
        return idx
    k = int(count) if count is not None else int(round(float(frac) * len(idx)))
    k = max(0, min(len(idx), k))
    if k in (0, len(idx)):
        return idx[:k]
    if mode == "random":
        rng = np.random.default_rng(int(seed))
        return sorted(int(x) for x in rng.choice(idx, size=k, replace=False))
    # spread: 가장 먼 점 뽑기 (주기 거리). 첫 점은 셀 가운데에 가장 가까운 원자
    D = s.distance_matrix[np.ix_(idx, idx)]
    c = _frac_dist(s, [0.5, 0.5, 0.5])[idx]
    chosen = [int(np.argmin(c))]
    mind = D[chosen[0]].copy()
    while len(chosen) < k:
        j = int(np.argmax(mind))
        chosen.append(j)
        mind = np.minimum(mind, D[j])
    return sorted(idx[j] for j in chosen)
