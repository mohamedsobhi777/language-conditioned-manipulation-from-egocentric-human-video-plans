# Research record

Use three connected records: machine-readable runs, coherent Git history, and human-readable interpretations.

## Every run

Save the run ID, timestamps, exact command/configuration, Git revision and dirty status, data hashes, seeds, dependency versions, hardware, checkpoint identifier, raw metrics, runtime, and representative/failing videos. Preserve local JSON/CSV even when tracking remotely.

W&B online access is verified for [mohamedsobhi777 / humanoid-watch-predict-recover](https://wandb.ai/mohamedsobhi777/humanoid-watch-predict-recover). The Python runner defaults to offline mode; `scripts/run_baseline.sh` selects online mode using `--wandb-mode online --entity mohamedsobhi777`. Offline logging does not mean a run has reached the service. Use `wandb==0.19.11` with `click==8.1.7` to preserve the installed Isaac dependency constraints. Version data manifests and checkpoints with Artifacts and link their identifiers to runs. Do not log credentials.

## Every meaningful change

Make a coherent Git commit describing what changed and why. Record evaluation fixes explicitly because they can invalidate comparisons. Do not manufacture historical activity. Tag the verified baseline, frozen evaluation protocol, and submitted release. Large raw media and model files should have manifests/hashes in Git and separate artifact storage.

## Daily devlog: 20–30 minutes

Use `docs/devlog/YYYY-MM-DD.md` and distinguish observation from interpretation:

- Question investigated.
- Changes and linked commits/runs.
- What the evidence shows, including failures.
- What remains unverified.
- Next decision and its reason.

An agent may collect commands and summarize outputs. The human researcher should review the scientific interpretation. Never present retrospective reconstruction as an original contemporaneous note.

## Final presentation

Produce a 4–6 page report covering question, data provenance, method, protocol, results, ablations, failures, limitations, and AI assistance. Generate tables from saved metrics. Link each headline claim to an experiment.

The README should show the demo, main result, run command, and reproduction path within a short read. Include an uncut rollout and a failure example. Neither screenshots nor selected successful videos replace episode-level evaluation.

## Inspect the current evidence

`experiments/registry.csv` indexes completed development episodes, including failures, and links their local evidence and W&B run. Refresh it with `.venv/bin/python scripts/index_runs.py`. For schema 2 runs, verify state/action evidence with `.venv/bin/python scripts/verify_run.py artifacts/runs/<run-id>`. Generate an observed trajectory figure with `.venv/bin/python scripts/plot_run.py artifacts/runs/<run-id>`. These scripts operate on saved evidence without starting Isaac.
