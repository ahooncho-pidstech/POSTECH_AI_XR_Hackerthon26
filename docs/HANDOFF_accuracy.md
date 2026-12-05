# 세션 인수인계: 엔진 정확도 개발 — 완료 (2026-12-05)

**상태: 엔진 정확도 개발 완료, main에 병합.** UI는 팀원이 이어받는다. 아래 '0. 최종 결과'와 'UI 담당에게'만 읽으면 되고, 1절부터는 개발 과정 기록이다.

## 0. 최종 결과 (3차, A100 GPU)

| 영역 | 개발 전 | 최종 | 시험 |
|---|---|---|---|
| 도핑 종류 / 결함당 전자 수 | 77% / 74% | 98.8% / 98.3% (173건, holdout2 96.6%) | `run_doping.py` |
| 누른 원자 매핑 · AI 경로 농도 | 9건 실패 · 2/4 | 0건 · 5/5 | `run_integrity.py` |
| 실제 캐리어 농도 | 없음 | 11/11 | `run_carriers.py` |
| 구조 완화 (출처 확인 국소 16건) | CHGNet 9/16 | **SevenNet-MF-ompa 16/16** (치환 MAE 0.0079 Å), ORB v3 16/16 (0.0086) | `run_structure.py --only local` |
| 배치 에너지 순위 (MP GGA 26조성) | CHGNet ΔE MAE 9.5 meV | MF-ompa 3.9, ORB 4.7 meV (뚜렷한 바닥 구조 9/9, 8/9) | `run_energy.py` |
| 71원자 완화 시간 | CPU 15 s | GPU 1.7 s (첫 호출은 불러오기로 약 12 s) | `run_speed.py` |

- **기본 완화 모델 = `7net-mf-ompa`** (사용자 결정: 정확도 최우선). 없으면 `orb-v3` → `7net-0` → `chgnet`. `RELAX_MODEL`로 바꿈.
- **GPU TF32 버그 수정**: NVIDIA 컨테이너는 `TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=1`로 TF32를 켜서 힘이 흔들리고 LBFGS가 수렴 못 함. `relax.device()`와 벤치 `models._dev()`가 cuda일 때 끈다.
- **기준값 정정**: CdTe:Zn 2.685 → 2.658 Å (Feng Tao 외 2013 EXAFS 원문 표 2). ZnTe:Cd(2.75 Å)는 같은 Martins & Zunger 인용이라 미확인으로 내림.
- 검증 스크립트 개선: `run_energy.py` 뚜렷한 바닥 구조 점수(1·2등 차이 ≥ 10 meV인 조성만) + `--rescore`, `run_speed.py`는 CPU/GPU 결과를 `speed_<m>[_gpu].json`으로 따로 저장.
- 보고서: `docs/validation/substitution_engine.md` (3차가 맨 위), 온라인판 https://claude.ai/artifact/KMVHZbh5yQnLMvtnEhBbF6 (맨 위 '지금 결과' 다섯 절).

### UI 담당에게

- 엔진 API·payload는 바뀌지 않았다. `extra.relax.model`이 이제 `"SevenNet-MF-ompa"`로 온다 (화면 문구는 `relax.model_name()`에서 옴).
- 서버 GPU 환경: `uv venv -p 3.11 .venv` → `uv pip install torch --index-url https://download.pytorch.org/whl/cu126` → `-r requirements-front.txt -r requirements-relax.txt`. 첫 완화는 모델 불러오기로 약 12 s, 이후 64–71원자 1–2 s. CPU 서버면 수십 초 걸리니 로딩 표시가 필요하다.
- `/api/health`의 `relax`가 false면 버튼 숨김 (sevenn·orb-models·chgnet 모두 없을 때).
- 하전 결함 계산 불가, 공공은 캐리어 추정 생략 — 화면 문구 유지.

### 남은 것 (엔진 쪽, 급하지 않음)

