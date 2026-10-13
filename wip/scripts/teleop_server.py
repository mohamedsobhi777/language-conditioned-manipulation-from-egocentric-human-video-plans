"""Teleoperate the simulated Panda with the HandTeleop iPhone app and record demos.

The phone streams 21 hand joints per frame in metres (ARKit + LiDAR) over UDP.
This server runs FruitToBowl-v1 at 20 Hz in real time and shows the robot's two
cameras in a window, with the instruction on top.

Mapping (relative, with a clutch, like a surgical robot):
  - position: while engaged, the gripper target moves by the hand's displacement
    since engaging (thumb-index midpoint, smoothed, in a table frame aligned with
    where the phone was looking when you engaged), times --scale (default 2, so the
    whole table fits in the phone's view). When the hand leaves the phone's view the
    robot holds still; when it comes back, anywhere, control resumes from there;
  - yaw: off by default (y toggles): the change of the knuckle line's heading;
  - gripper: closed while thumb and index tips are less than 3 cm apart (open above 5 cm).

Keys (in the window):
  space  engage / disengage the clutch (disengage to re-centre your hand)
  y      toggle yaw control
  r      new episode: new layout and instruction, recording starts
  s      save the episode now      d  discard it and reset      q  quit
An episode is saved automatically 1.5 s after the task succeeds.

Episodes are written in the same format as the generated demos (ep_XXXXX.npz with
state/action/instruction/target at 10 Hz, plus _base.mp4 and _hand.mp4), and the
raw phone packets of each episode go to ep_XXXXX_phone.jsonl.

--replay FILE feeds a recorded packet log instead of the phone (for testing), and
--headless writes the view to --video instead of opening a window.
"""
import argparse, json, socket, sys, time
from pathlib import Path
import cv2, imageio, numpy as np, torch, gymnasium as gym
sys.path.insert(0, ".")
import fruitbowl
from fruitbowl import rollout
from fruitbowl.env import FRUITS
from fruitbowl.expert import BASE

p = argparse.ArgumentParser()
p.add_argument("--port", type=int, default=9876)
p.add_argument("--out", default=str(Path.home()/"data/fruitbowl/demos_teleop"))
p.add_argument("--scale", type=float, default=2.0, help="robot metres per hand metre")
p.add_argument("--smooth", type=float, default=0.35, help="weight of the new hand sample in the exponential filter")
p.add_argument("--seed", type=int, default=900_000)
p.add_argument("--max-seconds", type=float, default=60)
p.add_argument("--replay", help="jsonl of recorded packets (teleop_receiver.py --save) instead of the phone")
p.add_argument("--headless", action="store_true")
p.add_argument("--video", help="headless: mp4 of the view")
p.add_argument("--auto-engage", action="store_true", help="engage the clutch on the first hand (for --replay)")
args = p.parse_args()

HZ, RECORD_EVERY = 20, 2                  # control at 20 Hz, record at 10 Hz like the generated demos
WRIST, THUMB_TIP, INDEX_MCP, INDEX_TIP, LITTLE_MCP = 0, 4, 5, 8, 17
CLOSE_AT, OPEN_AT = 0.03, 0.05
WORKSPACE_LO, WORKSPACE_HI = np.array([-0.30, -0.30, 0.015]), np.array([0.30, 0.30, 0.40])   # TCP, world frame


# ---- phone input -------------------------------------------------------------
class Phone:
    """Latest packet from the app (UDP), or from a recorded log replayed in real time."""

    def __init__(self):
        self.last, self.packets, self.uv = None, [], None
        if args.replay:
            self.log = [json.loads(l) for l in open(args.replay)]
            self.t0, self.i = time.time(), 0
        else:
            self.sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            self.sock.bind(("0.0.0.0", args.port)); self.sock.setblocking(False)

    def poll(self):
        if args.replay:
            now = time.time() - self.t0
            while self.i < len(self.log) and self.log[self.i]["recv"] - self.log[0]["recv"] <= now:
                self.last = self.log[self.i]; self.packets.append(self.last); self.i += 1
            return self.last
        while True:
            try: data, _ = self.sock.recvfrom(65535)
            except BlockingIOError: return self.last
            self.last = dict(recv=time.time(), **json.loads(data)); self.packets.append(self.last)

    def hand(self, msg):
        """(21, 3) joints in ARKit world (y up) of the one tracked hand, or None. The app's
        left/right label is wrong in a few % of frames, so it is ignored."""
        if not msg or not msg["hands"]: return None
        h = max(msg["hands"], key=lambda h: h["conf"])
        xyz = np.array([j if j is not None else [np.nan]*3 for j in h["xyz"]], float)
        if np.isnan(xyz[[WRIST, THUMB_TIP, INDEX_MCP, INDEX_TIP, LITTLE_MCP]]).any(): return None
        T = np.array(msg["T"]).reshape(4, 4).T                             # camera-to-world, ARKit
        cam = xyz*np.array([1, -1, -1])                                    # OpenCV camera -> ARKit camera
        uv = np.array(h["uv"])[[THUMB_TIP, INDEX_TIP], :2].mean(0)/np.array(msg["size"])   # pinch point, 0..1 in the image
        self.uv = uv
        return cam @ T[:3, :3].T + T[:3, 3]


