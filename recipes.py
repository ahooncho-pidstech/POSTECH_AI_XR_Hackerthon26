"""합성·증착 레시피 데이터베이스 (공개된 것만).

    python recipes.py --update          # 전부 내려받기: ALD DB → data/ald_processes.json, MP 합성 → out/recipes/
    python recipes.py HfO2              # 검색 시험

출처
- ALD: Atomic Limits "Database of ALD processes" (DOI 10.6100/alddatabase, CC BY 4.0).
  공정마다 반응물 조합(전구체 + 반응 기체)과 문헌 DOI만 있다. 증착 온도·성장률(GPC)·펄스 시간은 없다.
- 고상·용액(sol-gel 등) 합성: Materials Project synthesis (Kononova et al., Sci. Data 6, 203 (2019)의
  논문 자동 추출 레시피). 전구체·반응식·가열 온도/시간/분위기가 있지만 자동 추출이라 오류가 있을 수 있다.
- 스퍼터링·CVD·PLD·증발 등: 공개된 구조화 레시피 DB를 찾지 못했다. 검색하면 "없음"을 돌려준다.
"""
import argparse, gzip, json, os, re, sys
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ALD_FILE = ROOT / "data" / "ald_processes.json"
OUT = ROOT / "out" / "recipes"
MP_FILE = OUT / "mp_synthesis.json.gz"
ALD_API = "https://www.atomiclimits.com/alddatabase/api/processes.php"
ALD_SOURCE = "Atomic Limits, Database of ALD processes, DOI 10.6100/alddatabase (CC BY 4.0)"
MP_SOURCE = "Materials Project synthesis recipes (Kononova et al., Sci. Data 2019; 논문 자동 추출)"
NO_DB = {"sputter": "스퍼터링", "cvd": "CVD", "pld": "PLD", "evaporation": "열/전자빔 증발", "mbe": "MBE"}

ABBR = {"TMA": "AlMe3", "TEMAHf": "Hf(NEtMe)4", "TDMAHf": "Hf(NMe2)4", "TDEAHf": "Hf(NEt2)4", "TEMAZr": "Zr(NEtMe)4",
        "TDMAT": "Ti(NMe2)4", "TTIP": "Ti(OiPr)4", "DEZ": "ZnEt2", "TMGa": "GaMe3", "TEGa": "GaEt3", "TMIn": "InMe3",
        "TDMASn": "Sn(NMe2)4", "BDEAS": "SiH2(NEt2)2"}


# ---------------------------------------------------------------- 내려받기
def update_ald():
    import requests
    r = requests.get(ALD_API, timeout=120, headers={"User-Agent": "crystal-xr-study-app"})
    r.raise_for_status()
    d = r.json()
    refs = {}
    for x in d["references"]:
        refs.setdefault(x["process_id"], []).append([x["reference_doi"], x.get("reference_author") or ""])
    procs = []
    for p in d["processes"]:
        rs = [p[f"process_reactant{c}"].strip() for c in "ABCD" if p[f"process_reactant{c}"].strip()]
        procs.append(dict(id=int(p["process_id"]), m=p["process_material"].strip(), r=rs,
                          note=p["process_note"].strip(), refs=refs.get(p["process_id"], [])))
    ALD_FILE.parent.mkdir(exist_ok=True)
    ALD_FILE.write_text(json.dumps(dict(source=ALD_SOURCE, url="https://www.atomiclimits.com/alddatabase/",
                                        processes=procs), ensure_ascii=False), encoding="utf-8")
    print(f"ALD 공정 {len(procs)}개, 문헌 {sum(len(p['refs']) for p in procs)}개 → {ALD_FILE}")


def _q(lst):
    """MP 조건 [{values, units}] → '850 °C' 같은 짧은 문자열 목록."""
    out = []
    for c in lst or []:
        v = c.get("values") or [c.get("max_value")]
        v = [x for x in v if x is not None]
        if v:
            out.append("~".join(f"{x:g}" for x in sorted(set(v))[:2]) + f" {c.get('units') or ''}".rstrip())
    return out


