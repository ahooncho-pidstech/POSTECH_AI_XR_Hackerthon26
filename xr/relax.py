"""원자 위치 풀기 (구조 완화): CHGNet 범용 머신러닝 퍼텐셜로 원자를 힘이 0이 되는 쪽으로 옮긴다.

셀 크기와 모양은 고정하고 원자 위치만 움직인다 (묽은 결함 계산의 보통 방식). CPU에서 원자 100개 안팎이면
수 초~수십 초. 결과는 DFT가 아니라 DFT를 흉내 낸 기계학습 모델의 값이므로 화면과 답에 그렇게 밝힌다.
chgnet이 없으면 available()이 False이고 서버는 버튼을 숨기게 알린다 (requirements-relax.txt)."""
import importlib.util

import numpy as np

MAX_SITES = 200
_opt = None


def available():
    return importlib.util.find_spec("chgnet") is not None


def _optimizer():
    global _opt
    if _opt is None:
        from chgnet.model import StructOptimizer
        _opt = StructOptimizer(optimizer_class="LBFGS")   # FIRE보다 걸음 수가 절반 이하 (TiO₂ 공공 53 → 23걸음)
    return _opt


def _shell(s, f, skip=None):
    """분수좌표 f 둘레 첫 이웃 껍질 (가장 가까운 거리의 1.2배 안) 원자 번호."""
    d = [(s.lattice.get_distance_and_image(f, site.frac_coords)[0], j) for j, site in enumerate(s) if j != skip]
    d = [(x, j) for x, j in d if x > 0.1]
    m = min(x for x, _ in d)
    return [j for x, j in d if x < 1.2 * m]


def relax(s, highlight=(), vacancies=(), fmax=0.02, steps=200):
    """반환: (완화된 Structure, info). info.disp = 원자별 이동 벡터 (Å, 최소 이미지)."""
    if len(s) > MAX_SITES:
        raise ValueError(f"원자가 {len(s)}개라 너무 많습니다 (최대 {MAX_SITES}개).")
    r = _optimizer().relax(s.copy(), fmax=fmax, steps=steps, relax_cell=False, verbose=False)
    s1 = r["final_structure"]
    traj = r["trajectory"]
    e = [float(x) for x in traj.energies]
    df = s1.frac_coords - s.frac_coords
    df -= np.round(df)
    disp = s.lattice.get_cartesian_coords(df)
    mag = np.linalg.norm(disp, axis=1)
    k = int(mag.argmax())
    # 결함 둘레 거리: 치환 원자-이웃 평균 거리, 공공 자리-이웃 평균 거리 (전 → 후)
    pairs = []
    for i in highlight:
        nb = _shell(s, s[i].frac_coords, skip=i)
        if nb:
            b0 = np.mean([s.get_distance(i, j) for j in nb])
            b1 = np.mean([s1.get_distance(i, j) for j in nb])
            els = sorted({s[j].specie.symbol for j in nb})
            pairs.append(dict(label=f"{s[i].specie.symbol}–{'/'.join(els)}", n=len(nb), before=round(float(b0), 3), after=round(float(b1), 3)))
    for v in vacancies:
        f = np.array(v["frac"], float)
        nb = _shell(s, f)
        if nb:
            b0 = np.mean([s.lattice.get_distance_and_image(f, s[j].frac_coords)[0] for j in nb])
            b1 = np.mean([s1.lattice.get_distance_and_image(f, s1[j].frac_coords)[0] for j in nb])
            els = sorted({s[j].specie.symbol for j in nb})
            pairs.append(dict(label=f"V<sub>{v['element']}</sub>–{'/'.join(els)}", n=len(nb), before=round(float(b0), 3), after=round(float(b1), 3)))
    info = dict(model="CHGNet", fixed_cell=True, steps=len(e), fmax=fmax,
                energy=[round(e[0], 4), round(e[-1], 4)], de=round(e[-1] - e[0], 4),
                max_disp=round(float(mag[k]), 3), max_site=k, max_el=s[k].specie.symbol,
                disp=[[round(float(x), 4) for x in v] for v in disp], pairs=pairs)
    return s1, info
