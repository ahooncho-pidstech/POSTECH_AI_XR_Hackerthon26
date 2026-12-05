"""머신러닝 퍼텐셜(MLIP)을 같은 ASE 계산기로 부른다. 이름 → (만드는 함수, 학습 데이터 메모).

MACE는 e3nn 버전 충돌로 .venv-mace에서만 돈다 (서버 .venv에는 CHGNet, SevenNet, ORB).
장치는 relax.device()와 같은 규칙: RELAX_DEVICE가 있으면 그것, 없으면 GPU가 보이면 cuda."""
import os


def _dev():
    import torch
    d = os.environ.get("RELAX_DEVICE") or ("cuda" if torch.cuda.is_available() else "cpu")
    if d.startswith("cuda"):
        # A100 등의 TF32 행렬곱은 힘이 흔들려 fmax 0.02에 못 닿는다 (NVIDIA 컨테이너는 TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=1로 기본 켬)
        torch.backends.cuda.matmul.allow_tf32 = False
        torch.backends.cudnn.allow_tf32 = False
    return d


def _chgnet():
    from chgnet.model.dynamics import CHGNetCalculator
    return CHGNetCalculator(use_device=_dev())


def _sevennet(name, modal=None):
    def f():
        from sevenn.calculator import SevenNetCalculator
        kw = dict(model=name, device=_dev())
        if modal:
            kw["modal"] = modal
        return SevenNetCalculator(**kw)
    return f


def _orb(fn):
    def f():
        from orb_models.forcefield import pretrained
        from orb_models.forcefield.calculator import ORBCalculator
        # torch.compile은 Windows에서 MSVC가 없으면 실패 → Windows만 끈다
        orbff = getattr(pretrained, fn)(device=_dev(), precision="float32-highest", compile=os.name != "nt")
        return ORBCalculator(orbff, device=_dev())
    return f


def _mace(model):
    def f():
        from mace.calculators import mace_mp
        return mace_mp(model=model, device=_dev(), default_dtype="float64")
    return f


MODELS = {
    "chgnet":        (_chgnet, "CHGNet 0.3 (MPtrj, PBE/PBE+U) — 현재 엔진"),
    "7net-0":        (_sevennet("7net-0"), "SevenNet-0 (MPtrj)"),
    "7net-mf-ompa":  (_sevennet("7net-mf-ompa", "mpa"), "SevenNet-MF-ompa, mpa 모달 (MPtrj+sAlex, PBE 맞춤)"),
    "7net-omat":     (_sevennet("7net-omat"), "SevenNet-omat (OMat24, PBE 설정이 MP와 조금 다름)"),
    "orb-v3":        (_orb("orb_v3_conservative_inf_mpa"), "ORB v3 conservative (MPtrj+Alex)"),
    "mace-mp0":      (_mace("medium"), "MACE-MP-0 medium (MPtrj)"),
    "mace-mpa0":     (_mace("medium-mpa-0"), "MACE-MPA-0 medium (MPtrj+sAlex)"),
}


def get(name):
    return MODELS[name][0]()
