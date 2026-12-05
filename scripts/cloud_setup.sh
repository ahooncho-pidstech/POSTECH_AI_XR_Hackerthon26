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

# --cloud: 클라우드 환경 전용. 실제 키는 환경의 네트워크 시크릿으로 프록시가 요청 헤더에 넣어 주므로,
# SDK가 시작만 할 수 있게 자리표시 키를 .env에 둔다 (MP 클라이언트는 32자 길이를 검사함).
# 이미 .env가 있으면 건드리지 않는다. 로컬에서는 이 옵션을 쓰지 말고 .env.example을 복사할 것.
if [ "$1" = "--cloud" ] && [ ! -f .env ]; then
  printf 'ANTHROPIC_API_KEY=placeholder\nMP_API_KEY=placeholder_mp_api_key_000000000\n' > .env
  echo ".env 생성 (자리표시 키 — 실제 키는 클라우드 네트워크 시크릿)"
fi
echo "설치 완료: .venv ($(.venv/bin/python --version))"
