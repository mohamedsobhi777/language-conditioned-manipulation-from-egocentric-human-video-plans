# Project charter and design

Status: approved direction, development specification. Written 2026-10-08.

## Goal

Build **Watch, Predict, Recover**: personally recorded manipulation demonstrations specify an object route; a simulated Panda follows it; a learned action-conditioned dynamics model is tested for improved execution and recovery.

Research question: **Does learned prediction improve performance over a strong geometric feedback controller while preserving the demonstrated route?**

A successful submission contains a reproducible experiment, paired comparisons, raw metrics, a short demo, and an honest explanation of failures. This is a custom task; a SOTA claim requires a separately justified, comparable published benchmark.

## Scope and targets

The first milestone is robot pushing using manually specified routes. Next comes six-video pilot collection and calibrated video-to-route transfer. Model training follows only after the controller and logging work.

Provisional final targets are at least 90% nominal task success, 90% nominal route fidelity counting failures as incorrect, 70% disturbed-task success, and a 15 percentage-point improvement over the strongest simple recovery baseline. These targets are not promises; the task and evaluator must be frozen before final evaluation.

Use Isaac Sim 5.1.0 with Isaac Lab 2.3.0. Develop and inspect locally; profile throughput before renting cloud capacity. The cloud budget is capped at the user's approximately US$700 in credits. Do not spend merely to exhaust the credits.

## Initial task geometry

All simulator values are metres in the robot base frame. The robot base is `(0, 0, 0)` and the tabletop surface is `z = 0`. The cube is 0.04 m on each side, with nominal centre height 0.02 m.

| Item | Planar coordinates / dimensions |
|---|---|
| Object start | `(0.50, -0.20)` |
| Goal | `(0.50, 0.20)` |
| Obstacle centre | `(0.50, 0.00)` |
| Obstacle dimensions | `(0.10, 0.12, 0.07)` |
| Route at smaller x | Via `(0.33, -0.20)`, `(0.33, 0.20)` |
| Route at larger x | Via `(0.67, -0.20)`, `(0.67, 0.20)` |

These are initial development values, subject to reachable-workspace and contact checks. Use coordinate-based route labels to avoid ambiguity from camera orientation. Any human-facing left/right label needs an explicit camera-to-world mapping.

## Components and data flow

1. `wpr/scene.py`: robot, table, object, obstacle, camera, and physical configuration.
2. `wpr/geometry.py`: route construction and geometry calculations independent of Isaac.
3. `wpr/controller.py`: bounded approach/push/retract actions using measured object progress.
4. `wpr/recording.py`: configuration, observations, actions, episode metrics, and media.
5. `scripts/run_baseline.py`: launch, seed, reset, execute, and save one or more baseline episodes.

Later video processing will map calibrated physical table coordinates into the task frame and create ordered object milestones. Simulation supplies action–outcome pairs for the dynamics model; human videos supply task strategy. A short-horizon planner predicts candidate pushes, executes one, observes, and replans.

Start with simulator state so perception and control errors can be separated. Add rendered-camera feedback later and report it separately from privileged-state control.

## Decision gates

- Verify stable robot contact and repeatable resets before collecting the full human dataset.
- Validate six pilot videos before expanding collection.
- Include a strong feedback controller before claiming benefit from learned dynamics.
- Keep uncertainty penalties or a recovery library only if measured ablations justify them.
- Consider policy distillation only after core results are complete.
- Freeze features by October 14; prioritize correctness, reproduction, and presentation thereafter.

Submission deadline supplied by the user: October 16, 2026, 23:59 BST, equivalent to October 17 at 06:59 Hong Kong time. Personal target: October 16 at 20:00 Hong Kong time.
