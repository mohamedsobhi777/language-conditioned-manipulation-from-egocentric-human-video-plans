# Language-conditioned manipulation from egocentric human video

*Draft. Numbers below are from development on public EgoDex clips; the final version replaces them with results on my own recordings.*

I film my own hand putting a named fruit into a bowl and say the instruction out loud. From those phone clips a simulated Panda (ManiSkill3) learns to do the same: "put the mandarin in the bowl" with a persimmon, a pear and a mandarin on the table.

## Results

| | |
|---|---|
| Image policy, target-conditioned (FiLM ResNet-18), 3 seeds | **97.3%** success on new layouts, **98.0%** on layouts from held-out clips, **0%** wrong fruit |
| Same policy without conditioning the vision on the target | 27% success, 51% wrong fruit |
| ACT (lerobot, target one-hot in the state), 30k steps | 13% / 15%, 16–25% wrong fruit |
| Diffusion Policy (lerobot, target one-hot in the state), 30k steps | 19% / 8%, 43–52% wrong fruit |
| SmolVLA (450M VLA) fine-tuned on the same demos, 30k steps | 22% on new layouts, 20% on held-out-clip layouts (10% / 8% at 10k) |
| World model, success prediction for perturbed plans | 73–77% (a two-line kinematic rule: 90%) |

## How my recordings are used

| From the video | Becomes |
|---|---|
| Voice (Whisper, primed with the fruit names) | the instruction and the target fruit |
| ChArUco board in the `calib` clip | camera focal length and the table frame (3 mm on a synthetic test) |
| Fruit order in `calib` | appearance prototypes that name each fruit (100% vs 38% by text) |
| First still frame | the layout of bowl and fruits, reproduced in simulation |
| Hand (WiLoR, metric 3D from the known intrinsics) | grasp and release, approach direction, grasp yaw, lift, carry and release heights, retreat |

## What worked and what did not

1. **Replaying my hand path frame by frame works, but cannot be learned.** Object-relative retargeting with an approach cone and rim clearance replays 92% of clips with ground-truth hands (86% with tracked hands). A policy trained on 11k such replays reaches only 26%, even with privileged state: every clip brings its own start point, detours and timing.
2. **Human decisions, robot timing.** Each clip is reduced to object-relative keyframes executed by a closed-loop controller. Demos: 99.8% success; privileged-state policy: 91%; image policy: 97%.
3. **Grounding needs conditioning.** Concatenating a target embedding after the image encoders let the policy ignore it; FiLM-conditioning both encoders fixed it, as in BC-Z's FiLM ResNet-18 [2] and RT-1 [3].
4. **The VLA improves with training but stays far behind.** Going from 10k to 30k steps doubled SmolVLA's success (10% to 22%), but it is uneven across fruits (pear 39–54%, persimmon 0–17%) and still puts a wrong fruit in the bowl 7–11% of the time. With 771 demos, a small FiLM-conditioned ResNet grounds the instruction far better than a 450M VLA, and far better than the standard lerobot baselines (ACT 13%, Diffusion Policy 19%), which get the target only through the state vector and put the wrong fruit in the bowl up to half the time.
5. **World model: good open loop, poor as a policy evaluator.** Along a real action sequence it tracks the fruit within 1–1.5 cm and predicts success on clean demos 99–100% correctly. On perturbed plans it loses to a kinematic rule, and running policies inside it ranks them poorly (Spearman 0.38–0.59) because errors compound in closed loop.

## Design choices

- ManiSkill3 for GPU-parallel physics and rendering (22k steps/s at 512 envs).
- YCB stand-ins scaled to fit the Panda's 8 cm gripper (a nashi pear is wider).
- 6-D action: TCP position, cos/sin of twice the yaw (a two-finger gripper is symmetric under 180°), gripper.
- lerobot 0.4.4: newer versions need Python 3.12, SAPIEN wheels stop at 3.11.

## Limitations

One person, one table, simulation only, stand-in meshes, monocular depth.

## References

1. Perez et al., *FiLM: Visual Reasoning with a General Conditioning Layer*, AAAI 2018. arXiv:1709.07871
2. Jang et al., *BC-Z: Zero-Shot Task Generalization with Robotic Imitation Learning*, CoRL 2021. arXiv:2202.02005
3. Brohan et al., *RT-1: Robotics Transformer for Real-World Control at Scale*, 2022. arXiv:2212.06817
4. He et al., *Deep Residual Learning for Image Recognition*, CVPR 2016.
