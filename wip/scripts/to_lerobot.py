"""Convert the multiplied demos (npz + mp4) into a LeRobot v3 dataset (runs on Colab).

Keys: observation.images.base (over-shoulder, 224x224), observation.images.wrist
(128x128), observation.state (6), action (6), task = the instruction.
"""
import argparse, json
from pathlib import Path
import imageio.v3 as iio, numpy as np
from lerobot.datasets.lerobot_dataset import LeRobotDataset

p = argparse.ArgumentParser()
p.add_argument("--demos", default="/content/demos_egodex")
p.add_argument("--root", default="/content/lerobot_data/fruitbowl")
p.add_argument("--repo-id", default="local/fruitbowl")
p.add_argument("--fps", type=int, default=10)
args = p.parse_args()

names6 = ["x", "y", "z", "cos2yaw", "sin2yaw", "gripper"]
features = {
    "observation.images.base": {"dtype": "video", "shape": (224, 224, 3), "names": ["height", "width", "channels"]},
    "observation.images.wrist": {"dtype": "video", "shape": (128, 128, 3), "names": ["height", "width", "channels"]},
    "observation.state": {"dtype": "float32", "shape": (6,), "names": names6},
    "action": {"dtype": "float32", "shape": (6,), "names": names6},
}
ds = LeRobotDataset.create(args.repo_id, fps=args.fps, features=features, root=args.root, robot_type="panda",
                           use_videos=True, image_writer_threads=8, vcodec="h264")
files = sorted(Path(args.demos).glob("ep_*.npz"))
for n, f in enumerate(files):
    d = np.load(f)
    base = iio.imread(f.with_name(f.stem + "_base.mp4"))
    wrist = iio.imread(f.with_name(f.stem + "_hand.mp4"))
    T = min(len(d["state"]), len(base), len(wrist))
    for t in range(T):
        ds.add_frame({"observation.images.base": base[t], "observation.images.wrist": wrist[t],
                      "observation.state": d["state"][t].astype(np.float32), "action": d["action"][t].astype(np.float32),
                      "task": str(d["instruction"])})
    ds.save_episode()
    if n % 50 == 0: print(f"{n+1}/{len(files)} episodes", flush=True)
ds.finalize()
print("done", ds.num_episodes, "episodes", ds.num_frames, "frames")
