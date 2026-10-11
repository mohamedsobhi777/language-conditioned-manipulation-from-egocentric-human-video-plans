# Implementation checklist

The user approved starting the work. Checkboxes indicate verified completion, not code merely being written.

## Installation evidence already present

- [x] Pin Isaac Sim 5.1.0 and Isaac Lab 2.3.0; preserve an installation manifest.
- [x] Preserve existing Franka simulation/rendering smoke-test logs and images.

These historical checks do not validate the custom task.

## Current milestone: geometric pushing baseline

- [x] Build the Panda/table/cube/obstacle/goal scene.
- [x] Implement two coordinate-defined routes with identical start and goal.
- [x] Execute approach, push, retract, and reposition phases using object feedback.
- [x] Detect invalid values, planar cube–obstacle overlap, timeout, and supported/settled task completion.
- [x] Add physical robot–obstacle contact scoring before final evaluation (decision 0002; `logs/probe-scene.log`).
- [x] Save exact configuration, seed, Git state, state/action trace, outcome, and visual evidence.
- [x] Enable local W&B offline logging without requiring account credentials.
- [x] Verify online access to `mohamedsobhi777/humanoid-watch-predict-recover`.
- [x] Run both synthetic routes successfully under the development evaluator (`20261008T135756Z-a73b56`).
- [x] Review rendered nominal-route evidence and verify repeatability on the fixed layout.
- [x] Repeat runs to check reset behaviour: all four additional episodes passed (`20261008T140024Z-c183ba`).

Acceptance: physical robot–object contact moves the object around the obstacle along both specified routes, with reviewable output and explicit failures. Controller success must not be inferred from the end-effector reaching its own waypoint.

## Next milestone: personally collected data

- [ ] Record six pilot clips following the guide.
- [ ] Implement calibration and object tracking; inspect overlays against source videos.
- [ ] Map physical coordinates and orientation into the simulator frame explicitly.
- [ ] Execute one route from each demonstration class.
- [ ] Verify that swapping demonstrations changes route while preserving start and goal.
- [ ] Approve a larger collection protocol using the pilot evidence.

## Research milestones

- [x] Seeded layout/friction/mass variation with disjoint splits; paired physical and positional disturbances (decision 0002).
- [x] Strengthened geometric baseline `RoutePusher`, compared with the October 8 controller on 600 paired dev episodes each (`20261008T184255Z-00e829`, `20261008T184834Z-432abb`).
- [ ] Freeze validation/test distributions and metric implementation.
- [x] Collect useful simulated contact transitions and hold out complete episodes (train/val splits; `experiments/datasets.csv`).
- [x] Train action-conditioned dynamics and evaluate prediction references (`artifacts/models/20261008T194004Z-4e8fcc`; devlog 2026-10-09).
- [x] Integrate receding-horizon planning (`MPCPusher`; dev comparison shows no significant gain over `RoutePusher`).
- [ ] Run paired baseline, demonstration, and uncertainty ablations.
- [ ] Release raw metrics, reproducible configurations, report, and demonstration video.

Each completed check should point to a run or devlog. Do not silently mark a partial or failed check complete.
