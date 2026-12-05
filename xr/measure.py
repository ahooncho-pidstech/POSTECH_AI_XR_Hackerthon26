"""측정 시뮬레이션: XRD 분말 패턴, TEM 전자회절(SAED), EELS, SEM(평형 입자 모양).

모든 hkl·좌표는 뷰어가 그리는 셀(crystal.viewer_cell: 보통 conventional)을 기준으로 해서
뷰어의 Miller 면·원자 강조와 바로 연결된다.

- XRD: pymatgen XRDCalculator (Cu Kα1 1.5406 Å, 2θ 10–90°). 원자산란인자·로렌츠-편광 인자 포함, 운동학적.
- TEM: pymatgen TEMCalculator (200 kV, 운동학적). 실제 SAED는 이중회절로 금지 반사가 보일 수 있다.
- EELS: 저손실은 자유전자 플라즈몬 추정(가전자 밀도), 코어 손실은 Materials Project의 FEFF 계산 XANES
  (같은 내각 전자 → 비점유 상태 전이라 ELNES와 모양이 비슷하다). 데이터가 없는 원소는 없다고 표시.
- SEM: MP 표면 에너지로 만든 Wulff 평형 입자 모양 (주로 원소 결정에만 데이터가 있다).
"""
import json
import re
from pathlib import Path

import numpy as np
from pymatgen.core import Element, Structure

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "out" / "measure"
LAMBDA = 1.5406
HBAR, QE, ME, EPS0 = 1.054571817e-34, 1.602176634e-19, 9.1093837015e-31, 8.8541878128e-12


def _hkl3(h):
    h = tuple(int(x) for x in h)
    return (h[0], h[1], h[3]) if len(h) == 4 else h      # 육방정 4지수 (h k i l) → (h k l)


def _fmt(h):
    return "(" + " ".join(str(x) for x in h) + ")"


def _norm(h):
    """같은 방향의 hkl을 대표 하나로: (−1 −1 0) 과 (1 1 0) 은 같은 면."""
    h = list(h)
    for x in h:
        if x:
            return tuple(-v for v in h) if x < 0 else tuple(h)
    return tuple(h)


# ---------------------------------------------------------------- XRD
def xrd(cell, tt_range=(10, 90)):
    from pymatgen.analysis.diffraction.xrd import XRDCalculator
    p = XRDCalculator("CuKa1").get_pattern(cell, two_theta_range=tt_range)
    peaks = []
    for tt, I, hk, d in zip(p.x, p.y, p.hkls, p.d_hkls):
        fam = [dict(hkl=list(_hkl3(x["hkl"])), m=int(x["multiplicity"])) for x in hk]
        peaks.append(dict(tt=round(float(tt), 3), I=round(float(I), 2), d=round(float(d), 4),
                          hkl=fam[0]["hkl"], fam=[_fmt(f["hkl"]) for f in fam], mult=sum(f["m"] for f in fam)))
    return dict(kind="xrd", wavelength=LAMBDA, range=list(tt_range), peaks=peaks,
                note="Cu Kα1, 분말(무작위 방향) 운동학적 계산. 상대 세기는 가장 센 피크=100.")


# ---------------------------------------------------------------- TEM (SAED)
def zone_axes(cell):
    hexa = abs(cell.lattice.gamma - 120) < 1
    zs = [(0, 0, 1), (1, 0, 0), (1, 1, 0), (1, -1, 0), (2, 1, 0)] if hexa else \
         [(0, 0, 1), (1, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 1), (1, 1, 1)]
    return [list(z) for z in zs]


def saed(cell, zone=(0, 0, 1), gmax=1.25):
    from pymatgen.analysis.diffraction.tem import TEMCalculator
    zone = tuple(int(x) for x in zone)
    df = TEMCalculator(voltage=200, beam_direction=zone).get_pattern(cell)
    rows = []
    for pos, hkl, inten, d in zip(df["Position"], df["(hkl)"], df["Intensity (norm)"], df["Interplanar Spacing"]):
        h = tuple(int(x) for x in (hkl if not isinstance(hkl, str) else hkl.strip("()").replace(",", " ").split()))
        if not any(h) or d <= 0 or 1 / d > gmax:
            continue
        v = np.asarray(pos, float)
        n = np.linalg.norm(v)
        if n < 1e-9:
            continue
        rows.append((h, v / n * (1 / d), float(inten), float(d)))
    Imax = max([r[2] for r in rows] or [1]) or 1
    spots = [dict(hkl=list(h), g=[round(float(x), 4) for x in v], I=round(r / Imax, 4), d=round(d, 4))
             for h, v, r, d in rows if r / Imax > 0.004]
    zc = cell.lattice.get_cartesian_coords(zone)
    return dict(kind="saed", zone=list(zone), zone_cart=[round(float(x), 4) for x in zc / np.linalg.norm(zc)],
                zones=zone_axes(cell), voltage_kV=200, gmax=gmax, spots=spots,
                note="200 kV 운동학적 계산. 실제 회절에서는 이중회절로 금지 반사가 약하게 보일 수 있다. "
                     "정대축 [uvw]에 평행한 면(hu+kv+lw=0)들만 점으로 나타난다.")


