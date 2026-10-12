"""Scripted-expert demonstrations in the same format as make_dataset.py (diagnostic
and comparison: does the policy learn the task from clean, privileged demos?)."""
import argparse, sys, time
from pathlib import Path
import imageio, numpy as np, torch, gymnasium as gym
sys.path.insert(0, ".")
import fruitbowl
from fruitbowl import rollout
from fruitbowl.expert import Expert, BASE

p = argparse.ArgumentParser()
p.add_argument("--episodes", type=int, default=771)
p.add_argument("--num-envs", type=int, default=64)
p.add_argument("--steps", type=int, default=200)
p.add_argument("--every", type=int, default=2)
p.add_argument("--out", default=str(Path.home()/"data/fruitbowl/demos_expert"))
args = p.parse_args()
out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
env = gym.make("FruitToBowl-v1", num_envs=args.num_envs, obs_mode="rgb", control_mode="pd_ee_pose",
               robot_uids="panda_wristcam", sim_backend="physx_cuda")
u = env.unwrapped
saved, b, t0 = 0, 0, time.time()
while saved < args.episodes:
    env.reset(seed=100_000 + b)
    rollout.settle(env)
    ex = Expert(env)
    rec = dict(state=[], action=[], base=[], hand=[])
    done_at = np.full(args.num_envs, -1)
    for k in range(args.steps):
        a = ex.act()
        a6 = torch.cat([a[:, :3], torch.cos(2*ex.yaw)[:, None], torch.sin(2*ex.yaw)[:, None], a[:, 6:7]], 1)
        if k % args.every == 0:
            o = u.get_obs()
            rec["state"].append(rollout.robot_state(u).cpu().numpy()); rec["action"].append(a6.cpu().numpy())
            rec["base"].append(o["sensor_data"]["base_camera"]["rgb"].cpu().numpy())
            rec["hand"].append(o["sensor_data"]["hand_camera"]["rgb"].cpu().numpy())
        obs, r, term, trunc, info = env.step(a)
        newly = (done_at < 0) & (ex.phase.cpu().numpy() == 8)
        done_at[newly] = k
    rec = {key: np.stack(v, 1) for key, v in rec.items()}
    success = info["success"].cpu().numpy()
    for i in range(args.num_envs):
        if not success[i] or saved >= args.episodes: continue
        T = min((done_at[i] + 10)//args.every + 1 if done_at[i] >= 0 else rec["state"].shape[1], rec["state"].shape[1])
        name = f"ep_{saved:05d}"
        np.savez_compressed(out/f"{name}.npz", state=rec["state"][i, :T], action=rec["action"][i, :T],
                            instruction=u.instructions[i], plan=-1, target=int(u.target[i]))
        imageio.mimwrite(out/f"{name}_base.mp4", rec["base"][i, :T], fps=20//args.every, quality=8, macro_block_size=1)
        imageio.mimwrite(out/f"{name}_hand.mp4", rec["hand"][i, :T], fps=20//args.every, quality=8, macro_block_size=1)
        saved += 1
    b += args.num_envs
    print(f"{saved}/{args.episodes} saved, batch success {success.mean():.2f}, {time.time()-t0:.0f}s", flush=True)
