#!/bin/bash
# Claude Code 클라우드 세션(Linux)용 설치 스크립트.
# 클라우드 환경의 설정 스크립트가 새 컨테이너마다 실행한다. Linux 로컬 개발에도 그대로 쓸 수 있다.
#   bash scripts/cloud_setup.sh
# 여러 번 실행해도 안전하다 (이미 있는 .venv는 재사용).
set -e
cd "$(dirname "$0")/.."

# 음성 녹음(sounddevice)용 PortAudio — root일 때만 (클라우드 컨테이너)
if [ "$(id -u)" = 0 ] && ! ldconfig -p | grep -q libportaudio; then
  apt-get install -y -qq libportaudio2 || (apt-get update -qq && apt-get install -y -qq libportaudio2)
fi

# Python 3.11 venv + 의존성 (Windows의 .venv와 같은 위치)
PY=$(command -v python3.11 || command -v python3)
[ -x .venv/bin/python ] || "$PY" -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q -r requirements-front.txt
echo "설치 완료: .venv ($(.venv/bin/python --version))"
