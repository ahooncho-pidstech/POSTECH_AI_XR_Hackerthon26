"""강의용 기본 결정(MP)을 받아 web/presets.json 으로 만든다 (앱 첫 화면·오프라인용).
각 결정에 XRD 피크(extra.xrd)를 넣고, 연구 모드 예시(demo/...: 결함·슬랩)와 모아레(꼬인 이중층 그래핀) 프리셋을 붙인다.

    ..\\.venv\\Scripts\\python make_presets.py                   # MP에서 새로 받기 (MP_API_KEY 필요)
    ..\\.venv\\Scripts\\python make_presets.py --offline         # 지금 presets.json에 XRD·예시·모아레만 다시 계산 (키 불필요)
    ..\\.venv\\Scripts\\python make_presets.py --with-molecules  # PubChem 분자(kind="molecule")도 넣기
분자 payload는 아직 web/js 화면이 그리지 못하므로(docs/merge-notes.md) 기본으로는 넣지 않는다.
결정 설명·강의 토픽 중 앞의 12개는 참고용 crystal-xr/build_data.py 에서 가져온 것.
"""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import front  # noqa: E402
import crystal  # noqa: E402
import builder  # noqa: E402
import numpy as np  # noqa: E402
from pymatgen.core import Lattice, Structure  # noqa: E402

MOIRE_PRESET = ("graphene", 5.0)
# 연구 모드 첫 화면 예시 (서버·키 없이도 시연되게 미리 만든다). (기준 프리셋 key, 도구, 인자, 화면 key)
RESEARCH_DEMOS = [
    ("Si", "make_defect", dict(supercell=[2, 2, 2], substitutions=[{"from": "Si", "to": "P", "count": 1}]), "Si:P 도핑"),
    ("TiO2", "make_defect", dict(supercell=[2, 2, 2], vacancies=[{"element": "O", "count": 1}]), "TiO₂ 산소 공공"),
    ("Cu", "make_slab", dict(miller=[1, 1, 1], layers=4, vacuum=12.0, adsorbate="CO", site="ontop"), "Cu(111)+CO"),
]


def enrich(out):
    """bulk 프리셋에 XRD를 넣고, 연구 예시·모아레 프리셋을 (다시) 붙인다. 분자 프리셋은 그대로 맨 뒤에 둔다."""
    import server
    mols = [p for p in out if p.get("kind") == "molecule"]
    out = [p for p in out if p.get("kind") not in ("moire", "molecule")]
    for p in out:
        s = Structure(Lattice(p["lattice"]), p["species"], p["frac"])
        p.setdefault("kind", "bulk"); p.setdefault("id", p["mp"]); p.setdefault("highlight", [])
        p.setdefault("extra", {})["xrd"] = builder.xrd_pattern(s)
        p["sites"] = crystal.wyckoff_sites(s)
    out = [p for p in out if not p["mp"].startswith("demo/")]
    out += research_demos(out, server)
    m = server.moire_payload("moire-graphene", builder.moire_params(*MOIRE_PRESET))
    m["key"] = "모아레"
    out.append(m)
    return out + mols


def research_demos(out, server):
    """서버의 생성 도구(XRAgent.tool)를 그대로 써서 결함·슬랩 예시를 만든다 (Claude·MP 호출 없음)."""
    import os
    os.environ.setdefault("ANTHROPIC_API_KEY", "offline-placeholder")
    ag = server.XRAgent(None)
    by_key = {p["key"]: p for p in out}
    demos = []
    for base_key, tool, args, key in RESEARCH_DEMOS:
        b = by_key[base_key]
        ag.objs[b["mp"]] = Structure(Lattice(b["lattice"]), b["species"], b["frac"])
        ag.structures[b["mp"]] = b
        res, _ = ag.tool(tool, dict(args, base=b["mp"]))
        if "error" in res:
            print("예시 실패", key, res["error"]); continue
        p = ag.turn_structs[-1]
        new_id = "demo/" + p["mp"]
        p.update(mp=new_id, id=new_id, key=key, demo=True)
        demos.append(p)
        print(f"예시 {key}: {p['name']} 원자 {len(p['species'])}개")
    return demos
import molecule  # noqa: E402

