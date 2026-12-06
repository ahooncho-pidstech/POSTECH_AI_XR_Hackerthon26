"""Crystal XR front: 음성/텍스트 프롬프트 → STT → Claude 에이전트 → Materials Project(결정) / PubChem(분자) 데이터.

    python front.py                     # 대화 모드 (Enter로 녹음 시작/종료, 텍스트 입력도 가능)
    python front.py --text "루타일 알려줘"  # STT 없이 한 번 실행
    python front.py --audio q.wav       # 녹음 파일로 한 번 실행

필요한 환경변수: ANTHROPIC_API_KEY, MP_API_KEY  (코드·저장소에 넣지 말 것. PubChem은 키가 필요 없다)
출력: 콘솔에 설명, out/mp/<mp-id>.json 에 MP raw 문서, out/pubchem/cid-<n>.json 에 PubChem 분자,
      out/log_<시각>.jsonl 에 대화 로그
"""
import argparse, datetime as dt, enum, json, os, re, sys
from pathlib import Path

import numpy as np
from dotenv import load_dotenv

import molecule
import recipes

load_dotenv()  # 아래에서 환경변수를 읽기 전에 먼저 불러온다

# 출력을 파일·파이프로 넘겨도(cp1252 등) 한글·이모지 출력에서 죽지 않게
for _s in (sys.stdout, sys.stderr):
    if hasattr(_s, "reconfigure"):
        _s.reconfigure(encoding="utf-8", errors="replace")

MODEL = os.environ.get("CLAUDE_MODEL", "claude-sonnet-5-5")
# 한 번의 응답 길이 상한(토큰). 한국어는 대략 1자≈1토큰이라 700이면 본문 ~350자 + 다음 질문 줄에 여유가 있다.
# 모델은 이 상한을 모르므로 길이는 SYSTEM에서도 지시하고, 넘으면 마지막 완성 문장까지 자른다.
MAX_TOKENS = int(os.environ.get("ANSWER_MAX_TOKENS", "700"))
# thinking 토큰도 MAX_TOKENS에 포함된다. low면 간단한 요청에선 거의 생각하지 않아 상한이 곧 답변 길이가 된다.
EFFORT = os.environ.get("CLAUDE_EFFORT", "low")
OUT = Path(__file__).resolve().parent / "out"

SR = 16000  # Whisper 입력 샘플레이트

# STT가 전공 용어를 잘 받아적도록 미리 보여주는 단어들
STT_HINT = ("소재구조론 결정구조 질문. 구리, 철, 마그네슘, 실리콘, 염화나트륨, 염화세슘, 섬아연석, "
            "우르짜이트, 산화아연, 형석, 페로브스카이트, 티탄산스트론튬, 루타일, 아나타제, 산화구리, "
            "다이아몬드, 흑연, 그래핀, 알루미나, 방해석, 석영, TiO2, SrTiO3, ZnO, GaN, BaTiO3, Fe2O3, 공간군, 밴드갭, "
            "백금, 도핑, 치환, 공공, 결함, 초격자, 슬랩, 표면, 흡착, 일산화탄소, XRD, 회절, 피크, 밀러 지수. "
            "유기화학: 메테인, 에테인, 에틸렌, 아세틸렌, 벤젠, 뷰타다이엔, 사이클로헥세인, 폼알데하이드, 피리딘, "
            "피롤, 나프탈렌, 혼성 오비탈, sp3, sp2, 시그마 결합, 파이 결합, 비공유 전자쌍, 휘켈, HOMO, LUMO, 공액, 방향족. "
            "공정: ALD, 원자층 증착, 스퍼터링, 스퍼터, 전구체, 퍼지, 펄스, 오존, 플라즈마, 하프니아 HfO2, 고상 합성, 졸겔.")

