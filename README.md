# medusa-ai-traffic

How many shoppers do ChatGPT, Perplexity, Claude, Gemini and Copilot send to your
Medusa v2 store, which pages they land on, and how many of them order?

AI assistants tag the links they show: ChatGPT adds `?utm_source=chatgpt.com`,
others leave their chat page as the referrer. This plugin counts those landings,
follows them to the cart and the order, and shows the result in the admin.

- **No personal data.** No cookies, no IP addresses, no user agents, no e-mails.
  The browser makes up a random visitor key; the landing path is stored without
  its query string, the referrer as its host only.
- **Only AI traffic is stored.** Every other landing is answered and dropped.
- **Orders are credited through the cart**, so revenue per assistant is exact,
  not modelled.

Recognised sources: ChatGPT, Perplexity, Claude, Gemini, Microsoft Copilot,
DeepSeek, Grok, Meta AI, Mistral Le Chat, You.com, Phind
(see [`src/lib/sources.ts`](src/lib/sources.ts)).

## Install

```bash
npm install medusa-ai-traffic   # or pnpm / yarn
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  // …
  plugins: [{ resolve: "medusa-ai-traffic", options: {} }],
})
```

```bash
npx medusa db:migrate   # creates the ai_traffic_visit table
```

## Storefront

Call `trackAiLanding` once per page load and `linkAiCart` when a cart exists:

```ts
import { trackAiLanding, linkAiCart } from "medusa-ai-traffic/client"

const backendUrl = "https://api.example.com"
const publishableKey = "pk_…"

trackAiLanding({ backendUrl, publishableKey })
// after the cart is created or loaded:
linkAiCart({ backendUrl, publishableKey, cartId: cart.id })
```

The client only sends a request when the landing comes from an AI assistant.
It keeps one entry (`medusa-ai-traffic`) in `localStorage`. No framework
required; `client/ai-traffic.mjs` is a plain ES module you can also copy.

## Admin

The dashboard gets an **AI traffic** page: visits, unique visitors, carts,
orders, conversion and revenue per assistant, daily visits and the top landing
pages for the last 7/30/90/365 days.

## API

| Route | |
|---|---|
| `POST /store/ai-traffic/visits` | `{ visitor_key, landing_path, referrer?, utm_source?, utm_medium?, utm_campaign? }` → `{ tracked, visit_id?, source? }`. Non-AI landings return `{ tracked: false }`. Reloads within 30 minutes are one visit. |
| `POST /store/ai-traffic/carts` | `{ visitor_key, cart_id }` → credits the cart to the visitor's latest AI visit (30-day window). |
| `GET /admin/ai-traffic/stats?days=30` | Totals, per-source, per-day and top-page figures. |
| `GET /admin/ai-traffic/visits?limit=50&offset=0&source=chatgpt` | Newest landings. |

Store routes need the publishable API key header, like every Medusa store route.
The `order.placed` subscriber marks the visits whose cart became the order.

## What it does not see

AI **crawlers** (GPTBot, ClaudeBot, PerplexityBot…) read pages without running
JavaScript and never reach these endpoints; count them from your web server's
access log. Assistants that strip both the referrer and the utm tag (some
mobile apps) show up as direct traffic.

## Develop

```bash
pnpm install
pnpm test     # unit tests
pnpm build    # medusa plugin:build

# module + migration against a real Postgres
docker run -d --rm --name ait-pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:55491:5432 postgres:16
DB_HOST=localhost DB_PORT=55491 DB_USERNAME=postgres DB_PASSWORD=postgres pnpm test:integration
```

## License

MIT