PRESETS = [
    ("Cu", "구리 (FCC)", "mp-30", "면심입방(FCC). 배위수 12, 충진율 74%. 조밀면 {111}이 ABCABC로 쌓임.",
     ["결정구조·단위격자", "조밀충진 (ABC)", "FCC 소멸규칙: h,k,l 모두 짝수 또는 모두 홀수"]),
    ("Fe", "α-철 (BCC)", "mp-13", "체심입방(BCC). 배위수 8, 충진율 68%. 가장 조밀한 면은 {110}.",
     ["결정구조·단위격자", "BCC 소멸규칙: h+k+l 짝수만 회절"]),
    ("Mg", "마그네슘 (HCP)", "mp-153", "육방조밀(HCP). 배위수 12, 충진율 74%. 조밀면이 ABAB로 쌓임. 6₃ 나사축.",
     ["조밀충진 (AB)", "육방정계", "나사축 6₃ (공간군)"]),
    ("Si", "실리콘 (다이아몬드)", "mp-149", "다이아몬드 입방. FCC 격자 + 2원자 basis (0,0,0),(¼,¼,¼). 사면체 배위(4). 점군 m-3m.",
     ["격자 + basis", "점군 m-3m", "다이아몬드 구조인자: 모두 짝수면 h+k+l=4n일 때만"]),
    ("NaCl", "염화나트륨 (암염)", "mp-22862", "암염 구조. 두 FCC 부격자가 (½,0,0)만큼 어긋남. 8면체 배위(6).",
     ["이온결정", "구조인자: 모두 짝수→f_Na+f_Cl, 모두 홀수→f_Cl−f_Na"]),
    ("CsCl", "염화세슘", "mp-22865", "단순입방 격자 + 2원자 basis. BCC처럼 보이지만 BCC가 아님! 배위수 8.",
     ["격자 vs 구조 구분", "BCC와 달리 h+k+l 홀수도 (약하게) 회절"]),
    ("ZnS", "섬아연석 ZnS", "mp-10695", "다이아몬드 구조에서 두 자리를 서로 다른 원소로. 반전대칭이 사라져 점군 -43m.",
     ["반전중심 유무", "점군 -43m vs m-3m 비교 (Si와 나란히)"]),
    ("ZnO", "산화아연 (우르짜이트)", "mp-2133", "육방정 사면체 배위 구조. HCP 부격자 두 개. 극성(polar) 결정, 점군 6mm.",
     ["육방정계", "극성 점군 6mm (압전성)"]),
    ("CaF2", "형석 CaF₂", "mp-2741", "Ca는 FCC, F는 모든 사면체 자리를 채움. Ca 배위수 8, F 배위수 4.",
     ["침입형 자리 (사면체/8면체)", "AX₂ 구조"]),
    ("SrTiO3", "티탄산스트론튬 (페로브스카이트)", "mp-5229", "ABO₃ 입방 페로브스카이트. Ti가 O 8면체 중심, Sr이 꼭짓점.",
     ["다원자 basis", "8면체 배위", "기능성 산화물"]),
    ("Cu2O", "산화구리(I) Cu₂O", "mp-361", "O는 BCC 배열, Cu는 O 사이에 선형(2배위).",
     ["점군 예시", "선형 배위"]),
    ("TiO2", "루타일 TiO₂", "mp-2657", "정방정계. Ti가 찌그러진 O 8면체 중심. c축 방향으로 8면체가 모서리 공유 사슬.",
     ["정방정계", "4₂ 나사축, 미끄럼면 (공간군)"]),
    # 탄소 동소체·공유결합 골격 (오비탈 보기에서 혼성이 보인다)
    ("다이아몬드", "다이아몬드 C", "mp-66", "모든 C가 sp³ 혼성으로 이웃 4개와 정사면체 σ 결합. Si와 같은 다이아몬드 구조. "
     "3차원 σ 결합 망이라 매우 단단하고 절연체.", ["sp³ 혼성 (결정)", "다이아몬드 구조 = FCC + 2원자 basis", "흑연과 동소체 비교"]),
    ("흑연", "흑연 C", "mp-48", "C가 sp² 혼성으로 육각 그물(그래핀 층)을 만들고, 남은 p 오비탈이 층 전체로 π 비편재화 → 층 방향 전기 전도. "
     "층 사이는 약한 반데르발스 힘 (ABAB 적층).", ["sp² 혼성 + π 비편재화", "층상 구조·반데르발스 결합", "다이아몬드와 동소체 비교"]),
    ("h-BN", "육방정 질화붕소 h-BN", "mp-984", "흑연과 같은 육각 층 구조에 B와 N이 번갈아. 둘 다 sp². "
     "π 전자가 N 쪽에 치우쳐 절연체 ('하얀 흑연').", ["흑연과 등전자 구조", "sp² 층상 구조", "극성 공유결합"]),
    ("CaCO3", "방해석 CaCO₃", "mp-3953", "CO₃²⁻ 이온의 C는 sp² 평면 삼각형(120°)이고 π 결합이 세 C-O에 비편재화(공명). "
     "Ca²⁺와는 이온결합. 삼방정.", ["분자 이온이 든 이온결정", "CO₃²⁻의 sp² 혼성과 공명", "복굴절"]),
    ("SiO2", "α-석영 SiO₂", "mp-7000", "Si가 O 4개와 정사면체(SiO₄)를 이루고 꼭짓점 O를 공유하는 3차원 망. "
     "나선형으로 배열되어 거울면이 없는 키랄 결정이고 압전성이 있다.", ["SiO₄ 정사면체 망", "키랄 공간군·나선축", "압전성"]),
]