def table_axes(msg):
    """Rows: robot +x (away from you: the phone's viewing direction, levelled), +y (left), +z (up), in ARKit world."""
    T = np.array(msg["T"]).reshape(4, 4).T
    fwd = -T[:3, 2]; fwd[1] = 0; fwd /= np.linalg.norm(fwd)
    up = np.array([0, 1.0, 0])
    return np.stack([fwd, np.cross(up, fwd), up])


def heading(J, A):
    """Heading (rad) of the knuckle line, index -> little MCP, seen from above in the table frame."""
    d = A @ (J[LITTLE_MCP] - J[INDEX_MCP])
    return np.arctan2(d[1], d[0])


# ---- simulator -----------------------------------------------------------------
from mani_skill.utils import sapien_utils
TOP = dict(pose=sapien_utils.look_at(eye=[-0.12, 0, 0.85], target=[0.0, 0, 0]), width=320, height=320, fov=np.deg2rad(40))
env = gym.make("FruitToBowl-v1", num_envs=1, obs_mode="rgb", control_mode="pd_ee_pose", robot_uids="panda_wristcam",
               sim_backend="physx_cpu", render_mode="rgb_array", human_render_camera_configs=TOP)
u = env.unwrapped
out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
n_saved = len(list(out.glob("ep_*.npz")))
phone = Phone()
episode_seed = args.seed + n_saved


def reset():
    global episode_seed
    env.reset(seed=episode_seed); episode_seed += 1
    rollout.settle(env)
    s = rollout.robot_state(u)[0].cpu().numpy()
    return dict(target=s[:3] + BASE.numpy(), yaw=float(0.5*np.arctan2(s[4], s[3])), grip=1.0, rec=dict(state=[], action=[], base=[], hand=[]),
                start=time.time(), packets_from=len(phone.packets), success_at=None, steps=0)


