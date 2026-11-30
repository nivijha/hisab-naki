# HisabNaki

HisabNaki is a voice-first digital ledger prototype for small Indian businesses. It lets a shopkeeper speak a transaction in Hindi, Hinglish, or English, review a structured preview, and confirm it before anything is written to the ledger.

The project focuses on a safe prototype workflow: language interpretation is local and deterministic, while the backend owns tenant isolation, validation, transaction writes, and all balance calculations.

## 1. Project Overview

Small shops often keep credit and payment records in notebooks or informal notes. HisabNaki reduces that friction by combining:

- microphone-first transaction capture in the browser;
- Hindi/Hinglish-friendly transcript parsing;
- customer-wise credit and payment tracking;
- a preview-and-confirm step before financial writes;
- a dashboard for the day's activity and outstanding balances.

Target users are shopkeepers, small traders, and demo/evaluators who need a working ledger prototype without external AI credentials.

## 2. Core Prototype Features

### Implemented

- **Voice-first input:** the dashboard uses the browser Web Speech API to capture a transcript.
- **Local intent parsing:** `intentService` deterministically extracts intent, customer name, amount, payment method, original transcript, spoken language, confidence, and missing fields.
- **Hindi/Hinglish support:** recognizes common roman-Hindi and Devanagari phrases, spoken number words, comma-separated amounts, rupee symbols, and decimal amounts as strings.
- **Customer management:** create, list, view, update, search, and soft-delete customers; view per-customer transactions and outstanding balance.
- **Credit and payment tracking:** records `CREDIT`, `PAYMENT`, `SALE`, `EXPENSE`, `OPENING_BALANCE`, `SALE_RETURN`, and `REFUND` transaction types with conditional validation.
- **Outstanding balance calculation:** active transactions are calculated into per-customer and total outstanding balances using decimal-safe backend logic.
- **Transaction history:** paginated and filterable history by type, customer, and date range, plus recent transactions in the dashboard.
- **Transaction preview and confirmation:** interpreting a transcript creates a preview only. A financial transaction is saved only after explicit confirmation with matching tenant context.
- **Clarification workflow:** ambiguous direction, missing customer/amount/payment method, unknown customers, corrections, and cancellation requests produce clarification requirements instead of silent writes.
- **Dashboard:** today's sales, expenses, payments received, new credit, total outstanding, and recent transactions.
- **Authentication:** email/password login, httpOnly session cookie for the browser, Bearer token compatibility, logout, session lookup, membership listing, active-business selection, and active membership enforcement.
- **Signup/onboarding:** immediate registration, prototype email/password signup for development/staging, and phone OTP resend/verify contracts. Phone OTP delivery requires an external gateway and is not configured in the Docker demo.
- **AI-related functionality:** `/api/ai/interpret` and the preview flow use the local deterministic parser. No external AI provider is called by the running application.

### Not implemented / planned

- No external Gemini/OpenAI provider call is wired into runtime code. `GEMINI_API_KEY` is present in the example environment but is currently unused.
- No production deployment pipeline or hosted environment is included.
- No real SMS/WhatsApp gateway is configured by `docker-compose.yml`.
- The seeded demo workspace is a single business; additional businesses can be created through the API/UI but are not seeded by default.

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide React |
| Backend | Node.js 22 (Docker), Express 4, TypeScript, Zod |
| Data | PostgreSQL 16, Prisma 5, `@prisma/client` |
| Auth | scrypt password hashing, JWT access tokens, httpOnly session cookies, CSRF origin checks |
| Tests | Node built-in test runner via `tsx`, backend unit/integration tests |
| Tooling | npm workspaces, Docker, Docker Compose |
| AI/parsing | Deterministic local TypeScript parser; no provider call at runtime |

`@google/generative-ai` appears in backend dependencies, but no source file imports it in the current prototype.

## 4. Architecture

```mermaid
flowchart LR
  U[Shopkeeper] -->|Browser mic + UI| F[Next.js frontend :3000]
  F -->|HTTP JSON, session cookie, X-Business-ID| B[Express backend :4000]
  B -->|auth + Zod validation + preview/confirm services| S[Transaction services]
  S -->|Prisma| DB[(PostgreSQL 16)]
  B -->|local deterministic parser| I[intentService]
  I --> S
  DB --> D[Dashboard totals and history]
  D --> F
```