# (버튼 이름, 표시 이름, PubChem 영어 이름, 설명, 토픽)
MOLECULES = [
    ("메테인", "메테인 CH₄", "methane", "C의 sp³ 혼성 오비탈 4개가 H의 1s와 머리를 맞대 σ 결합. 정사면체, H-C-H 109.5°.",
     ["sp³ 혼성", "σ 결합 = 오비탈 머리 맞대기", "점군 Td"]),
    ("에틸렌", "에틸렌 C₂H₄", "ethylene", "sp² 탄소 2개. C=C는 σ 1개 + π 1개. 남은 p 오비탈이 옆으로 겹쳐 π 결합 → C=C 축 회전이 막힘.",
     ["sp² 혼성", "π 결합 = p 오비탈 옆 겹침", "Hückel: π(ψ1)와 π*(ψ2)"]),
    ("아세틸렌", "아세틸렌 C₂H₂", "acetylene", "sp 탄소, 직선형 180°. C≡C = σ 1개 + 서로 수직한 π 2개.",
     ["sp 혼성", "삼중결합 = σ + π + π", "점군 D∞h"]),
    ("벤젠", "벤젠 C₆H₆", "benzene", "sp² 탄소 6개 고리. p 오비탈 6개가 고리 전체로 겹쳐 π 전자가 비편재화 → 방향족 (π 전자 6 = 4n+2).",
     ["방향족성 (Hückel 4n+2)", "π 분자오비탈: 축퇴된 HOMO 2개", "점군 D6h"]),
    ("뷰타다이엔", "1,3-뷰타다이엔", "1,3-butadiene", "공액 다이엔. Hückel ψ1~ψ4에서 마디가 0,1,2,3개로 늘어난다. HOMO ψ2, LUMO ψ3.",
     ["π 공액", "분자오비탈의 마디(node)", "HOMO/LUMO (딜스-알더)"]),
    ("사이클로헥세인", "사이클로헥세인 (의자형)", "cyclohexane", "sp³ 탄소만의 고리. 의자형이라 결합각이 정사면체각에 가까워 고리 무리가 거의 없다. 축/적도 방향 H.",
     ["형태(conformation)", "의자형: 축·적도 수소", "점군 D3d"]),
    ("폼알데하이드", "폼알데하이드 H₂CO", "formaldehyde", "카보닐 C=O. O는 sp², 비공유 전자쌍 2개가 분자 평면 안에. π 결합 전자는 전기음성도가 큰 O 쪽으로 치우친다.",
     ["카보닐 sp²", "O의 비공유 전자쌍", "극성 π 결합"]),
    ("피리딘", "피리딘 C₅H₅N", "pyridine", "N이 든 방향족 고리. N의 비공유쌍은 고리 평면 안의 sp² 오비탈에 있어 π계에 끼지 않는다 → 염기성.",
     ["헤테로 방향족", "비공유쌍 위치와 염기성", "피롤과 비교"]),
    ("피롤", "피롤 C₄H₄NH", "pyrrole", "N의 비공유쌍이 p 오비탈에 들어가 π계에 참여 → π 전자 6개로 방향족. 대신 염기성은 약하다.",
     ["비공유쌍의 공액", "5원 고리 방향족", "피리딘과 비교"]),
    ("물", "물 H₂O", "water", "O는 sp³, 비공유쌍 2개. 비공유쌍 반발로 H-O-H 각이 정사면체각보다 작다. 점군 C2v.",
     ["VSEPR와 혼성", "비공유쌍 반발", "점군 C2v"]),
    ("암모니아", "암모니아 NH₃", "ammonia", "N은 sp³, 비공유쌍 1개 → 삼각뿔. 점군 C3v. 비공유쌍이 염기성의 원천.",
     ["삼각뿔 구조", "비공유쌍과 염기성", "점군 C3v"]),
]


def main():
    path = HERE / "web" / "presets.json"
    if "--offline" in sys.argv:
        out = enrich(json.loads(path.read_text(encoding="utf-8")))
        path.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
        print("→", path, f"{path.stat().st_size // 1024}KB, {len(out)}개 (XRD·모아레 갱신)")
        return
    mp = front.MP()
    out = []
    for key, name, mp_id, desc, topics in PRESETS:
        raw, digest = mp.get(mp_id)
        if not raw:
            print("실패", mp_id, digest); continue
        p = crystal.from_raw(raw, mp_id, name=name, desc=desc, topics=topics)
        p["key"] = key
        out.append(p)
        print(f"{key:7s} {p['spacegroup']:10s} PG {p['pointgroup']:6s} atoms {len(p['species']):3d} "
              f"abc {p['abc']} gap {p['props'].get('band_gap')} orb {bool(p.get('orb'))}")
    out = enrich(out)
    if "--with-molecules" in sys.argv:
        pc = molecule.PubChem(front.OUT)
        for key, name, query, desc, topics in MOLECULES:
            rec, digest = pc.get(name=query)
            if not rec:
                print("실패", query, digest); continue
            p = crystal.molecule_payload(rec, name=name, key=key, desc=desc, topics=topics)
            out.append(p)
            hu = p["huckel"]
            print(f"{key:7s} {p['mp']:10s} PG {p['pointgroup']:6s} atoms {len(p['species']):3d} {p['hyb_text']} "
                  f"π {len(hu['atoms']) if hu else 0}")
    path.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("→", path, f"{path.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
