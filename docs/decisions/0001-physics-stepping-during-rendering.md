# 0001 — Rendering advanced physics in recorded video runs

Date: 2026-10-09. Status: fixed; affects interpretation of all October 8 runs.

## Observation

The scene stepped physics with `sim.step(render=True)` on every sixth physics substep when cameras were enabled. In Isaac Sim 5.1 / Isaac Lab 2.3 this performs a full Kit update, which **also advances physics**. Measured with the simulator clock over 60 control steps (expected 1.5 s):

| Configuration | Simulator time |
|---|---|
| Cameras on, `render=True` (October 8 code) | 2.50 s |
| Cameras off | 1.50 s |
| Cameras on, physics and rendering stepped separately (fix) | 1.50 s |

Each render added four physics substeps, so the interval between controller decisions alternated between 3 and 7 substeps instead of a constant 3.

## Consequences for existing evidence

Every October 8 baseline run used `--video`. Their physics was internally consistent, and their success/failure outcomes and final errors are genuine observations of that configuration, but:

- `simulated_seconds` and control-step counts understate physical time by about 1.67x;
- the effective control rate was irregular, so those state transitions are not uniform 40 Hz samples and must not be used as dynamics training data;
- they are not directly comparable with headless runs. Running the October 8 controller on the fixed layout in the current headless scene took 1,297 and 1,477 control steps (left/right; run `20261008T175651Z-f08a83`) instead of 823 and 974, with both routes still successful. The current scene also made the table and obstacle kinematic bodies with contact sensors; a free-space hand-lift test isolated rendering as the cause (identical hand motion with and without robot contact reporting; 2.5 s vs 1.5 s only when cameras rendered).

These runs remain in the registry unchanged. Quote them only with this caveat.

## Fix

`PushingScene.step` now calls `sim.step(render=False)` for every substep and `sim.render()` separately, as Isaac Lab environments do. It also checks the simulator clock after every control step and raises if it advanced by anything other than three substeps. Rendering verified visually in run `20261008T184054Z-d003c8`.
