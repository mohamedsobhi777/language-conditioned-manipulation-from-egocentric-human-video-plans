"""Log a session's results to Weights & Biases: training curve, closed-loop evaluation,
per-clip processing and replay, and rollout videos. Reads only files already written
(run log, result JSONs, videos), so it can run after the fact.

  python scripts/log_wandb.py --session ~/data/session2 --name session2-film
"""
import argparse, json, re
from pathlib import Path
import wandb

p = argparse.ArgumentParser()
p.add_argument("--session", required=True)
p.add_argument("--name", required=True)
p.add_argument("--project", default="fruit-to-bowl")
p.add_argument("--prefix", default="film_session2", help="result files results/<prefix>_{val,random,heldout,paraphrase}.json")
p.add_argument("--replay", default="results/session2_replay.json")
p.add_argument("--run-id", help="update this existing run instead of starting a new one")
args = p.parse_args()
S, R = Path(args.session).expanduser(), Path("results")
load = lambda f: json.load(open(f))
summ = lambda f: load(f).get("summary", load(f))
held = load(S/"processed/heldout_layouts.json")
session = load(S/"processed/session.json")

run = wandb.init(project=args.project, name=args.name, job_type="train-eval", id=args.run_id, resume="allow" if args.run_id else None, config=dict(
    policy="FiLM ResNet-18 (both cameras), MLP head, 10-step action chunks, execute 5",
    train_steps=30000, batch=128, lr=3e-4, demos=771, demo_source="styled keyframes from my recorded clips",
    train_clips=30 - len(held), heldout_clips=[h["clip"] for h in held], camera_focal_px=session["focal_px"],
    workspace_shift_m=session["workspace_shift_m"], sim="ManiSkill3 FruitToBowl-v1, Panda, pd_ee_pose"))

# Training curve from the run log.
for line in open(S/"run.log"):
    m = re.match(r"step (\d+) loss ([\d.]+)", line)
    if m: wandb.log({"train/loss": float(m.group(2))}, step=int(m.group(1)))

# Closed-loop evaluation.
sets = dict(val="validation (random layouts)", random="new random layouts", heldout="my held-out clip layouts",
            paraphrase="unseen instruction phrasings")
table = wandb.Table(columns=["test set", "episodes", "success", "wrong fruit in bowl", "persimmon", "pear", "mandarin"])
for key, label in sets.items():
    f = R/f"{args.prefix}_{key}.json"
    if not f.exists(): continue
    s = summ(f)
    pf = s.get("per_fruit", {})
    table.add_data(label, s["episodes"], s["success"], s["wrong_fruit_in_bowl"], pf.get("persimmon"), pf.get("pear"), pf.get("mandarin"))
    run.summary[f"eval/{key}/success"] = s["success"]
    run.summary[f"eval/{key}/wrong_fruit"] = s["wrong_fruit_in_bowl"]
wandb.log({"eval/table": table})

# Per-clip processing and replay.
replay = load(args.replay)["per_clip"] if Path(args.replay).exists() else {}
clips = wandb.Table(columns=["clip", "target", "heldout", "hand found", "grasp to fruit (cm)", "release to bowl (cm)", "replay success"])
for line in open(S/"process.log"):
    m = re.match(r"(IMG_\d+) hand (\d+)% \| grasp .*? grasp-fruit ([\d.]+) cm \| release-bowl ([\d.]+) cm", line)
    if m:
        name = m.group(1)
        clips.add_data(name, session["clips"][name]["target"], name in run.config.heldout_clips, int(m.group(2))/100,
                       float(m.group(3)), float(m.group(4)), replay.get(name))
wandb.log({"clips/table": clips})
if replay: run.summary["replay/success"] = sum(replay.values())/len(replay)

for f, key in ((R/f"{args.prefix}_random.mp4", "video/policy_random_layouts"), (R/"session2_replay.mp4", "video/replay_my_clips")):
    if f.exists(): wandb.log({key: wandb.Video(str(f), format="mp4")})
print(run.url)
run.finish()
