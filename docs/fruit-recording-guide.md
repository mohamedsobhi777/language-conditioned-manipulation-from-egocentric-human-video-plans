# Recording guide: fruit-to-bowl demonstrations

You will film your own hand putting one named fruit into a bowl while the other two fruits stay on the table. Say the instruction out loud at the start of each clip. The code transcribes your voice as the language instruction, tracks your hand and the fruit, and converts the motion into Panda gripper motion in a ManiSkill3 version of the same scene. Plan on about an hour. **Record `calib` and `train_01` first and send them before the rest**, so the setup can be checked.

## What you need

- **One persimmon, one nashi pear and one mandarin.** Firm ones that don't roll easily; set each on its flattest side.
- **A wide, shallow bowl**: about 15–20 cm across and under 8 cm tall, a plain colour that differs from the fruit.
- **The calibration board** `docs/assets/charuco_a4.pdf` in the submission repository, printed at **100% / actual size**. Check the 100 mm bar with a ruler, and tape the sheet flat on stiff card.
- **A plain, matte table**, contrasting with the fruit, the bowl and your skin.
- **Masking tape and a ruler.**
- **A phone** that records 1080p or 4K at 60 fps (30 fps if 60 isn't available), with sound on.
- **A way to fix the phone at eye height** behind your shoulder (tripod, shelf, or a stack of books).

## Layout

```
                far edge of table
     +------------------------------------+
     |    [ calibration board, flat ]     |   page's bottom edge on the far tape line, never covered
     |                                    |
     |   +----------------------------+   |
     |   |  30 cm deep x 40 cm wide   |   |   tape the outline and a centre cross;
     |   |                 +x         |   |   +x points away from you, +y to your left
     |   |                  ^         |   |
     |   |            +y <--+         |   |
     |   +----------------------------+   |
     +------------------------------------+
                    YOU (seated)
```

- **Rectangle:** tape a rectangle 30 cm deep (away from you) and 40 cm wide, with a small cross at its centre. Positions below are in cm from that centre: +x away from you, +y to your left. Put the **centre** of each object on its position.
- **Board:** lay the calibration board flat, printed side up, upright as you read it (the 100 mm bar nearest you), centred left-right on the rectangle, with **the bottom edge of the page touching the rectangle's far tape line**. The code measures everything from this exact spot, so tape the page down. It must be fully visible in every frame and **never moved** during the session.
- **Camera:** fix the phone at about eye height, just behind your right shoulder, looking down at about 45° so the rectangle, the board and your right hand are all in view. Don't move it between clips; if it gets bumped, record `calib` again.
- **Settings:** lock focus and exposure (tap and hold on the rectangle), no zoom, landscape orientation, steady even light, no strong shadows over the rectangle.

## How to move

- **Use only your right hand.** Keep the left hand out of view.
- **Grasp like a robot gripper:** pinch the fruit between your thumb and the tips of your index and middle fingers from directly above, across its narrowest width. No palm or whole-hand grasps, no rolling or sliding the fruit.
- **The motion:** lift about 10 cm, move over the bowl, lower until the fruit is just above the bowl's rim height, open your fingers to let it drop in, then move your hand away upward. Don't touch the other fruits or the bowl.
- **Calm, steady speed.** Keep your wrist visible: short sleeves, no watch.
- **Start every clip** with your hand resting outside the rectangle. Say the instruction, wait 2 s, then move. **End every clip** with 2 s of stillness after release.
- **The instruction:** one short sentence naming the target fruit, in your own words, varied between clips: "put the mandarin in the bowl", "pick up the pear and drop it in the bowl", "the persimmon goes in the bowl". Always use the words *persimmon*, *pear* and *mandarin*.
- Each clip lasts 8–15 s.

## Clips

1. `calib`: about 5 s of the empty rectangle and board. Then place the bowl on the centre cross and the three fruits in a row about 15 cm in front of the cross (towards you), clear of the bowl, **left to right as you see them: persimmon, pear, mandarin**, and hold still for 5 s. *(The order teaches the code which fruit is which.)*
2. `train_01` … `train_24`: normal demonstrations with the layouts below; 8 per fruit.
3. `recover_01` … `recover_04`: demonstrations with a deliberate mistake that you then fix, for robot recovery behaviour and the world model. Use the layouts and targets of `train_01` … `train_04`.
   - `recover_01`: miss the first grasp (close beside the fruit), then grasp properly and finish.
   - `recover_02`: lift the fruit, let it drop back onto the table, re-grasp and finish.
   - `recover_03`: drop the fruit beside the bowl, then pick it up again and put it in.
   - `recover_04`: nudge the bowl with your hand on the way in, then finish anyway.
4. `heldout_01` … `heldout_06`: like the normal clips, 2 per fruit. **Never used for training**; they test the robot on layouts it hasn't seen.
5. *(Optional)* `scan_persimmon`, `scan_pear`, `scan_mandarin`: hold the phone by hand and walk a slow full circle around each fruit, alone on the table, about 20 s, then a second circle from higher up. These are used to build simulation models of your actual fruit.

Rough placement (±2 cm) is fine; the code measures the actual positions. The bowl and fruit positions keep at least 3 cm of clear table between objects for bowls up to 18 cm across.

| Clip | Target | Bowl | Persimmon | Pear | Mandarin |
|---|---|---|---|---|---|
| `train_01` | **mandarin** | (2, -3) | (7, 14) | (-8, 11) | (-10, -15) |
| `train_02` | **pear** | (-5, 5) | (9, -13) | (-4, -14) | (9, 15) |
| `train_03` | **persimmon** | (-5, 10) | (-8, -15) | (9, -14) | (9, 0) |
| `train_04` | **persimmon** | (5, 5) | (-10, 15) | (-6, -12) | (8, -13) |
| `train_05` | **mandarin** | (6, 11) | (-9, 2) | (9, -14) | (-7, -11) |
| `train_06` | **pear** | (-6, 11) | (8, -15) | (9, 3) | (-9, -12) |
| `train_07` | **persimmon** | (5, -4) | (-9, 8) | (3, 14) | (-9, -15) |
| `train_08` | **mandarin** | (6, 4) | (-5, -13) | (9, -14) | (-8, 14) |
| `train_09` | **pear** | (6, -3) | (7, 15) | (-7, 15) | (-10, -11) |
| `train_10` | **mandarin** | (-5, 10) | (8, -15) | (-7, -15) | (9, -1) |
| `train_11` | **pear** | (-6, -6) | (-6, 12) | (8, 5) | (10, -14) |
| `train_12` | **mandarin** | (6, -5) | (-5, 8) | (-10, -12) | (8, 13) |
| `train_13` | **persimmon** | (5, -11) | (-7, 1) | (-10, 15) | (10, 13) |
| `train_14` | **persimmon** | (-6, 4) | (10, 14) | (8, -5) | (-8, -13) |
| `train_15` | **mandarin** | (5, 9) | (-10, 1) | (9, -9) | (-4, -14) |
| `train_16` | **pear** | (6, 6) | (-10, -11) | (-10, 15) | (4, -11) |
| `train_17` | **mandarin** | (5, -10) | (-10, 0) | (-9, 14) | (5, 11) |
| `train_18` | **persimmon** | (4, -4) | (-9, -15) | (7, 13) | (-7, 10) |
| `train_19` | **persimmon** | (5, 4) | (9, -13) | (-9, 12) | (-7, -11) |
| `train_20` | **pear** | (-6, -3) | (9, -12) | (-3, 15) | (9, 6) |
| `train_21` | **mandarin** | (-5, 5) | (10, 15) | (5, -8) | (-7, -13) |
| `train_22` | **pear** | (6, -11) | (-5, 15) | (9, 11) | (-10, -2) |
| `train_23` | **persimmon** | (6, 11) | (-10, -13) | (-9, 0) | (6, -8) |
| `train_24` | **pear** | (-4, 10) | (9, -1) | (7, -15) | (-5, -9) |
| `heldout_01` | **mandarin** | (-5, 11) | (9, 0) | (-5, -15) | (9, -14) |
| `heldout_02` | **pear** | (4, -11) | (-10, -1) | (-7, 14) | (9, 6) |
| `heldout_03` | **pear** | (-6, 5) | (9, -9) | (10, 15) | (-3, -14) |
| `heldout_04` | **persimmon** | (6, -11) | (9, 13) | (-4, 13) | (-10, -3) |
| `heldout_05` | **mandarin** | (-6, -4) | (-8, 15) | (9, -14) | (5, 10) |
| `heldout_06` | **persimmon** | (5, 11) | (7, -7) | (-8, 0) | (-6, -15) |

The layouts come from `scripts/make_layouts.py` (seed 20261011).

If a take goes wrong in an unplanned way, keep it, name it `<clip>_bad`, and record the clip again.

## Also send

- **The original video files**, uncompressed (no messaging apps), named as above.
- **One still photo** of the setup with a ruler lying across the rectangle.
- **A short note:** each fruit's widest and narrowest width and height, the bowl's diameter, height and colour, the board's printed 100 mm bar as actually measured, the phone model, and anything unusual.
