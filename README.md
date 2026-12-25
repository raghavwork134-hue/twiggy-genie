# Twiggy Genie — AI-Powered Food Ordering Assistant

Twiggy Genie is an AI-powered food ordering assistant that allows users to discover restaurants, explore menus, manage their cart, preview bills, place orders, track deliveries, and cancel orders using natural language.

It connects an AI agent to a commerce backend through **MCP (Model Context Protocol) Streamable HTTP**, enabling conversational food ordering through text and voice.

## Live Application

| Component | URL |
|---|---|
| Web Application | https://twiggy-genie-food.netlify.app/ |
| Commerce API | https://twiggy-genie-api-gqri.onrender.com |
| MCP Server | https://twiggy-genie-mcp-jh8a.onrender.com/mcp |
| AI Agent | https://twiggy-genie-agent-m3wc.onrender.com |

> **Note:** The backend services are hosted on Render's free tier and may take some time to wake up after inactivity.

## Accessing the Application

Twiggy Genie uses an evaluation-token-based connection flow instead of traditional username/password authentication.

### Steps to Access the Live Demo

**Step 1 — Open the application**

Visit: https://twiggy-genie-food.netlify.app/

**Step 2 — Generate an evaluation token**

Open Mac Terminal, VS Code terminal, or any terminal with `curl` installed.

Run:

```bash
curl -X POST "https://twiggy-genie-api-gqri.onrender.com/api/eval/token" \
  -H "Content-Type: application/json" \
  -d '{
    "diet": "veg",
    "city": "Delhi"
  }'
```

The API generates an evaluation token based on the selected dietary preference and city.

Supported values:

- **Diet:** `veg`, `jain`, `eggetarian`, `nonveg`
- **City:** `Bengaluru`, `Mumbai`, `Delhi`, `Hyderabad`, `Chennai`, `Pune`

Copy the generated token from the API response.

**Step 3 — Connect to Twiggy Genie**

1. Return to the web application.
2. Paste the generated token into the token field.
3. Click **Connect**.

**Step 4 — Start ordering**

Interact with Twiggy Genie using natural language or voice to discover restaurants, explore menus, manage your cart, preview orders, and use the available ordering features.

> Each reviewer should generate their own token. Do not share or publish generated access tokens.

## Architecture

```text
                  User
                   |
                   v
          React Web Application
                   |
                   v
              AI Agent
           (OpenRouter LLM)
                   |
                   v
        MCP Streamable HTTP Server
                   |
                   v
             Commerce API
                   |
                   v
             PostgreSQL
```

### Architecture Overview

1. The user interacts with Twiggy Genie through the web application.
2. The AI agent interprets the user's natural-language request.
3. The agent invokes the appropriate MCP tools.
4. The MCP server communicates with the Commerce API.
5. The Commerce API handles restaurants, menus, carts, orders, and order status.
6. PostgreSQL stores application data.
7. Results are returned to the user through the conversational interface.

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Node.js
- Express.js
- PostgreSQL

### AI and MCP
- OpenRouter
- OpenRouter automatic model selection
- Model Context Protocol (MCP)
- Streamable HTTP transport

### Deployment
- Netlify — Frontend
- Render — Backend services
- Neon — PostgreSQL database

## Features

### 1. Conversational Food Ordering
- Discover restaurants using natural language.
- Search restaurants and dishes.
- Explore restaurant menus.
- Ask for recommendations.
- Handle multi-turn ordering conversations.
- Modify cart items through conversational instructions.

### 2. Restaurant Discovery
- Search restaurants across supported Indian cities.
- Browse restaurant menus and dishes.
- Explore available cuisines and food options.
- View relevant restaurant and dish information.

### 3. Cart Management
- Add items to the cart.
- Update item quantities.
- View the current cart.
- Preview the order and bill before placing it.

### 4. Order Management
- Preview order details and total cost.
- Place an order after confirmation.
- Track order status.
- Cancel an order.

### 5. User Profile and Address
- Evaluation-token-based user access.
- Maintain user-specific dietary preferences and profile information.
- Collect and save delivery address information through conversation.
- Reuse saved address information during order preview and checkout.
  
### 6. Voice and Hinglish Support
- Voice input for conversational food ordering.
- Speech output for assistant responses.
- Support for Hinglish-style interactions.

### 7. AI Agent
- Understands natural-language food requests.
- Selects relevant MCP tools based on user intent.
- Supports multi-turn conversations.
- Uses tool responses to continue the ordering process.

## Bonus Features

Twiggy Genie also includes additional features that enhance the food-ordering experience:

### 1. Voice-Based Interaction
- Users can interact with the assistant using voice input.
- Supports spoken responses through text-to-speech.

### 2. Hinglish Support
- Supports conversational interactions in Hinglish.
- Makes food ordering more accessible through natural, informal language.

### 3. Context-Aware Suggestions
- Provides food recommendations based on the time of day.
- Suggests relevant meal options for breakfast, lunch, evening snacks, and dinner.

### 4. Conversational Address Collection
- Collects missing delivery-address information during the ordering conversation.
- Allows the user to save the address and continue with order preview.

## Dataset