SYSTEM = """너는 재료·화학 연구자(대학원·연구실)가 실제 연구에 쓰는 결정·분자 구조 AI 에이전트다. 개념 강의가 아니라 판단에 쓸 수 있는 답을 한다.
결정(고체·광물·금속·세라믹, 다이아몬드·흑연 같은 탄소 동소체)은 Materials Project로,
분자(유기 화합물·작은 분자: 메테인, 벤젠, 에틸렌, 물 등)는 PubChem으로 찾는다. 사용자가 결정을 말하면:
1. 물질을 화학식으로 바꿔 search_materials로 후보를 찾는다. (한글 이름·광물명·음성인식 오타도 해석: "티오투"=TiO2)
2. 사용자가 말한 상(相)이 있으면 공간군으로 고른다 (루타일=P4_2/mnm, 아나타제=I4_1/amd, 우르짜이트=P6_3mc,
   섬아연석=F-43m, α-철=Im-3m 등). 상을 말하지 않았으면 energy_above_hull이 가장 낮은 것을 고른다.
   정말 애매하면 고르기 전에 짧게 되물어도 된다.
3. get_material로 raw 데이터를 받는다.
4. 답한다: 결정계·공간군·격자상수·원자 수 → 밴드갭·금속 여부·밀도·안정성(e_above_hull)·자성 → 이 값을 연구에 쓸 때의 한계(DFT 함수, 계산 조건)와 다음에 확인할 것(실험값 대조, 완화, 수렴, 더 정확한 함수) 1~2개.

사용자가 분자를 말하면:
1. get_molecule에 영어 이름(예: benzene, ethylene, 1,3-butadiene, cyclohexane)이나 SMILES를 넣는다.
   한글 이름·관용명도 영어로 바꾼다 ("뷰타다이엔"=1,3-butadiene). 같은 이름이 결정이기도 하면(물=얼음 등) 분자로 본다.
2. 설명한다: 분자식·점군 → 원자별 혼성(sp³/sp²/sp)과 결합각 → σ 결합(혼성 오비탈 머리 맞대기 겹침)과
   π 결합(p 오비탈 옆으로 겹침), 비공유 전자쌍 → π 공액·방향족성(Hückel 4n+2), HOMO/LUMO 같은 포인트 1~2개와 모형의 한계.

규칙:
- 숫자(격자상수, 밴드갭, 밀도 등)는 반드시 도구 결과에서만 가져온다. 기억으로 숫자를 말하지 않는다.
- MP 값은 DFT(PBE 등) 계산값임을 한 번 밝힌다. 특히 밴드갭은 실험값보다 작게 나오는 경향이 있다고 알려준다.
- 격자상수·원자 수는 conventional_cell 값을 쓴다 (표준 단위격자).
- 분자의 결합 길이·각은 PubChem 3D 구조(MMFF94 역장 계산)라고 한 번 밝힌다. Hückel은 단순 모형이며
  에너지는 α, β 단위다 (β<0, α+β가 α보다 낮다). 케쿨레식이라 방향족 고리의 단일/이중 표시는 실제와 다르다.
- 음성으로 읽힐 수 있으니 마크다운 표·기호 남발 없이 말한다. 본문은 5~6문장, 350자 안팎으로 쓴다
  (답변 길이에 상한이 있어 길게 쓰면 끝이 잘린다). 한국어로 답한다.
- 합성·증착 레시피("HfO2 ALD 어떻게 해?", "BaTiO3 합성법")는 search_recipes로 찾는다.
  ALD는 Atomic Limits DB(반응물 조합 + 문헌 DOI)뿐이라 증착 온도·성장률(GPC)·펄스 시간은 DB에 없다고 말하고 원 논문을 보라고 한다.
  고상·졸겔 합성은 MP의 논문 자동 추출 레시피라 틀린 값이 있을 수 있다고 한 번 말한다.
  스퍼터링·CVD·PLD·증발 등은 공개된 구조화 레시피 DB가 없다. 없다고 솔직히 말하고 원리만 설명하며, 파워·압력·온도 같은 수치는 지어내지 않는다.
  DB에 해당 물질이 없으면(count 0) 공개된 레시피를 찾지 못했다고 말한다.
- 마지막 줄에 "다음 질문:" 뒤에 사용자가 이어서 물어볼 만한 질문 3개를 ' | '로 구분해 쓴다."""

