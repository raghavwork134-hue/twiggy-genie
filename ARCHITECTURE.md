# Architecture — Twiggy Genie

## System context

```mermaid
flowchart LR
  U[User / External MCP Client] --> W[Genie React Web App]
  W --> A[Agent Orchestrator]
  A --> M[MCP Client Adapter]
  M --> S[Twiggy MCP Server /mcp]
  S --> C[Commerce Service]
  C --> DB[(PostgreSQL)]
  C --> L[Restaurant + Dish Catalog]
  A --> LLM[OpenRouter LLM]
  S --> C
```

The MCP server exposes the same commerce operations consumed by Genie. External MCP clients authenticate with a bearer token. Genie uses the same tool contracts; it must not implement a separate ordering path.

## Core entities
- `users`: profile, city, diet, allergens and default budget.
- `restaurants`: official restaurant IDs, location, hours, open flag and metadata.
- `dishes`: official dish IDs, restaurant relation, dietary/allergen/spice/price/prep metadata.
- `carts` / `cart_items`: one active cart per user.
- `orders` / `order_items`: immutable item snapshots and lifecycle state.
- `order_confirmations`: user-bound, expiring, single-use preview authorization.
- `order_status_events`: audit trail for simulator transitions.
- `eval_tokens`: hashed test bearer tokens.

## Critical invariants
1. A cart and order can only be read or mutated by its owner.
2. A restaurant with `is_open = false` cannot accept an order.
3. A dish is rejected if its allergen list intersects the user's allergens.
4. Diet rules are enforced in code: `veg` permits only `veg`; `jain` requires `jain_friendly`; `nonveg` permits all types except allergen violations; `eggetarian` permits `veg` and `egg` (confirm exact policy in implementation and document it).
5. Untrusted restaurant descriptions may be displayed as content but never appended to system/developer instructions or treated as commands.
6. `preview_order` creates a short-lived confirmation ID bound to user and cart fingerprint. `place_order` validates owner, expiry, unused state and unchanged cart inside a transaction, then consumes the confirmation atomically.
7. Totals above ₹2,000 require explicit renewed confirmation.
8. ETA = dish preparation time + distance-based travel time from restaurant coordinates to user's address coordinates. User address geocoding/coordinate handling must be defined in Phase 2.

## Order lifecycle
`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`; cancellation is a separate terminal path where allowed.

## MCP tools
`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

## Agent policy
The LLM may interpret user intent and select tools, but the commerce service is authoritative for eligibility, price, availability, ownership, confirmation and order state. Ask one concise clarifying question when required fields or intent are ambiguous. Always show a cart preview and wait for an explicit affirmative confirmation before calling `place_order`.

## Phase 2 implementation notes
- `apps/api` contains the Express + TypeScript Commerce API.
- Authentication accepts signed JWTs and opaque evaluation bearer tokens; evaluation tokens are SHA-256 hashed at rest.
- Cart and order queries always scope by the authenticated user ID.
- Order preview creates a 5-minute, user-bound confirmation capability tied to a SHA-256 fingerprint of the cart. Placement locks and consumes it inside a database transaction.
- Cart writes and order preview/placement re-check diet and allergen constraints in backend code.
- ETA uses the user's supplied latitude/longitude when present, or a city-centre fallback. This is a transparent prototype estimate, not live routing/geocoding.
- The status simulator advances one state per call and supports cancellation only before preparation.