# ---------------------------------------------------------------- EELS
def valence_electrons(el):
    """가전자 수: 직전 비활성 기체 껍질 밖 전자, 꽉 찬 d10은 뺀다 (Cu 1, Zn 2, Ga 3, Si 4, O 6, Ti 4)."""
    e = Element(el)
    conf = e.full_electronic_structure
    noble = [2, 10, 18, 36, 54, 86]
    core = max([n for n in noble if n < e.Z] or [0])
    outside, count = [], 0
    for n, l, k in conf:
        count += k
        if count > core:
            outside.append((n, l, k))
    nv = sum(k for _, _, k in outside)
    nv -= sum(10 for _, l, k in outside if l in ("d", "f") and k in (10, 14) and l == "d")
    nv -= sum(14 for _, l, k in outside if l == "f" and k == 14)
    return max(nv, 1)


def plasmon(cell):
    ne = sum(valence_electrons(sp.symbol) for sp in cell.species)
    n = ne / cell.volume * 1e30                       # m^-3
    return dict(E_eV=round(HBAR * np.sqrt(n * QE ** 2 / (EPS0 * ME)) / QE, 1), electrons_per_cell=int(ne),
                note="자유전자 근사 (가전자를 모두 자유전자로 봄). 전이금속·이온결정은 실제와 차이가 크다.")


def _down(x, y, n=140):
    x, y = np.asarray(x, float), np.asarray(y, float)
    if len(x) > n:
        idx = np.linspace(0, len(x) - 1, n).astype(int)
        x, y = x[idx], y[idx]
    y = y / (y.max() or 1)
    return [round(float(v), 2) for v in x], [round(float(v), 3) for v in y]


def eels(cell, mp_id, mpr):
    edges = []
    if mpr is not None:
        docs = mpr.materials.xas.search(task_ids=[mp_id], spectrum_type="XANES")   # 오류는 위로 (빈 결과로 캐시되지 않게)
        for dd in docs:
            sp = dd.spectrum
            x, y = (sp.x, sp.y) if hasattr(sp, "x") else (sp["x"], sp["y"])
            el = str(getattr(dd.absorbing_element, "symbol", dd.absorbing_element))
            edge = str(getattr(dd.edge, "value", dd.edge))
            xx, yy = np.asarray(x, float), np.asarray(y, float)
            # 문턱 = 처음으로 최대 세기의 절반을 넘는 에너지 (선형 보간). 기울기 문턱은 격자 간격이 고르지 않아 어긋나고
            # 전-문턱 봉우리(Fe K 등)를 잡는다.
            i = int(np.argmax(yy >= 0.5 * yy.max()))
            onset = float(xx[i] if i == 0 else xx[i - 1] + (0.5 * yy.max() - yy[i - 1]) / (yy[i] - yy[i - 1]) * (xx[i] - xx[i - 1]))
            xs, ys = _down(x, y)
            edges.append(dict(el=el, edge=edge, onset_eV=round(onset, 1), x=xs, y=ys))
    edges.sort(key=lambda e: e["onset_eV"])
    els = sorted({sp.symbol for sp in cell.species})
    missing = [e for e in els if e not in {x["el"] for x in edges}]
    return dict(kind="eels", plasmon=plasmon(cell), edges=edges, missing=missing,
                note="코어 손실 모양은 MP의 FEFF 계산 XANES (ELNES와 비슷). 에너지 축은 계산값이라 실험과 수 eV 어긋날 수 있다. "
                     "저손실 플라즈몬은 자유전자 추정.")