- 팀원 브랜치 `origin/ag/research-engine` (relax.py 재작성: ORB omat, `MLIP_MODEL`, 셀 완화, phonopy) 병합은 팀원과 정할 것. 모델 선택은 이 벤치마크로, omat판은 `models.py`에 넣어 따로 재야 한다.
- ZnTe:Cd 기준값 원문 확인 (Martins & Zunger PRB 30, 6217 표, 유료).
- 에너지 시험은 MP 구조(학습 데이터) 보간 성능. 도펀트 쌍 배치의 DFT 기준 사례는 아직 없음.
- Quest 에뮬레이션 `tests/xr/quest3.js` GPU 서버 재실행 안 함 (Windows 11/13, 두 건은 변경 전부터 실패).
- 도핑 남은 3건(MgO:Cu, TiO₂:W, Si:Fe_i)은 과적합 방지로 그대로.

---

# (기록) 이전 인수인계 원문

새 세션은 이 파일을 먼저 끝까지 읽고 이어서 진행한다. 프로젝트 전체 맥락은 `CLAUDE.md`, `docs/HANDOFF.md`, 검증 결과 상세는 `docs/validation/substitution_engine.md` (2차 결과가 맨 위).

## 1. 사용자가 맡긴 일 (원문)

> 지금부터 우리는 여기서 팀원이랑 별개로 세븐넷도 좋고 어떤 다른 모델이나 연구 결과 혹은 네트워크 개발도 좋으니까, 정확도를 의미 있는 수준으로 이 엔진을 올리기 위해 개발을 시작해보자. 나한테 계속 너의 생각을 보고하면서 진행해. 그리고 검증 스크립트도 계속 개선하면서 검증 프레임워크 돌려

대상 엔진: 치환·결함 모델의 (1) 도핑 종류·전자 수 `xr/change.py`, (2) 캐리어 농도 `xr/carriers.py`, (3) 완화 구조 `xr/relax.py`, (4) 배치 에너지 순위 `xr/configs.py`.

## 2. 사용자와 일하는 방식

- **보고는 한국어로만.** 영어로 답하면 "한국어로 해"라고 다시 요청받았다. 표·결론 먼저, 짧게, 생각(판단 근거)을 함께 보고.
- 진행 중 자주 "현재 상황 보고해", "언제쯤 끝나?"를 묻는다 → 예상 시각을 근거와 함께 말한다.
- 모델 설치·시도는 허락받음 (SevenNet, ORB, MACE 등 MLIP). 그 밖의 새 패키지는 묻고 설치.
- 커밋·병합·푸시는 사용자가 요청할 때. 작업 브랜치는 `dev/accuracy`, 체크포인트마다 `main`에 병합 요청을 받아 왔다.
- 과적합 금지: 규칙을 바꾸기 전에 시험 사례를 먼저 써 두고(holdout), 출처 미확인 기준값은 점수에서 분리한다. 숫자는 확인한 출처만.

## 3. 지금까지 결과 (main `b5b8ddc`에 병합·푸시 완료)

| 영역 | 1차 (개발 전) | 지금 | 시험 |
|---|---|---|---|
| 도핑 종류 | 77% (47/61) | 98.8% (171/173), 규칙 변경 전에 쓴 holdout2에서 96.6% | `run_doping.py` |
| 결함당 전자 수 | 74% | 98.3% (170/173) | `run_doping.py` |
| 누른 원자 매핑 | 9건 실패 | 0건 (38개 모체 전 자리 × 초격자 3종) | `run_integrity.py` |
| AI 경로 농도 | 2/4 | 5/5 | `run_integrity.py` |
| 실제 캐리어 농도 | 없음 (모두 이온화 상한만) | 11/11 | `run_carriers.py` |
| 완화 구조 (국소 11건) | CHGNet 8/11 | SevenNet-0 9/11 (현재 기본값), ORB v3·MF-ompa·MACE 두 종 11/11 | `run_structure.py` |

### 도핑 규칙 v3.1 (d¹⁰ 닫힌 껍질 원리, `xr/change.py`)
- 두 원소 모두 원자가 고정(s·p 구역, 11·12족) → 원자가 전자 수 차이.
- 한쪽이라도 d·f 덜 찬 원소 → 산화수 차이. 도펀트는 흔한 산화수 중 자리 전하에 가장 가까운 값 (같으면 닫힌 껍질은 족 전체 원자가, 아니면 작은 절댓값).
- 공공 = −(빠진 이온 전하). 틈새: 모체 원소면 그 산화수, 닫힌 껍질 양이온(원자가 ≤ 3)은 전체 원자가, 그 밖은 가장 작은 산화수.
- 남은 실패 3건 (산화수 다중): MgO:Cu, TiO₂:W, Si:Fe_i.

