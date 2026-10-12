"""Train the world-model ensemble and test it as a learned simulator.

Test (held-out human plans, new layouts): roll every plan out open-loop from
its first state and compare with what the physics simulator did:
  - final fruit position error, against a 'fruit follows the plan' reference
    (the fruit ends wherever the plan releases it if a grasp was planned);
  - success prediction: accuracy and ROC AUC (probability = fraction of
    ensemble members predicting success);
  - trust: does ensemble disagreement flag the predictions that are wrong?
"""
import argparse, json, sys
from pathlib import Path
import numpy as np, torch
sys.path.insert(0, ".")
from fruitbowl import worldmodel as W

p = argparse.ArgumentParser()
p.add_argument("--data", default=str(Path.home()/"data/fruitbowl/wm"))
p.add_argument("--epochs", type=int, default=30)
p.add_argument("--horizon", type=int, default=8)
p.add_argument("--out", default=str(Path.home()/"data/fruitbowl/wm/model.pt"))
p.add_argument("--results", default="results/worldmodel.json")
p.add_argument("--no-attach", action="store_true", help="plain MLP ensemble (no attachment gate)")
args = p.parse_args()

load = lambda split: {k: v for k, v in np.load(Path(args.data)/f"{split}.npz").items()}
tr, te = load("train"), load("test")
print("train", tr["state"].shape, "success", tr["success"].mean().round(3), "| test", te["state"].shape, "success", te["success"].mean().round(3))
model = W.Ensemble(attach=not args.no_attach)
W.train(model, torch.as_tensor(tr["state"], dtype=torch.float32), torch.as_tensor(tr["action"], dtype=torch.float32),
        epochs=args.epochs, horizon=args.horizon)
torch.save(model.state_dict(), args.out)


def auc(score, label):
    order = np.argsort(score); r = np.empty(len(score)); r[order] = np.arange(1, len(score)+1)
    pos = label.astype(bool); n1, n0 = pos.sum(), (~pos).sum()
    return float((r[pos].sum() - n1*(n1+1)/2)/(n1*n0)) if n1 and n0 else float("nan")


model.eval()
dev = next(model.parameters()).device
S = torch.as_tensor(te["state"], dtype=torch.float32, device=dev)
A = torch.as_tensor(te["action"], dtype=torch.float32, device=dev)
pred = model.rollout(S[:, 0], A)                                    # (M, B, T+1, 22)
released = (A[:, -1, 5] > 0).expand(pred.shape[0], -1)
p_success = W.success_from_state(pred[:, :, -1], released).float().mean(0).cpu().numpy()
y = te["success"].astype(bool)
# Members can disagree on discrete outcomes (held / dropped); the median member is
# a better point prediction than the blurred mean.
final_err = (pred[:, :, -1, W.FRUIT].median(0).values - S[:, -1, W.FRUIT]).norm(dim=-1).cpu().numpy()
spread = pred[:, :, -1, W.FRUIT].std(0).norm(dim=-1).cpu().numpy()
# Reference: the fruit ends where the plan's last commanded position is, if the plan
# ever closed the gripper near it; otherwise it stays put.
grasped_plan = ((A[:, :, :3] - S[:, :1, W.FRUIT]).norm(dim=-1) < 0.02).any(1) & (A[:, :, 5] < 0).any(1)
release_idx = (A[:, :, 5] < 0).float().cumsum(1).argmax(1)
ref_final = torch.where(grasped_plan[:, None], A[torch.arange(len(A)), release_idx, :3] - torch.tensor([0, 0, 0.1], device=dev), S[:, 0, W.FRUIT])
ref_err = (ref_final - S[:, -1, W.FRUIT]).norm(dim=-1).cpu().numpy()
correct = (p_success > 0.5) == y
# Same success rule applied to the reference's final fruit position.
ref_state = S[:, -1].clone(); ref_state[:, W.FRUIT] = ref_final
ref_success = W.success_from_state(ref_state, A[:, -1, 5] > 0).cpu().numpy()
q = np.quantile(spread, 0.8)
res = dict(test_episodes=int(len(y)), test_success_rate=float(y.mean()),
           final_fruit_err_cm=dict(world_model=float(np.median(final_err)*100), plan_follow_reference=float(np.median(ref_err)*100)),
           success_prediction=dict(accuracy=float(correct.mean()), auc=auc(p_success, y), majority_baseline=float(max(y.mean(), 1 - y.mean())),
                                   plan_follow_reference_accuracy=float((ref_success == y).mean())),
           trust=dict(accuracy_most_confident_80pct=float(correct[spread <= q].mean()), accuracy_least_confident_20pct=float(correct[spread > q].mean()),
                      spread_error_spearman=float(np.corrcoef(np.argsort(np.argsort(spread)), np.argsort(np.argsort(final_err)))[0, 1])))
print(json.dumps(res, indent=1))
Path("results").mkdir(exist_ok=True)
json.dump(res, open(args.results, "w"), indent=1)
np.savez_compressed(Path(args.data)/"test_predictions.npz", p_success=p_success, success=y, final_err=final_err, spread=spread,
                    pred_mean=pred.mean(0).cpu().numpy(), plan=te["plan"])
