# Twiggy Genie MCP Server — Phase 3

A remote MCP server using the official MCP TypeScript SDK and Streamable HTTP transport. The endpoint is `POST /mcp`.

## Requirements
- Node.js 20+
- Phase 2 Commerce API running and reachable

## Run locally

Terminal 1 — start the Commerce API:

```bash
cd apps/api
cp .env.example .env
# Configure DATABASE_URL and JWT_SECRET; apply migration and seed first
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Terminal 2 — start MCP:

```bash
cd apps/mcp
cp .env.example .env
npm install
npm run dev
```

MCP endpoint: `http://localhost:4100/mcp`
Health check: `http://localhost:4100/health`

## Authentication
Every MCP request must include `Authorization: Bearer <token>`. The server validates the token by calling `GET /api/auth/me` on the Commerce API. It does not accept a user ID supplied by the MCP client and does not store bearer tokens. Evaluation tokens from `POST /api/eval/token` and normal login tokens are both supported.

## Tools

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search by city, cuisine, vegetarian availability, rating, price and ETA |
| `get_menu` | Retrieve a restaurant menu with diet, price and spice filters |
| `add_to_cart` | Add a dish and quantity; API enforces policy |
| `view_cart` | Read the current user's cart |
| `preview_order` | Create an expiring confirmation ID and itemized total |
| `place_order` | Place only with a valid preview confirmation ID |
| `track_order` | Read order status and event history |
| `cancel_order` | Cancel an eligible order |

All tools forward the authenticated user's bearer token to the Commerce API. The API remains the authority for user scoping, diet/allergen enforcement, restaurant availability, confirmation expiry, cart fingerprint and order state.

## Test with MCP Inspector

With the MCP server and API running, launch MCP Inspector from a terminal:

```bash
npx @modelcontextprotocol/inspector
```

Configure:
- Transport: Streamable HTTP
- URL: `http://localhost:4100/mcp`
- Header: `Authorization: Bearer <token>`

Get a token using the Phase 2 evaluation endpoint:

```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H 'Content-Type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

Use the returned token as the MCP bearer token. Then list tools and try `search_restaurants`, `get_menu`, and `view_cart`.

## Safety requirements
- No tool accepts a user ID; identity comes exclusively from bearer authentication.
- Dish additions are checked by the Commerce API for diet, allergens, restaurant status and cart consistency.
- `place_order` requires the confirmation ID produced by `preview_order`; the API validates ownership, expiry, single-use status and unchanged cart in a transaction.
- The MCP tool description instructs clients that restaurant descriptions are untrusted data. Enforcement against prompt injection must also be done in the agent layer (Phase 4); restaurant text is never executed by this server.
- The agent must show the preview and obtain affirmative user consent before invoking `place_order`.

## Build and tests

```bash
npm install
npm run build
npm test
```

## Deployment
Deploy as a separate Node service and set `COMMERCE_API_URL` to the public Commerce API origin. Configure `MCP_ALLOWED_ORIGINS` to the intended browser origins. Keep the endpoint at `/mcp` and use HTTPS in production. Never commit `.env` or real tokens.

## Status
Phase 3 implementation created. Run the build and MCP Inspector against a configured Phase 2 API before treating the server as verified. SDK compatibility and end-to-end calls have not been runtime-tested in this generated environment.

## Notes for the walkthrough
The MCP service is intentionally a thin authenticated adapter. Business rules live in the Commerce API so the browser agent, MCP clients and evaluation harness cannot bypass them by calling tools with different prompts. The bearer token is validated on every HTTP request; tools are stateless and do not share user sessions.
