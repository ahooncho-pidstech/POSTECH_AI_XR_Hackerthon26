# Crystal XR AI 서버 (Hugging Face Space, Docker, 무료 CPU 등급).
# 이 파일과 README.md 두 개만 Space에 올린다. 코드는 빌드할 때 GitHub에서 받아 온다 (키는 Space의 Secrets에만).
# 코드를 바꾼 뒤에는 GitHub Actions(deploy-space.yml)가 Space를 다시 빌드시킨다. 순서는 docs/DEPLOY.md.
FROM python:3.11-slim

ARG REPO=https://github.com/ahooncho-pidstech/POSTECH_AI_XR_Hackerthon26.git
ARG BRANCH=claude/clever-hypatia-v4bipn
# 다시 빌드할 때 코드를 새로 받게 하는 값 (Actions가 커밋 번호를 넣는다)
ARG REV=latest

RUN apt-get update && apt-get install -y --no-install-recommends git ffmpeg && rm -rf /var/lib/apt/lists/*

# Space는 사용자 1000으로 돌린다. 쓰기 가능한 홈 아래에 둔다
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user PATH=/home/user/.local/bin:$PATH PYTHONUNBUFFERED=1
WORKDIR /home/user

# 무거운 것(torch CPU판, MLIP, phonopy)을 먼저 깔아 둔다: 코드만 바뀌면 이 층은 다시 받지 않는다
RUN pip install --no-cache-dir --user torch --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir --user sevenn==0.13.0 phonopy==4.13.0

RUN echo "$REV" && git clone --depth 1 -b "$BRANCH" "$REPO" app
WORKDIR /home/user/app
# sounddevice(마이크 녹음)는 서버에 필요 없다 (CLI에서만 쓴다)
RUN grep -v '^sounddevice' requirements-front.txt > /tmp/req.txt && pip install --no-cache-dir --user -r /tmp/req.txt

# 서버 설정 (키는 여기 쓰지 않는다: Space 설정 → Secrets에 ANTHROPIC_API_KEY, MP_API_KEY)
ENV RELAX_MODEL=7net-mf-ompa \
    WHISPER_MODEL=small \
    RATE_PER_HOUR=120 \
    RATE_PER_DAY=3000 \
    CORS_ORIGINS=https://ahooncho-pidstech.github.io
EXPOSE 7860
CMD ["python", "xr/server.py", "--host", "0.0.0.0", "--port", "7860"]
