# AI assistance and ownership

The user intends to use coding agents for implementation, simulator setup, and parts of analysis. The human researcher owns data collection, scientific decisions, review of evidence, and the final interpretation.

AI assistance is permitted by the challenge as described in the project discussion. This file documents actual assistance; it does not substitute for checking final submission requirements.

## Current assistance

- Earlier assistant-led environment installation and smoke-test artifacts are recorded in the repository.
- Codex is implementing the initial custom pushing baseline and drafting the approved research documentation.
- Claude Code (Opus 5.5) on October 9 implemented the batched scene, contact sensors, scenario splits, disturbances, `RoutePusher`, the dynamics ensemble, the planner and their tests, ran all October 9 experiments, and drafted the October 9 devlog and decisions 0001–0002. Its scientific interpretations are marked for human review.
- Documentation distinguishes planned capabilities from observed results. No model-training or benchmark result is presently claimed here.

For each substantial agent task, preserve its component scope, relevant commit/run, and verification performed. Detailed private transcripts are unnecessary for reproducibility; commands, configurations, code history, and evidence are necessary.

## Verification responsibilities

Agent-written code must be executed. Validate task success from object motion, inspect rendered output, and test evaluator failure cases. Review frame conventions, units, dataset splits, and baseline fairness explicitly. Agreement between agents is not experimental evidence.

Before submission, the researcher should be able to explain all method components, data sources, metrics, and important failures. Update this record with the actual models/tools used and their contributions; do not attribute work to a model merely because it was considered.
