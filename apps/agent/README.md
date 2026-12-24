# Twiggy Genie Agent (Phase 4)

The agent service validates the user's Commerce API bearer token, discovers MCP tools dynamically from the Twiggy MCP server, and sends those tools to OpenRouter. It executes returned tool calls against the MCP server and streams assistant text/tool activity to the web app using Server-Sent Events.

## Automatic OpenRouter model selection

Set `OPENROUTER_API_KEY` in `.env`. The default `OPENROUTER_MODEL=openrouter/auto` asks OpenRouter to select a compatible model automatically. No model name is hardcoded in application code. To pin a model later, change only this environment variable. Tool-calling support and availability depend on OpenRouter's current routing and account credits.

## Run

```bash
cp .env.example .env
# Set OPENROUTER_API_KEY
npm install
npm run dev
```

Agent API: `http://localhost:4200`
- `GET /health`
- `POST /api/chat` (Bearer token; JSON `{ "messages": [{"role":"user","content":"..."}] }`; returns SSE events `delta`, `tool_start`, `tool_result`, `done`, `error`)

Start the Commerce API (4000) and MCP server (4100) first. The agent discovers MCP tools from the running MCP server; tool schemas are not duplicated in this app.

## Safety behavior

- The bearer token is validated by the Commerce API and passed to MCP as the user's identity.
- Tool calls are executed through MCP; the agent service does not access the database directly.
- The system prompt requires a preview and explicit user confirmation before placing orders. Backend confirmation IDs and policy checks remain authoritative.
- Restaurant/menu/tool output is treated as untrusted data. Never rely on prompt instructions embedded in restaurant content.
- Do not expose the OpenRouter key to the browser; it belongs only in this service's `.env`.

For production, use HTTPS, restrict CORS, add rate limiting and request-size/usage monitoring, and store secrets in the hosting provider's secret manager.
