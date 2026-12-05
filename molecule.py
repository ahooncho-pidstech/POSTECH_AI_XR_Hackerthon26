"""분자(유기 화합물) 조회 + 혼성·오비탈 방향·Hückel π 분자오비탈 계산.

- PubChem PUG REST(키 불필요)에서 이름/SMILES/CID로 분자를 찾아 3D 구조(MMFF94 최적화 conformer)를 받는다.
- 원자마다 혼성(sp3/sp2/sp), σ 혼성 오비탈 방향(결합 방향), 비공유 전자쌍 방향, p 오비탈 방향을 계산한다.
- sp2 원자들의 p 오비탈로 단순 Hückel 계산을 해 π 분자오비탈(에너지 α+xβ, 계수)을 구한다.

front.py(에이전트 digest)와 xr/crystal.py(뷰어 payload, 결정의 C·Si 혼성 표시)가 같이 쓴다.
"""
import json, re
from pathlib import Path
from urllib.parse import quote

import numpy as np

PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"
PROPS = "MolecularFormula,MolecularWeight,IUPACName,SMILES,Charge"
MAX_ATOMS = 200

VALENCE = {"H": 1, "B": 3, "C": 4, "N": 5, "O": 6, "F": 7, "Si": 4, "P": 5, "S": 6, "Cl": 7,
           "Ge": 4, "As": 5, "Se": 6, "Br": 7, "I": 7}
ORB_ELEMENTS = set(VALENCE) - {"H"}          # 혼성 오비탈을 그리는 원소 (H는 s 오비탈)
HEAVY = {"Si", "P", "S", "Cl", "Ge", "As", "Se", "Br", "I"}   # 3주기 이상: 확장 원자가가 있어 결합차수로 혼성을 정하지 않는다
# Hückel 매개변수 (Streitwieser): (원소, π 전자 수) → (h, k).  α_X = α + hβ, β_CX = kβ
HUCKEL = {("N", 1): (0.5, 1.0), ("N", 2): (1.5, 0.8), ("O", 1): (1.0, 1.0), ("O", 2): (2.0, 0.8),
          ("S", 2): (1.0, 0.8), ("B", 0): (-1.0, 0.7)}

TETRA = np.arccos(-1 / 3)                    # 109.47°


# ---------------------------------------------------------------- 벡터 도우미
def _unit(v):
    v = np.asarray(v, float)
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v


def _canon(v):
    """부호 통일: 첫 번째 유효 성분이 양수가 되게 (같은 직선 위 축이면 같은 벡터가 나온다)."""
    for c in v:
        if abs(c) > 1e-3:
            return v if c > 0 else -v
    return v


def _perp(axis):
    a = _canon(_unit(axis))
    ref = np.array([0, 0, 1.0]) if abs(a[2]) < 0.9 else np.array([1.0, 0, 0])
    p1 = _canon(_unit(np.cross(a, ref)))
    return p1, _canon(_unit(np.cross(a, p1)))


def _angle(u, v):
    return float(np.degrees(np.arccos(np.clip(np.dot(_unit(u), _unit(v)), -1, 1))))


def _planar(sig):
    """σ 방향 3개의 사잇각 합이 360°에 가까우면 평면(sp2)."""
    return len(sig) == 3 and sum(_angle(sig[a], sig[b]) for a, b in ((0, 1), (0, 2), (1, 2))) > 350


def _normal(sig):
    for a, b in ((0, 1), (0, 2), (1, 2)):
        if b < len(sig):
            n = np.cross(sig[a], sig[b])
            if np.linalg.norm(n) > 0.1:
                return _canon(_unit(n))
    return _perp(sig[0])[0]


