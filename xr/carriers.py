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

# 300 K 값: Eg eV, 상태밀도 Nc·Nv (cm⁻³, 300 K; 온도는 T^1.5로 늘린다) 또는 상태밀도 유효질량 me·mh (m0),
# 전도 유효질량 mc (수소 모형·궤도 반지름용), 정적 유전상수 eps. src: 출처 (2026-12-05 확인).
# Ioffe = http://www.ioffe.ru/SVA/NSM/Semicond/<물질>/bandstr.html, basic.html
HOST = {
    "Si":   dict(Eg=1.12,  Nc=3.2e19, Nv=1.8e19, mc=0.26,  eps=11.7, src="Ioffe (mc는 기억)"),
    "Ge":   dict(Eg=0.661, Nc=1.0e19, Nv=5.0e18, mc=0.12,  eps=16.2, src="Ioffe (mc는 기억)"),
    "GaAs": dict(Eg=1.424, Nc=4.7e17, Nv=9.0e18, mc=0.063, eps=12.9, src="Ioffe"),
    "InP":  dict(Eg=1.344, Nc=5.7e17, Nv=1.1e19, mc=0.08,  eps=12.5, src="Ioffe"),
    "GaP":  dict(Eg=2.26,  Nc=1.8e19, Nv=1.9e19, mc=0.35,  eps=11.1, src="Ioffe (mc는 기억)"),
    "GaN":  dict(Eg=3.39,  Nc=2.3e18, Nv=4.6e19, mc=0.20,  eps=8.9,  src="Ioffe (wurtzite)"),
    "AlN":  dict(Eg=6.026, Nc=6.3e18, Nv=4.8e20, mc=0.40,  eps=9.14, src="Ioffe"),
    "ZnO":  dict(Eg=3.37,  me=0.27,  mh=0.59, mc=0.27,  eps=8.5,  src="Rodnyi & Khodyuk arXiv:1203.4366; ε 7.8⊥/8.75∥ 평균"),
    "ZnSe": dict(Eg=2.7,   me=0.16,  mh=0.75, mc=0.16,  eps=8.6,  src="pveducation (질량·ε), Eg는 기억(2.7; 페이지 2.81은 온도 미기재)"),
    "CdTe": dict(Eg=1.44,  me=0.1,   mh=0.4,  mc=0.1,   eps=10.2, src="Eg Kittel(hyperphysics), 나머지 기억"),
}

# 도펀트 이온화 에너지 (eV), 묽은 극한: (모체, 원소) → (값, 출처)
_I = "Ioffe bandstr"
LEVELS = {
    ("Si", "P"): (0.045, _I), ("Si", "As"): (0.054, _I), ("Si", "Sb"): (0.043, _I), ("Si", "Bi"): (0.069, "기억"),
    ("Si", "B"): (0.045, _I), ("Si", "Al"): (0.072, _I), ("Si", "Ga"): (0.074, _I), ("Si", "In"): (0.157, _I),
    ("Ge", "P"): (0.013, _I), ("Ge", "As"): (0.014, _I), ("Ge", "Sb"): (0.010, _I), ("Ge", "Bi"): (0.013, _I),
    ("Ge", "B"): (0.011, _I), ("Ge", "Al"): (0.011, _I), ("Ge", "Ga"): (0.011, _I), ("Ge", "In"): (0.012, _I),
    ("GaAs", "Si"): (0.006, _I), ("GaAs", "Se"): (0.006, _I), ("GaAs", "S"): (0.006, _I), ("GaAs", "Sn"): (0.006, _I),
    ("GaAs", "Ge"): (0.006, _I), ("GaAs", "Te"): (0.006, "기억 (Ioffe 30 meV는 오기로 봄)"),
    ("GaAs", "C"): (0.0263, "Binggeli & Baldereschi PRB 43 14734"), ("GaAs", "Be"): (0.0278, "Binggeli 1991"),
    ("GaAs", "Mg"): (0.0282, "Binggeli 1991"), ("GaAs", "Zn"): (0.0301, "Binggeli 1991"), ("GaAs", "Cd"): (0.0343, "Binggeli 1991"),
    ("GaAs", "Mn"): (0.113, "기억"),
    ("InP", "S"): (0.0057, _I), ("InP", "Si"): (0.0057, _I), ("InP", "Sn"): (0.0057, _I), ("InP", "Ge"): (0.0057, _I),
    ("InP", "Zn"): (0.035, _I), ("InP", "Be"): (0.030, _I), ("InP", "Mg"): (0.030, _I), ("InP", "C"): (0.040, _I),
    ("InP", "Cd"): (0.057, _I),
    ("GaN", "Si"): (0.015, "Ioffe (12–20 meV)"), ("GaN", "O"): (0.03, "기억"),
    ("GaN", "Mg"): (0.20, "Ioffe 140–210, 고립 약 220 (Kamiyama arXiv:2510.04381)"), ("GaN", "Zn"): (0.34, "Ioffe 210–340"),
    ("GaN", "Be"): (0.70, _I), ("GaN", "C"): (0.89, _I),
    ("AlN", "Mg"): (0.10, "Ioffe (약 0.1)"), ("AlN", "Zn"): (0.20, _I), ("AlN", "C"): (0.40, _I),
    ("ZnO", "Al"): (0.0515, "Meyer 2004 via arXiv:2307.12566"), ("ZnO", "Ga"): (0.0546, "Meyer 2004"),
    ("ZnO", "In"): (0.0632, "Meyer 2004"), ("ZnO", "H"): (0.035, "기억"),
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


def dos(hp, T):
    """(Nc, Nv) at T: 표에 300 K 값이 있으면 T^1.5로, 없으면 상태밀도 질량으로."""
    if "Nc" in hp:
        f = (T / 300.0) ** 1.5
        return hp["Nc"] * f, hp["Nv"] * f
    return eff_dos(hp["me"], T), eff_dos(hp["mh"], T)


# Varshni 밴드갭 온도 의존 E_g(T) = Eg0 − αT²/(T + β) (eV, eV/K, K). 없으면 300 K 값 고정
VARSHNI = {
    "Si": (1.17, 4.73e-4, 636), "Ge": (0.7437, 4.774e-4, 235), "GaAs": (1.519, 5.405e-4, 204),
    "InP": (1.421, 4.9e-4, 327), "GaN": (3.47, 7.7e-4, 600),
}


def gap(host, hp, T):
    """300 K 표 값 + Varshni 식의 온도 변화분 (300 K에서 표 값과 정확히 같게)."""
    if host in VARSHNI:
        e0, a, b = VARSHNI[host]
        v = lambda t: e0 - a * t * t / (t + b)          # noqa: E731
        return hp["Eg"] + v(T) - v(300.0)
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
        e, src = LEVELS[(host, el)]
        return e, f"표 ({src})"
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
    Nc, Nv = dos(hp, T)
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
