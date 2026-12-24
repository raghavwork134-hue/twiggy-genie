# Deployment checklist

Deploy four services (or combine API/MCP/agent only if their environment and routing remain isolated):

1. PostgreSQL managed database; run `apps/api` migrations and seed exactly once.
2. Commerce API service from `apps/api`, start `npm run build && npm start` after install/build. Set `DATABASE_URL`, `JWT_SECRET`, and other required API variables from `.env.example`.
3. MCP service from `apps/mcp`; set `COMMERCE_API_URL`, `MCP_ALLOWED_ORIGINS`, `PORT`, and `NODE_ENV`. Expose `/mcp` over HTTPS.
4. Agent service from `apps/agent`; set `COMMERCE_API_URL`, `MCP_SERVER_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL=openrouter/auto`, `WEB_ORIGIN`, and `PORT`.
5. Web static site from `apps/web`; set `VITE_AGENT_API_URL` and `VITE_COMMERCE_API_URL` to public HTTPS URLs at build time.

Before submission, verify all `/health` endpoints, connect MCP Inspector to the deployed `/mcp` endpoint with a valid bearer token, complete a preview-confirm-place flow, verify the cart is user-scoped, and run `python3 scripts/evaluate.py` against deployed URLs. Keep the live URLs available through the competition's required retention date. Configure platform-specific health checks and logs; do not assume free-tier services remain awake or available.

No live deployment is included or claimed by this repository. Actual deployment requires the user's hosting accounts, environment secrets and explicit deployment actions.
