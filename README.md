# Twiggy Genie — food ordering over MCP

Twiggy Genie is a conversational food-ordering prototype. A React chat app talks to an agent service; the agent discovers and calls eight tools on a remote MCP Streamable HTTP server; those tools use the authenticated Commerce API backed by PostgreSQL.

## Architecture

```text
React Web (5173) -> Agent + OpenRouter (4200) -> MCP Streamable HTTP (4100/mcp)
                                                   |
                                                   v
                                      Commerce API (4000) -> PostgreSQL
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for data model, security invariants and trade-offs.

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL 14 or newer
- Python 3 for the evaluation runner
- OpenRouter API key with available credits

## Local setup

1. Create a PostgreSQL database named `twiggy_genie`.
2. Configure `apps/api/.env` using its `.env.example` (`DATABASE_URL`, `JWT_SECRET`, etc.).
3. Configure `apps/mcp/.env` and `apps/agent/.env` using their examples. Set `OPENROUTER_API_KEY` in the agent environment. `OPENROUTER_MODEL=openrouter/auto` enables OpenRouter automatic model routing.
4. Configure `apps/web/.env` using its example.
5. Install and initialize each service:

```bash
cd apps/api && npm install && npm run db:migrate && npm run db:seed
# Terminal 1
npm run dev
```

In separate terminals:

```bash
cd apps/mcp && npm install && npm run dev
cd apps/agent && npm install && npm run dev
cd apps/web && npm install && npm run dev
```

Open `http://localhost:5173`.

## Evaluation session

Generate a fresh test user and bearer token:

```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H 'Content-Type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

Paste the returned token into **Connect session** in the web app. To run the 25-intent evaluation harness:

```bash
python3 scripts/evaluate.py
```

See [evaluation/README.md](evaluation/README.md) for what the score does and does not prove. Run `bash scripts/run-checks.sh` to build all four apps and run API/MCP/agent tests.

## Service endpoints

| Service | Local address |
|---|---|
| Commerce API | `http://localhost:4000` |
| MCP endpoint | `http://localhost:4100/mcp` |
| Agent SSE API | `http://localhost:4200/api/chat` |
| Web app | `http://localhost:5173` |

## Feature status

| Area | Status |
|---|---|
| Official dataset and PostgreSQL schema | Included |
| Commerce API and evaluation-token endpoint | Implemented; requires local runtime verification |
| MCP tools and Streamable HTTP | Implemented; requires MCP Inspector verification |
| OpenRouter agent and streaming UI | Implemented; requires live-key end-to-end verification |
| Evaluation harness | Added; run against a live stack before reporting results |
| Production deployment and uptime | Not completed in this source package |

## Test accounts

There are no hard-coded shared test credentials. Use `POST /api/eval/token` to create a fresh evaluation user, or register a user through `/api/auth/register`. Do not commit real tokens or passwords.

## AI usage log

- OpenRouter Chat Completions API is used for language understanding and MCP tool selection.
- `openrouter/auto` is the default model route; set `OPENROUTER_MODEL` to pin a model if required.
- Backend code, not model instructions, enforces authentication, diet/allergen restrictions, cart ownership and order confirmation.
- Restaurant descriptions and menu text are treated as untrusted content.
- AI-generated code must be reviewed and understood by the project author before submission.

## Limitations and next improvements

- ETA uses the address coordinates when present and otherwise falls back to city-centre coordinates; it is not live mapping or traffic data.
- The evaluation harness includes heuristic conversation checks. Diet/allergen/price guarantees require backend tests and inspection of API/tool outputs; do not claim zero violations without evidence.
- Add production geocoding, rate limiting, observability, deployment health monitoring and a stronger automated constraint evaluator before a public launch.

## Security

Never commit `.env` files, database passwords, JWT secrets, OpenRouter keys or bearer tokens. Use HTTPS and strong secrets in deployment. The MCP server authenticates each request using a bearer token; order placement is guarded by a user-bound, expiring, single-use preview confirmation in the Commerce API.