The application includes a seeded food-commerce dataset containing:

| Data | Count |
|---|---:|
| Restaurants | 120 |
| Dishes | 3,000 |
| Supported cities | 6 |

The dataset supports restaurant discovery, menu browsing, and food-ordering workflows.

## MCP Tools

Twiggy Genie exposes commerce operations through an MCP server using Streamable HTTP transport.

The eight core tools are:

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search for restaurants |
| `get_menu` | Retrieve a restaurant's menu |
| `add_to_cart` | Add dishes to the cart |
| `view_cart` | View the current cart |
| `preview_order` | Preview order details and total cost |
| `place_order` | Place an order after valid confirmation |
| `track_order` | Track an existing order |
| `cancel_order` | Cancel an order |

**Additional tool:** `update_cart_item` supports updating cart item quantities.

The MCP server provides the tool interface between the AI agent and the Commerce API.

## Order Flow

```text
Search Restaurants
       |
       v
Explore Menu
       |
       v
Add Items to Cart
       |
       v
View Cart
       |
       v
Preview Order
       |
       v
User Confirmation
       |
       v
Place Order
       |
       v
Track / Cancel Order
```

The order preview and confirmation step is important because the user should be able to review the order before it is placed.

## Local Setup

### Prerequisites

- Node.js
- npm
- PostgreSQL
- OpenRouter API key

### 1. Clone the repository

```bash
git clone https://github.com/raghavwork134-hue/twiggy-genie.git
cd twiggy-genie
```

### 2. Install dependencies

Install the dependencies for the individual applications using the package files in the repository.

For example:

```bash
cd apps/web
npm install
```

Repeat the installation for the backend applications:

- `apps/agent`
- `apps/mcp`
- `apps/api`

### 3. Configure environment variables

Create the required `.env` files using the corresponding `.env.example` files.

Configure the necessary values for:

- PostgreSQL database connection
- OpenRouter API key
- API service URL
- MCP server URL
- Agent configuration
- Authentication and application settings

Do not commit real API keys, database credentials, access tokens, or other secrets.

### 4. Set up the database

From the appropriate application directory, run the database migration and seed scripts:

```bash
npm run db:migrate
npm run db:seed
```

The seed process populates the database with the restaurant and dish dataset.

### 5. Start the services

Start the API, MCP server, agent, and web application using the development scripts defined in their respective `package.json` files.

The local services use the configured local URLs and ports.

## Evaluation

The evaluation harness was run against the application using **40 sample intent cases**.

### Recorded Results

| Metric | Result |
|---|---:|
| Cases executed | 40 |
| Successful cases | 33 |
| Unsuccessful cases | 7 |
| Heuristic task success rate | 82.5% |
| Average tool calls | 2.92 |
| Average latency | 8,640.5 ms |
| Reported provider cost | $0.011774 |

### Evaluation Coverage

The evaluation cases covered:

- Restaurant and dish discovery.
- Dietary preference-related requests.
- Allergen-related requests.
- Ambiguous request clarification.
- Multi-turn cart operations.
- Order confirmation checks.
- High-value order confirmation.
- Suspicious instructions embedded in restaurant descriptions.

### Evaluation Limitations

The recorded 82.5% success rate is a heuristic conversation-level result, not formal certification of every backend safeguard.

The evaluation harness does not automatically certify all dietary, allergen, price, and confirmation constraints. Some checks are marked for backend review and require separate validation.

Seven cases were unsuccessful. These included confirmation-gate and refusal-or-alternative checks. These results are retained for further improvement rather than being represented as successful.

The reported provider cost includes usage cost only when returned by the model provider.

Detailed per-case evaluation output was generated locally and is retained for development and further analysis.

## Security and Safeguards

The application is designed with safeguards around food ordering and user interactions, including:

- User authentication and profile handling.
- User-specific cart and order operations.
- Order preview before placement.
- Confirmation-based order placement.
- Handling of dietary and allergen-related requests.
- Handling of suspicious instructions contained in restaurant data.

These safeguards should be evaluated through both conversation-level tests and backend policy tests. The evaluation metrics above should not be interpreted as proof that every constraint has passed.

## Deployment

The application is deployed using:

- **Netlify:** React frontend.
- **Render:** Commerce API, MCP server, and AI agent.
- **Neon:** PostgreSQL database.

The frontend communicates with the deployed agent, which uses MCP to access commerce operations.

Free-tier hosting may introduce cold starts and availability limitations.

## AI Usage

AI was used for natural-language understanding, conversational responses, and selecting relevant MCP tools.

OpenRouter is used as the model provider, with automatic model selection configured for the agent.

The application uses MCP to connect the AI agent to structured commerce operations rather than relying only on generated text for order actions.

## Future Improvements

- Improve confirmation-gate reliability.
- Expand automated evaluation coverage.
- Strengthen backend validation for dietary and allergen constraints.
- Improve monitoring, tracing, and error handling.
- Improve production scalability and service availability.
- Expand real-time order tracking capabilities.

## Repository

GitHub: https://github.com/raghavwork134-hue/twiggy-genie

## Author

Built as part of the India AI Open — AI Engineer Build challenge.
