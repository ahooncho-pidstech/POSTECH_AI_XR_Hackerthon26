"""캐리어 농도 (반도체 통계): 도펀트 농도·이온화 에너지·온도 → 페르미 준위, 전자·정공 농도, 이온화율.

물리:
  n = N_c·F½((E_F − E_c)/kT),  p = N_v·F½((E_v − E_F)/kT)    (F½: 페르미-디랙 적분, 축퇴까지)
  N_c = 2(2π m_e* kT / h²)^{3/2},  N_v 같은 꼴  (m* = 상태밀도 유효질량)
  이온화 도너 N_D⁺ = N_D / (1 + g_D·exp((E_F − E_D)/kT)),  E_D = E_c − E_i,  g_D = 2
  이온화 억셉터 N_A⁻ = N_A / (1 + g_A·exp((E_A − E_F)/kT)),  E_A = E_v + E_i,  g_A = 4
  전하 중성 n + Σ z·N_A⁻ = p + Σ z·N_D⁺ 를 E_F에 대해 이분법으로 푼다 (z = 결함당 형식 전자 수 크기; 다중 이온화는
  같은 준위의 z개 전자로 근사).
이온화 에너지: 표(문헌)에 있으면 그 값, 없으면 수소 모형 E_i = 13.6 eV · m_c*/ε² (중심 세포 보정 없음 → 대개 과소).
재료 값은 실험값 표(HOST). MP 밴드갭(PBE)은 작게 나오므로 표에 없으면 '대략'으로 표시하고 쓴다.
한계: 도펀트 준위 하나·온도 무관 E_g·E_i, 밴드 꼬리·불순물 띠·보상 결함 생성(자기 보상)은 넣지 않는다."""
import math

import numpy as np

K_B = 8.617333262e-5          # eV/K
H = 6.62607015e-34
M0 = 9.1093837015e-31
KB_J = 1.380649e-23

# 실험값 (300 K): Eg eV, 상태밀도 유효질량 me·mh (m0), 전도 유효질량 mc (수소 모형용), 정적 유전상수 eps
# 출처 확인 전 값은 src="기억"으로 둔다 (tests/validation/bench/cases/carriers.json 참고)
HOST = {
    "Si":   dict(Eg=1.12,  me=1.08,  mh=0.81, mc=0.26,  eps=11.7, src="기억"),
    "Ge":   dict(Eg=0.66,  me=0.56,  mh=0.29, mc=0.12,  eps=16.2, src="기억"),
    "GaAs": dict(Eg=1.424, me=0.067, mh=0.48, mc=0.067, eps=12.9, src="기억"),
    "InP":  dict(Eg=1.344, me=0.08,  mh=0.6,  mc=0.08,  eps=12.5, src="기억"),
    "GaP":  dict(Eg=2.26,  me=0.79,  mh=0.83, mc=0.35,  eps=11.1, src="기억"),
    "GaN":  dict(Eg=3.4,   me=0.2,   mh=1.4,  mc=0.2,   eps=8.9,  src="기억"),
    "AlN":  dict(Eg=6.1,   me=0.4,   mh=3.5,  mc=0.4,   eps=8.5,  src="기억"),
    "ZnO":  dict(Eg=3.37,  me=0.28,  mh=0.59, mc=0.28,  eps=8.5,  src="기억"),
    "ZnSe": dict(Eg=2.7,   me=0.16,  mh=0.6,  mc=0.16,  eps=9.1,  src="기억"),
    "CdTe": dict(Eg=1.5,   me=0.1,   mh=0.4,  mc=0.1,   eps=10.2, src="기억"),
}

# 도펀트 이온화 에너지 (eV): (모체, 원소) → 값. 출처 확인 전 값.
LEVELS = {
    ("Si", "P"): 0.045, ("Si", "As"): 0.054, ("Si", "Sb"): 0.039, ("Si", "Bi"): 0.069,
    ("Si", "B"): 0.045, ("Si", "Al"): 0.057, ("Si", "Ga"): 0.065, ("Si", "In"): 0.157,
    ("Ge", "P"): 0.012, ("Ge", "As"): 0.014, ("Ge", "Sb"): 0.010, ("Ge", "B"): 0.010, ("Ge", "Al"): 0.010,
    ("Ge", "Ga"): 0.011, ("Ge", "In"): 0.011,
    ("GaAs", "Si"): 0.0058, ("GaAs", "Te"): 0.0058, ("GaAs", "Se"): 0.0059, ("GaAs", "S"): 0.006,
    ("GaAs", "Zn"): 0.031, ("GaAs", "Be"): 0.028, ("GaAs", "Mg"): 0.028, ("GaAs", "C"): 0.027,
    ("GaAs", "Cd"): 0.035, ("GaAs", "Mn"): 0.113,
    ("GaN", "Si"): 0.02, ("GaN", "O"): 0.03, ("GaN", "Mg"): 0.2, ("GaN", "Zn"): 0.34,
    ("InP", "S"): 0.006, ("InP", "Sn"): 0.006, ("InP", "Zn"): 0.035, ("InP", "Be"): 0.03,
    ("ZnO", "Ga"): 0.054, ("ZnO", "In"): 0.063, ("ZnO", "Al"): 0.053, ("ZnO", "H"): 0.035,
}


def fd_half(eta):
    """F½(η) (정규화: 볼츠만 극한에서 e^η). 수치 적분, η가 커도 안정."""
    if eta < -30:
        return math.exp(eta)
    x = np.linspace(0, max(eta, 0) + 40, 4000)
    y = np.sqrt(x) / (1 + np.exp(np.clip(x - eta, -700, 700)))
    return float(np.trapezoid(y, x) * 2 / math.sqrt(math.pi))


