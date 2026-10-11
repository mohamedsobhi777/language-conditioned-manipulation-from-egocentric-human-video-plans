# 0002 — Development evaluator v2: contact scoring, task variation and disturbances

Date: 2026-10-09. Status: development protocol; **not frozen**.

## Physical contact scoring

The obstacle and table are now kinematic rigid bodies carrying filtered contact sensors (PhysX filtered contact reporting is one sensor body against many bodies). Per control step the evaluator records the largest contact-force norm over its three physics substeps for:

- `robot_obstacle`: Panda links 1–7, hand and both fingers vs obstacle;
- `cube_obstacle`: cube vs obstacle;
- `robot_table`: Panda links 1–7, hand and fingers vs table (link 0 is bolted to the table and excluded).

Success additionally requires `robot_obstacle` and `cube_obstacle` to stay at or below 0.01 N for the whole episode. Robot–table contact is allowed and reported. Sensors were checked physically (`scripts/probe_scene.py`, `logs/probe-scene.log`): hand pressed on obstacle 253 N, cube shoved into obstacle 17 N, hand on open table 116 N robot–table only, idle environments 0 N.

Effect: the original controller's nominal success on the 100-layout dev comparison includes 7% of episodes that touch the obstacle, which the footprint-only evaluator could not detect.

## Task variation and splits

`wpr/scenarios.py` samples, per (split, seed): obstacle centre (±2 cm), start and goal (±3 cm along x, ±2 cm along y), route offset, cube friction (0.35–0.60, applied to cube and table) and mass (0.06–0.12 kg). Both routes and all disturbance conditions of one seed share its layout, so comparisons are paired. Splits `train`, `dev`, `val`, `test` and `shifted` use independent random streams. `shifted` samples friction from 0.25–0.35 or 0.60–0.75 and mass from 0.12–0.16 kg. Friction and mass are not given to any controller.

Route offset range is 0.13–0.17 m (larger-x routes at x ≤ 0.69 m). It was narrowed from 0.15–0.18 m after episodes failed because the palm-down hand cannot reach push height beyond a planar radius of about 0.76 m (hand reached z = 0.125 m at r = 0.759 m, not at r = 0.773 m). This is a workspace constraint, not an outcome filter, and it applies to all controllers.

## Disturbances

Both are triggered at a sampled fraction (0.3–0.7) of the route's arc length, measured from object progress, so every method is disturbed at the same place on the route rather than the same time.

- **Shove** (physical): a constant horizontal force on the cube centre for 6 physics steps (0.05 s), direction uniform, magnitude set for a nominal velocity change of 0.25–0.45 m/s. Contacts and friction act during the shove.
- **Displace** (position intervention): teleport the cube 2–4 cm in a uniform direction and clear its velocity. A placement that would put the cube inside the hand (hand below 0.16 m and within 5 cm) or overlapping the obstacle is deferred to the first later step where it is clear; deferral steps are recorded. Without deferral, teleports into the closed fingers produced unphysical ejections (one cube left the table).

Steps during which the shove force acts are flagged `external_force` in saved transitions and excluded from dynamics training and prediction evaluation.

## Strengthened geometric baseline

`RoutePusher` (`wpr/route_controller.py`) is the strong simple baseline required before any learned-model claim. Relative to the October 8 `WaypointPusher` it tracks the route line (steering at most 15°), moves the hand along the push direction instead of toward a point behind the cube centre (which cannot steer in sticking contact), keeps the hand's pushing face parallel to the cube face, chooses a hand yaw whose footprint stays clear of the obstacle along the whole planned push, falls back to recovery pushes away from the obstacle, respects the measured reach, and lifts and re-approaches instead of raising on stalls.

Both controllers use privileged object state and the same Cartesian hand interface.

## Still required before freezing

- Decide the final disturbance strengths (see devlog: both current conditions may be too mild to show a 15-point gain over this baseline).
- Generate and save test scenarios without outcome filtering; tag the evaluation revision.
- GPU physics is not bit-reproducible across environment slots: rerunning the same 100 nominal waypoint episodes gave 94%/90% vs 94%/88%. Report confidence intervals and avoid single-episode comparisons.