### 캐리어 모델 (`xr/carriers.py`, `/api/carriers`, 화면 '반도체 통계 (300 K)')
- 전하 중성식 E_F 이분법, 페르미–디랙 F½, 축퇴 인자 도너 2·억셉터 4, Varshni, 농도 차폐 E_i(N), Mott 농도 넘으면 금속적.
- 모체 10종(Si Ge GaAs InP GaP GaN AlN ZnO ZnSe CdTe), 준위표는 출처(Ioffe 등) 확인값. ZnSe·CdTe 일부는 출처 미확인(`src`에 '기억').
- 모델 셀 농도(10²⁰ 이상)는 늘 모두 이온화 → 화면에 흔한 도핑 10¹⁷ cm⁻³ 이온화율도 보임 (Si:P 98%, GaN:Mg 26%).

### 구조 모델 비교 (구 시험 세트 11건, 출처 확인 6건)

| 모델 | 국소 | 확인 | 치환 MAE Å | Si:B | Si 공공 | ZnO V_O | 부피 MAE |
|---|---|---|---|---|---|---|---|
| CHGNet | 8/11 | 4/6 | 0.020 | ✘ | ✘ +0.4% | ✘ +9.3% | 3.22% |
| SevenNet-0 | 9/11 | 5/6 | 0.025 | ✘ | −8.5% | −13.3% | 3.16% |
| SevenNet-MF-ompa (mpa) | 11/11 | 6/6 | 0.009 | ✔ | −11.9% | −14.1% | 3.17% |
| ORB v3 conservative inf mpa | 11/11 | 6/6 | 0.011 | ✔ | −15.4% | −13.5% | 3.19% |
| MACE-MP-0 medium | 11/11 | 6/6 | 0.011 | ✔ | −9.0% | −9.1% | 3.08% |
| MACE-MPA-0 medium | 11/11 | 6/6 | 0.014 | ✔ | −12.7% | −15.6% | 3.31% |

- 알게 된 것: ZnO V_O·Si 공공의 CHGNet 실패는 **모델 오차**다 (예전 보고서의 '전하 상태 없음' 해석은 틀림, 보고서에 정정함). 0.05 Å rattle은 CHGNet·SevenNet-0 모두 결과를 안 바꿈 → 기본 rattle 0.
- 부피 +3%는 모든 모델 공통(PBE 치우침) → 모델 구별에 못 씀.
- CPU 속도 (14스레드, `run_speed.py`): CHGNet Si:P 1.9 s / ZnO V_O 15 s, SevenNet-0 4.5 s / 31 s, ORB(Windows, compile 끔) 31 s / 102 s. MF-ompa는 SevenNet-0의 5–10배 느림 (경쟁 상태 측정).
- 앱 기본값을 SevenNet-0으로 바꿈 (`RELAX_MODEL`, sevenn 없으면 chgnet). 최종 결정은 GPU 속도와 확장 시험 뒤.

## 4. 코드 상태

- `xr/relax.py`: `MODELS` (chgnet, 7net-0, 7net-mf-ompa, 7net-omat, orb-v3), `RELAX_MODEL` (기본 7net-0), `RELAX_DEVICE` (없으면 cuda 가능 시 cuda), ORB `compile=os.name != "nt"`, `run(s, fmax, steps, rattle, seed)` → (Structure, energies), `relax()`가 `info.model` 반환.
- `xr/configs.py` `rank()`는 `relax.run` 사용. `xr/server.py`의 모델 이름 문구는 `relax.model_name()`.
- `xr/change.py` `carrier_estimate()` → `extra.delta.estimate` (+ `typical` 10¹⁷). `xr/web/js/state.js` `facts()`에 표시. 시스템 프롬프트에 estimate 읽는 법 2줄.
- 검증 프레임워크 `tests/validation/bench/`:
  - `common.py` (모체 38종, `hosts.json` 캐시), `models.py` (7개 MLIP 계산기, 장치 자동)
  - `cases/doping.json` (173건, base/holdout/holdout2, 애매한 건 제외 표시)
  - `cases/structure.json` (endmember 21건 + **local_sub 18건 (출처 확인 14) + local_vac 3건** = 국소 21건, 확인 17건; DFT 값은 모체 결합 대비 변화율 × 실험 모체 결합으로 환산, `exp_host_bond`)
  - `cases/energy.json` + `energy_ref.json` (MP GGA 다형체 18조성·질서 배치 8조성, MP 접속 없이 돈다)
  - `run_doping.py`, `run_integrity.py`, `run_carriers.py`, `run_structure.py --model [--rattle] [--only endmember|local]`, `run_energy.py --model`, `run_speed.py --model`
  - 결과는 `results/` (버전·모델별 json + log)