# ---------------------------------------------------------------- SEM (Wulff 평형 모양)
def sem(cell, mp_id, mpr):
    from pymatgen.analysis.wulff import WulffShape
    doc = None
    if mpr is not None:
        r = mpr.materials.surface_properties.search(material_ids=[mp_id])           # 오류는 위로
        doc = r[0].model_dump() if r else None
    if not doc or not doc.get("surfaces"):
        return dict(kind="sem", wulff=None,
                    note="MP에 표면 에너지 없음")
    # MP 표면 Miller 지수는 bulk의 conventional standard 셀 기준 = 뷰어 셀 (육방정은 4지수 → 3지수)
    ml, es = [], []
    for s in doc["surfaces"]:
        h = _hkl3(s["miller_index"])
        if h not in ml:
            ml.append(h)
            es.append(float(s["surface_energy"]))
    w = WulffShape(cell.lattice, ml, es)
    area = {_norm(k): float(v) for k, v in w.area_fraction_dict.items() if v > 1e-4}
    tri, rmax = [], 0
    for f in w.facets:
        if not f.points:
            continue
        fam = tuple(int(x) for x in w.miller_list[f.m_ind_orig]) if hasattr(f, "m_ind_orig") else tuple(f.miller)
        for t in f.points:
            pts = np.asarray(t, float)
            rmax = max(rmax, float(np.linalg.norm(pts, axis=1).max()))
            tri.append(dict(fam=list(_norm(fam)), hkl=list(int(x) for x in f.miller), p=pts.round(4).tolist()))
    for t in tri:
        t["p"] = (np.asarray(t["p"]) / (rmax or 1)).round(4).tolist()
    fams = sorted(area.items(), key=lambda kv: -kv[1])
    return dict(kind="sem", wulff=dict(tri=tri,
                facets=[dict(hkl=list(k), area=round(v, 4), e_surf=round(es[ml.index(k)] if k in ml else 0, 3)) for k, v in fams]),
                note="MP 표면 에너지(DFT)로 만든 Wulff 평형 모양: 표면 에너지가 낮은 면이 넓게 드러난다. "
                     "실제 SEM 입자는 크기·합성 조건·성장 속도에 따라 다르다. 단위 J/m².")


# ---------------------------------------------------------------- 입구 + 캐시
KINDS = ("xrd", "saed", "eels", "sem")


def simulate(kind, raw, mp_id, mpr=None, zone=(0, 0, 1)):
    import crystal
    if kind not in KINDS:
        raise ValueError(f"알 수 없는 측정 {kind} (xrd/saed/eels/sem)")
    if not re.fullmatch(r"mp-[0-9a-z]+", mp_id):
        raise ValueError(f"잘못된 mp-id {mp_id}")
    zone = tuple(int(z) for z in zone)
    if len(zone) != 3 or not any(zone):
        raise ValueError("정대축 zone은 0이 아닌 정수 3개 [u,v,w]여야 합니다.")
    cell, _ = crystal.viewer_cell(Structure.from_dict(raw["structure"]))
    # eels2: 흡수단 위치 계산을 고친 뒤 (반높이 기준) 예전 캐시를 쓰지 않게 이름을 바꿨다
    key = f"{mp_id}-{kind}" + ("-" + "_".join(str(z) for z in zone) if kind == "saed" else "") + ("-v2" if kind == "eels" else "")
    path = CACHE / f"{key}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    if kind == "xrd":
        out = xrd(cell)
    elif kind == "saed":
        out = saed(cell, zone)
    elif kind == "eels":
        out = eels(cell, mp_id, mpr)
    elif kind == "sem":
        out = sem(cell, mp_id, mpr)
    else:
        raise ValueError(f"알 수 없는 측정 {kind}")
    out["mp"] = mp_id
    CACHE.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def digest(m):
    """에이전트에게 줄 요약 (숫자는 여기서만 인용)."""
    k = m["kind"]
    if k == "xrd":
        top = sorted(m["peaks"], key=lambda p: -p["I"])[:8]
        return dict(kind=k, wavelength_A=m["wavelength"], n_peaks=len(m["peaks"]),
                    strongest=[dict(two_theta=p["tt"], I=p["I"], d_A=p["d"], hkl=p["fam"]) for p in sorted(top, key=lambda p: p["tt"])],
                    note=m["note"])
    if k == "saed":
        sp = sorted(m["spots"], key=lambda s: (round(1 / s["d"], 2), -s["I"]))[:10]
        return dict(kind=k, zone=m["zone"], n_spots=len(m["spots"]), voltage_kV=m["voltage_kV"],
                    inner_spots=[dict(hkl=_fmt(s["hkl"]), d_A=s["d"], I=s["I"]) for s in sp], note=m["note"])
    if k == "eels":
        return dict(kind=k, plasmon=m["plasmon"], edges=[dict(el=e["el"], edge=e["edge"], onset_eV=e["onset_eV"]) for e in m["edges"]],
                    no_edge_data=m["missing"], note=m["note"])
    if k == "sem":
        if not m.get("wulff"):
            return dict(kind=k, available=False, note=m["note"])
        return dict(kind=k, facets=[dict(hkl=_fmt(f["hkl"]), area_fraction=f["area"], surface_energy_J_m2=f["e_surf"])
                                    for f in m["wulff"]["facets"]], note=m["note"])
    return m
