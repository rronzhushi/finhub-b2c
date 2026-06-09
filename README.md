# FinHub B2C — Mock Re-implementation

A mock re-implementation of FinHub's B2C individual-customer flow: a NestJS backend that
mimics FinHub's endpoints + lifecycle state machine (seeded mock data, no live tenant),
plus a React frontend with customer + admin dashboards.

See `IMPLEMENTATION_PLAN.md` for the full spec and phased build order.

## Stack

- **Web:** React + Vite + React Query
- **API:** NestJS + Prisma + class-validator + Swagger
- **DB:** PostgreSQL 16 (via docker-compose)
- **Monorepo:** pnpm workspaces (`apps/api`, `apps/web`)

## Layout

```
.
├── apps/
│   ├── api/    # NestJS backend
│   └── web/    # Vite React frontend
├── prisma/     # schema + migrations + seed
├── prompts/    # all AI prompts used (deliverable)
└── docker-compose.yml
```

## Getting started (Phase 0 scaffold)

```bash
# 1. Configure env
cp .env.example .env

# 2. Install workspace deps
pnpm install

# 3. Start Postgres
pnpm db:up        # docker compose up -d

# 4. Run the API (http://localhost:3333)
pnpm dev:api
#    health check: curl http://localhost:3333/health

# 5. Run the web app (http://localhost:5173) in a second terminal
pnpm dev:web
```

## Getting started — full setup

After running Phase 0 steps above:

```bash
# Apply migrations (creates all tables)
pnpm prisma:migrate

# Seed the database (admin + 5 test customers across all lifecycle stages)
pnpm db:seed

# API is now ready — Swagger at http://localhost:3333/docs
```

## Demo credentials

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| Admin | `admin@finhub.dev` | `Admin1234!` | tenantId: `finhub` |
| Customer | `jane.doe@example.test` | `Test1234!` | ACTIVE — wallet `acc-0001`, €15,430.75 |
| Customer | `marcus.jensen@example.test` | `Test1234!` | PENDING_VERIFICATION — KYC queue |
| Customer | `elena.petrova@example.test` | `Test1234!` | KYC_APPROVED — partial consents |
| Customer | `tomas.berg@example.test` | `Test1234!` | REGISTERED — clean slate |
| Customer | `aisha.khan@example.test` | `Test1234!` | ACTIVE — wallet `acc-0005`, €8,720.50 |

### Admin login

```bash
curl -s -X POST http://localhost:3333/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@finhub.dev","password":"Admin1234!","tenantId":"finhub"}' | jq .
# → { "code": 200, "data": { "accessToken": "<jwt>" }, "message": "OK" }
```

### Customer registration + login

```bash
# Register
curl -s -X POST http://localhost:3333/customer/individual/registration \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"pass1234","firstName":"Alice","lastName":"Smith","dateOfBirth":"1990-05-15","nationality":"GB","categoryId":"individual"}' | jq .

# Login (thin resolver — our addition, see simplification note below)
curl -s -X POST http://localhost:3333/customer/individual/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"pass1234"}' | jq .
# → { "code": 200, "data": { "token": "<jwt>" }, "message": "OK" }
```

Paste either JWT into [jwt.io](https://jwt.io) — the payload will contain `"role": "CUSTOMER"` or `"role": "ADMIN"`.

### Simplification note — customer session path

The FinHub spec's customer session endpoint is path-based:
`POST /customer/individual/{customerId}/users/{userId}/sessions`

The UI cannot know `customerId` and `userId` before logging in. We added a thin resolver:
`POST /customer/individual/login` (email + password) that looks up these IDs server-side and
runs the same JWT-signing logic. Both endpoints are available; the spec path also works once
you have the IDs from a prior registration or registration response.

## Build progress

- **Phase 0 — Scaffold & infra:** ✅ done
- **Phase 1 — Prisma schema & migrations:** ✅ done
- **Phase 2 — Auth + sessions:** ✅ done (registration, JWT login, BFF envelope, Swagger)
- **Phase 3 — Onboarding lifecycle:** ✅ done (state machine, KYC flow, consent tracking, activation)
- **Phase 4 — Financial operations:** ✅ done (ACTIVE guard, balance, beneficiaries, prepare/execute, order history)
- **Phase 5 — Admin endpoints:** ✅ done (admin login, customer pipeline, KYC queue, approve/reject)
- **Phase 6 — Seed data:** ✅ done (5 customers across all lifecycle stages, integer minor-unit balances)
- Phases 7–10: pending (see `IMPLEMENTATION_PLAN.md`).
