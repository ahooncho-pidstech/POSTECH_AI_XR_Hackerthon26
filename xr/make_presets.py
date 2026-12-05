"""강의용 기본 물질 12개를 MP에서 받아 web/presets.json 으로 만든다 (앱 첫 화면·오프라인용).
각 물질에 XRD 피크(extra.xrd)를 넣고, 마지막에 모아레(꼬인 이중층 그래핀) 프리셋을 붙인다.

    ..\\.venv\\Scripts\\python make_presets.py            # MP에서 새로 받기 (MP_API_KEY 필요)
    ..\\.venv\\Scripts\\python make_presets.py --offline  # 지금 presets.json에 XRD·모아레만 다시 계산 (키 불필요)
설명·강의 토픽은 참고용 crystal-xr/build_data.py 에서 가져온 것.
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
    """bulk 프리셋에 XRD를 넣고, 모아레 프리셋을 (다시) 붙인다."""
    import server
    out = [p for p in out if p.get("kind") != "moire"]
    for p in out:
        s = Structure(Lattice(p["lattice"]), p["species"], p["frac"])
        p.setdefault("kind", "bulk"); p.setdefault("id", p["mp"]); p.setdefault("highlight", [])
        p.setdefault("extra", {})["xrd"] = builder.xrd_pattern(s)
    out = [p for p in out if not p["mp"].startswith("demo/")]
    out += research_demos(out, server)
    m = server.moire_payload("moire-graphene", builder.moire_params(*MOIRE_PRESET))
    m["key"] = "모아레"
    out.append(m)
    return out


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
              f"abc {p['abc']} gap {p['props'].get('band_gap')}")
    out = enrich(out)
    path.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("→", path, f"{path.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