- **Frontend:** Next.js app with dashboard, login, signup, business selection, customers, transactions, and profile pages. It sends `credentials: 'include'` and the selected business ID on business requests.
- **Backend:** Express routes apply rate limits, validation, JWT/cookie authentication, tenant membership checks, and error handling.
- **Database:** PostgreSQL stores users, businesses, memberships, customers, transactions, previews/voice requests, OTP challenges, and audit data.
- **Prisma:** schema and committed migrations define the relational model; the backend uses Prisma for all reads and writes.
- **API communication:** the browser calls the backend directly using `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`). Business endpoints require an authenticated session plus `X-Business-ID`.
- **Transaction workflow:** transcript -> local interpretation -> preview (no write) -> clarification/customer resolution if needed -> explicit confirm -> validated transaction service write -> dashboard/history refresh.

## 5. Repository Structure

```text
.
|-- backend/
|   |-- Dockerfile
|   |-- docker-entrypoint.sh
|   |-- package.json
|   `-- src/
|       |-- controllers/
|       |-- lib/
|       |-- middleware/
|       |-- routes/
|       |-- schemas/
|       |-- services/
|       |   |-- ai/
|       |   |-- auth/
|       |   `-- preview/
|       |-- utils/
|       `-- __tests__/
|-- frontend/
|   |-- Dockerfile
|   |-- package.json
|   |-- app/
|   |-- components/
|   |-- lib/
|   |-- public/
|   `-- styles/
|-- prisma/
|   |-- schema.prisma
|   |-- migrations/
|   |-- seed.ts
|   |-- seed-staging.ts
|   `-- seed.staging.ts
|-- docs/
|-- design-system/
|-- .dockerignore
|-- .env.example
|-- .gitignore
|-- docker-compose.yml
|-- package.json
|-- package-lock.json
`-- README.md
```

## 6. Prerequisites

- Git
- Docker
- Docker Compose (included with modern Docker Desktop or Docker Engine `docker compose` plugin)

No local Node.js or PostgreSQL installation is required for the Docker quick start.

## 7. Quick Start

```bash
git clone https://github.com/nivijha/hisab-naki.git

cd hisab-naki

docker compose up --build
```

Then open:

- Frontend: `http://localhost:3000`
- Backend root: `http://localhost:4000/`
- Backend health: `http://localhost:4000/health`

Compose waits for PostgreSQL health before starting the backend, waits for backend health before starting the frontend, applies Prisma migrations, and runs the idempotent demo seed on backend startup.

## 8. Demo Login

The demo seed creates an owner/membership and sample data using:

- Email: `shopkeeper@hisabnaki.local`
- Default password: `demo-password`
- Business: `Raju General Store`

The password can be overridden before startup by setting `SEED_PASSWORD` in the environment, for example:

```bash
SEED_PASSWORD="your-demo-password" docker compose up --build
```

This account is for local development/demo purposes only. Do not use the default password in a real deployment. After login, select `Raju General Store` on the business-selection screen to reach the dashboard.

## 9. Environment Configuration

The application starts with no Gemini credentials and no private API keys. Docker Compose supplies database and runtime settings automatically.