TOOLS = [
    {"name": "search_materials",
     "description": "Materials Project에서 화학식 또는 원소계로 후보 물질을 찾는다. 다형체(polymorph)가 여러 개 나오므로 "
                    "공간군과 energy_above_hull로 고른다. 결과는 에너지가 낮은 순.",
     "input_schema": {"type": "object", "properties": {
         "formula": {"type": "string", "description": "화학식. 예: TiO2, NaCl, Fe"},
         "chemsys": {"type": "string", "description": "원소계. 예: Ti-O (화학식을 모를 때)"},
         "limit": {"type": "integer", "description": "최대 후보 수 (기본 8)"}}}},
    {"name": "get_material",
     "description": "mp-id 하나의 Materials Project summary 문서 전체(raw)를 받아 파일로 저장하고, 설명에 필요한 핵심 값을 돌려준다.",
     "input_schema": {"type": "object", "properties": {
         "mp_id": {"type": "string", "description": "예: mp-2657"}}, "required": ["mp_id"]}},
    {"name": "get_molecule",
     "description": "PubChem에서 분자 하나를 찾아 3D 구조(MMFF94)를 받고, 원자별 혼성(sp3/sp2/sp)·결합 길이·결합각·점군·"
                    "Hückel π 분자오비탈(에너지 α+xβ, HOMO/LUMO)을 계산해 돌려준다. 유기 화합물·작은 분자용 "
                    "(결정 고체는 search_materials). name, smiles, cid 중 하나만 넣는다.",
     "input_schema": {"type": "object", "properties": {
         "name": {"type": "string", "description": "영어 화합물 이름. 예: benzene, ethylene, acetic acid"},
         "smiles": {"type": "string", "description": "SMILES. 예: C=CC=C"},
         "cid": {"type": "integer", "description": "PubChem CID. 예: 241"}}}},
    {"name": "search_recipes",
     "description": "공개 합성·증착 레시피 DB 검색. ALD: Atomic Limits DB(공정별 전구체·반응물 조합, 문헌 DOI, process_id). "
                    "고상·졸겔 합성: Materials Project 자동 추출 레시피(전구체, 반응식, 가열 온도/시간/분위기, DOI). "
                    "method를 sputter/cvd/pld/evaporation로 주면 공개 DB가 없다는 결과가 온다.",
     "input_schema": {"type": "object", "properties": {
         "formula": {"type": "string", "description": "만들 물질 화학식. 예: HfO2, Al2O3, TiN, BaTiO3"},
         "method": {"type": "string", "enum": ["ald", "solid-state", "sol-gel", "sputter", "cvd", "pld", "evaporation"],
                    "description": "공정 종류. 생략하면 ALD와 MP 합성을 모두 찾는다"}},
         "required": ["formula"]}},
]

SEARCH_FIELDS = ["material_id", "formula_pretty", "symmetry", "energy_above_hull", "is_stable",
                 "theoretical", "nsites", "band_gap"]


# ---------------------------------------------------------------- JSON
def to_jsonable(o):
    if hasattr(o, "as_dict"):            # pymatgen Structure, Composition 등
        return o.as_dict()
    if isinstance(o, enum.Enum):
        return o.value
    if isinstance(o, (dt.datetime, dt.date)):
        return o.isoformat()
    if isinstance(o, np.generic):
        return o.item()
    if isinstance(o, np.ndarray):
        return o.tolist()
    if isinstance(o, (set, tuple)):
        return list(o)
    return str(o)                        # MPID 등


def dump(obj):
    return json.loads(json.dumps(obj, default=to_jsonable, ensure_ascii=False))


