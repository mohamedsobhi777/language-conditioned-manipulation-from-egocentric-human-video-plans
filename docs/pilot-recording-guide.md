# Record the six pilot demonstrations

Allow 1–2 hours for setup, recording, and review. Collect only these pilots first so tracking problems can be fixed before repeating them at scale.

## Materials and setup

Use a phone held securely overhead, a matte tabletop, a roughly 4 cm cube or short rigid block, a roughly 10 × 12 cm obstacle, tape, a ruler, and printed calibration markers if available. Put a distinctive marker on the object's top that your hand will not cover. Keep the camera fixed throughout all six clips.

Record 1080p at 30 fps. Keep the entire workspace visible, use steady lighting, and fix exposure/focus if your phone permits. Save original files without messaging-app recompression.

## Physical layout

Mark an origin in a clear area of the table. Label a horizontal table axis **u** and a perpendicular axis **v** with arrows visible in a reference photo. Use centimetres:

| Item | Physical position relative to marked origin |
|---|---|
| Object start centre | `(u=0, v=-20)` |
| Goal centre | `(u=0, v=20)` |
| Obstacle centre | `(u=0, v=0)` |
| Smaller-u route | Around `u=-17`, passing from `v=-20` to `v=20` |
| Larger-u route | Around `u=17`, passing from `v=-20` to `v=20` |

Allow space outside these marks for your hand and calibration markers. Measure and record actual object/obstacle dimensions. Approximate nominal dimensions are acceptable if accurately recorded.

The intended simulator mapping is `x = 0.50 + u/100`, `y = v/100`, with robot base at `(0,0,0)` and tabletop at `z=0`. The physical origin therefore represents the obstacle centre, **not the robot base**. This mapping still needs calibration verification; we will check scale and orientation from source images rather than assume camera-left equals a route label. Tracking the top of a tall object can introduce projection error, so record its height.

![Physical table layout in centimetres; arrows show the two intended routes.](assets/pilot-layout.png)

The diagram shows intended routes, not robot reachability or verified calibration. Recreate it with `.venv/bin/python docs/assets/draw_pilot_layout.py`.

## Six clips

Record three repetitions around the smaller-u side and three around the larger-u side. For every clip:

1. Restore the same start, goal, and obstacle.
2. Hold still for about one second.
3. Push the object along the selected side, keeping it on the table.
4. Finish in the goal and hold still for another second.

Aim for 10–15 seconds per clip. Use smooth pushes and keep the top marker visible. Reposition your hand when needed; do not lift or secretly slide the obstacle. No disturbances are needed in this pilot.

Name files `pilot_small_u_01` through `03` and `pilot_large_u_01` through `03`, preserving the original extension. Take a reference image with ruler, axis labels, and all scene markers visible. Include a short text note with dimensions, camera settings, and anything that went wrong.

## Before handing off

Check that each full trajectory is visible and the camera never moved. Keep imperfect takes separately instead of overwriting them. Do not manually cut out pauses or failures. The next step is to inspect tracking overlays, then verify both extracted routes in simulation.
