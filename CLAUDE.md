# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Crystal XR: a hackathon project for POSTECH AMSE208 (소재구조론). A student names a material (voice or text) → a Claude agent looks it up in Materials Project and explains it in Korean → the crystal structure appears in a WebXR viewer, and follow-up questions ("거울면 보여줘", "(110)면은?") change the view. Target devices are **HMD (Meta Quest, VR/AR immersive mode) and smartphones (mobile browser, non-immersive 3D view with the responsive ≤800px layout)** — the same `xr/web/index.html` serves both, so UI changes must work for controller+3D panels and for touch+HTML panels. User-facing text, prompts, comments and docs are in Korean; keep them that way.

Not a git repo. No test suite or linter is configured.

## Commands (Windows, PowerShell, from repo root)

The venv lives at `.venv` (Python 3.11). Dependencies: `requirements-front.txt`.

```powershell
.venv\Scripts\python front.py                      # CLI agent, interactive (Enter to record / or type text)
.venv\Scripts\python front.py --text "루타일 알려줘"  # one-shot, no STT — quickest way to exercise the agent
.venv\Scripts\python front.py --audio q.wav        # one-shot from an audio file
.venv\Scripts\python xr\server.py [--port 8000] [--preload-stt]   # XR server → http://localhost:8000
xr\run.ps1 [-Domain <name>.ngrok-free.app]          # server + optional ngrok tunnel
.venv\Scripts\python xr\make_presets.py            # regenerate xr/web/presets.json from MP
xr\apk\build_apk.ps1 -Domain <domain> [-Token <APP_TOKEN>]   # Quest PWA APK (needs ..\tools\ovr-platform-util.exe)
```

Env vars come from `.env` at repo root (loaded by `front.py` via `load_dotenv()`): `ANTHROPIC_API_KEY`, `MP_API_KEY` (required); `CLAUDE_MODEL` (default `claude-sonnet-5-5`), `WHISPER_MODEL` (default `small`), `APP_TOKEN` (if set, every `/api` request needs `X-App-Token` header or `?token=`). Keys stay on the server only — never put them in `xr/web/` or the APK.

## Architecture

Three layers, and `xr/server.py` builds on `front.py` rather than duplicating it:

- **`front.py`** — core agent. `MP` wraps `mp_api` (`search` → candidate polymorphs sorted by energy_above_hull; `get` → full raw summary doc saved to `out/mp/<mp-id>.json`, plus a compact `digest` for Claude with standardized conventional/primitive cells recomputed via pymatgen `SpacegroupAnalyzer(symprec=0.1)`). `STT` wraps faster-whisper (Korean, domain-term `initial_prompt`). `Agent.ask` runs the manual tool-use loop with `SYSTEM`/`TOOLS`; on the last step it forces `tool_choice=none`, and on any failure it rolls `history` back to before the turn (prevents dangling `tool_use` blocks → 400 on the next call). Follow-up suggestions are parsed from a final `다음 질문: a | b | c` line that the system prompt requires.
- **`xr/server.py`** — FastAPI. `XRAgent(front.Agent)` adds a `set_view` tool (cell/bonds/supercell/axes/mirrors/Miller plane/spin) and builds structure payloads on each `get_material`. **It monkeypatches `front.SYSTEM` and `front.TOOLS`** to the XR versions at import time because `Agent.ask` reads those module globals — when changing prompts/tools, be aware of which one is in effect. Per-session agents (keyed by client `session` id, expire after 6h, one lock each). Endpoints: `/api/ask`, `/api/stt`, `/api/structure/{mp_id}`, `/api/health`; everything else is static files from `xr/web/`.
- **`xr/builder.py`** — research-structure tools on pymatgen, no API keys needed: `load_file` (CIF/POSCAR/XYZ upload), `make_supercell`, `make_defect` (vacancy/substitution, picks sites nearest the supercell centre), `make_slab` (SlabGenerator + optional adsorbate via AdsorbateSiteFinder), `xrd_pattern` (Cu Kα, conventional cell), `analyze`. Generated structures are drawn with `crystal.payload(..., standardize=False)` and inherit the parent bulk's bond cutoffs. `XRAgent` exposes these as tools (`make_*`, `xrd_pattern`, `analyze_structure`) and `/api/upload`. Structure ids: MP ids, `upload1`, `mp-149/defect1`; the payload's `mp` field carries the id. The full screen↔server contract is `docs/api.md`.
- **`xr/crystal.py`** — converts an MP structure into the viewer payload (conventional cell, point-group symmetry elements, bond cutoffs, VESTA colors read from pymatgen's `ElementColorSchemes.yaml`). The payload schema is consumed directly by `xr/web/index.html`, and `presets.json` uses the same schema — change both sides together.
- **`xr/web/index.html`** — single-file three.js (0.160, vendored under `web/vendor/three`, no build step) WebXR viewer + AI assistant panel. Starts from `presets.json`, calls the API, applies the returned `structures`/`show`/`view`. Computes Miller-plane d-spacing, Cu Kα 2θ and structure factor client-side. `sw.js` caches only the app shell (bump `CACHE` name when shell files change); `/api/` is never cached.

Agent rules worth preserving (from the system prompt): numbers must come from tool results only; mention that MP values are DFT (band gaps underestimated); use conventional-cell lattice params; answers ≤ 6–8 sentences, no markdown (may be read aloud).

## Other directories

- `out/` — generated: MP raw docs and `log_*.jsonl` conversation logs.
- `참고용 - crystal-xr/` — earlier standalone prototype (data embedded in one `index.html`, `build_data.py`); reference only, source of preset descriptions/topics.
- `hackerton_devfile.zip` — large (~400 MB) archive; don't read it.
