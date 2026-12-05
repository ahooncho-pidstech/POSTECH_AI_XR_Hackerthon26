"""원자 위치 풀기 (구조 완화): 범용 머신러닝 퍼텐셜(MLIP, 기본 Orb-v3 conservative)로 원자와 선택적으로 셀까지 완화한다.

기본은 셀 크기와 모양을 고정하고 원자 위치만 움직인다 (묽은 결함 계산의 보통 방식).
relax_cell=True이면 FrechetCellFilter로 격자 상수와 원자 위치를 함께 완화한다.
공통 ASE 계산기 인터페이스를 쓰므로 환경변수 MLIP_MODEL로 백엔드를 바꿀 수 있다:
  - orb (기본): orb_v3_conservative_20_omat (Matbench Discovery F1 ~0.91, 에너지 보존형, 포논 안정적)
  - mace: MACE-MPA-0 (mace-torch 설치 시)
  - chgnet: CHGNet (기존 호환용)
결과는 DFT가 아니라 머신러닝 퍼텐셜 값이므로 모델 이름과 조건을 항상 함께 반환한다."""
import importlib.util
import os
import threading

import numpy as np

MAX_SITES = 200
_lock = threading.Lock()
_calc = None
_model_label = None


def _backend():
    want = os.environ.get("MLIP_MODEL", "").strip().lower()
    has_orb = importlib.util.find_spec("orb_models") is not None and importlib.util.find_spec("ase") is not None
    has_mace = importlib.util.find_spec("mace") is not None and importlib.util.find_spec("ase") is not None
    has_chg = importlib.util.find_spec("chgnet") is not None
    if want in ("orb", "orb-v3", "orb_v3"):
        return "orb" if has_orb else None
    if want == "mace":
        return "mace" if has_mace else None
    if want == "chgnet":
        return "chgnet" if has_chg else None
    if has_orb:
        return "orb"
    if has_mace:
        return "mace"
    if has_chg:
        return "chgnet"
    return None


def available():
    return _backend() is not None


def model_name():
    if _model_label:
        return _model_label
    b = _backend()
    return {"orb": "Orb-v3 (conservative)", "mace": "MACE-MPA-0", "chgnet": "CHGNet"}.get(b, "")


def get_calculator():
    """스레드 안전하게 ASE 계산기를 한 번만 불러온다."""
    global _calc, _model_label
    with _lock:
        if _calc is not None:
            return _calc
        b = _backend()
        if b == "orb":
            from orb_models.forcefield import pretrained
            from orb_models.forcefield.calculator import ORBCalculator
            ff = pretrained.orb_v3_conservative_inf_omat(device="cpu", precision="float32-high", compile=False)
            _calc = ORBCalculator(ff, device="cpu")
            _model_label = "Orb-v3 (conservative)"
        elif b == "mace":
            from mace.calculators import mace_mp
            _calc = mace_mp(model="medium-mpa-0", device="cpu", default_dtype="float32")
            _model_label = "MACE-MPA-0"
        elif b == "chgnet":
            from chgnet.model.dynamics import CHGNetCalculator
            _calc = CHGNetCalculator()
            _model_label = "CHGNet"
        else:
            raise RuntimeError("구조 완화 MLIP 모델(orb-models, mace-torch, chgnet 중 하나)이 설치되어 있지 않습니다.")
        return _calc


def _shell(s, f, skip=None):
    """분수좌표 f 둘레 첫 이웃 껍질 (가장 가까운 거리의 1.2배 안) 원자 번호."""
    d = [(s.lattice.get_distance_and_image(f, site.frac_coords)[0], j) for j, site in enumerate(s) if j != skip]
    d = [(x, j) for x, j in d if x > 0.1]
    if not d:
        return []
    m = min(x for x, _ in d)
    return [j for x, j in d if x < 1.2 * m]


def relax_ase(s, fmax=0.02, steps=150, relax_cell=False):
    """ASE LBFGS 완화. 반환: (완화 Structure, 에너지 목록)."""
    from ase.optimize import LBFGS
    from pymatgen.io.ase import AseAtomsAdaptor

    atoms = AseAtomsAdaptor.get_atoms(s)
    atoms.calc = get_calculator()
    energies = []

    def rec():
        energies.append(float(atoms.get_potential_energy()))

    target = atoms
    if relax_cell:
        from ase.filters import FrechetCellFilter
        target = FrechetCellFilter(atoms)

    opt = LBFGS(target, logfile=None)
    opt.attach(rec, interval=1)
    opt.run(fmax=float(fmax), steps=int(steps))
    if not energies:
        energies.append(float(atoms.get_potential_energy()))
    return AseAtomsAdaptor.get_structure(atoms), energies


def relax(s, highlight=(), vacancies=(), fmax=0.02, steps=150, relax_cell=False):
    """반환: (완화된 Structure, info). info.disp = 원자별 이동 벡터 (Å, 최소 이미지)."""
    if len(s) > MAX_SITES:
        raise ValueError(f"원자가 {len(s)}개라 너무 많습니다 (최대 {MAX_SITES}개).")
    s1, e = relax_ase(s.copy(), fmax=fmax, steps=steps, relax_cell=relax_cell)
    df = s1.frac_coords - s.frac_coords
    df -= np.round(df)
    disp = s1.lattice.get_cartesian_coords(df)
    mag = np.linalg.norm(disp, axis=1)
    k = int(mag.argmax())
    # 결함 둘레 거리: 치환 원자-이웃 평균 거리, 공공 자리-이웃 평균 거리 (전 → 후)
    pairs = []
    for i in highlight:
        if i >= len(s):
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
    info = dict(model=model_name(), fixed_cell=not relax_cell, steps=len(e), fmax=fmax,
                energy=[round(e[0], 4), round(e[-1], 4)], de=round(e[-1] - e[0], 4),
                max_disp=round(float(mag[k]), 3), max_site=k, max_el=s[k].specie.symbol,
                disp=[[round(float(x), 4) for x in v] for v in disp], pairs=pairs)
    if relax_cell:
        v0, v1 = float(s.volume), float(s1.volume)
        info["cell"] = dict(
            abc_before=[round(float(x), 4) for x in s.lattice.abc],
            abc_after=[round(float(x), 4) for x in s1.lattice.abc],
            angles_before=[round(float(x), 2) for x in s.lattice.angles],
            angles_after=[round(float(x), 2) for x in s1.lattice.angles],
            vol_before=round(v0, 2),
            vol_after=round(v1, 2),
            dvol_pct=round((v1 - v0) / max(v0, 1e-6) * 100, 2),
        )
    return s1, info
