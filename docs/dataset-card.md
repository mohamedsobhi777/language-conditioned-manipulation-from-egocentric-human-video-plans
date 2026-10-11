# Dataset card

Status: synthetic development rollouts and simulated dynamics-training transitions are recorded; the human dataset is planned. **No human recordings have been collected or processed in this repository yet.**

## Intended sources and uses

| Source | Intended contents | Use |
|---|---|---|
| Personally recorded phone video | Human pushes, scene measurements, object trajectories | Specify manipulation routes and optionally recovery examples |
| Isaac Lab rollout | Robot/object state, action, next state, outcome, images | Train dynamics; evaluate controllers and prediction |

Human video is not treated as robot action-labelled data. All generated or manually corrected annotations must retain provenance.

## Pilot collection

Six clips: three routes on each side of the same obstacle, with fixed start and goal. Follow the [recording guide](pilot-recording-guide.md). Review tracking and transfer before expanding.

A provisional expansion is 72 clips across six layouts: eight nominal and four recovery demonstrations per layout. It is not a collection requirement until pilots establish what data helps. If used, allocate four layouts to development/training, one to validation, and one to held-out evaluation before model selection.

## Required record fields

Clip or episode ID; creation time; collector/source; raw asset path and hash; layout measurements; coordinate convention; route label; nominal/recovery type; intervention timestamps; split; tracking confidence; corrections and their reasons; processing configuration and Git revision.

For simulated records, additionally save simulator/robot versions, seed, friction and object parameters, control interval, action units, observation fields, termination reason, and generating controller/checkpoint.

## Storage and release

Keep original videos unchanged. Store derived trajectories and overlays separately and version manifests in Git. Large files belong in artifact storage; use hashes to connect them to manifests. W&B Artifacts is the intended versioning service under the verified `mohamedsobhi777/humanoid-watch-predict-recover` project.

Record consent and intended release permission for any identifiable people in footage. Final licensing and public release contents must be decided before publication. Do not label assets open data before a license is actually chosen.

## Known limitations

Planar pushing of one object is a narrow task. Marker-assisted overhead tracking simplifies perception. Transfer of object routes does not establish general human-motion retargeting. Simulator-state and vision-based evaluations must be distinguished.

## Current simulated recording schema

Schema 2 preserves `initial-state.json` and a line per transition in `transitions.jsonl`, including explicit pre/post object state, quaternion, velocities, joint positions/velocities, and a Cartesian hand-position target with fixed wxyz quaternion `[0, 1, 0, 0]`. The intervention flag identifies a position intervention before the action. The CSV is a post-state diagnostic view of the same execution.

The 20 fps video is for inspection; control runs at 40 Hz. Do not use frame index alone to infer aligned visual training examples. Full frame/state timing and alignment verification remain future work.

## Simulated dynamics transitions (schema 3)

Collected with `scripts/evaluate.py --save-transitions --action-noise σ` on the `train` and `val` splits (never `dev` or `test`), using `RoutePusher` with Gaussian noise added to commanded hand positions. Each `.npz` episode stores before/after cube pose and velocity, hand position and yaw, arm joint positions/velocities, the commanded target, contact forces, and flags for position interventions and for steps where an unobserved shove force acted (excluded from training). Friction and mass are recorded in the scenario but are not model inputs. Data-collection runs are listed in `experiments/datasets.csv`; transitions stay in `artifacts/` (not Git).
