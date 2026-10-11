# Evaluation protocol

**Status: development draft, not frozen. Development rollouts exist; no benchmark comparison is complete.**

## Task and conditions

Push the object into the goal while preserving the specified route around a fixed obstacle. Measure nominal conditions, initial-position variation, friction variation, and a controlled mid-execution displacement separately.

The development geometry is in the project charter. The current nominal defaults are documented below. Allowed layout/friction ranges, disturbance distributions, and final contact policy still need development and validation before the full protocol is frozen. Configuration values are not experimental results.

Disturbances must be reproducible and use identical sampled parameters across methods. Document whether they are applied as an impulse, position intervention, or other mechanism; these are not interchangeable. Record assigned disturbances even if an episode fails before the trigger.

## Comparisons

- Open-loop replay of a nominal robot action sequence.
- Closed-loop geometric route controller using the same action primitives.
- Learned-model planner.
- Planner without a human route.
- Planner with and without an uncertainty penalty.

Add recovery-demonstration ablation only if such data enters the deployed method. Simulator lookahead, if used, must be named as an oracle and separated from learned prediction.

## Metrics

| Metric | Definition to implement |
|---|---|
| Task success | Reaches and settles in the goal within the time budget without a disallowed collision |
| Route fidelity | Completes the prescribed route side and ordered milestones; task failures count as incorrect |
| Disturbed-task success | Task success over all episodes assigned to the disturbance condition |
| Prediction error | Object translation/rotation error at one and multiple prediction steps |
| Planning latency | Median and 95th percentile wall-clock decision latency on named hardware |

Record robot–obstacle contacts separately from object–obstacle contacts and define allowed tabletop contact explicitly. Use physical object state for task scoring. End-effector position alone cannot establish success.

## Splits and statistics

Tune using development and validation configurations only. Split real data by whole recordings and layouts, never neighbouring video frames. Split simulated transitions by episode, with separate held-out parameters when measuring generalization.

Planned final budget: 100 paired scenarios for each of four conditions per method; three independent learned-model training seeds if runtime permits. Pilot 20 rollouts to measure throughput before committing compute. Report actual counts, confidence intervals, and both test-scenario and training-seed variation. Preserve unsuccessful episodes.

When a held-out demonstration is supplied as an instruction, say so explicitly: this tests execution conditioned on a new demonstration, not task execution without one.

## Freeze checklist

- [ ] Evaluator checked on known success, collision, timeout, and wrong-route traces.
- [ ] All numeric protocol parameters committed.
- [ ] Test seeds/layouts generated and saved without outcome-based filtering.
- [ ] Validation-only model selection specified.
- [ ] Baselines share observations, action budgets, and disturbances where applicable.
- [ ] Final evaluation revision tagged and recorded in every run.

Later protocol changes require a decision note explaining their effect; never silently replace unfavourable test conditions.

## Current implementation (evaluator v2, development)

Specified in [decision 0002](decisions/0002-evaluation-v2.md); implemented in `wpr/geometry.py`, `wpr/scenarios.py`, `wpr/scene.py` and `scripts/evaluate.py`.

- **Task success**: the cube settles within 0.025 m of the goal for 20 consecutive control steps (0.5 s at 40 Hz) with linear speed below 0.02 m/s, angular speed below 0.1 rad/s, tilt below 0.2 rad and centre height within 0.01 m of supported; maximum lift below 0.03 m; no cube–obstacle footprint overlap at any control step; **no robot–obstacle and no cube–obstacle contact force above 0.01 N** at any physics substep. Robot–table contact is allowed and reported. Timeout 1,800 control steps (45 s).
- **Route success**: task success and all three ordered waypoints reached within 0.025 m.
- **Layouts**: sampled per (split, seed); friction 0.35–0.60, mass 0.06–0.12 kg; `shifted` split outside those ranges. Seeds of different splits never share samples.
- **Disturbances**: physical shove (force for 0.05 s, nominal 0.25–0.45 m/s) or position intervention (2–4 cm teleport, deferred until clear of hand and obstacle), both triggered at 30–70% of route arc length. Assigned disturbances are recorded even if never applied.
- **Controllers** share privileged object state, the Cartesian hand interface (position and yaw) and the 40 Hz control rate.

Remaining approximations: footprint overlap uses yaw only; support is inferred geometrically; contact forces are PhysX filtered-contact reports, thresholded rather than calibrated. GPU physics is not bit-reproducible across environment slots, so report confidence intervals. The October 8 runs used the earlier evaluator and a rendering configuration that advanced extra physics ([decision 0001](decisions/0001-physics-stepping-during-rendering.md)); do not pool them with v2 results.

Schema 3 runs store `scenarios.json`, `episodes.jsonl` (one result per episode) and, with `--save-transitions`, `episodes/<scenario>.npz` holding before/after state, commanded hand target (x, y, z, yaw), per-step contact forces, intervention and external-force flags and controller phase. Videos remain 20 fps diagnostics, not aligned visual training data.
