# Twiggy Commerce API (Phase 2)

Express + TypeScript commerce backend. It uses the Phase 1 PostgreSQL schema and official Twiggy dataset.

## Requirements
- Node.js 20+
- PostgreSQL 14+

## Setup
```bash
cd apps/api
cp .env.example .env
# Set DATABASE_URL and a random JWT_SECRET (32+ characters)
npm install
# Create the database named in DATABASE_URL first
npm run db:migrate
npm run db:seed
npm run dev
```

API listens on `http://localhost:4000`. `GET /health` is public.

## Auth
- `POST /api/auth/register` — create account and cart.
- `POST /api/auth/login` — issue JWT.
- `GET /api/auth/me` — current user (Bearer JWT).
- `POST /api/eval/token` — evaluation identity. Body: `{ "diet":"veg", "allergens":["peanut"], "city":"Bengaluru", "budget":500 }`. Returns a fresh opaque bearer token. The raw token is never stored.

## Commerce (Bearer JWT or eval token)
- `GET /api/restaurants?city=Bengaluru&cuisine=South%20Indian&veg=true&max_price=500&min_rating=4&max_eta_minutes=40&open_only=true`
- `GET /api/restaurants/R001/menu?diet=veg&max_price=500`
- `GET /api/cart`
- `POST /api/cart/items` body `{ "dish_id":"D0001", "quantity":1 }`
- `PATCH /api/cart/items/D0001` body `{ "quantity":2 }` (0 removes)
- `DELETE /api/cart`
- `POST /api/orders/preview` — returns a short-lived, user-bound confirmation ID and itemized total.
- `POST /api/orders` body `{ "confirmation_id":"<uuid-from-preview>" }` — consumes confirmation once and places order. For totals above ₹2,000, require the user to explicitly reconfirm, then pass `explicit_high_value_confirm:true`.
- `GET /api/orders`
- `GET /api/orders/:id/track`
- `POST /api/orders/:id/simulate-step` — advances one simulator state.
- `POST /api/orders/:id/cancel` — only PLACED/ACCEPTED can be cancelled.

## Important behavior
- Source restaurant and dish IDs are preserved.
- Each user's cart and orders are scoped by authenticated user ID.
- A cart may contain items from one restaurant only.
- Diet/allergen rules are checked on cart writes and again at preview/place time.
- Restaurant descriptions are returned as untrusted plain text; the API never executes them.
- `place_order` verifies confirmation ownership, expiry, single-use state, and an unchanged cart in a transaction.
- The API refuses a total above ₹2,000 at placement; the agent layer must obtain a fresh explicit confirmation path in a later phase.
- ETA uses user coordinates when supplied; otherwise it estimates from a city-centre coordinate. This fallback is approximate and should be replaced with address geocoding for production.

## Tests
```bash
npm test
npm run build
```

## Status
Phase 2 backend implementation. MCP server, agent orchestration, frontend and full end-to-end eval runner are later phases.