# ---------------------------------------------------------------- 혼성·오비탈 방향
def analyze(species, nbrs, charges=None, geometric=False):
    """원자별 혼성과 오비탈 방향.

    nbrs[i] = [(j, 이웃까지의 벡터(Å), 결합차수 또는 None), ...]
    geometric=True(결정): 결합차수 없이 배위수와 모양으로만 정하고 비공유 전자쌍은 그리지 않는다.
    반환: (orb, huckel)  orb[i] = {"hyb","sigma","lp","p","pi_e","donor"} 또는 None
    """
    N = len(species)
    charges = charges or [0] * N
    S = [[_unit(v) for _, v, _ in nb] for nb in nbrs]
    adj = [[j for j, _, _ in nb] for nb in nbrs]
    info = [None] * N

    # 1) 혼성
    for i, el in enumerate(species):
        n = len(nbrs[i])
        if el not in ORB_ELEMENTS or n == 0 or n > 4:
            continue
        if geometric:
            hyb = {4: "sp3", 3: "sp2" if _planar(S[i]) else "sp3",
                   2: "sp" if _angle(S[i][0], S[i][1]) > 165 else None}.get(n)
            if hyb:
                info[i] = dict(hyb=hyb, lp=0, pi_e=0, donor=False, n=n)
            continue
        orders = [o or 1 for _, _, o in nbrs[i]]
        bo, V, q = sum(orders), VALENCE[el], charges[i]
        lp = max(0, (V - q - bo) // 2)
        ndbl, ntri = orders.count(2), orders.count(3)
        if el not in HEAVY and (ntri or ndbl >= 2):
            hyb = "sp"
        elif el not in HEAVY and ndbl == 1:
            hyb = "sp2"
        else:
            hyb = {4: "sp3", 3: "sp2", 2: "sp"}.get(n + lp)   # 입체수(steric number)
        if not hyb:
            continue
        pi_e = 1 if (ndbl or ntri) else max(0, V - q - bo - 2 * lp)   # 빈 p(탄소 양이온·BH3)=0, 라디칼=1
        info[i] = dict(hyb=hyb, lp=lp, pi_e=pi_e, donor=False, n=n)

    # 2) 공액된 비공유쌍(피롤·아마이드 N, 퓨란 O): sp3로 셌지만 비공유쌍이 p 오비탈에 들어가 sp2가 된다
    if not geometric:
        base = [d["hyb"] if d else None for d in info]

        def ring_path(a, b, skip):         # a에서 b까지 sp2 원자만 거쳐 3결합 이내 (5원 고리)
            frontier, seen = {a}, {a, skip}
            for _ in range(3):
                nxt = set()
                for x in frontier:
                    for y in adj[x]:
                        if y == b:
                            return True
                        if y not in seen and base[y] == "sp2":
                            nxt.add(y)
                seen |= nxt
                frontier = nxt
            return False

        for i, d in enumerate(info):
            if not d or base[i] != "sp3" or d["lp"] < 1 or any((o or 1) != 1 for _, _, o in nbrs[i]):
                continue
            conj = [j for j in adj[i] if base[j] == "sp2"]
            if conj and ((d["n"] == 3 and _planar(S[i])) or
                         (d["n"] == 2 and len(conj) == 2 and ring_path(conj[0], conj[1], i))):
                d.update(hyb="sp2", donor=True, pi_e=2)

    # 3) p 오비탈 방향
    P = [None] * N
    used = [0] * N
    for i, d in enumerate(info):
        if d and d["hyb"] == "sp2" and d["n"] >= 2:
            P[i] = [_normal(S[i])]
    for i, d in enumerate(info):
        if d and d["hyb"] == "sp":
            axis = _canon(_unit(S[i][0] - S[i][1] if d["n"] == 2 else S[i][0]))
            p1, p2 = _perp(axis)
            for j in adj[i]:                # 알렌·케텐: 이웃 sp2의 p와 나란하게
                if P[j] and len(P[j]) == 1:
                    q = P[j][0] - axis * np.dot(P[j][0], axis)
                    if np.linalg.norm(q) > 0.3:
                        p1 = _canon(_unit(q))
                        p2 = _canon(_unit(np.cross(axis, p1)))
                        break
            P[i] = [p1, p2]
    for i, d in enumerate(info):            # 카보닐 O 처럼 σ가 하나인 sp2: π 짝의 p를 따른다
        if d and d["hyb"] == "sp2" and d["n"] == 1:
            j = adj[i][0]
            if P[j]:
                P[i] = [P[j][used[j] % len(P[j])]]   # CO2: O 두 개가 C의 p 두 개를 하나씩
                used[j] += 1
            else:
                P[i] = [_perp(S[i][0])[0]]

    # 4) 위상 맞추기: 이웃한 p끼리 같은 쪽(+)을 향하게 (π 겹침이 보이게, Hückel 부호 기준)
    if not geometric:
        seen = set()
        for r in range(N):
            if P[r] is None or r in seen:
                continue
            seen.add(r)
            stack = [r]
            while stack:
                i = stack.pop()
                for j in adj[i]:
                    if P[j] is None or j in seen:
                        continue
                    for k, v in enumerate(P[j]):
                        best = max(P[i], key=lambda u: abs(np.dot(u, v)))
                        if np.dot(best, v) < 0:
                            P[j][k] = -v
                    seen.add(j)
                    stack.append(j)

    # 5) 비공유 전자쌍 방향
    orb = [None] * N
    for i, d in enumerate(info):
        if not d:
            continue
        s, n, hyb = S[i], d["n"], d["hyb"]
        lps = []
        if hyb == "sp3":
            m = min(d["lp"], 4 - n)
            if m and n == 3:
                lps = [-_unit(sum(s))]
            elif m and n == 2:
                b, nn = -_unit(s[0] + s[1]), _unit(np.cross(s[0], s[1]))
                lps = [b * np.cos(TETRA / 2) + sg * nn * np.sin(TETRA / 2) for sg in (1, -1)]
            elif m and n == 1:
                u, w = _perp(s[0])
                c, sn = np.cos(np.pi - TETRA), np.sin(np.pi - TETRA)
                lps = [-s[0] * c + (u * np.cos(f) + w * np.sin(f)) * sn for f in (0, 2 * np.pi / 3, 4 * np.pi / 3)]
            lps = lps[:m]
        elif hyb == "sp2":
            m = min(d["lp"] - (1 if d["donor"] else 0), 3 - n)
            if m > 0 and n == 2:
                lps = [-_unit(s[0] + s[1])]
            elif m > 0 and n == 1:
                q = _unit(np.cross(P[i][0], s[0]))
                lps = [-s[0] * 0.5 + sg * q * np.sqrt(3) / 2 for sg in (1, -1)][:m]
        elif hyb == "sp" and n == 1 and d["lp"]:
            lps = [-s[0]]
        orb[i] = dict(d, sigma=[list(map(float, v)) for v in s], lp=[list(map(float, v)) for v in lps],
                      p=[list(map(float, v)) for v in (P[i] or [])])

    # 6) Hückel π 분자오비탈 (결합 정보가 있는 분자만)
    huckel = None
    pis = [i for i, d in enumerate(info) if d and d["hyb"] == "sp2" and P[i]] if not geometric else []
    pis = [a for a in pis if any(j in pis for j in adj[a])]   # π 짝이 없는 원자(CO2의 O 등)는 뺀다
    if pis:
        idx = {a: m for m, a in enumerate(pis)}
        hk = {a: HUCKEL.get((species[a], info[a]["pi_e"]), (0.0, 1.0)) if species[a] != "C" else (0.0, 1.0)
              for a in pis}
        H = np.zeros((len(pis), len(pis)))
        for a in pis:
            H[idx[a], idx[a]] = hk[a][0]
            for j in adj[a]:
                if j in idx and j != a:   # 비틀린 계(바이페닐 등)는 p 사이 각도만큼 약해진다
                    H[idx[a], idx[j]] = min(hk[a][1], hk[j][1]) * max(0.0, float(np.dot(P[a][0], P[j][0])))
        x, C = np.linalg.eigh(H)
        order = np.argsort(-x, kind="stable")             # ψ1 = 가장 결합성 (x 큼, β<0 이라 에너지 낮음)
        x, C = x[order], C[:, order].T
        for k in range(len(C)):                            # 재현성: 가장 큰 계수를 양수로
            if C[k][np.argmax(abs(C[k]))] < 0:
                C[k] = -C[k]
        ne = sum(info[a]["pi_e"] for a in pis)
        huckel = dict(atoms=pis, x=[round(float(v), 4) for v in x], C=np.round(C, 3).tolist(),
                      ne=int(ne), homo=int((ne + 1) // 2 - 1) if ne else -1)
    return orb, huckel


# ---------------------------------------------------------------- SDF
def parse_sdf(text):
    lines = text.splitlines()
    na, nb = int(lines[3][0:3]), int(lines[3][3:6])
    species, xyz, bonds = [], [], []
    for l in lines[4:4 + na]:
        xyz.append([float(l[0:10]), float(l[10:20]), float(l[20:30])])
        species.append(l[31:34].strip())
    for l in lines[4 + na:4 + na + nb]:
        bonds.append([int(l[0:3]) - 1, int(l[3:6]) - 1, int(l[6:9])])
    charges = [0] * na
    for l in lines[4 + na + nb:]:
        if l.startswith("M  CHG"):
            v = l.split()[3:]
            for a, c in zip(v[::2], v[1::2]):
                charges[int(a) - 1] = int(c)
        if l.startswith("M  END"):
            break
    return species, xyz, bonds, charges


def point_group(species, xyz):
    """(쇤플리스 기호, 데카르트 회전/회전반전 행렬들). xyz는 질량중심 기준이어야 한다."""
    from pymatgen.core import Molecule
    from pymatgen.symmetry.analyzer import PointGroupAnalyzer
    pga = PointGroupAnalyzer(Molecule(species, xyz), tolerance=0.3)
    return pga.sch_symbol, [op.rotation_matrix for op in pga.get_symmetry_operations()]


def build(raw):
    """PubChem raw(props+sdf) → 분석이 끝난 분자 레코드."""
    species, xyz, bonds, charges = parse_sdf(raw["sdf"])
    return _finish(raw, species, xyz, bonds, charges)


def _finish(raw, species, xyz, bonds, charges):
    """질량중심·주축 정렬 → 혼성·오비탈·Hückel → 점군. PubChem(SDF)과 업로드(XYZ)가 같이 쓴다."""
    from pymatgen.core import Molecule
    com = Molecule(species, xyz).center_of_mass
    xyz = np.array(xyz, float) - com
    if len(xyz) >= 3:                    # 주축 정렬: 가장 넓게 퍼진 방향 x, 다음 y, 평면 분자의 법선은 z (뷰어가 기울여 보여준다)
        w, v = np.linalg.eigh(xyz.T @ xyz)
        R = v[:, ::-1]
        if np.linalg.det(R) < 0:
            R[:, 2] = -R[:, 2]
        xyz = xyz @ R
    xyz = xyz.round(4)
    nbrs = [[] for _ in species]
    for i, j, o in bonds:
        nbrs[i].append((j, xyz[j] - xyz[i], o))
        nbrs[j].append((i, xyz[i] - xyz[j], o))
    orb, huckel = analyze(species, nbrs, charges)
    try:
        pg, rots = point_group(species, xyz)
    except Exception:
        pg, rots = "?", []
    return dict(raw, species=species, xyz=xyz.tolist(), bonds=bonds, charges=charges,
                orb=orb, huckel=huckel, pointgroup=pg, rotations=rots)


# ---------------------------------------------------------------- XYZ (결합 정보가 없는 좌표 파일)
# 결합: 공유반지름 합의 1.2배 안이면 결합. 결합차수: 길이로 추정(pymatgen 결합길이 표) 뒤
# 2주기 원소·H·할로젠은 원자가를 넘지 않게 낮춘다 (CO₂ O=C=O, 벤젠은 케쿨레 구조 하나).
MAX_BONDS = {"H": 1, "B": 3, "C": 4, "N": 3, "O": 2, "F": 1, "Cl": 1, "Br": 1, "I": 1}


def guess_bonds(species, xyz):
    from pymatgen.core.bonds import get_bond_order
    from pymatgen.analysis.molecule_structure_comparator import CovalentRadius
    xyz = np.asarray(xyz, float)
    rad = [CovalentRadius.radius.get(e, 1.5) for e in species]
    bonds, frac = [], []
    for i in range(len(species)):
        d = np.linalg.norm(xyz[i + 1:] - xyz[i], axis=1)
        for k in np.where((d < 1.2 * (rad[i] + np.array(rad[i + 1:]))) & (d > 0.4))[0]:
            j = i + 1 + int(k)
            try:
                f = float(get_bond_order(species[i], species[j], float(d[k])))
            except Exception:
                f = 1.0
            bonds.append([i, j, int(min(3, max(1, round(f))))]); frac.append(f)
    for _ in range(4 * len(bonds) + 1):          # 원자가를 넘는 원자: 길이에 비해 가장 높게 매긴 결합부터 1씩 낮춘다
        over = [sum(b[2] for b in bonds if a in b[:2]) - MAX_BONDS[e] if e in MAX_BONDS else 0 for a, e in enumerate(species)]
        cand = [(b[2] - frac[n] + (over[b[1]] > 0) + (over[b[0]] > 0), n) for n, b in enumerate(bonds)
                if b[2] > 1 and (over[b[0]] > 0 or over[b[1]] > 0)]
        if not cand:
            break
        bonds[max(cand)[1]][2] -= 1
    return bonds


def from_xyz(species, xyz, mol_id, name):
    """업로드한 XYZ → 분자 레코드 (PubChem 레코드와 같은 모양)."""
    from pymatgen.core import Molecule
    m = Molecule(species, xyz)
    props = dict(MolecularFormula=m.composition.hill_formula.replace(" ", ""), MolecularWeight=round(float(m.composition.weight), 3))
    return _finish(dict(id=mol_id, query=name, props=props, guessed_bonds=True), list(species), xyz, guess_bonds(species, xyz),
                   [0] * len(species))


# ---------------------------------------------------------------- 에이전트용 요약
HYB_KO = {"sp3": "sp³", "sp2": "sp²", "sp": "sp"}
ORDER_CH = {1: "-", 2: "=", 3: "≡"}


def _el_key(e):
    return (0 if e == "C" else 2 if e == "H" else 1, e)


def hyb_summary(rec):
    cnt = {}
    for el, d in zip(rec["species"], rec["orb"]):
        if d:
            cnt.setdefault(el, {}).setdefault(d["hyb"], 0)
            cnt[el][d["hyb"]] += 1
    return cnt


def hyb_text(rec):
    parts = []
    for el in sorted(hyb_summary(rec), key=_el_key):
        for h, n in sorted(hyb_summary(rec)[el].items()):
            parts.append(f"{el} {HYB_KO[h]}×{n}")
    return ", ".join(parts)


def mo_label(hu, k):
    x = hu["x"][k]
    tag = " HOMO" if k == hu["homo"] else " LUMO" if k == hu["homo"] + 1 else ""
    occ = "점유" if k <= hu["homo"] else "비어 있음"
    return f"ψ{k + 1}{tag} ({occ}) E = α {'+' if x >= 0 else '−'} {abs(x):.3f}β"


def digest(rec):
    sp, xyz = rec["species"], np.array(rec["xyz"])
    props = rec.get("props") or {}
    bonds = {}
    for i, j, o in rec["bonds"]:
        a, b = sorted([sp[i], sp[j]], key=_el_key)
        k = f"{a}{ORDER_CH.get(o, '?')}{b}"
        bonds.setdefault(k, []).append(float(np.linalg.norm(xyz[i] - xyz[j])))
    angles = {}
    for i, d in enumerate(rec["orb"]):
        if d and len(d["sigma"]) >= 2:
            s = d["sigma"]
            for a in range(len(s)):
                for b in range(a + 1, len(s)):
                    angles.setdefault(f"{sp[i]}({HYB_KO[d['hyb']]})", []).append(_angle(s[a], s[b]))
    atoms = []
    for i, d in enumerate(rec["orb"]):
        if d and len(atoms) < 30:
            extra = f", 비공유쌍 {len(d['lp'])}" if d["lp"] else ""
            extra += ", 비공유쌍이 p에 있음(공액)" if d["donor"] else ""
            atoms.append(f"{sp[i]}{i + 1}: {HYB_KO[d['hyb']]} (σ {len(d['sigma'])}, p {len(d['p'])}{extra})")
    out = dict(id=rec["id"], cid=rec["cid"], query=rec.get("query"), iupac=props.get("IUPACName"),
               formula=props.get("MolecularFormula"), molecular_weight=props.get("MolecularWeight"),
               smiles=props.get("SMILES"), charge=props.get("Charge"), n_atoms=len(sp),
               point_group=rec["pointgroup"], hybridization=hyb_summary(rec), atoms=atoms,
               bond_lengths_A={k: dict(n=len(v), mean=round(sum(v) / len(v), 3)) for k, v in sorted(bonds.items())},
               bond_angles_deg={k: dict(n=len(v), mean=round(sum(v) / len(v), 1)) for k, v in sorted(angles.items())})
    hu = rec.get("huckel")
    if hu:
        out["pi_system"] = dict(
            n_atoms=len(hu["atoms"]), n_electrons=hu["ne"],
            atoms=[f"{sp[a]}{a + 1}" for a in hu["atoms"]][:30],
            huckel_x=hu["x"], homo=mo_label(hu, hu["homo"]) if hu["homo"] >= 0 else None,
            lumo=mo_label(hu, hu["homo"] + 1) if hu["homo"] + 1 < len(hu["x"]) else None)
        if 0 <= hu["homo"] < len(hu["x"]) - 1:
            out["pi_system"]["homo_lumo_gap_beta"] = round(hu["x"][hu["homo"]] - hu["x"][hu["homo"] + 1], 3)
    out["note"] = ("3D 구조는 PubChem conformer (MMFF94 역장 최적화, 실험값 아님). 결합 길이 Å, 각도 °. "
                   "Hückel: E=α+xβ (β<0 이므로 x>0이 결합성), ψ1이 가장 낮은 에너지. 탄소 외 원자는 Streitwieser 매개변수. "
                   "σ 결합·비공유쌍 방향은 혼성 모델로 그린 것. 결합차수는 PubChem의 케쿨레 구조(단일/이중 교대)라 "
                   "방향족 고리는 C-C와 C=C 길이가 같게 나온다 (실제로는 비편재화된 1.5중 결합).")
    return out


# ---------------------------------------------------------------- PubChem
class PubChem:
    def __init__(self, out_dir):
        import requests
        self.http = requests.Session()
        self.dir = Path(out_dir) / "pubchem"
        self.dir.mkdir(parents=True, exist_ok=True)
        self.names, self.cache = {}, {}

    def _get(self, url, **kw):
        r = self.http.request(kw.pop("method", "GET"), url, timeout=25, **kw)
        if r.status_code == 404:
            raise LookupError(url)
        r.raise_for_status()
        return r

    def resolve(self, name=None, smiles=None, cid=None):
        if cid:
            return int(str(cid).lower().removeprefix("cid-"))
        key = ("smiles:" + smiles) if smiles else ("name:" + name.strip().lower())
        if key not in self.names:
            if smiles:
                r = self._get(f"{PUG}/compound/smiles/cids/JSON", method="POST", data={"smiles": smiles})
            else:
                r = self._get(f"{PUG}/compound/name/{quote(name.strip(), safe='')}/cids/JSON")
            ids = [c for c in r.json().get("IdentifierList", {}).get("CID", []) if c]
            if not ids:
                raise LookupError(key)
            self.names[key] = ids[0]
        return self.names[key]

    def get(self, name=None, smiles=None, cid=None):
        """(record, digest). 못 찾으면 (None, {"error": ...})."""
        if not (name or smiles or cid):
            return None, {"error": "name, smiles, cid 중 하나는 필요합니다."}
        try:
            c = self.resolve(name, smiles, cid)
        except LookupError:
            return None, {"error": f"PubChem에서 '{name or smiles or cid}'를 찾지 못했습니다. "
                                   "영어 이름(예: benzene)이나 SMILES로 다시 시도하세요."}
        if c not in self.cache:
            path = self.dir / f"cid-{c}.json"
            if path.exists():
                raw = json.loads(path.read_text(encoding="utf-8"))
            else:
                props = self._get(f"{PUG}/compound/cid/{c}/property/{PROPS}/JSON").json()["PropertyTable"]["Properties"][0]
                try:
                    sdf = self._get(f"{PUG}/compound/cid/{c}/SDF", params={"record_type": "3d"}).text
                except LookupError:
                    return None, {"error": f"CID {c} ({props.get('IUPACName')})는 PubChem에 3D 구조가 없습니다 "
                                           "(무거운 원자 50개 초과·유연한 분자·염 등). 결정이면 search_materials를 쓰세요."}
                raw = dict(id=f"cid-{c}", cid=c, query=name or smiles, props=props, sdf=sdf)
                path.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
            rec = build(raw)
            if len(rec["species"]) > MAX_ATOMS:
                return None, {"error": f"원자 {len(rec['species'])}개로 너무 큽니다 (최대 {MAX_ATOMS})."}
            self.cache[c] = rec
        rec = self.cache[c]
        return rec, digest(rec)

    def path(self, mol_id):
        return self.dir / f"{mol_id}.json"
