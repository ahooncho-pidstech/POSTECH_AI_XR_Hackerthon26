"""검증 프레임워크 v2 공통: 경로, 모체 구조 캐시, 엔진 호출(뷰어 관용 셀 → edit.apply_ops).

모체는 (화학식, 공간군 번호)로 MP에서 찾아 에너지가 가장 낮은 것을 쓴다 (id 착오 방지). 한 번 받으면
hosts.json에 저장해 이후에는 네트워크 없이 돈다. 새 모체가 필요하면 HOSTS에 넣고 다시 실행하면 그것만 받는다."""
import json
import os
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT), str(ROOT / "xr")]
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

from dotenv import load_dotenv  # noqa: E402
load_dotenv(ROOT / ".env")
from pymatgen.core import Structure  # noqa: E402

CASES = HERE / "cases"
RESULTS = HERE / "results"
HOSTS_FILE = HERE / "hosts.json"

# 이름: (화학식, 공간군 번호). 같은 화학식의 다른 상은 이름으로 구분
HOSTS = {
    "Si": ("Si", 227), "Ge": ("Ge", 227), "C": ("C", 227),
    "GaAs": ("GaAs", 216), "AlAs": ("AlAs", 216), "InAs": ("InAs", 216), "GaP": ("GaP", 216), "InP": ("InP", 216),
    "GaSb": ("GaSb", 216), "AlP": ("AlP", 216),
    "GaN": ("GaN", 186), "AlN": ("AlN", 186), "InN": ("InN", 186),
    "ZnO": ("ZnO", 186), "ZnS": ("ZnS", 216), "ZnSe": ("ZnSe", 216), "ZnTe": ("ZnTe", 216),
    "CdTe": ("CdTe", 216), "CdSe": ("CdSe", 216), "HgTe": ("HgTe", 216),
    "TiO2": ("TiO2", 136), "SnO2": ("SnO2", 136), "GeO2": ("GeO2", 136), "RuO2": ("RuO2", 136),
    "MgO": ("MgO", 225), "NiO": ("NiO", 225), "CaO": ("CaO", 225), "NaCl": ("NaCl", 225), "KCl": ("KCl", 225),
    "Cu2O": ("Cu2O", 224), "CeO2": ("CeO2", 225), "ZrO2": ("ZrO2", 14), "HfO2": ("HfO2", 14),
    "In2O3": ("In2O3", 206), "Ga2O3": ("Ga2O3", 12),
    "SrTiO3": ("SrTiO3", 221), "BaTiO3": ("BaTiO3", 221),
}


def load_hosts(names=None):
    d = json.loads(HOSTS_FILE.read_text()) if HOSTS_FILE.exists() else {}
    need = [n for n in (names or HOSTS) if n not in d]
    if need:
        from mp_api.client import MPRester
        with MPRester(os.environ["MP_API_KEY"]) as m:
            for n in need:
                f, sg = HOSTS[n]
                docs = m.materials.summary.search(formula=f, spacegroup_number=sg,
                                                  fields=["material_id", "energy_above_hull", "structure"])
                if not docs:
                    raise RuntimeError(f"MP에 {f} (공간군 {sg})가 없습니다")
                best = min(docs, key=lambda x: x.energy_above_hull)
                d[n] = dict(mp=str(best.material_id), ehull=best.energy_above_hull, structure=best.structure.as_dict())
                print(f"[hosts] {n}: {best.material_id} (E_hull {best.energy_above_hull:.3f} eV)")
        HOSTS_FILE.write_text(json.dumps(d))
    return {n: Structure.from_dict(d[n]["structure"]) for n in (names or HOSTS)}, {n: d[n]["mp"] for n in (names or HOSTS)}


def base_of(s):
    """화면이 /api/edit에 보내는 것과 같은 뿌리 payload (뷰어 관용 셀)."""
    import crystal
    cell, _ = crystal.viewer_cell(s)
    return dict(lattice=cell.lattice.matrix.tolist(), species=[x.specie.symbol for x in cell],
                frac=cell.frac_coords.tolist(), formula=cell.composition.reduced_formula), cell


def site_of(base, el, used=()):
    return next(j for j, x in enumerate(base["species"]) if x == el and j not in used)


def save(name, obj):
    RESULTS.mkdir(exist_ok=True)
    (RESULTS / f"{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
