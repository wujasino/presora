# Product follow-ups

These are the remaining recommendations from the Presora/ElevenLabs comparison. They are intentionally recorded for a later implementation pass and are not part of the current changes.

## 1. Measure whether recommended changes work

- Persist action-plan steps and completion state per account and analysis.
- After a change is made, rerun the same versioned question set used for the baseline scan.
- Show before/after answers and score changes by model, including scan dates and models that did not return results.
- Do not imply that a score change was caused by an action unless the product can establish that relationship.

## 2. Strengthen quality gates and operational evidence

- Make lint, unit tests, and critical end-to-end flows required checks before deployment.
- Add a curated AI-response evaluation set that checks answer completeness, score consistency, and citation handling without treating model-generated scores as ground truth.
- Track scan latency, provider failure rate, partial-result rate, and cost per completed scan.
- Surface incomplete scans and provider outages clearly in the product and operational dashboards.
