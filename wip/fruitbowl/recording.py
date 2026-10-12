"""From the person's phone clips to object-relative plans (same format as
egodex.human_plans), using the calibrated table frame, which is also the
simulator's frame (origin at the work rectangle's centre).

Per session: `calib` gives the camera intrinsics and table pose (ChArUco)
and appearance prototypes for the three fruits (fixed order in that clip).
Per clip: spoken instruction -> target fruit; first still frames -> layout of
bowl and fruits; WiLoR hand keypoints -> pinch path, aperture, yaw in the
table frame; aperture -> grasp and release.
"""
import json, subprocess
from pathlib import Path
import numpy as np
from fruitbowl import perception, handtrack, retarget


def video_info(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height,r_frame_rate,nb_frames:stream_side_data=rotation", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True).stdout
    s = json.loads(out)["streams"][0]
    num, den = map(int, s["r_frame_rate"].split("/"))
    return dict(width=s["width"], height=s["height"], fps=num/den)


def read_frames(path, fps=30, width=1920):
    """Decode at a fixed frame rate and width (ffmpeg applies the phone's rotation flag)."""
    info = video_info(path)
    probe = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-frames:v", "1", "-vf", f"scale={width}:-2",
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    H = len(probe)//(width*3)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps},scale={width}:-2",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, width, 3), fps


def calibrate_session(calib_path, detector):
    frames, fps = read_frames(calib_path)
    calib = perception.calibrate(list(frames[:int(3*fps):int(fps//2)]))
    protos = detector.prototypes_from_calib(frames[-int(fps)], calib=calib)
    return calib, protos


def plan_from_clip(path, calib, protos, detector, tracker, target=None, transcribe=True):
    frames, fps = read_frames(path)
    instruction = perception.transcribe(path) if transcribe else ""
    spoken = perception.target_from_text(instruction)
    target = spoken or target
    # Layout from a still frame before the hand moves (the clip starts with 2 s of stillness).
    still = frames[int(0.5*fps)]
    det = detector(still, prototypes=protos)
    loc = perception.locate(det, calib)
    # Hand: camera-frame keypoints -> table frame.
    kp = handtrack.track(frames, calib["K"], tracker, side="right")
    kp_t = perception.camera_to_table(kp, calib)
    thumb, index = kp_t[:, handtrack.THUMB_TIP], kp_t[:, handtrack.INDEX_TIP]
    both, info = retarget.fill_and_smooth(np.concatenate([thumb, index], 1))
    thumb, index = both[:, :3], both[:, 3:]
    pinch, aperture = (thumb + index)/2, np.linalg.norm(thumb - index, axis=1)
    g, r = retarget.find_events(pinch, aperture, fps=fps, use_aperture=True)
    fruits = ("persimmon", "pear", "mandarin")
    return dict(clip=Path(path).stem, instruction=instruction, target=fruits.index(target), target_name=target,
                spoken_target=spoken, pinch=pinch, aperture=aperture, yaw=retarget.closing_yaw(thumb, index), g=g, r=r,
                bowl_xy=loc["bowl"], fruits_xy=np.stack([loc[n] for n in fruits]), found=info["found"],
                detection_scores={n: d["score"] for n, d in det.items()}, fps=fps)
