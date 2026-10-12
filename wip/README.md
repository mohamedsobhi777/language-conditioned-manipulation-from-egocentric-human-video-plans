# Work in progress: fruit-to-bowl pipeline

Developed on public EgoDex clips (`pick_place_food`, test split) before the person's own recordings exist. Moves to the submission repository once final.

Environment: `~/envs/fruit` (Python 3.10; mani_skill 3.0.1, torch 2.5 cu124, mediapipe, wilor-mini). Data in `~/data/egodex`, models in `~/data/models`. Run scripts from `wip/`.

| Script | What it does |
|---|---|
| `scripts/check_env.py` | builds `FruitToBowl-v1`, drops each fruit into the bowl, measures throughput |
| `scripts/run_expert.py` | privileged scripted expert, success per fruit |
| `scripts/eval_handtrack.py` | MediaPipe vs WiLoR against EgoDex ground-truth hand joints |
| `scripts/track_egodex.py` | caches tracker output for all 49 episodes |
| `scripts/replay_egodex.py` | retargets human trajectories (ground truth or tracked) into the sim and replays them |

Results so far (`results/`): see `docs/devlog/2026-10-13.md`.
