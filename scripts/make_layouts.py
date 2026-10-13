"""Seeded table layouts for the fruit-to-bowl recordings.

Positions are in cm from the centre of the taped 30 x 40 cm work rectangle:
+x away from the person, +y to their left. Every clip has the bowl and all
three fruits on the table; the instruction names one target fruit. Targets
are balanced (8 train and 2 held-out per fruit) and shuffled.
"""
import numpy as np

SEED = 20261011
FRUITS = ["persimmon", "pear", "mandarin"]
HALF = np.array([15.0, 20.0])          # work rectangle half-extents (cm)
BOWL_R, FRUIT_R = 9.0, 5.0             # generous radii covering a 15-18 cm bowl and a nashi pear
GAP = 3.0                              # clear space between objects (cm)

rng = np.random.default_rng(SEED)


def sample():
    while True:
        bowl = rng.uniform(-(HALF - BOWL_R), HALF - BOWL_R)
        fruits = rng.uniform(-(HALF - FRUIT_R), HALF - FRUIT_R, size=(3, 2))
        if any(np.linalg.norm(f - bowl) < BOWL_R + FRUIT_R + GAP for f in fruits): continue
        if any(np.linalg.norm(fruits[i] - fruits[j]) < 2*FRUIT_R + GAP for i in range(3) for j in range(i)): continue
        return np.round(bowl) + 0.0, np.round(fruits) + 0.0  # + 0.0 avoids printing "-0"


def rows(prefix, per_fruit):
    targets = [f for f in FRUITS for _ in range(per_fruit)]
    rng.shuffle(targets)
    for i, target in enumerate(targets, 1):
        bowl, fruits = sample()
        yield f"`{prefix}_{i:02d}`", target, bowl, fruits


import json, sys
fmt = lambda p: f"({p[0]:.0f}, {p[1]:.0f})"
table, targets = [], {}
for prefix, n in (("train", 8), ("heldout", 2)):
    for clip, target, bowl, fruits in rows(prefix, n):
        table.append(f"| {clip} | **{target}** | {fmt(bowl)} | " + " | ".join(fmt(f) for f in fruits) + " |")
        targets[clip.strip("`")] = target
for k in range(1, 5):                      # recovery clips reuse train_01..04
    targets[f"recover_{k:02d}"] = targets[f"train_{k:02d}"]
if "--json" in sys.argv:
    print(json.dumps(targets, indent=1))
else:
    print("| Clip | Target | Bowl | Persimmon | Pear | Mandarin |")
    print("|---|---|---|---|---|---|")
    print("\n".join(table))