def eff_dos(m, T):
    return 2 * (2 * math.pi * m * M0 * KB_J * T / H ** 2) ** 1.5 * 1e-6      # cm⁻³


# Varshni 밴드갭 온도 의존 E_g(T) = Eg0 − αT²/(T + β) (eV, eV/K, K). 없으면 300 K 값 고정
VARSHNI = {
    "Si": (1.17, 4.73e-4, 636), "Ge": (0.7437, 4.774e-4, 235), "GaAs": (1.519, 5.405e-4, 204),
    "InP": (1.421, 4.9e-4, 327), "GaN": (3.47, 7.7e-4, 600),
}


def gap(host, hp, T):
    if host in VARSHNI:
        e0, a, b = VARSHNI[host]
        return e0 - a * T * T / (T + b)
    return hp["Eg"]


def bohr_radius_cm(hp, Ei=None):
    """결함 궤도 반지름. Ei가 있으면 수소 모형 관계 E = e²/(8πε₀·ε·a)를 거꾸로 써서 실제 준위에서 구한다
    (a[Å] = 7.2 / (ε·E_i[eV])): 깊은 준위일수록 궤도가 작다. 없으면 유효질량 보어 반지름 0.529 Å·ε/m_c*."""
    if Ei:
        return 7.1999e-8 / (hp["eps"] * Ei)
    return 0.529e-8 * hp["eps"] / hp["mc"]


def mott_density(hp, Ei=None):
    """Mott 임계 농도 N_c = (0.26 / a)³ (cm⁻³). 이보다 짙으면 불순물 띠가 밴드와 합쳐져 금속처럼 된다."""
    return (0.26 / bohr_radius_cm(hp, Ei)) ** 3


def level(host, el, hp=None):
    """(이온화 에너지 eV, 출처: '표' | '수소 모형'). 묽은 극한 값."""
    if (host, el) in LEVELS:
        return LEVELS[(host, el)], "표"
    hp = hp or HOST.get(host)
    if not hp:
        return None, None
    return 13.6 * hp["mc"] / hp["eps"] ** 2, "수소 모형"


def screened(Ei0, N_total, hp):
    """농도에 따른 이온화 에너지 감소: E_i = E_i⁰·(1 − (N/N_Mott)^{1/3}) (Pearson–Bardeen 꼴, N_Mott은 그 준위의 궤도에서).
    N ≥ N_Mott면 None = Mott 전이 (불순물 띠가 밴드와 합쳐져 모두 이온화). N은 같은 종류 불순물의 총농도."""
    x = (N_total / mott_density(hp, Ei0)) ** (1 / 3)
    return None if x >= 1 else Ei0 * (1 - x)


def solve(host, dopants, T=300.0, hp=None):
    """host: HOST 키 (또는 hp로 직접 값), dopants: [{el, z(+도너/−억셉터 전자 수), conc(cm⁻³), Ei?(eV)}].
    반환: dict(EF (E_v 기준 eV), n, p, ni, Nc, Nv, dopants=[{…, Ei, src, ionized(0~1)}], type, degenerate)."""
    hp = hp or HOST[host]
    Eg, kT = gap(host, hp, T), K_B * T
    Nc, Nv = eff_dos(hp["me"], T), eff_dos(hp["mh"], T)
    Nd_tot = sum(abs(d["z"]) * d["conc"] for d in dopants if d["z"] > 0)
    Na_tot = sum(abs(d["z"]) * d["conc"] for d in dopants if d["z"] < 0)
    D = []
    for d in dopants:
        Ei0, src = (d["Ei"], "입력") if d.get("Ei") is not None else level(host, d["el"], hp)
        if Ei0 is None:
            raise ValueError(f"{host}의 {d['el']} 준위를 알 수 없습니다.")
        Ei = screened(Ei0, Nd_tot if d["z"] > 0 else Na_tot, hp) if d["z"] else Ei0
        N_m = mott_density(hp, Ei0)
        D.append(dict(d, Ei=Ei, Ei0=Ei0, src=src, mott=N_m, metallic=Ei is None))

    def frac(d, EF):
        """이온화율. Mott 전이를 넘으면 1 (전자가 이미 밴드에 있다)."""
        if d["z"] == 0:
            return 0.0
        if d["metallic"]:
            return 1.0
        if d["z"] > 0:
            return 1 / (1 + 2 * math.exp(min(700, (EF - (Eg - d["Ei"])) / kT)))
        return 1 / (1 + 4 * math.exp(min(700, (d["Ei"] - EF) / kT)))

    def charge(EF):                                   # 양전하 − 음전하 (E_F 증가에 대해 단조 감소)
        pos = Nv * fd_half(-EF / kT)
        neg = Nc * fd_half((EF - Eg) / kT)
        for d in D:
            q = abs(d["z"]) * d["conc"] * frac(d, EF)
            if d["z"] > 0:
                pos += q
            else:
                neg += q
        return pos - neg

    lo, hi = -1.0, Eg + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if charge(mid) > 0:
            lo = mid
        else:
            hi = mid
    EF = (lo + hi) / 2
    n = Nc * fd_half((EF - Eg) / kT)
    p = Nv * fd_half(-EF / kT)
    for d in D:
        d["ionized"] = frac(d, EF)
    ni = math.sqrt(Nc * Nv) * math.exp(-Eg / (2 * kT))
    return dict(T=T, EF=EF, Eg=Eg, n=n, p=p, ni=ni, Nc=Nc, Nv=Nv, dopants=D,
                type="n" if n > p else "p", degenerate=bool(EF > Eg - 3 * kT or EF < 3 * kT), src=hp.get("src"))