## 5. GPU 서버에서 할 일 (순서대로)

1. 환경 (`docs/HANDOFF.md` 5절 'GPU 서버 준비'): CUDA판 torch로 `.venv` (front + relax + orb-models==0.5.5), `.venv-mace` (mace-torch 0.3.17, e3nn 0.4 고정이라 분리). `.env`는 사용자가 복사. `python -c "import torch; print(torch.cuda.is_available())"` 확인.
2. **확장 구조 시험** (국소 21건, 확인 17건) 전 모델: `run_structure.py --model M --only local`. 상위 네 모델(ORB, MF-ompa, MACE ×2)이 여기서 갈리는지가 핵심.
3. **에너지 순위 시험** 전 모델: `run_energy.py --model M`. 점수 = 바닥 구조 일치 수, 쌍 순서(|ΔE_MP| ≥ 10 meV/원자), ΔE MAE (meV/원자). 아직 한 번도 안 돌렸으니 첫 실행에서 코드 오류 확인. MP 구조는 학습 데이터에 있으니 '보간' 성능이라고 보고서에 밝힐 것.
4. **GPU 속도**: `run_speed.py --model M` (결과에 threads·장치 확인). 앱 목표: 64원자 완화 30 s 안팎.
5. 기본 모델 결정 → `xr/relax.py` `DEFAULT`, `requirements-relax.txt`, 보고서 표 갱신. 후보: 정확도·속도가 같이 되면 ORB v3 또는 MF-ompa, 아니면 SevenNet-0 유지 + 정밀 옵션.
6. **팀원 브랜치 `origin/ag/research-engine` (main 미병합)**: `relax.py`를 다른 방향으로 다시 짰다 (기본 ORB v3 *omat*판 `orb_v3_conservative_20_omat`, 변수 `MLIP_MODEL`, 셀 완화 `relax_cell`, 스레드 잠금, `xr/phonon.py` + phonopy). 겹치는 파일 9개 (CLAUDE.md, docs/api.md, docs/HANDOFF.md, requirements-relax.txt, xr/configs.py, xr/relax.py, xr/server.py, xr/web/js/state.js, xr/web/sw.js). 제안해 둔 방향: 팀원 기능은 살리고 모델 선택만 우리 벤치마크로. omat판은 MP와 학습 설정이 달라 따로 벤치마크 필요 (`models.py`에 추가). **병합은 사용자·팀원과 정한 뒤에.**
7. 보고서 갱신: md (`docs/validation/substitution_engine.md`)와 온라인판 Claude 문서 (https://claude.ai/artifact/KMVHZbh5yQnLMvtnEhBbF6, 아직 1차 내용 그대로).

## 6. 그 밖에 남은 것

- Quest 에뮬레이션 (`tests/xr/quest3.js`): Windows에서 11/13. 'A 버튼 녹음', 'VR 원자 편집' 두 건은 이번 변경 전 main에서도 똑같이 실패 → 원인 미조사 (Playwright 1.65 또는 CPU 부하 타이밍 의심). GPU 서버에서 다시 돌려 볼 것.
- 도핑 남은 3건(산화수 다중)은 규칙으로 무리하게 맞추지 않음 (과적합).
- 공공 준위표가 없어 공공은 캐리어 추정 생략. 하전 결함은 MLIP로 계산 불가 (화면·보고서에 명시).
- 아이디어 (사용자에게 아직 제안만): 치환 배치 순위의 DFT 기준 사례(도펀트 쌍) 찾기, 부피 +3% 일괄 보정.
