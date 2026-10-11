# Plan: language-conditioned fruit-to-bowl

Status: direction approved 2026-10-11. Deadline 2026-10-16, 23:59 BST.

## Task

A simulated Panda in ManiSkill3 gets a spoken-style instruction ("put the mandarin in the bowl") and a table with a bowl and three fruits: persimmon, nashi pear, mandarin. Success: the named fruit rests inside the bowl and the other two remain out of it. With three candidate targets, the instruction decides the behaviour, so a VLA has to use language.

Replaces StackCube (approved earlier the same day; the person had no suitable cubes). StackCube's guide is kept in `stackcube-recording-guide.md` for reference.

## Data the person records

`fruit-recording-guide.md`: `calib`, 24 train clips (8 per fruit), 4 recovery clips, 6 held-out clips, optional fruit scans. The instruction is spoken at the start of each clip and transcribed (Whisper), so voice, hand motion and the real objects all come from the person.

## Pipeline

1. **Calibration:** ChArUco board gives the table plane, the work-rectangle frame and metric scale.
2. **Perception per clip:** 3D hand pose (thumb/index tips, wrist), text-prompted segmentation and tracking of each fruit and the bowl, lifted to the table frame. Persimmon and mandarin are both orange; separate them by size and the persimmon's green calyx, not colour thresholds.
3. **Retargeting:** pinch midpoint → end-effector trajectory relative to the target fruit; finger aperture → binary gripper command. Re-instantiate the recorded layout in sim, replay, keep demos that physically succeed (feasibility check), and report the yield.
4. **Simulation task:** custom ManiSkill3 env (`TableSceneBuilder`, YCB `024_bowl`, `016_pear`, `017_orange` for the mandarin, procedural or scanned persimmon). Fruits scaled to fit the Panda's 8 cm gripper opening (about 4.5–6.5 cm); positions keep the recorded layout. Language instruction sampled per episode; layout randomisation around the recorded distribution.
5. **Policy:** BC / SmolVLA post-training on the retargeted demos (+ sim-augmented replays), then RL fine-tuning in parallel GPU envs. Baseline: scripted grasp-and-place using privileged state.
6. **World model:** action-conditioned model as a learned simulator: predict future object states (and optionally frames) from actions; use it to score candidate policies or checkpoints offline, and compare its ranking and success estimates with the real simulator. Trust metric from ensemble disagreement. Recovery clips test whether it predicts drops and rolls.
7. **Evaluation:** success per fruit, on held-out layouts, and on instruction paraphrases; paired comparisons with Wilson intervals and McNemar tests (reuse `scripts/compare_runs.py` logic).

## Known risks

- Round fruit rolls: grasps slip and dropped fruit leave the workspace. Likely the main failure mode; report it.
- A nashi pear is wider than the gripper: sim scaling is a design choice to state in the README.
- Monocular depth of the hand from one phone view is noisy; the table plane and known fruit sizes constrain it.

## Repository split

The submission repository holds only code, results and the public write-up. Plans, devlogs, decision notes and guides live here. `PROJECT.md` stays local-only in the submission checkout and goes in neither repository. The submission repository's history still contains the plan documents committed on Oct 8; publish it with fresh or rewritten history.

## Open items

- Fruit and bowl measurements and a setup photo (from the person).
- Fate of the Isaac Lab pushing stage in the submission (drop, or summarise as a prior experiment).
