"""Build the data for the local results page (site/index.html) from the result files.

Writes site/data.js (a plain script, so the page also works when opened as a file)
and copies the rollout videos into site/videos/. Run from wip/:
  python scripts/make_site.py
"""
import json, shutil
from pathlib import Path

R, SITE = Path("results"), Path("site")
POLICIES = [  # name, subtitle, result file prefix per test set, rollout video
    ("FiLM ResNet-18", "ours", "film_test_{}", "film_test_random.mp4"),
    ("SmolVLA", "450M VLA, 30k steps", "smolvla_styled_s30_{}", "smolvla_styled_s30_random.mp4"),
    ("Diffusion Policy", "lerobot, 30k steps", "diffusion_{}", "diffusion_random.mp4"),
    ("ACT", "lerobot, 30k steps", "act_{}", "act_random.mp4"),
]
SETS = {"random": "random", "heldout": "heldout_human", "paraphrase": "paraphrase"}
FRUITS = ("persimmon", "pear", "mandarin")


def summary(name):
    d = json.load(open(R/f"{name}.json"))
    return d.get("summary", d)   # older files have the summary at the top level


policies = []
(SITE/"videos").mkdir(parents=True, exist_ok=True)
for name, sub, prefix, video in POLICIES:
    sets = {}
    for key, suffix in SETS.items():
        s = summary(prefix.format(suffix))
        sets[key] = dict(success=s["success"], wrong=s["wrong_fruit_in_bowl"], episodes=s["episodes"],
                         per_fruit=[s["per_fruit"][f] for f in FRUITS])
    dst = SITE/"videos"/video
    if (R/video).exists():
        shutil.copy(R/video, dst)
    policies.append(dict(name=name, sub=sub, sets=sets, video=f"videos/{video}" if dst.exists() else None))

ablation = {k: summary(f) for k, f in (("film", "image_bc_styled_film"), ("nofilm", "image_bc_styled"))}
seeds = [summary(f)["success"] for f in ("image_bc_styled_film", "image_bc_styled_film_seed1", "image_bc_styled_film_seed2")]
data = dict(policies=policies, fruits=FRUITS,
            ablation={k: dict(success=v["success"], wrong=v["wrong_fruit_in_bowl"], episodes=v["episodes"]) for k, v in ablation.items()},
            film_seeds=seeds)
(SITE/"data.js").write_text("window.RESULTS = " + json.dumps(data, indent=1) + ";\n")
print(f"wrote {SITE/'data.js'}: {len(policies)} policies, FiLM seeds {[round(s, 3) for s in seeds]}")