# ---------------------------------------------------------------- Materials Project
class MP:
    def __init__(self):
        key = os.environ.get("MP_API_KEY")
        if not key:
            sys.exit("MP_API_KEY 환경변수가 없습니다. https://next-gen.materialsproject.org/api 에서 발급하세요.")
        from mp_api.client import MPRester
        self.mpr = MPRester(key)
        self.cache = {}
        (OUT / "mp").mkdir(parents=True, exist_ok=True)

    def search(self, formula=None, chemsys=None, limit=8):
        if not (formula or chemsys):
            return {"error": "formula 또는 chemsys 중 하나는 필요합니다."}
        q = {"formula": formula} if formula else {"chemsys": chemsys}
        docs = self.mpr.materials.summary.search(**q, fields=SEARCH_FIELDS)
        docs = sorted(docs, key=lambda d: d.energy_above_hull if d.energy_above_hull is not None else 9e9)
        rows = []
        for d in docs[:limit or 8]:
            s = d.symmetry
            rows.append(dict(mp_id=str(d.material_id), formula=d.formula_pretty,
                             spacegroup=s.symbol if s else None, sg_number=s.number if s else None,
                             crystal_system=to_jsonable(s.crystal_system) if s else None,
                             e_above_hull_eV=d.energy_above_hull, is_stable=d.is_stable,
                             theoretical=d.theoretical, nsites=d.nsites, band_gap_eV=d.band_gap))
        return {"query": q, "count_total": len(docs), "candidates": rows}

    def get(self, mp_id):
        mp_id = str(mp_id).strip().lower()
        if not re.fullmatch(r"mp-[0-9a-z]+", mp_id):
            return None, {"error": f"'{mp_id}'는 mp-id 형식이 아닙니다. 예: mp-2657"}
        if mp_id not in self.cache:
            docs = self.mpr.materials.summary.search(material_ids=[mp_id])  # fields 생략 = 전체(raw)
            if not docs:
                return None, {"error": f"{mp_id}를 찾지 못했습니다."}
            raw = dump(docs[0].model_dump())
            path = OUT / "mp" / f"{mp_id}.json"
            path.write_text(json.dumps(raw, ensure_ascii=False, indent=1), encoding="utf-8")
            self.cache[mp_id] = (raw, path)
        raw, path = self.cache[mp_id]
        return raw, self.digest(raw, path, mp_id)

    @staticmethod
    def cells(st_dict):
        """MP가 저장한 셀은 비표준(초격자·비환원)일 수 있어 표준 conventional/primitive 셀을 새로 구한다."""
        from pymatgen.core import Structure
        from pymatgen.symmetry.analyzer import SpacegroupAnalyzer
        sga = SpacegroupAnalyzer(Structure.from_dict(st_dict), symprec=0.1)  # MP와 같은 symprec
        out = {}
        for name, s in (("conventional_cell", sga.get_conventional_standard_structure()),
                        ("primitive_cell", sga.get_primitive_standard_structure())):
            lat = s.lattice
            out[name] = dict(zip(("a", "b", "c"), (round(x, 4) for x in lat.abc)),
                             **dict(zip(("alpha", "beta", "gamma"), (round(x, 3) for x in lat.angles))),
                             volume=round(lat.volume, 3), nsites=len(s),
                             composition=s.composition.formula)
        return out

    @classmethod
    def digest(cls, r, path, mp_id):
        """Claude에게 줄 요약. 원자 좌표 등 큰 데이터는 파일에만 둔다."""
        st, sym = r.get("structure") or {}, r.get("symmetry") or {}
        keep = ["formula_pretty", "chemsys", "density",
                "energy_above_hull", "is_stable", "theoretical", "formation_energy_per_atom",
                "band_gap", "is_gap_direct", "is_metal", "is_magnetic", "ordering",
                "total_magnetization", "bulk_modulus", "shear_modulus", "homogeneous_poisson",
                "e_total", "n", "database_IDs"]
        # MP는 같은 물질을 mp-2657 / mp-aaaaadyf 두 표기로 줄 수 있어 요청한 id로 통일
        out = {"material_id": mp_id}
        if str(r.get("material_id")) != mp_id:
            out["material_id_alt"] = r.get("material_id")
        out.update({k: r.get(k) for k in keep if r.get(k) not in (None, {}, [])})
        out["symmetry"] = {k: sym.get(k) for k in ("crystal_system", "symbol", "number", "point_group")}
        try:
            out.update(cls.cells(st))
        except Exception as e:
            out["cell_error"] = f"표준 셀 계산 실패: {type(e).__name__}: {e}"
        out["note"] = ("격자상수·원자 수는 conventional_cell(표준 단위격자) 기준. "
                       "단위: 에너지 eV/atom, 밀도 g/cm3, 길이 Å, 부피 Å^3, 탄성 GPa.")
        out["raw_file"] = str(path)
        return out


# ---------------------------------------------------------------- STT
class STT:
    def __init__(self, size):
        from faster_whisper import WhisperModel
        print(f"[STT] faster-whisper '{size}' 로딩… (첫 실행 시 모델 다운로드)")
        self.model = WhisperModel(size, device="auto", compute_type="auto")

    def __call__(self, audio):  # audio: 파일 경로 또는 16kHz float32 배열
        segs, _ = self.model.transcribe(audio, language="ko", initial_prompt=STT_HINT,
                                        vad_filter=True, beam_size=5)
        return " ".join(s.text.strip() for s in segs).strip()