| Variable | Classification | Purpose |
|---|---|---|
| `DATABASE_URL` | Required; supplied by Compose | PostgreSQL connection string. Local Docker uses `postgresql://postgres@db:5432/hisabnaki?schema=public`. |
| `JWT_SECRET` | Required in production; automatically generated in Docker | JWT signing secret. `backend/docker-entrypoint.sh` generates one on first boot and stores it in the `backend-runtime` volume. |
| `OTP_HASH_SECRET` | Required in production; automatically generated in Docker | HMAC secret for OTP codes; generated and persisted like `JWT_SECRET` in Docker. |
| `NODE_ENV` | Optional | `development` or `production`; Compose sets `production`. |
| `APP_ENV` | Optional | Compose staging convention that allows prototype signup. |
| `PORT` | Optional | Backend port; Compose sets `4000`. |
| `CORS_ORIGIN` | Required in production; optional locally | Specific allowed frontend origin(s); wildcard is rejected in production. Compose allows `localhost`/`127.0.0.1` on port 3000. |
| `JWT_EXPIRES_IN_SECONDS` | Optional | Token TTL, default 3600, capped at 86400. |
| `OTP_DELIVERY_MODE` | Optional | `mock` logs OTP in development; `http` uses a gateway. Compose does not enable phone OTP. |
| `OTP_DELIVERY_URL` | Required only for `http` OTP delivery | Delivery gateway endpoint; production requires HTTPS. |
| `OTP_DELIVERY_TOKEN` | Required only for `http` OTP delivery | Gateway bearer token. |
| `OTP_DELIVERY_CHANNEL` | Optional | `SMS` (default) or `WHATSAPP`. |
| `PROTOTYPE_SIGNUP_ENABLED` | Optional; dev/staging only | Enables `POST /api/auth/signup`; Compose sets it to `true`. Startup rejects it in production. |
| `PROTOTYPE_SIGNUP_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | Prototype signup limiter. |
| `SESSION_COOKIE_SECURE` | Optional | Compose sets `false` for local HTTP; production defaults to secure cookies. |
| `SESSION_COOKIE_SAMESITE` | Optional | `lax` by default. |
| `SESSION_COOKIE_DOMAIN` | Optional | Set only when frontend/backend share a parent domain. |
| `NEXT_PUBLIC_API_URL` | Optional | Backend URL inlined into the frontend build; defaults to `http://localhost:4000`. |
| `GEMINI_API_KEY` | Optional; currently unused | Present for future integration; not read by current runtime code. |
| `LOGIN_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | Login limiter. |
| `SIGNUP_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | Phone-signup limiter. |
| `SIGNUP_RESEND_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | OTP resend limiter. |
| `SIGNUP_VERIFY_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | OTP verify limiter. |
| `AI_RATE_LIMIT_MAX` / `_WINDOW_MS` | Optional | `/api/ai/interpret` limiter. |
| `PREVIEW_TTL_MS` | Optional | Preview lifetime, default 900000 ms. |
| `DASHBOARD_BUSINESS_NAME` | Optional | Fallback business name; Compose sets `HisabNaki Demo`. |
| `SEED_PASSWORD` | Optional | Overrides the development/demo seed password when running the seed script. |

See `.env.example` and `backend/.env.example` for placeholder templates. Never commit real credentials.

## 10. Database and Migrations

- Compose runs `postgres:16-alpine`, database `hisabnaki`, user `postgres`, with local `trust` authentication. No database password is stored in the repository or image.
- Data is persisted in the `db-data` Docker volume.
- Generated JWT/OTP secrets are persisted in the `backend-runtime` volume.
- On backend startup, `docker-entrypoint.sh` waits for database readiness, runs `prisma migrate deploy --schema prisma/schema.prisma`, then runs `tsx prisma/seed.ts`.
- Committed migrations are in `prisma/migrations/`.
- The seed uses upserts and fixed IDs/idempotency keys, so repeated startup does not duplicate demo customers or transactions.

Inspect local data:

```bash
docker compose exec db psql -U postgres -d hisabnaki -c '\dt'
```

Check migration status:

```bash
docker compose exec backend npx prisma migrate status --schema prisma/schema.prisma
```

**Destructive:** to erase all local database and generated-secret data, run:

```bash
docker compose down -v
```

This deletes the named volumes and cannot be undone. Use only when you intentionally want a fresh demo.

## 11. Local Development

For local development without Docker, start PostgreSQL yourself and provide the required environment values.

```bash
npm ci
cp .env.example .env
# Windows PowerShell: Copy-Item .env.example .env
# Set DATABASE_URL, JWT_SECRET, CORS_ORIGIN, and OTP_HASH_SECRET as needed.
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed

# Both apps together:
npm run dev

# Or separately:
npm run dev --workspace backend
npm run dev --workspace frontend
```

Useful scripts from `package.json`:

- `npm run build` - backend and frontend production builds
- `npm test --workspace backend` - backend automated tests
- `npm run prisma:validate` - validate Prisma schema
- `npm run prisma:status` - check migration status
- `npm run prisma:seed` - development/demo seed
- `npm run prisma:seed:staging` - staging seed; requires `SEED_PASSWORD`

