# Outline for the submission README (draft, not final wording)

1. **One paragraph + one GIF.** I filmed my own hand putting a named fruit into a bowl and said the instruction aloud. The video drives a simulated Panda (ManiSkill3): hand tracking + table calibration turn each clip into an object-relative plan; plans are replayed and multiplied across layouts in simulation; SmolVLA is fine-tuned on the result; an action-conditioned world model predicts whether a plan will work before running it.
2. **Results table** (all on my recordings once they exist):
   - replay success of my clips in their own measured layouts;
   - multiplication yield;
   - SmolVLA success: random layouts, layouts of my held-out clips, unseen instruction phrasings, wrong-fruit rate;
   - world model: success-prediction accuracy/AUC vs the plan-follow reference, trust split.
3. **How the recorded data is used** (diagram): voice → instruction; calib clip → camera + table frame + fruit appearance; hand → pinch path, grasp/release timing, approach direction, grasp yaw; first frame → layout.
4. **Design choices**, each with the reason and the number that justified it:
   - WiLoR over MediaPipe (shape error 3.4 vs 4.5 cm, detection 73 vs 65%);
   - object-relative retargeting + grasp cone + rim clearance (replay 80% → 92% with ground-truth hands);
   - names by calib-clip appearance prototypes (100% vs 38% by text on sim stand-ins);
   - scaled YCB stand-ins (Panda opens 8 cm; a nashi pear is wider);
   - 6-D action with doubled yaw angle;
   - lerobot 0.4.4 (Python 3.11 constraint from SAPIEN).
5. **What did not work** — world model variants vs the simple reference (table), first-version replay failures, OOM, Colab idle reclaim.
6. **Reproduce**: setup script, commands in order, expected outputs and timings.
7. **Limitations**: one person, one table, sim-only, stand-in meshes, monocular depth.

Open decision for the person: whether to mention that the pipeline was developed on public EgoDex clips before recording (recommended: yes, one sentence plus the tracker accuracy table, which only EgoDex ground truth makes possible).
