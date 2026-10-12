"""Replay the person's processed clips in the simulator, each in a copy of the
layout measured from its own video (digital-twin check of the retargeting).
Reports success per clip and writes a video of the replays."""
import argparse, json, pickle, sys
import numpy as np, gymnasium as gym
sys.path.insert(0, ".")
import fruitbowl
from fruitbowl import rollout

p = argparse.ArgumentParser()
p.add_argument("plans")
p.add_argument("--video")
p.add_argument("--out", default="results/replay_session.json")
args = p.parse_args()

plans = pickle.load(open(args.plans, "rb"))
layouts = [dict(bowl=pl["bowl_xy"], fruits=pl["fruits_xy"], target=pl["target"], instruction=pl["instruction"] or None)
           for pl in plans]
for l in layouts:
    if l["instruction"] is None: del l["instruction"]
env = gym.make("FruitToBowl-v1", num_envs=len(plans), obs_mode="state", control_mode="pd_ee_pose",
               render_mode="rgb_array" if args.video else None, sim_backend="physx_cuda")
success, lengths, _ = rollout.run_plans(env, plans, layouts)
res = {pl["clip"]: bool(s) for pl, s in zip(plans, success)}
print(json.dumps(res, indent=1)); print("success", np.mean(success))
json.dump(dict(per_clip=res, success=float(np.mean(success))), open(args.out, "w"), indent=1)
