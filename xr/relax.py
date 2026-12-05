"""원자 위치 풀기 (구조 완화): 범용 머신러닝 퍼텐셜(MLIP)로 원자를 힘이 0이 되는 쪽으로 옮긴다.

기본은 셀 크기와 모양을 고정하고 원자 위치만 움직인다 (묽은 결함 계산의 보통 방식).
relax_cell=True이면 FrechetCellFilter로 격자 상수와 원자 위치를 함께 완화한다 (계산 탭 '셀도 함께'). CPU에서 원자 100개 안팎이면
수 초~수십 초. 결과는 DFT가 아니라 DFT를 흉내 낸 기계학습 모델의 값이므로 화면과 답에 그렇게 밝힌다.
모델은 환경변수 RELAX_MODEL로 고른다 (MODELS 키, 기본 7net-mf-ompa, 패키지가 없으면 FALLBACK 순서로 설치된 것). 모든 모델을 같은 ASE 계산기 + LBFGS로 돌린다.
모델 패키지가 없으면 available()이 False이고 서버는 버튼을 숨기게 알린다 (requirements-relax.txt).
모델 선택 근거: tests/validation/bench/run_structure.py (docs/validation/substitution_engine.md)."""
import importlib.util
import os
import threading

import numpy as np

MAX_SITES = 200
# 이름 → (패키지, 화면·답에 쓰는 이름)
MODELS = {
    "chgnet": ("chgnet", "CHGNet"),
    "7net-0": ("sevenn", "SevenNet-0"),
    "7net-mf-ompa": ("sevenn", "SevenNet-MF-ompa"),
    "7net-omat": ("sevenn", "SevenNet-omat"),
    "orb-v3": ("orb_models", "ORB v3"),
}
# 벤치마크(2026-12-05, A100, 정확도 우선): 국소 구조 출처 확인 16건 중 MF-ompa 16 (치환 MAE 0.0079 Å),
# ORB v3 16 (0.0086 Å), SevenNet-0 12, CHGNet 9. 에너지 순위 ΔE MAE MF-ompa 3.9, ORB 4.7, SevenNet-0 6.3,
# CHGNet 9.5 meV/원자. GPU에서 71원자 완화 MF-ompa 1.7 s, ORB 0.7 s. CPU에서는 둘 다 수십 초~100 s.
DEFAULT = "7net-mf-ompa"
FALLBACK = ["7net-mf-ompa", "orb-v3", "7net-0", "chgnet"]     # 정확도 순, 패키지가 없을 때 차례로
MODEL = os.environ.get("RELAX_MODEL", DEFAULT)
if MODEL not in MODELS:
    MODEL = DEFAULT
if importlib.util.find_spec(MODELS[MODEL][0]) is None:
    MODEL = next((m for m in FALLBACK if importlib.util.find_spec(MODELS[m][0]) is not None), MODEL)
_calc = None
_lock = threading.Lock()      # 서버 요청이 겹쳐도 모델은 한 번만 불러온다
# 계산기 하나를 모든 요청이 함께 쓴다. ASE 계산기는 마지막 결과를 자기 안에 들고 있어서 두 요청이 동시에 쓰면
# 서로의 힘을 읽는다 (포논 두 개를 동시에 돌리면 안정한 TiO2에 허수 모드가 생겼다). 그래서 계산은 한 번에 하나씩.
busy = threading.RLock()


def available():
    return importlib.util.find_spec(MODELS[MODEL][0]) is not None


def model_name():
    return MODELS[MODEL][1]


def device():
    """RELAX_DEVICE (cpu/cuda)가 있으면 그것, 없으면 GPU가 보이면 cuda."""
    import torch
    d = os.environ.get("RELAX_DEVICE") or ("cuda" if torch.cuda.is_available() else "cpu")
    if d.startswith("cuda"):
        # TF32 행렬곱(A100 등)은 힘이 흔들려 LBFGS가 fmax 0.02에 못 닿고 걸음 상한까지 돈다.
        # NVIDIA 컨테이너는 TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=1로 기본 켜 두므로 여기서 끈다
        torch.backends.cuda.matmul.allow_tf32 = False
        torch.backends.cudnn.allow_tf32 = False
    return d


def calculator():
    global _calc
    with _lock:
        return _calculator()


