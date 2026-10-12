"""Smoke test: build FruitToBowl-v1, render, drop each fruit into the bowl, check success."""
import sys, time
import cv2, gymnasium as gym, numpy as np, torch
sys.path.insert(0, ".")
import fruitbowl
from mani_skill.utils.structs.pose import Pose

out = sys.argv[1] if len(sys.argv) > 1 else "."
env = gym.make("FruitToBowl-v1", num_envs=3, obs_mode="state", render_mode="rgb_array", sim_backend="physx_cuda")
u = env.unwrapped
obs, info = env.reset(seed=0, options=dict(layouts=[dict(target=k) for k in range(3)]))
cv2.imwrite(f"{out}/fruitbowl_reset.png", cv2.cvtColor(np.concatenate(list(env.render().cpu().numpy()), 1), cv2.COLOR_RGB2BGR))
print("instructions:", u.instructions)
zero = torch.zeros(env.action_space.shape)
for _ in range(30): obs, r, term, trunc, info = env.step(zero)
print("settled: success", info["success"].tolist(), "in_bowl", u.in_bowl().tolist())
# Teleport each env's target fruit 10 cm above its bowl and let it fall.
for k, f in enumerate(u.fruits):
    pose = f.pose.raw_pose.clone()
    mask = u.target == k
    pose[mask, :3] = u.bowl.pose.p[mask] + torch.tensor([0, 0, 0.10], device=u.device)
    f.set_pose(Pose.create_from_pq(pose[:, :3], pose[:, 3:]))
u.scene._gpu_apply_all()  # pose writes outside reset must be pushed to the GPU sim
for _ in range(60): obs, r, term, trunc, info = env.step(zero)
print("after drop: success", info["success"].tolist(), "in_bowl", u.in_bowl().tolist(), "reward", r.tolist())
cv2.imwrite(f"{out}/fruitbowl_dropped.png", cv2.cvtColor(np.concatenate(list(env.render().cpu().numpy()), 1), cv2.COLOR_RGB2BGR))
env.close()
# Throughput
env = gym.make("FruitToBowl-v1", num_envs=512, obs_mode="state", sim_backend="physx_cuda")
env.reset(seed=1)
a = torch.zeros((512,) + env.unwrapped.single_action_space.shape)
t = time.time()
for _ in range(100): env.step(a)
print(f"throughput: {512*100/(time.time()-t):.0f} steps/s at 512 envs")
