"""Load EgoDex episodes (LeRobot v3 conversion) as frames plus ground-truth hand joints.

Ground truth is given as camera-to-world and joint-to-world 4x4 transforms.
The camera frame of this conversion is already OpenCV-style (x right, y down,
z forward): projecting with it lands the ground-truth fingertips on the hand
in the video, while the ARKit convention (-z forward) mirrors them.
"""
import subprocess
from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path.home()/"data/egodex"
JOINTS = ["Hand", "ThumbTip", "IndexFingerTip", "ThumbKnuckle", "IndexFingerKnuckle", "MiddleFingerTip",
          "MiddleFingerKnuckle", "RingFingerTip", "LittleFingerTip"]


class Task:
    def __init__(self, split="test", task="pick_place_food"):
        self.dir = ROOT/split/task
        self.data = pd.read_parquet(self.dir/"data/chunk-000/file-000.parquet")
        self.episodes = pd.read_parquet(self.dir/"meta/episodes/chunk-000/file-000.parquet")
        self.video = self.dir/"videos/observation.images.camera/chunk-000/file-000.mp4"

    def episode(self, i):
        e = self.episodes.iloc[i]
        rows = self.data[self.data.episode_index == i].sort_values("frame_index")
        mat = lambda col: np.stack([np.stack(v) for v in rows[col]]).astype(np.float64)
        cam = mat("observation.state.camera")                    # (T, 4, 4) camera -> world
        K = np.stack(rows["camera_intrinsics"].iloc[0]).astype(np.float64)
        joints = {}
        for side in ("left", "right"):
            for j in JOINTS:
                joints[f"{side}{j}"] = mat(f"observation.state.{side}{j}")[:, :3, 3]   # world positions
        return dict(task=e["tasks"][0], start=float(e["videos/observation.images.camera/from_timestamp"]),
                    n=len(rows), fps=30.0, K=K, cam=cam, joints=joints)

    def frames(self, ep, width=None):
        """Decode the episode's frames as RGB uint8 (T, H, W, 3)."""
        H, W = 1080, 1920
        scale = [] if width is None else ["-vf", f"scale={width}:-2"]
        cmd = ["ffmpeg", "-v", "error", "-ss", f"{ep['start']:.4f}", "-i", str(self.video), "-frames:v", str(ep["n"]),
               *scale, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
        raw = subprocess.run(cmd, capture_output=True, check=True).stdout
        if width is not None: W, H = width, int(round(1080*width/1920/2))*2
        frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)[:ep["n"]]
        if len(frames) < ep["n"]:   # seeking can drop the last frame; repeat it
            frames = np.concatenate([frames, np.repeat(frames[-1:], ep["n"] - len(frames), 0)])
        return frames


def to_opencv_camera(points_world, cam):
    """World points (T, 3) -> OpenCV camera frame (T, 3) given camera-to-world (T, 4, 4)."""
    R, t = cam[:, :3, :3], cam[:, :3, 3]
    return np.einsum("tji,tj->ti", R, points_world - t)       # R^T (p - t)


def project(points_cv, K):
    uv = points_cv[..., :2]/points_cv[..., 2:3]
    return uv*np.array([K[0, 0], K[1, 1]]) + np.array([K[0, 2], K[1, 2]])


def active_side(ep):
    """The hand whose index fingertip travels farther in the episode."""
    path = lambda s: np.linalg.norm(np.diff(ep["joints"][f"{s}IndexFingerTip"], axis=0), axis=1).sum()
    return max(("left", "right"), key=path)