def _calculator():
    global _calc
    if _calc is None:
        dev = device()
        if MODEL == "chgnet":
            from chgnet.model.dynamics import CHGNetCalculator
            _calc = CHGNetCalculator(use_device=dev)
        elif MODEL.startswith("7net"):
            from sevenn.calculator import SevenNetCalculator
            kw = dict(model=MODEL, device=dev)
            if MODEL == "7net-mf-ompa":
                kw["modal"] = "mpa"           # MP(PBE)에 맞춘 출력 머리
            _calc = SevenNetCalculator(**kw)
        elif MODEL == "orb-v3":
            from orb_models.forcefield import pretrained
            from orb_models.forcefield.calculator import ORBCalculator
            # torch.compile은 Windows에서 MSVC가 없으면 실패 → Windows만 끈다 (끄면 CPU에서 2배 넘게 느림)
            orbff = pretrained.orb_v3_conservative_inf_mpa(device=dev, precision="float32-highest", compile=os.name != "nt")
            _calc = ORBCalculator(orbff, device=dev)
    return _calc


get_calculator = calculator     # 포논(phonon.py)이 같은 계산기를 쓴다


def run(s, fmax=0.02, steps=200, rattle=0.0, seed=1, relax_cell=False):
    """LBFGS 완화 (기본 셀 고정). 반환: (완화된 Structure, 에너지 목록 [처음 … 끝] eV).
    rattle > 0이면 시작 전에 원자를 표준편차 rattle Å로 흔들어 대칭을 깬다 (같은 seed면 같은 결과).
    relax_cell=True면 FrechetCellFilter로 셀도 함께 푼다."""
    from ase.optimize import LBFGS
    from pymatgen.io.ase import AseAtomsAdaptor
    ad = AseAtomsAdaptor()
    a = ad.get_atoms(s)
    if rattle:
        a.rattle(stdev=rattle, seed=seed)
    with busy:
        a.calc = calculator()
        energies = [float(a.get_potential_energy())]
        target = a
        if relax_cell:
            from ase.filters import FrechetCellFilter
            target = FrechetCellFilter(a)
        opt = LBFGS(target, logfile=None)
        opt.attach(lambda: energies.append(float(a.get_potential_energy())))
        opt.run(fmax=fmax, steps=steps)
    s1 = ad.get_structure(a)
    return s1, energies


def relax_ase(s, fmax=0.02, steps=200, relax_cell=False):
    """예전 이름 (configs.rank가 부른다)."""
    return run(s, fmax=fmax, steps=steps, relax_cell=relax_cell)


def _shell(s, f, skip=None):
    """분수좌표 f 둘레 첫 이웃 껍질 (가장 가까운 거리의 1.2배 안) 원자 번호."""
    d = [(s.lattice.get_distance_and_image(f, site.frac_coords)[0], j) for j, site in enumerate(s) if j != skip]
    d = [(x, j) for x, j in d if x > 0.1]
    if not d:
        return []
    m = min(x for x, _ in d)
    return [j for x, j in d if x < 1.2 * m]


def relax(s, highlight=(), vacancies=(), fmax=0.02, steps=200, rattle=0.0, relax_cell=False):
    """반환: (완화된 Structure, info). info.disp = 원자별 이동 벡터 (Å, 최소 이미지)."""
    if len(s) > MAX_SITES:
        raise ValueError(f"원자가 {len(s)}개라 너무 많습니다 (최대 {MAX_SITES}개).")
    s1, e = run(s, fmax=fmax, steps=steps, rattle=rattle, relax_cell=relax_cell)
    df = s1.frac_coords - s.frac_coords
    df -= np.round(df)
    disp = s1.lattice.get_cartesian_coords(df)
    mag = np.linalg.norm(disp, axis=1)
    k = int(mag.argmax())
    # 결함 둘레 거리: 치환 원자-이웃 평균 거리, 공공 자리-이웃 평균 거리 (전 → 후)
    pairs = []
    for i in highlight:
        if not 0 <= i < len(s):
            continue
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
    info = dict(model=model_name(), fixed_cell=not relax_cell, steps=len(e) - 1, fmax=fmax, rattle=rattle,
                energy=[round(e[0], 4), round(e[-1], 4)], de=round(e[-1] - e[0], 4),
                max_disp=round(float(mag[k]), 3), max_site=k, max_el=s[k].specie.symbol,
                disp=[[round(float(x), 4) for x in v] for v in disp], pairs=pairs)
    if relax_cell:
        v0, v1 = float(s.volume), float(s1.volume)
        info["cell"] = dict(abc_before=[round(float(x), 4) for x in s.lattice.abc], abc_after=[round(float(x), 4) for x in s1.lattice.abc],
                            angles_before=[round(float(x), 2) for x in s.lattice.angles], angles_after=[round(float(x), 2) for x in s1.lattice.angles],
                            vol_before=round(v0, 2), vol_after=round(v1, 2), dvol_pct=round((v1 - v0) / max(v0, 1e-6) * 100, 2))
    return s1, info