def compact_mp(d):
    ops = []
    for o in d.get("operations") or []:
        c = o.get("conditions") or {}
        op = [o.get("type", "").replace("Operation", ""), o.get("token") or ""]
        extra = dict(T=_q(c.get("heating_temperature")), t=_q(c.get("heating_time")),
                     atm=[a for a in c.get("heating_atmosphere") or [] if a],
                     mix=[x for x in (c.get("mixing_device"), c.get("mixing_media")) if x])
        op.append({k: v for k, v in extra.items() if v})
        ops.append(op)
    return dict(t=d.get("targets_formula_s") or [], type=str(d.get("synthesis_type") or ""),
                rx=d.get("reaction_string") or "", pre=d.get("precursors_formula_s") or [],
                ops=ops, doi=d.get("doi") or "", txt=(d.get("paragraph_string") or "")[:240])


def update_mp():
    from dotenv import load_dotenv
    load_dotenv(ROOT / ".env")
    from mp_api.client import MPRester
    with MPRester(os.environ["MP_API_KEY"]) as m:
        docs = m.materials.synthesis.search(chunk_size=1000, num_chunks=None)
    rows = [compact_mp(json.loads(json.dumps(d.model_dump(), default=str))) for d in docs]
    OUT.mkdir(parents=True, exist_ok=True)
    with gzip.open(MP_FILE, "wt", encoding="utf-8") as f:
        json.dump(dict(source=MP_SOURCE, recipes=rows), f, ensure_ascii=False)
    print(f"MP 합성 레시피 {len(rows)}개 → {MP_FILE} ({MP_FILE.stat().st_size // 1024}KB)")


# ---------------------------------------------------------------- 화학식 정규화
@lru_cache(None)
def norm(f):
    f = ABBR.get(f.strip(), f.strip())
    try:
        from pymatgen.core import Composition
        return Composition(f).reduced_formula
    except Exception:
        return f.replace(" ", "").lower()


def elements(f):
    return frozenset(re.findall(r"[A-Z][a-z]?", re.sub(r"x|y|z|δ", "", f)))


