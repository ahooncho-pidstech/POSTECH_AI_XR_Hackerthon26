"""포논 계산 (AI·API 키 없이, phonopy + MLIP ASE 계산기):
유한 변위법으로 힘 상수를 구하고 감마점(Γ) 진동 모드, 허수 모드 경고, 포논 상태밀도(DOS), 300 K 열역학량을 계산한다.

입력 구조 s는 화면에 표시된 셀 그대로 쓰므로, 반환된 고유벡터(vecs)가 화면 원자 인덱스와 1:1로 맞는다.
결과는 DFT가 아니라 MLIP(예: SevenNet-MF-ompa) 계산값이므로 모델 이름과 슈퍼셀 크기를 함께 반환한다."""
import importlib.util
import time

import numpy as np

THZ_TO_CM1 = 33.3564095198152
MAX_UNIT_SITES = 48
MAX_SUPER_SITES = 160


def available():
    import relax
    return importlib.util.find_spec("phonopy") is not None and relax.available()


def _auto_supercell(s):
    """CPU에서 수 초~십여 초 안에 끝나도록 격자 길이와 원자 수에 맞춰 슈퍼셀 배수를 고른다."""
    n = len(s)
    abc = list(s.lattice.abc)
    sc = [1, 1, 1]
    for _ in range(3):
        # 가장 짧은 축부터 2배로 키우되 전체 원자 수가 64개(또는 원자가 많으면 96개)를 넘지 않게
        order = np.argsort([abc[i] * sc[i] for i in range(3)])
        grew = False
        for ax in order:
            if abc[ax] * sc[ax] >= 7.5:
                continue
            nxt = sc.copy()
            nxt[ax] += 1
            if n * int(np.prod(nxt)) <= 64:
                sc = nxt
                grew = True
                break
        if not grew:
            break
    return sc


def compute(s, supercell=None, distance=0.03, mesh=(8, 8, 8)):
    """포논 계산. 반환: dict(model, supercell, ndisp, stable, imaginary_count, modes, dos, thermal, seconds)."""
    import relax
    from phonopy import Phonopy
    from phonopy.structure.atoms import PhonopyAtoms

    if not available():
        raise RuntimeError("phonopy 또는 구조 완화 MLIP 모델이 설치되어 있지 않습니다.")
    if len(s) > MAX_UNIT_SITES:
        raise ValueError(f"포논 계산은 원자가 {MAX_UNIT_SITES}개 이하인 셀에서 지원합니다 (현재 {len(s)}개).")

    t0 = time.time()
    sc = [int(x) for x in (supercell or _auto_supercell(s))]
    if len(sc) != 3 or any(x < 1 for x in sc):
        raise ValueError("슈퍼셀 배수는 양의 정수 3개여야 합니다.")
    if len(s) * int(np.prod(sc)) > MAX_SUPER_SITES:
        raise ValueError(f"슈퍼셀 원자가 {len(s) * int(np.prod(sc))}개라 너무 많습니다 (최대 {MAX_SUPER_SITES}개).")

    unit = PhonopyAtoms(
        symbols=[sp.symbol for sp in s.species],
        cell=s.lattice.matrix,
        scaled_positions=s.frac_coords,
    )
    ph = Phonopy(unit, supercell_matrix=np.diag(sc), primitive_matrix=np.eye(3), symprec=1e-2)
    ph.generate_displacements(distance=float(distance), is_plusminus=True)
    scells = ph.supercells_with_displacements

    calc = relax.get_calculator()
    forces_list = []
    from ase import Atoms
    with relax.busy:                         # 같은 계산기를 다른 요청과 동시에 쓰지 않는다 (relax.busy 설명)
        for scell in scells:
            at = Atoms(symbols=scell.symbols, cell=scell.cell, scaled_positions=scell.scaled_positions, pbc=True)
            at.calc = calc
            f = np.array(at.get_forces(), dtype=float)
            f -= f.mean(axis=0, keepdims=True)   # 병진 불변(acoustic sum rule) 보정
            forces_list.append(f)

    ph.forces = forces_list
    ph.produce_force_constants()
    ph.symmetrize_force_constants()

    ph.run_qpoints([[0.0, 0.0, 0.0]], with_eigenvectors=True)
    qp = ph.get_qpoints_dict()
    freqs, eigvecs = qp["frequencies"][0], qp["eigenvectors"][0]
    masses = np.array(unit.masses, dtype=float)
    n_atoms = len(s)
    modes = []
    imag_count = 0
    for idx, freq in enumerate(freqs):
        f_thz = float(freq)
        # 3개 음향 병진 모드는 보통 처음 3개이며 |f| < 0.25 THz
        is_acoustic = idx < 3 and abs(f_thz) < 0.25
        is_imag = (not is_acoustic) and (f_thz < -0.15)
        if is_imag:
            imag_count += 1
        ev = np.real(eigvecs[:, idx]).reshape(n_atoms, 3)
        cart = ev / np.sqrt(masses)[:, None]
        # 병진 드리프트 제거 후 최대 변위 1.0으로 정규화 (3D 애니메이션용)
        if not is_acoustic:
            cart -= (cart * masses[:, None]).sum(axis=0, keepdims=True) / masses.sum()
        max_len = float(np.linalg.norm(cart, axis=1).max())
        if max_len > 1e-8:
            cart /= max_len
        modes.append(dict(
            i=idx,
            freq_thz=round(f_thz, 3),
            freq_cm1=round(f_thz * THZ_TO_CM1, 1),
            acoustic=is_acoustic,
            imaginary=is_imag,
            vecs=[[round(float(x), 4) for x in v] for v in cart],
        ))

    # 포논 DOS 및 300 K 열역학량 (원자 수가 많으면 메쉬를 자동으로 줄임)
    m_size = [max(3, int(round(m / max(1, (len(s) / 4) ** (1 / 3))))) for m in mesh]
    dos_out = None
    thermal = None
    try:
        ph.run_mesh(m_size)
        ph.run_total_dos(freq_pitch=0.15)
        td = ph.get_total_dos_dict()
        fp, dv = td["frequency_points"], td["total_dos"]
        step = max(1, len(fp) // 120)
        dos_out = dict(
            freq=[round(float(x), 3) for x in fp[::step]],
            val=[round(float(x), 4) for x in dv[::step]],
        )
        # 전체 메쉬에서 허수 주파수 여부도 확인
        mesh_freqs = ph.get_mesh_dict()["frequencies"]
        mesh_imag = int(np.sum(mesh_freqs < -0.25))
        ph.run_thermal_properties(t_min=300.0, t_max=300.0, t_step=10.0, exclude_gamma_acoustic=True)
        tp = ph.get_thermal_properties_dict()
        thermal = dict(
            temp_k=300,
            free_energy_kj_mol=round(float(tp["free_energy"][0]), 2),
            entropy_j_k_mol=round(float(tp["entropy"][0]), 2),
            cv_j_k_mol=round(float(tp["heat_capacity"][0]), 2),
            mesh=m_size,
            mesh_imag_points=mesh_imag,
        )
    except Exception:
        pass

    stable = imag_count == 0 and (thermal is None or thermal.get("mesh_imag_points", 0) == 0)
    return dict(
        model=relax.model_name(),
        supercell=sc,
        ndisp=len(scells),
        distance=float(distance),
        stable=stable,
        imaginary_count=imag_count,
        modes=modes,
        dos=dos_out,
        thermal=thermal,
        seconds=round(time.time() - t0, 2),
    )
