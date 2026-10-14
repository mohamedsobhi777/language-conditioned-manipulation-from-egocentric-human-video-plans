"""Log the demo-source ablation (no human / EgoDex / my clips) to W&B from the result files."""
import json
import wandb
SOURCES = dict(expert="no human (scripted expert)", egodex="EgoDex video (38 clips)", mine="my video (24 clips)")
SETS = dict(random="new random layouts", heldout="my 6 held-out layouts", crowded="crowded layouts")
run = wandb.init(project="fruit-to-bowl", name="ablation-demo-source", job_type="ablation",
                 config=dict(policy="FiLM ResNet-18", demos=771, train_steps=30000, episodes_per_cell=150, train_seed=0))
t = wandb.Table(columns=["demo source", "test set", "success", "wrong fruit", "persimmon", "pear", "mandarin"])
for k, src in SOURCES.items():
    for s, label in SETS.items():
        r = json.load(open(f"results/abl_{k}_{s}.json"))["summary"]
        t.add_data(src, label, r["success"], r["wrong_fruit_in_bowl"], *[r["per_fruit"][f] for f in ("persimmon", "pear", "mandarin")])
        run.summary[f"{k}/{s}"] = r["success"]
wandb.log({"ablation": t, "success_by_source": wandb.plot.bar(
    wandb.Table(data=[[f"{SOURCES[k]} · {SETS[s]}", json.load(open(f"results/abl_{k}_{s}.json"))["summary"]["success"]]
                      for s in SETS for k in SOURCES], columns=["cell", "success"]), "cell", "success", title="Success by demo source")})
print(run.url); run.finish()