def save(ep):
    global n_saved
    if not ep["rec"]["state"]: return
    name = f"ep_{n_saved:05d}"
    rec = {k: np.stack(v) for k, v in ep["rec"].items()}
    np.savez_compressed(out/f"{name}.npz", state=rec["state"], action=rec["action"], instruction=u.instructions[0],
                        plan="teleop", target=int(u.target[0]), success=bool(ep["success_at"] is not None))
    imageio.mimwrite(out/f"{name}_base.mp4", rec["base"], fps=HZ//RECORD_EVERY, quality=8, macro_block_size=1)
    imageio.mimwrite(out/f"{name}_hand.mp4", rec["hand"], fps=HZ//RECORD_EVERY, quality=8, macro_block_size=1)
    with open(out/f"{name}_phone.jsonl", "w") as f:
        for m in phone.packets[ep["packets_from"]:]: f.write(json.dumps(m) + "\n")
    n_saved += 1
    print(f"saved {name}: {len(rec['state'])} frames, '{u.instructions[0]}', success={ep['success_at'] is not None}", flush=True)


def view(o, ep, status, uv):
    """Robot cameras (recorded), a top-down view and where the hand is in the phone's image (display only)."""
    base = cv2.resize(o["base_camera"]["rgb"][0].cpu().numpy(), (640, 640), interpolation=cv2.INTER_NEAREST)
    hand = cv2.resize(o["hand_camera"]["rgb"][0].cpu().numpy(), (320, 320))
    top = env.render()[0].cpu().numpy()
    canvas = np.full((680, 1300, 3), 24, np.uint8)
    canvas[40:680, 0:640] = base; canvas[40:360, 650:970] = hand; canvas[40:360, 975:1295] = top
    img = cv2.cvtColor(canvas, cv2.COLOR_RGB2BGR)
    cv2.putText(img, u.instructions[0], (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    cv2.putText(img, "wrist camera", (655, 378), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (160, 160, 160), 1)
    cv2.putText(img, "top view", (980, 378), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (160, 160, 160), 1)
    for i, line in enumerate(status):
        cv2.putText(img, line, (655, 420 + 28*i), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 230, 200), 1)
    # Phone-view indicator: the frame of the phone's image and the pinch point in it.
    x0, y0, w, h = 990, 420, 280, 210
    cv2.rectangle(img, (x0, y0), (x0 + w, y0 + h), (120, 120, 120), 1)
    cv2.putText(img, "your hand in the phone's view", (x0, y0 - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (160, 160, 160), 1)
    if uv is not None:
        edge = min(uv[0], 1 - uv[0], uv[1], 1 - uv[1]) < 0.12
        cv2.circle(img, (int(x0 + uv[0]*w), int(y0 + uv[1]*h)), 9, (60, 60, 230) if edge else (90, 220, 90), -1)
    return img


ep, engaged, ref, frames, use_yaw, smooth_pt = reset(), False, None, [], False, None
print(f"saving to {out} ({n_saved} episodes there). Keys: space clutch, r new, s save, d discard, q quit", flush=True)
while True:
    t_step = time.time()
    msg = phone.poll()
    J = phone.hand(msg)
    if args.auto_engage and not engaged and J is not None: engaged, ref = True, None
    if J is None:
        ref, smooth_pt = None, None            # hand left the view: hold still, re-anchor when it is back
        phone.uv = None
    if engaged and J is not None:
        raw = (J[THUMB_TIP] + J[INDEX_TIP])/2
        smooth_pt = raw if smooth_pt is None else (1 - args.smooth)*smooth_pt + args.smooth*raw
        pinch_pt = smooth_pt
        if ref is None:   # (re-)engaging: remember where the hand and the robot target are now
            A = table_axes(msg)
            ref = dict(A=A, hand=pinch_pt, head=heading(J, A), target=ep["target"].copy(), yaw=ep["yaw"])
        A = ref["A"]
        ep["target"] = np.clip(ref["target"] + args.scale*(A @ (pinch_pt - ref["hand"])), WORKSPACE_LO, WORKSPACE_HI)
        if use_yaw:
            dyaw = np.remainder(heading(J, A) - ref["head"] + np.pi, 2*np.pi) - np.pi
            ep["yaw"] = ref["yaw"] + dyaw
        else:                                   # keep the yaw; re-reference so turning it back on does not jump
            ref["head"], ref["yaw"] = heading(J, A), ep["yaw"]
        aperture = np.linalg.norm(J[THUMB_TIP] - J[INDEX_TIP])
        if aperture < CLOSE_AT: ep["grip"] = -1.0
        elif aperture > OPEN_AT: ep["grip"] = 1.0
    if not engaged: ref, smooth_pt = None, None
    # Command: move at most 2.5 cm per step towards the target (as the scripted expert does).
    s = rollout.robot_state(u)[0].cpu().numpy()
    tcp = s[:3] + BASE.numpy()
    step = ep["target"] - tcp
    step *= min(1.0, 0.025/max(np.linalg.norm(step), 1e-9))
    a6 = np.r_[tcp + step - BASE.numpy(), np.cos(2*ep["yaw"]), np.sin(2*ep["yaw"]), ep["grip"]].astype(np.float32)
    if ep["steps"] % RECORD_EVERY == 0:
        o = u.get_obs()["sensor_data"]
        ep["rec"]["state"].append(s); ep["rec"]["action"].append(a6)
        ep["rec"]["base"].append(o["base_camera"]["rgb"][0].cpu().numpy()); ep["rec"]["hand"].append(o["hand_camera"]["rgb"][0].cpu().numpy())
    obs, r, term, trunc, info = env.step(rollout.to_env_action(torch.tensor(a6[None]), u.device))
    ep["steps"] += 1
    if bool(info["success"][0]) and ep["success_at"] is None: ep["success_at"] = time.time()
    if not bool(info["success"][0]) and ep["success_at"] is not None and time.time() - ep["success_at"] < 1.5: ep["success_at"] = None
    elapsed = time.time() - ep["start"]
    status = [f"clutch: {'ENGAGED' if engaged else 'free (space)'}", f"hand: {'tracked' if J is not None else 'not seen'}",
              f"gripper: {'closed' if ep['grip'] < 0 else 'open'}", f"yaw control: {'on' if use_yaw else 'off (y)'}",
              f"time: {elapsed:4.1f} s", f"saved: {n_saved}",
              "SUCCESS" if ep["success_at"] else ""]
    img = view(u.get_obs()["sensor_data"], ep, status, phone.uv)
    if args.headless:
        if args.video and ep["steps"] % 2 == 0: frames.append(img[..., ::-1])
        key = -1
        if args.replay and phone.i >= len(phone.log): key = ord("q")
    else:
        cv2.imshow("teleop", img); key = cv2.waitKey(1) & 0xFF
    done = ep["success_at"] is not None and time.time() - ep["success_at"] > 1.5
    if key == ord(" "): engaged = not engaged
    if key == ord("y"): use_yaw = not use_yaw
    if key == ord("s") or done: save(ep); ep, ref = reset(), None; engaged = False
    elif key == ord("d") or key == ord("r") or elapsed > args.max_seconds:
        if elapsed > args.max_seconds: print("time limit, discarded", flush=True)
        ep, ref = reset(), None; engaged = False
    if key == ord("q"): break
    time.sleep(max(0.0, 1/HZ - (time.time() - t_step)))
if args.video and frames: imageio.mimwrite(args.video, frames, fps=10)
print(f"done: {n_saved} episodes in {out}")
