# Recording guide: StackCube demonstrations

You will film your own hand stacking a red cube on a green cube. The code tracks your hand and the cubes, converts them into Panda gripper motion in ManiSkill3's `StackCube-v1`, and uses them to train and evaluate the robot. Plan on 40–50 minutes in total. **Record `calib` and `stack_01` first and send them before the rest**, so the setup can be checked.

## What you need

- **Two rigid cubes, 4–5 cm per side**: one red, one green, matte (wooden toy blocks or Duplo work). Measure both.
- **The calibration board** `docs/assets/charuco_a4.pdf`, printed at **100% / actual size**. Check the 100 mm bar with a ruler, and tape the sheet flat on stiff card.
- **A plain, matte table**, contrasting with the cubes and your skin.
- **Masking tape and a ruler.**
- **A phone** that records 1080p or 4K at 60 fps (30 fps if 60 isn't available).
- **A way to fix the phone at eye height** behind your shoulder (tripod, shelf, or a stack of books).

## Layout

```
                far edge of table
     +--------------------------------+
     |   [ calibration board, flat ]  |   board ~5 cm beyond the square, never covered
     |                                |
     |      +-------------------+     |
     |      |   20 x 20 cm  +x  |     |   tape the square's outline and centre cross;
     |      |   work square  ^  |     |   +x points away from you, +y to your left
     |      |         +y <---+  |     |
     |      +-------------------+     |
     |                                |
     +--------------------------------+
                    YOU (seated)
```

- **Square:** tape a 20 × 20 cm square in front of you, with a small cross at its centre. Positions below are in cm from that centre: +x away from you, +y to your left.
- **Board:** lay the calibration board flat just beyond the far side of the square, fully visible in every frame, and **never moved** during the session.
- **Camera:** fix the phone at about eye height, just behind your right shoulder, looking down at about 45° so the square, the board and your right hand are all in view. This is the egocentric viewpoint, held steady. Don't move it between clips; if it gets bumped, record `calib` again.
- **Settings:** lock focus and exposure (tap and hold on the square), no zoom, landscape orientation, steady even light, no strong shadows over the square.

## How to move

- **Use only your right hand.** Keep the left hand out of view.
- **Grasp like a robot gripper:** pinch the red cube between your thumb and index finger from directly above, on two opposite faces. No palm grasps, no sliding the cube.
- **The motion:** lift about 10 cm, move over the green cube, lower and release so the red cube rests on top, then move your hand away upward.
- **Calm, steady speed.** Keep your wrist visible: short sleeves, no watch.
- **Start every clip** with your hand resting outside the square for 2 s. **End every clip** the same way, with 2 s of stillness after release.
- Each clip lasts 8–15 s.

## Clips

1. `calib`: about 5 s of the empty square and board, then place both cubes on the centre cross side by side for 5 s. *(Scale and pose reference.)*
2. `stack_01` … `stack_20`: normal stacks with the start positions below.
3. `recover_01` … `recover_04`: stacks with a deliberate mistake that you then fix, for robot recovery behaviour and the world model.
   - `recover_01`: miss the first grasp (close beside the cube), then grasp properly and stack.
   - `recover_02`: lift the red cube, let it drop back onto the table, re-grasp and stack.
   - `recover_03`: place it off-centre so it overhangs, then re-grasp and centre it.
   - `recover_04`: nudge the green cube with your fingers on approach, then stack anyway.
   Start positions as `stack_01` … `stack_04`.
4. `heldout_01` … `heldout_06`: like the normal stacks. **Never used for training**; they test whether the robot follows demonstrations it hasn't seen.

Rotation means turning the cube about the vertical axis, from square-aligned (0°) anticlockwise as seen from above. Rough placement (±1 cm, ±10°) is fine; the code measures the actual positions.

| Clip | Red cube (x, y) cm | Red rotation | Green cube (x, y) cm | Green rotation |
|---|---|---|---|---|
| `stack_01` | (-1, -8) | 30° | (-3, 4) | 30° |
| `stack_02` | (-6, 7) | 15° | (5, 3) | 45° |
| `stack_03` | (-7, 3) | 30° | (6, 4) | 30° |
| `stack_04` | (4, 3) | 45° | (5, -4) | 15° |
| `stack_05` | (3, 3) | 75° | (-6, 7) | 0° |
| `stack_06` | (0, -1) | 75° | (7, 3) | 30° |
| `stack_07` | (3, -5) | 60° | (8, 2) | 45° |
| `stack_08` | (-1, 0) | 45° | (6, 3) | 60° |
| `stack_09` | (-4, -8) | 15° | (5, 3) | 60° |
| `stack_10` | (-8, -3) | 30° | (3, 4) | 45° |
| `stack_11` | (-6, -4) | 60° | (-3, 6) | 30° |
| `stack_12` | (1, -7) | 75° | (0, 2) | 60° |
| `stack_13` | (5, 4) | 75° | (-6, -5) | 15° |
| `stack_14` | (8, -6) | 0° | (-2, 2) | 75° |
| `stack_15` | (-1, -7) | 60° | (4, -1) | 75° |
| `stack_16` | (1, 1) | 30° | (2, -6) | 60° |
| `stack_17` | (6, -4) | 75° | (-2, 2) | 45° |
| `stack_18` | (6, -3) | 75° | (-2, -4) | 60° |
| `stack_19` | (7, -6) | 0° | (-6, 7) | 15° |
| `stack_20` | (-3, -5) | 45° | (8, -1) | 75° |
| `heldout_01` | (-7, -1) | 45° | (-3, -7) | 75° |
| `heldout_02` | (1, -6) | 60° | (6, 0) | 45° |
| `heldout_03` | (6, 1) | 45° | (-1, -1) | 45° |
| `heldout_04` | (-7, 7) | 75° | (-1, 2) | 0° |
| `heldout_05` | (-6, 5) | 75° | (7, -2) | 0° |
| `heldout_06` | (-7, -6) | 75° | (-1, 2) | 45° |

If a take goes wrong in an unplanned way, keep it, name it `<clip>_bad`, and record the clip again.

## Also send

- **The original video files**, uncompressed (no messaging apps), named as above.
- **One still photo** of the setup with a ruler lying across the square.
- **A short note:** the measured cube sizes, the board's printed 100 mm bar as actually measured, the phone model, and anything unusual.
