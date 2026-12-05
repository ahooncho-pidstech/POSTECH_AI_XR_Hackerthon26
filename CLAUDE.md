# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Crystal XR: a hackathon project for POSTECH AMSE208 (소재구조론). A student names a material (voice or text) → a Claude agent looks it up in Materials Project and explains it in Korean → the crystal structure appears in a WebXR viewer, and follow-up questions ("거울면 보여줘", "(110)면은?") change the view. It also covers organic molecules from PubChem with hybrid/π orbital and Hückel MO views, synthesis/deposition recipes (ALD DB, MP text-mined synthesis) with ALD/sputter process animations, a two-material side-by-side compare mode, and measurement simulations (XRD, TEM SAED, EELS, SEM/Wulff) whose chart items highlight the matching (hkl) plane or element atoms in the crystal. Target devices are **head-worn only: Meta Quest (controllers) and a smartphone inside a Cardboard-style VR box** (WebXR `immersive-vr`, no controllers — a single screen-tap `select` along the gaze ray). The same `xr/web/index.html` serves both. The phone-in-box path is not yet adapted: PTT/grip/stick input is Quest-only and there is no gaze reticle; iPhone Safari has no WebXR. User-facing text, prompts, comments and docs are in Korean; keep them that way.

Not a git repo. No test suite or linter is configured.

## Commands (Windows, PowerShell, from repo root)

The venv lives at `.venv` (Python 3.11). Dependencies: `requirements-front.txt`.

```powershell
.venv\Scripts\python front.py                      # CLI agent, interactive (Enter to record / or type text)
.venv\Scripts\python front.py --text "루타일 알려줘"  # one-shot, no STT — quickest way to exercise the agent
.venv\Scripts\python front.py --audio q.wav        # one-shot from an audio file
.venv\Scripts\python xr\server.py [--port 8000] [--preload-stt]   # XR server → http://localhost:8000
xr\run.ps1 [-Domain <name>.ngrok-free.app]          # server + optional ngrok tunnel
.venv\Scripts\python xr\make_presets.py            # regenerate xr/web/presets.json from MP + PubChem
.venv\Scripts\python recipes.py --update            # download full ALD DB (data/) + MP synthesis (out/recipes/)
.venv\Scripts\python recipes.py HfO2                # recipe search smoke test
xr\apk\build_apk.ps1 -Domain <domain> [-Token <APP_TOKEN>]   # Quest PWA APK (needs ..\tools\ovr-platform-util.exe)
```

Env vars come from `.env` at repo root (loaded by `front.py` via `load_dotenv()`): `ANTHROPIC_API_KEY`, `MP_API_KEY` (required); `CLAUDE_MODEL` (default `claude-sonnet-5-5`), `WHISPER_MODEL` (default `small`), `APP_TOKEN` (if set, every `/api` request needs `X-App-Token` header or `?token=`). Keys stay on the server only — never put them in `xr/web/` or the APK.

## Architecture

Three layers, and `xr/server.py` builds on `front.py` rather than duplicating it:

