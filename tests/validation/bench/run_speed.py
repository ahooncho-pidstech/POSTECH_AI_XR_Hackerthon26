"""속도 시험: 앱의 '원자 위치 풀기'에 쓸 수 있는지. CPU가 한가할 때 모델 하나씩 돌린다.

실행: .venv\\Scripts\\python tests\\validation\\bench\\run_speed.py --model 7net-0   (MACE는 .venv-mace)
재는 것: 모델 불러오기, 힘 한 번 계산(64원자, 첫 호출 제외 5회 평균), Si:P 64원자와 ZnO V_O 71원자의 셀 고정 완화 전체 시간.
결과: results/speed_<model>.json"""
import argparse
import os
import time

import numpy as np

from common import base_of, load_hosts, save, site_of

import edit  # noqa: E402
import models  # noqa: E402
from ase.optimize import LBFGS  # noqa: E402
from pymatgen.io.ase import AseAtomsAdaptor  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--model", required=True)
args = ap.parse_args()

import torch  # noqa: E402
S, _ = load_hosts(["Si", "ZnO"])
AD = AseAtomsAdaptor()
t0 = time.time()
calc = models.get(args.model)
dev = models._dev()
res = dict(model=args.model, device=dev, threads=torch.get_num_threads(), cpus=os.cpu_count(), load=round(time.time() - t0, 1))


def build(host, op, el, to=None, sc=(2, 2, 2)):
    base, _ = base_of(S[host])
    o = dict(op=op, site=site_of(base, el), root=True)
    if to:
        o["to"] = to
    return edit.apply_ops(base, [dict(op="supercell", scale=list(sc)), o])["structure"]


sip = build("Si", "sub", "Si", "P")
a = AD.get_atoms(sip)
a.calc = calc
a.get_forces()
ts = []
for k in range(5):
    a.positions += 0.001 * (k + 1)
    t = time.time()
    a.get_forces()
    ts.append(time.time() - t)
res["force_64"] = round(float(np.mean(ts)), 3)

for name, st in [("Si:P", sip), ("ZnO:V_O", build("ZnO", "vac", "O", sc=(3, 3, 2)))]:
    a = AD.get_atoms(st)
    a.calc = calc
    opt = LBFGS(a, logfile=None)
    t = time.time()
    opt.run(fmax=0.02, steps=200)
    res[name] = dict(atoms=len(a), steps=opt.get_number_of_steps(), sec=round(time.time() - t, 1))
print(res)
save(f"speed_{args.model}" + ("_gpu" if dev.startswith("cuda") else ""), res)     # CPU·GPU 결과를 따로 남긴다