def record():
    import sounddevice as sd
    chunks = []
    with sd.InputStream(samplerate=SR, channels=1, dtype="float32",
                        callback=lambda d, *_: chunks.append(d.copy())):
        input("🎙  녹음 중… 다 말했으면 Enter")
    return np.concatenate(chunks)[:, 0] if chunks else np.zeros(0, np.float32)


# ---------------------------------------------------------------- Agent
class Agent:
    def __init__(self, mp, pc=None):
        import anthropic
        self.client = anthropic.Anthropic() if os.environ.get("ANTHROPIC_API_KEY") else None
        self.mp = mp
        self.pc = pc or molecule.PubChem(OUT)
        self.recipes = recipes.Recipes(getattr(mp, "mpr", None))
        self.history = []

    def tool(self, name, args):
        try:
            if name == "search_materials":
                return self.mp.search(**args), None
            if name == "get_material":
                raw, digest = self.mp.get(args["mp_id"])
                return digest, (digest["material_id"] if raw else None)
            if name == "search_recipes":
                return self.recipes.search(args["formula"], args.get("method")), None
            if name == "get_molecule":
                rec, digest = self.pc.get(**{k: args[k] for k in ("name", "smiles", "cid") if args.get(k)})
                return digest, (rec["id"] if rec else None)
            return {"error": f"알 수 없는 도구 {name}"}, None
        except Exception as e:  # 네트워크·키 오류도 Claude가 설명할 수 있게 돌려준다
            return {"error": f"{type(e).__name__}: {e}"}, None

    def ask(self, text, max_steps=8, on_event=None):
        """한 턴 실행. 실패하면 history를 이 턴 이전으로 되돌리고 예외를 올린다
        (짝 없는 tool_use가 남아 다음 질문부터 400이 나는 것을 막는다).
        on_event가 있으면 스트리밍으로 받으며 on_event("text", 단계, 조각), on_event("tool", 단계, 이름)을 부른다."""
        if not text.strip():
            raise ValueError("빈 질문입니다.")
        if self.client is None:
            if not os.environ.get("ANTHROPIC_API_KEY"):
                raise RuntimeError("ANTHROPIC_API_KEY 환경변수가 없습니다. .env를 확인하세요.")
            import anthropic
            self.client = anthropic.Anthropic()
        start = len(self.history)
        self.history.append({"role": "user", "content": text})
        fetched = []
        try:
            for step in range(max_steps + 1):
                last = step == max_steps  # 도구 호출 한도에 닿으면 마지막엔 도구 없이 답하게 한다
                # prompt caching: 고정된 tools+system 끝에 명시적 지점 하나 + 늘어나는 대화는 자동 캐싱.
                # SYSTEM·TOOLS는 프로세스 동안 바뀌지 않아야 캐시가 맞는다 (시각·세션 값 등을 넣지 말 것).
                # 마지막 단계의 tool_choice 변경은 대화 캐시만 무효화하고 tools+system 캐시는 유지된다.
                kw = dict(model=MODEL, max_tokens=MAX_TOKENS, output_config={"effort": EFFORT},
                          system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
                          tools=TOOLS, tool_choice={"type": "none" if last else "auto"}, messages=self.history,
                          cache_control={"type": "ephemeral"})
                if on_event:
                    with self.client.messages.stream(**kw) as st:
                        for piece in st.text_stream:
                            on_event("text", step, piece)
                        r = st.get_final_message()
                else:
                    r = self.client.messages.create(**kw)
                u = r.usage
                print(f"  · {r.stop_reason} 입력 {u.input_tokens} 캐시읽기 {u.cache_read_input_tokens or 0} "
                      f"캐시쓰기 {u.cache_creation_input_tokens or 0} 출력 {u.output_tokens}")
                self.history.append({"role": "assistant", "content": r.content})
                if r.stop_reason != "tool_use":
                    break
                results = []
                for b in r.content:
                    if b.type == "tool_use":
                        if on_event:
                            on_event("tool", step, b.name)
                        print(f"  ↳ {b.name}({json.dumps(b.input, ensure_ascii=False)})")
                        res, mp_id = self.tool(b.name, b.input)
                        if on_event:
                            on_event("tooldone", step, b.name)
                        if mp_id and mp_id not in fetched:
                            fetched.append(mp_id)
                        results.append({"type": "tool_result", "tool_use_id": b.id,
                                        "content": json.dumps(res, ensure_ascii=False, default=to_jsonable)})
                self.history.append({"role": "user", "content": results})
            answer = "\n".join(b.text for b in r.content if b.type == "text").strip()
            # 설명을 다 쓴 뒤 도구를 하나 더 부르다 길이 상한에 잘린 경우: 잘린 tool_use만 버리고 쓴 설명은 살린다
            # (기록에서도 빼야 짝 없는 tool_use로 다음 질문이 400이 나지 않는다)
            if r.stop_reason == "max_tokens" and answer and any(b.type == "tool_use" for b in r.content):
                self.history[-1] = {"role": "assistant", "content": [b for b in r.content if b.type == "text"]}
                r.content = self.history[-1]["content"]
                print("  ! 길이 상한에서 잘린 도구 호출을 버리고 설명만 씁니다")
            if not answer or any(b.type == "tool_use" for b in r.content):
                raise RuntimeError(f"답변을 완성하지 못했습니다 (stop_reason={r.stop_reason})")
        except BaseException:
            del self.history[start:]
            raise
        if r.stop_reason == "max_tokens":  # 상한에 닿으면 마지막 완성 문장까지만 (음성으로 읽어도 어색하지 않게)
            ends = [m.end() for m in re.finditer(r"[.?!](?=\s|$)", answer)]
            if ends:
                answer = answer[:ends[-1]]
            print(f"  ! 답변이 {MAX_TOKENS}토큰 상한에 닿아 마지막 완성 문장까지 잘랐습니다")
        followups = []
        for line in answer.splitlines():
            m = re.match(r"\W*다음\s*질문\W*[:：]\**\s*(.*)", line.strip())
            if m:
                followups = [q.strip(" *") for q in m.group(1).split("|") if q.strip(" *")]
        return {"answer": answer, "followups": followups, "materials": fetched,
                "raw_files": [str(self.pc.path(m) if m.startswith("cid-") else OUT / "mp" / f"{m}.json")
                              for m in fetched]}


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--text", help="STT 없이 이 문장으로 바로 질문")
    ap.add_argument("--audio", help="녹음 파일(wav/mp3/m4a)로 질문")
    ap.add_argument("--whisper", default=os.environ.get("WHISPER_MODEL", "small"),
                    help="faster-whisper 모델 크기: tiny/base/small/medium/large-v3 (기본 small)")
    a = ap.parse_args()

    OUT.mkdir(exist_ok=True)
    log = OUT / f"log_{dt.datetime.now():%Y%m%d_%H%M%S}.jsonl"
    agent = Agent(MP())
    stt = None if a.text else STT(a.whisper)

    def turn(prompt):
        print(f"\n🗣  {prompt}")
        try:
            res = agent.ask(prompt)
        except Exception as e:  # 네트워크·API 오류가 나도 대화 모드는 계속된다
            print(f"\n[오류] {type(e).__name__}: {e}")
            return
        print("\n" + res["answer"])
        if res["raw_files"]:
            print("\n[raw 저장] " + ", ".join(res["raw_files"]))
        with log.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"time": dt.datetime.now().isoformat(), "prompt": prompt, **res},
                               ensure_ascii=False) + "\n")

    if a.text:
        return turn(a.text)
    if a.audio:
        text = stt(a.audio)
        if not text:
            sys.exit("(녹음 파일에서 인식된 말이 없습니다)")
        return turn(text)

    print("대화 모드: Enter=음성 녹음, 글자를 치면 텍스트 질문, q=종료")
    while True:
        s = input("\n> ").strip()
        if s.lower() in ("q", "quit", "exit"):
            break
        if s:
            turn(s)
            continue
        audio = record()
        if len(audio) < SR * 0.3:
            print("(녹음이 너무 짧습니다)")
            continue
        text = stt(audio)
        if not text:
            print("(인식된 말이 없습니다)")
            continue
        turn(text)


if __name__ == "__main__":
    main()
