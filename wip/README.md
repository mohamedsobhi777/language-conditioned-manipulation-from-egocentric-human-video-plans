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

## Running on a recorded session

```bash
# clips in ~/data/session1: calib.mp4, train_XX.mp4, recover_XX.mp4, heldout_XX.mp4
python scripts/process_session.py ~/data/session1 --targets results/guide_targets.json   # plans.pkl, overlays, heldout_layouts.json
python scripts/replay_session.py ~/data/session1/processed/plans.pkl --video results/session_replay.mp4
python scripts/make_expert_dataset.py --plans ~/data/session1/processed/plans.pkl --episodes 771 --out ~/data/fruitbowl/demos_session1
python scripts/image_bc.py --film --demos ~/data/fruitbowl/demos_session1 --save ~/data/fruitbowl/film_session1.pt --out results/film_session1_val.json
python scripts/image_bc.py --film --demos ~/data/fruitbowl/demos_session1 --load ~/data/fruitbowl/film_session1.pt \
    --layouts-file ~/data/session1/processed/heldout_layouts.json --episodes 150 --seed 20000 --out results/film_session1_heldout.json
```

## Results page

`site/index.html` is a static page of the current results; open it in a browser (no server needed).
After new results, regenerate its data and videos from `results/`:

```bash
python scripts/make_site.py
```