## 12. API Overview

Business routes require an authenticated session or Bearer token and `X-Business-ID`. Public routes do not.

| Method and route | Purpose |
|---|---|
| `GET /` | Backend info message |
| `GET /health` | Health check used by Compose |
| `POST /api/ai/interpret` | Local deterministic transcript interpretation |
| `POST /api/auth/login` | Email/phone/password login; sets session cookie |
| `POST /api/auth/register` | Immediate registration with business and owner membership |
| `POST /api/auth/signup` | Prototype email/password signup when enabled |
| `POST /api/auth/register/resend` | Resend phone OTP (requires gateway) |
| `POST /api/auth/register/verify` | Verify phone OTP (requires gateway) |
| `GET /api/auth/session` | Current authenticated user |
| `POST /api/auth/logout` | Clear session cookie |
| `GET /api/auth/memberships` | Active business memberships |
| `POST /api/businesses` | Create first business after signup |
| `GET/POST /api/customers` | List or create customers |
| `GET/PATCH/DELETE /api/customers/:id` | Customer detail, update, soft delete |
| `GET /api/customers/:id/transactions` | Customer transaction list |
| `GET/POST /api/transactions` | List/history or create a transaction |
| `GET /api/transactions/summary` | Dashboard summary |
| `GET /api/transactions/:id` | Transaction detail |
| `POST /api/preview` | Create a preview from a transcript |
| `GET /api/preview/:id` | Retrieve a preview |
| `POST /api/preview/:id/cancel` | Cancel a preview |
| `POST /api/preview/:id/resolve-customer` | Select an existing customer |
| `POST /api/preview/:id/create-customer` | Explicitly create a customer for a preview |
| `POST /api/preview/:id/resolve-clarification` | Resolve an ambiguous preview |
| `POST /api/preview/:id/confirm` | Explicitly confirm and save a valid preview |
| `GET /api/dashboard/summary` | Dashboard totals and recent activity |

## 13. Known Limitations

- Voice capture depends on browser SpeechRecognition/Web Speech API support.
- The local parser recognizes a finite set of phrases and intentionally asks for clarification on ambiguous direction, customer, amount, or payment method.
- No external AI provider is called; `GEMINI_API_KEY` does not change current behavior.
- Phone OTP signup requires an external delivery gateway, which the demo Compose stack does not provide.
- The Compose database uses local `trust` authentication and is not suitable for production.
- The prototype signup route is disabled in production by design.
- This repository does not include deployment manifests or a hosted demo URL.

## 14. Troubleshooting

### Docker daemon not running

Start Docker Desktop or the Docker service, then verify:

```bash
docker version
docker compose version
```

### Port conflicts

If ports 3000 or 4000 are already in use, stop the conflicting process or change the host-side mappings in `docker-compose.yml`. The container ports are fixed at 3000 and 4000.

### Database startup failures

Check logs and health:

```bash
docker compose logs db
docker compose ps
```

If the database volume is corrupted, a fresh local demo can be started with `docker compose down -v` followed by `docker compose up --build`. This destroys all local data.

### Prisma migration failures

Inspect the backend log:

```bash
docker compose logs backend
```

Then check status inside the container:

```bash
docker compose exec backend npx prisma migrate status --schema prisma/schema.prisma
```

Do not use `prisma db push` as a replacement for committed migrations.

### Frontend unable to reach backend

- Confirm backend health at `http://localhost:4000/health`.
- Confirm `NEXT_PUBLIC_API_URL` was built as `http://localhost:4000`.
- Check browser console/network errors and CORS settings.
- Restart with `docker compose restart frontend backend` after changing Compose environment values.

### Missing optional AI credentials

No action is required. HisabNaki's current intent parsing is local and deterministic. `GEMINI_API_KEY` is unused and its absence does not prevent startup.

### Container restart issues

```bash
docker compose ps
docker compose logs --tail=200 backend
docker compose logs --tail=200 frontend
docker compose restart
```

If configuration changed, rebuild:

```bash
docker compose up --build
```

To start completely fresh, use `docker compose down -v` only after backing up any data you want to keep.
