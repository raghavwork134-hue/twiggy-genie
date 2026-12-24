# Evaluation

Run at least 25 official sample intents against the running application:

```bash
python3 scripts/evaluate.py
```

Optional environment variables: `COMMERCE_API_URL`, `AGENT_API_URL`, and `EVAL_LIMIT` (default 25).

The runner creates a fresh evaluation user for each case through `POST /api/eval/token`, sends the request through the Agent SSE endpoint, records tool-call count, elapsed latency, assistant output, and provider-reported cost when available. It writes `evaluation/latest-results.json`.

**Interpretation:** the conversation-level success score is heuristic, not a formal proof of diet/allergen/price safety. Those invariants must be checked in backend policy tests and by inspecting the tool/API outputs. `constraint_violations` is deliberately not reported as zero when the harness cannot prove it. Do not publish fabricated evaluation numbers; run this script against the deployed build and include the generated report.
