# Deployment — Twiggy Genie

## 1. Deployment Overview

Twiggy Genie is deployed using managed hosting services for its frontend, backend services and database.

The application consists of four application services and one managed PostgreSQL database.

| Component | Hosting Platform |
|---|---|
| Web Frontend | Netlify |
| Commerce API | Render |
| MCP Server | Render |
| Agent Service | Render |
| PostgreSQL Database | Neon |

## 2. Live Deployment URLs

| Service | URL |
|---|---|
| Web Application | https://twiggy-genie-food.netlify.app/ |
| Commerce API | https://twiggy-genie-api-gqri.onrender.com |
| MCP Server | https://twiggy-genie-mcp-jh8a.onrender.com/mcp |
| Agent Service | https://twiggy-genie-agent-m3wc.onrender.com |

The frontend communicates with the Agent API, which connects to the MCP server and Commerce API to perform authenticated commerce operations.

## 3. Deployment Configuration

### 3.1 PostgreSQL Database

Use a managed PostgreSQL database such as Neon.

- Configure the database connection using `DATABASE_URL`.
- Run the database migrations from `apps/api`.
- Seed the restaurant and dish catalog exactly once for the target database.
- Ensure the deployed services use the correct database connection string.

### 3.2 Commerce API

Deploy the Commerce API from `apps/api`.

**Build and start commands:**

```bash
npm run build
npm start
```

Configure the required environment variables using the values documented in `apps/api/.env.example`.

Important variables include:

- `DATABASE_URL`
- `JWT_SECRET`
- Other API-specific configuration variables.

The Commerce API handles authentication, restaurant and menu discovery, cart management, order preview, order placement, tracking and cancellation.

### 3.3 MCP Server

Deploy the MCP service from `apps/mcp`.

Configure the following environment variables:

- `COMMERCE_API_URL`
- `MCP_ALLOWED_ORIGINS`
- `PORT`
- `NODE_ENV`

Expose the MCP endpoint over HTTPS at:

`/mcp`

The MCP server provides authenticated Streamable HTTP access to the commerce tools.

### 3.4 Agent Service

Deploy the Agent service from `apps/agent`.

Configure the following environment variables:

- `COMMERCE_API_URL`
- `MCP_SERVER_URL`
- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL=openrouter/auto`
- `WEB_ORIGIN`
- `PORT`

The Agent service validates user authentication, communicates with the MCP server, uses OpenRouter for AI-powered interactions and streams responses to the frontend using Server-Sent Events (SSE).

### 3.5 Web Frontend

Deploy the static frontend from `apps/web` using Netlify.

Configure the following environment variables at build time:

- `VITE_AGENT_API_URL`
- `VITE_COMMERCE_API_URL`

Both variables must point to the public HTTPS URLs of the deployed Agent API and Commerce API.

Build and publish the generated frontend output directory according to the Vite build configuration.

## 4. Deployment Verification

Before considering a deployment ready, verify the following:

1. Check the `/health` endpoints of the deployed backend services.
2. Open the live frontend and verify that the application loads.
3. Generate a valid evaluation bearer token and connect to the application.
4. Verify that restaurant search and menu retrieval work.
5. Verify cart operations and user-specific cart isolation.
6. Complete the order preview and confirmation-based placement flow.
7. Verify order tracking and cancellation.
8. Connect MCP Inspector to the deployed `/mcp` endpoint using a valid bearer token and verify the available tools.
9. Run the evaluation harness against the deployed application:

```bash
python3 scripts/evaluate.py
```

The evaluation should use the configured deployed service URLs.

## 5. Security Considerations

- Never commit API keys, database credentials, JWT secrets or bearer tokens to GitHub.
- Keep production secrets in the hosting platform's environment-variable settings.
- Use HTTPS for public service communication.
- Validate authentication before allowing MCP tool operations.
- Keep cart and order operations scoped to the authenticated user.
- Enforce dietary, allergen and order-confirmation rules in backend code.
- Do not expose private environment configuration in frontend source code.

## 6. Deployment Status

Twiggy Genie has been deployed with the following services:

- **Frontend:** Netlify
- **Commerce API:** Render
- **MCP Server:** Render
- **Agent Service:** Render
- **Database:** Neon PostgreSQL

The live application is available at:

https://twiggy-genie-food.netlify.app/

The repository includes the configuration guidance and deployment instructions required to reproduce the deployment.

## 7. Hosting Limitations and Availability

The backend services use Render hosting, where free-tier services may experience cold starts or temporary availability limitations.

Consequently:

- Initial requests may take longer after periods of inactivity.
- Service availability depends on hosting-platform limits and account configuration.
- Database availability and resource limits depend on the Neon plan.
- Hosting limits may affect response times and application availability.

The deployed frontend and backend services should remain available through the competition's required retention date of January 31, 2027.

## 8. Future Deployment Improvements

Potential improvements include:

- Using hosting plans with more consistent uptime.
- Adding automated deployment pipelines through GitHub Actions.
- Implementing centralized monitoring and structured logging.
- Adding automated health checks and service availability alerts.
- Improving database backup and recovery procedures.
- Introducing production-grade routing and scaling for higher traffic.