# ---------------------------------------------------------------- 검색
class Recipes:
    def __init__(self, mp_rester=None):
        self.mpr = mp_rester          # 일괄 파일이 없을 때 실시간 조회용 (front.MP.mpr)
        self._ald = self._mp = None
        self._live = {}

    @property
    def ald(self):
        if self._ald is None:
            if not ALD_FILE.exists():
                raise FileNotFoundError(f"{ALD_FILE} 없음 → python recipes.py --update")
            self._ald = json.loads(ALD_FILE.read_text(encoding="utf-8"))["processes"]
            for p in self._ald:
                p["_n"], p["_e"] = norm(p["m"]), elements(p["m"])
        return self._ald

    @property
    def mp(self):
        if self._mp is None and MP_FILE.exists():
            with gzip.open(MP_FILE, "rt", encoding="utf-8") as f:
                self._mp = json.load(f)["recipes"]
            self._mp_idx = {}
            for i, r in enumerate(self._mp):
                for t in r["t"]:
                    self._mp_idx.setdefault(norm(t), []).append(i)
        return self._mp

    def ald_process(self, pid):
        return next((p for p in self.ald if p["id"] == int(pid)), None)

    def search_ald(self, formula, limit=8):
        n, els = norm(formula), elements(formula)
        exact = [p for p in self.ald if p["_n"] == n]
        related = [p for p in self.ald if p["_n"] != n and els and els <= p["_e"]]
        exact.sort(key=lambda p: -len(p["refs"]))
        row = lambda p: dict(process_id=p["id"], material=p["m"], reactants=p["r"], note=p["note"] or None,
                             n_refs=len(p["refs"]),
                             refs=[f"{a} doi:{d}" if a else f"doi:{d}" for d, a in p["refs"][:3]])
        return dict(source=ALD_SOURCE, count=len(exact), processes=[row(p) for p in exact[:limit]],
                    related_count=len(related),
                    related_materials=sorted({p["m"] for p in related})[:15],
                    not_in_db="증착 온도·성장률(GPC)·펄스/퍼지 시간·압력은 이 DB에 없다 (원 논문 DOI 참고).")

    def _mp_rows(self, formula):
        n = norm(formula)
        if self.mp is not None:
            return [self._mp[i] for i in self._mp_idx.get(n, [])]
        if self.mpr is None:
            return []
        if n not in self._live:       # 일괄 파일이 없으면 실시간 조회
            docs = self.mpr.materials.synthesis.search(target_formula=n, chunk_size=200, num_chunks=1)
            self._live[n] = [compact_mp(json.loads(json.dumps(d.model_dump(), default=str))) for d in docs]
        return self._live[n]

    def search_mp(self, formula, kind=None, limit=4):
        rows = self._mp_rows(formula)
        if kind:
            rows = [r for r in rows if kind in r["type"]]
        types = {}
        for r in rows:
            types[r["type"]] = types.get(r["type"], 0) + 1
        best = sorted(rows, key=lambda r: -sum(1 for o in r["ops"] if o[2]))[:limit]   # 조건이 많이 추출된 것부터
        return dict(source=MP_SOURCE, count=len(rows), by_type=types,
                    recipes=[dict(type=r["type"], reaction=r["rx"], precursors=r["pre"], doi=r["doi"],
                                  steps=[f"{o[0]}({o[1]})" + (" " + json.dumps(o[2], ensure_ascii=False) if o[2] else "")
                                         for o in r["ops"]][:8]) for r in best],
                    caution="논문 문장에서 자동 추출한 값이라 틀린 항목이 있을 수 있다.")

    def search(self, formula, method=None, limit=6):
        method = (method or "").lower().strip()
        out = {"formula": formula, "normalized": norm(formula)}
        if method in NO_DB:
            out[method] = {"available": False, "note": f"공개된 구조화 {NO_DB[method]} 레시피 데이터베이스가 없다. "
                                                         "조건(파워·압력·가스 유량·기판 온도 등)은 논문마다 다르므로 수치를 지어내지 말 것."}
            return out
        if method in ("", "ald"):
            out["ald"] = self.search_ald(formula, limit)
        if method in ("", "solid-state", "sol-gel", "solution", "mp", "hydrothermal", "precipitation"):
            out["mp_synthesis"] = self.search_mp(formula, None if method in ("", "mp") else method, max(2, limit // 2))
        if not method:
            out["no_public_db"] = "스퍼터링·CVD·PLD·증발 레시피는 공개된 구조화 DB가 없다."
        return out


# ---------------------------------------------------------------- 공정 애니메이션 payload
METALLOIDS = {"B", "Si", "Ge", "As", "Sb", "Te", "Se", "P"}


def parse_reactant(s):
    """'Hf(NMe2)4' → {center:'Hf', ligands:['NMe2']*4}. 'H2O' → {atoms:['O','H','H']}. 플라즈마 표시."""
    from pymatgen.core import Element
    raw = s.strip()
    s = ABBR.get(raw, raw)
    s = re.sub(r"^\[(.*)\]\d*$", lambda m: m.group(1), s)   # [Cu(sBuAMD)]2 → Cu(sBuAMD) (이량체)
    plasma = "plasma" in s.lower() or s.endswith("*")
    core = re.sub(r"\s*plasma\s*|\*", "", s, flags=re.I).strip()
    toks = re.findall(r"[A-Z][a-z]?", core)
    def ok(e):
        try:
            return Element(e)
        except Exception:
            return None
    center = next((t for t in toks if ok(t) and (ok(t).is_metal or t in METALLOIDS)), None)
    if center and not plasma and core.startswith(center) and core != center:
        rest = core[len(center):]
        ligs = []
        for g, n in re.findall(r"\(([^()]*(?:\([^()]*\)[^()]*)*)\)(\d*)", rest):
            ligs += [g] * int(n or 1)
        rest2 = re.sub(r"\(([^()]*(?:\([^()]*\)[^()]*)*)\)\d*", "", rest)
        for g, n in re.findall(r"([A-Z][a-z]?(?:[a-z]+)?)(\d*)", rest2):
            ligs += [g] * int(n or 1)
        return dict(name=raw, kind="metal", center=center, ligands=ligs[:6] or ["L"], plasma=False)
    # 단순 분자 반응물 (H2O, O3, NH3, H2S, H2O2 ...) — 혼합 기체는 첫 성분
    first = re.split(r"\s*\+\s*|/", core)[0]
    atoms = []
    for e, n in re.findall(r"([A-Z][a-z]?)(\d*)", first):
        if ok(e):
            atoms += [e] * min(int(n or 1), 4)
    if center and core == center:            # 금속 원소 증기 (Zn 등)
        return dict(name=raw, kind="metal", center=center, ligands=[], plasma=plasma)
    atoms.sort(key=lambda e: e == "H")      # 무거운 원자가 가운데
    return dict(name=raw, kind="co", atoms=atoms or ["X"], plasma=plasma)


def ligand_element(lig):
    m = re.match(r"([A-Z][a-z]?)", lig)
    if m and m.group(1) in ("N", "O", "Cl", "Br", "I", "F", "S", "H", "Si", "P"):
        return m.group(1)
    return "C"                                # Me, Et, Cp, iPr, tBu, thd, acac …


def byproduct(lig):
    return {"Me": "CH₄", "Et": "C₂H₆", "Cl": "HCl", "F": "HF", "Br": "HBr", "I": "HI"}.get(lig, f"H{lig}")


def process_payload(method, material, reactants=(), process=None, gases=None, color=None):
    """뷰어용 공정 애니메이션 데이터. color: 원소 → '#rrggbb' 함수."""
    color = color or (lambda e: "#cccccc")
    els = sorted(elements(material)) or ["X"]
    if method == "ald":
        steps = [parse_reactant(r) for r in reactants]
        film = [e for e in els]
        metal = next((s["center"] for s in steps if s["kind"] == "metal"), els[0])
        allel = set(els) | {metal, "O", "H", "N", "C", "Si"}
        for s in steps:
            allel |= {s.get("center")} | {ligand_element(l) for l in s.get("ligands", [])} | set(s.get("atoms", []))
        for s in steps:
            if s["kind"] == "metal":
                s["lig_el"] = [ligand_element(l) for l in s["ligands"]]
                s["byproducts"] = sorted({byproduct(l) for l in s["ligands"]})
        refs = [f"{a} doi:{d}" if a else f"doi:{d}" for d, a in (process or {}).get("refs", [])[:3]]
        return dict(method="ald", material=material, process_id=(process or {}).get("id"), steps=steps,
                    film=film, metal=metal, refs=refs, source=ALD_SOURCE if process else "",
                    colors={e: color(e) for e in allel if e})
    gases = gases or ["Ar"]
    reactive = [g for g in gases if g.upper() != "AR"]
    gas_els = set().union(*[elements(g) for g in reactive]) if reactive else set()
    metal_els = [e for e in els if e not in gas_els]           # 반응성 스퍼터링: 타깃은 금속, O·N은 기체에서
    tgt = "".join(metal_els) if reactive and metal_els else material
    allel = set(els) | {"Ar", "O", "N"}
    return dict(method="sputter", material=material, target=tgt, gases=gases, reactive=reactive,
                film=els, colors={e: color(e) for e in allel})


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("formula", nargs="?")
    ap.add_argument("--method")
    ap.add_argument("--update", action="store_true", help="ALD DB와 MP 합성 레시피 전체를 내려받는다")
    ap.add_argument("--ald-only", action="store_true")
    a = ap.parse_args()
    if a.update:
        update_ald()
        if not a.ald_only:
            update_mp()
    if a.formula:
        print(json.dumps(Recipes().search(a.formula, a.method), ensure_ascii=False, indent=1))
