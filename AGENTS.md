# AGENTS.md

이 저장소에서 일하는 모든 코딩 에이전트(Antigravity, Gemini, Codex 등)를 위한 안내입니다.

## 먼저 읽을 것
1. `docs/HANDOFF.md`: 지금 방향, 사용자 선호, 확인된 숫자, 답을 기다리는 질문, 다음 단계.
2. `CLAUDE.md`: 구조, 명령, 모듈별 설명 (Claude Code용이지만 내용은 공통).
3. `docs/api.md`: 화면↔서버 계약. API를 바꾸면 같이 고칩니다.

## 꼭 지킬 것
- 목표는 **실제 연구에 쓸 수 있는 기술 고도화**입니다. 발표용, 교육 시나리오, 퀴즈 기능은 제안하지 않습니다.
- 계산 엔진은 AI 키 없이 돌아가야 하고, 편집이나 계산은 숫자로 된 결과를 내야 합니다.
- 새 UI는 시안(목업)을 먼저 보여 주고 사용자가 고른 뒤 구현합니다. 웹(`ui-web.js`)과 VR(`ui-vr.js`) 둘 다.
- 패키지 추가는 먼저 물어봅니다.
- 화면 문구, 주석, 문서, 사용자에게 하는 답은 쉬운 한국어. 문구는 짧고 담백하게, 설명 문장에 가운뎃점(·) 없이.
- 키(`ANTHROPIC_API_KEY`, `MP_API_KEY`)는 서버 `.env`에만. `xr/web/`, APK, 커밋에 넣지 않습니다. 공개 저장소입니다.
- `hackerton_devfile.zip`은 읽지 않습니다. 교수님 연락처를 문서에 옮기지 않습니다.
- `xr/web/`의 셸 파일을 바꾸면 `xr/web/sw.js`의 `CACHE`를 올립니다.
- MP id는 새 형식(`mp-aaaaaaft`)도 있으니 정규식은 `mp-[0-9a-z]+`.
- 기능을 바꾸면 `CLAUDE.md`, `docs/api.md`, `docs/HANDOFF.md`를 같은 커밋에서 갱신합니다.

## 확인 방법
- 서버: `.venv/bin/python xr/server.py` → http://localhost:8000
- Quest 에뮬레이션: `cd tests/xr && node quest3.js http://localhost:8000` (13/13이 기준)
- 엔진 숫자는 `docs/HANDOFF.md` 4번의 값과 비교합니다.