- **`front.py`** — core agent. `MP` wraps `mp_api` (`search` → candidate polymorphs sorted by energy_above_hull; `get` → full raw summary doc saved to `out/mp/<mp-id>.json`, plus a compact `digest` for Claude with standardized conventional/primitive cells recomputed via pymatgen `SpacegroupAnalyzer(symprec=0.1)`). `STT` wraps faster-whisper (Korean, domain-term `initial_prompt`). `Agent.ask` runs the manual tool-use loop with `SYSTEM`/`TOOLS`; on the last step it forces `tool_choice=none`, and on any failure it rolls `history` back to before the turn (prevents dangling `tool_use` blocks → 400 on the next call). Follow-up suggestions are parsed from a final `다음 질문: a | b | c` line that the system prompt requires.
- **`xr/server.py`** — FastAPI. `XRAgent(front.Agent)` adds a `set_view` tool (cell/bonds/supercell/axes/mirrors/Miller plane/spin) and builds structure payloads on each `get_material`. **It monkeypatches `front.SYSTEM` and `front.TOOLS`** to the XR versions at import time because `Agent.ask` reads those module globals — when changing prompts/tools, be aware of which one is in effect. Per-session agents (keyed by client `session` id, expire after 6h, one lock each). Endpoints: `/api/ask`, `/api/stt`, `/api/structure/{mp_id}`, `/api/molecule/{query}`, `/api/measure/{mp_id}?kind=&zone=u,v,w`, `/api/health`; everything else is static files from `xr/web/`.
- **`molecule.py`** — PubChem PUG REST client (name/SMILES/CID → 3D SDF, cached in `out/pubchem/`). Molecules are centred on the COM and rotated to principal axes (planar → xy). `analyze()` assigns hybridization from bond orders + geometry (conjugated lone pairs of pyrrole/amide N, furan O → sp² donors), σ/lone-pair/p directions, aligns p phases, and runs Hückel on sp² atoms (Streitwieser heteroatom params). Also used in `geometric=True` mode by `crystal.py` for C/Si/B frameworks. `digest()` is what Claude sees.
- **`recipes.py`** — ALD processes from Atomic Limits (`data/ald_processes.json`, CC BY 4.0: reactants + DOIs only, no temperatures/GPC) and MP synthesis recipes (`out/recipes/mp_synthesis.json.gz`, falls back to live MP queries). Sputter/CVD/PLD return "no public DB" by design. `process_payload()` builds the animation data (precursor/ligand parsing).
- **`xr/measure.py`** — measurement simulations on `crystal.viewer_cell(structure)` (the same cell the viewer draws, so hkl match the screen; hexagonal 4-index → 3-index): `xrd` (pymatgen `XRDCalculator('CuKa1')`), `saed` (`TEMCalculator`, 200 kV, spots `g` in Å⁻¹ in pymatgen's 2-D frame), `eels` (free-electron plasmon + MP `xas` FEFF XANES K/L edges), `sem` (MP `surface_properties` → `WulffShape` triangles normalized to radius 1). Results cached in `out/measure/`. No EDS (no line-energy data installed; don't add packages without asking).
- **`xr/crystal.py`** — converts an MP structure into the viewer payload (conventional cell, point-group symmetry elements, bond cutoffs, VESTA colors read from pymatgen's `ElementColorSchemes.yaml`). The payload schema is consumed directly by `xr/web/index.html`, and `presets.json` uses the same schema — change both sides together.
- Payload kinds: `kind:"crystal"` (MP) and `kind:"molecule"` (`crystal.molecule_payload`: `xyz`, explicit `bonds [i,j,order]`, `orb`, `huckel`); the `mp` field is the generic id (`mp-…` or `cid-…`). Process animations are not DATA entries: `/api/ask` returns `process` and the client enters `S.proc` mode. Agent tools: `search_materials`, `get_material`, `get_molecule`, `search_recipes` (front) + `set_view` (incl. `orbitals`, `mo`, `compare`, `reciprocal`), `show_process`, `simulate_measurement` (XR; puts `view.measure = {kind, zone, select:{hkl}|{el}}`, and the client fetches `/api/measure` itself).
- **`xr/web/index.html`** — single-file three.js (0.160, vendored under `web/vendor/three`, no build step) WebXR viewer + AI assistant panel. Starts from `presets.json`, calls the API, applies the returned `structures`/`show`/`view`. Computes Miller-plane d-spacing, Cu Kα 2θ and structure factor client-side. `build()` draws into the global `model`, which it points at `mA` (left) or `mB` (right, compare mode `S.j`); `cur()` is the material the panel describes. Measurement mode (`S.meas`, `S.zone`, `S.msel`; data in `MS`) applies to `DATA[S.i]` only and turns compare off; its chart is one canvas shown both as the HTML `#meascard` and the VR panel `CP`; SEM puts the Wulff particle in `mB`. Reciprocal view (`S.recip`, `set_view(reciprocal)`) also draws into `mB` (`buildRecip`: points |G| ≤ gcut sized by `sfactor`, a*/b*/c*, G_hkl of the selected plane, ZOLZ in SAED mode; 1/d convention, no 2π) with `mA`'s orientation; it is exclusive with compare and SEM. `sw.js` caches only the app shell (bump `CACHE` name when shell files change); `/api/` is never cached.

`Agent.ask` uses prompt caching (explicit breakpoint on the system block + top-level automatic `cache_control` for the growing history), `output_config.effort` (`CLAUDE_EFFORT`, default `low`) and `max_tokens=ANSWER_MAX_TOKENS` (default 700; Korean ≈ 1 token/char; thinking tokens count toward it). On `max_tokens` the answer is trimmed to the last full sentence, which drops the trailing `다음 질문:` line. Keep `SYSTEM`/`TOOLS` byte-stable per process or the cache breaks.

Agent rules worth preserving (from the system prompt): numbers must come from tool results only; mention that MP values are DFT (band gaps underestimated); use conventional-cell lattice params; answers ≈ 5–6 sentences / ~350 chars, no markdown (may be read aloud).

## Other directories

- `out/` — generated: MP raw docs and `log_*.jsonl` conversation logs.
- `참고용 - crystal-xr/` — earlier standalone prototype (data embedded in one `index.html`, `build_data.py`); reference only, source of preset descriptions/topics.
- `hackerton_devfile.zip` — large (~400 MB) archive; don't read it.
