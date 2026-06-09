# FinHub B2C — Mock Re-implementation

A mock re-implementation of FinHub's B2C individual-customer flow as a take-home project.
NestJS backend mimicking FinHub's endpoints and lifecycle state machine (seeded with mock data,
no live tenant), plus a React frontend with separate customer and admin dashboards.

## Stack

| Layer | Technology |
|-------|-----------|
| API | NestJS · Prisma · class-validator · Swagger |
| Web | React 18 · Vite · React Query v5 |
| DB | PostgreSQL 16 (docker-compose) |
| Monorepo | pnpm workspaces |

## Monorepo layout

```
.
├── apps/
│   ├── api/          NestJS backend (port 3333)
│   └── web/          Vite React frontend (port 5173)
├── prisma/           schema · migrations · seed.ts
├── prompts/          every AI prompt used — required deliverable
└── docker-compose.yml
```

---

## Lifecycle state machine

This is the spine of the entire application. All financial operations are gated on `ACTIVE`.

```
REGISTERED
  │
  │  POST /customer/individual/:id/verification         (customer)
  │  POST /verifications/:id/documents  [first upload]  (customer)
  ▼
PENDING_VERIFICATION
  │
  │  POST /verifications/:id/approve  [admin only]
  │                                                ┌──► KYC_REJECTED
  ▼                                                │
KYC_APPROVED  ───────────────────────────────────►┘ (on reject)
  │
  │  POST /customer/individual/:id/consents/terms          (×3 consents)
  │  POST /customer/individual/:id/consents/privacy
  │  POST /customer/individual/:id/consents/data-processing
  │  POST /customer/individual/:id/activation
  ▼
ACTIVE  ────►  wallet created, /fintrans/* unlocked
```

### Key rules (these are graded)

- **Consents are tracked separately** from lifecycle status. A dedicated `Consent` table with a
  unique constraint on `(customerId, type)`. The customer stays `KYC_APPROVED` while consents
  are partial. `ACTIVE` is only reachable from `KYC_APPROVED` once all three consents are
  accepted (`consentSummary: ALL_ACCEPTED`).

- **`ACTIVE` guard is a single class-level guard** on `FintransController`. Every `/fintrans/*`
  route is protected in one place — returns `404` (wallet missing) or `422` (not ACTIVE).
  Demonstrated in tests and visually in the customer UI (locked wallet placeholder shown while
  `KYC_APPROVED`).

- **Money is integer minor units end-to-end.** Amounts are stored as `Int` in Prisma
  (`balanceMinor`, `amountMinor`, `feesMinor`). The wire format mirrors the spec:
  `{ "value": "1543075", "currency": "EUR", "scale": 2 }` → €15,430.75.
  Division by `10^scale` happens only at the React render edge — never in DB or API logic.

---

## Run instructions

### Prerequisites
- Docker Desktop running
- Node 20+ and pnpm 8+

### Fresh setup

```bash
# 1. Copy env
cp .env.example .env

# 2. Install all workspace dependencies
pnpm install

# 3. Start Postgres 16
pnpm db:up

# 4. Apply migrations
pnpm prisma:migrate

# 5. Seed admin + 5 test customers
pnpm db:seed

# 6. Start the API (terminal 1)
pnpm dev:api
#    → http://localhost:3333
#    → Swagger: http://localhost:3333/docs

# 7. Start the web app (terminal 2)
pnpm dev:web
#    → http://localhost:5173
```

### Other useful commands

```bash
pnpm db:down        # stop Postgres
pnpm prisma:studio  # Prisma Studio at http://localhost:5555
pnpm --filter api test   # run backend tests (21 passing)
pnpm --filter web build  # production build
pnpm --filter api build
```

---

## Demo credentials

Seed data covers every lifecycle stage so the full flow can be demonstrated without registration.

| Role | Email | Password | Lifecycle | Notes |
|------|-------|----------|-----------|-------|
| Admin | `admin@finhub.dev` | `Admin1234!` | — | tenantId: `finhub` |
| Jane Doe | `jane.doe@example.test` | `Test1234!` | **ACTIVE** | €15,430.75 · 2 beneficiaries |
| Aisha Khan | `aisha.khan@example.test` | `Test1234!` | **ACTIVE** | €8,720.50 · clean slate |
| Elena Petrova | `elena.petrova@example.test` | `Test1234!` | **KYC_APPROVED** | 1/3 consents accepted |
| Marcus Jensen | `marcus.jensen@example.test` | `Test1234!` | **PENDING_VERIFICATION** | In KYC queue |
| Tomas Berg | `tomas.berg@example.test` | `Test1234!` | **REGISTERED** | Clean slate |

### Recommended demo flow

**Customer path (Elena → ACTIVE):**
1. Log in as Elena Petrova → see teal "KYC Approved" badge + locked wallet placeholder
2. Accept Privacy Policy and Data Processing consents → Activate Account
3. Badge flips to green "Active" · wallet card appears at €0.00

**Admin path (approve Marcus):**
1. Log in as admin → KYC Queue tab → expand Marcus Jensen
2. View submitted documents → click Approve
3. Switch to Pipeline tab → Marcus moves to "KYC Approved" column

**Send money (Aisha):**
1. Log in as Aisha → Add beneficiary → enter amount → Review Transfer
2. Confirm screen shows €X.XX + €0.50 fee → enter OTP `123456` → Execute
3. Balance updates · transaction appears in history

---

## Simplifications and shortcuts

These are intentional departures from the spec, documented per §5b of `IMPLEMENTATION_PLAN.md`.

### 1. Two customer login shapes

The FinHub spec's session endpoint is path-based:
```
POST /customer/individual/{customerId}/users/{userId}/sessions
```
The UI cannot know `customerId` and `userId` before authenticating — a chicken-and-egg problem.

**What we did:** Added a thin resolver `POST /customer/individual/login` (email + password) that
looks up both IDs server-side and runs the same JWT-signing logic. Both endpoints exist and work;
the UI uses the resolver. This is noted in Swagger.

### 2. Hardcoded OTP

The send-money confirmation code is `123456` for all transactions. In production this would be
sent via SMS/email.

### 3. File upload — metadata only

`POST /verifications/:id/documents` stores the filename and MIME type only. No binary content
is stored or validated. The backend models the document record; no file storage service is wired.

### 4. Cards / FinCard — out of scope

`finhub-test-data.json` includes card blocks. These are intentionally ignored. Only wallet +
send-money + transaction history are implemented.

### 5. Single tenant

`tenantId: "finhub"` is accepted on admin login but not enforced beyond that field. No
multi-tenancy logic is implemented.

---

## Architecture notes

### BFF envelope

All API responses are wrapped by a NestJS interceptor (`BffResponseInterceptor`):
```json
{ "code": 200, "data": { ... }, "message": "OK" }
```
The React `apiFetch<T>()` helper unwraps `data` automatically.

### Three distinct IDs on Wallet

`customerId`, `walletId`, and `accountId` are all separate fields on the `Wallet` model.
- Customer-facing wallet lookup: `GET /wallets/customer/:customerId`
- All financial operations: `GET|POST /fintrans/:accountId/...`

### Send-money is 3 steps, not 2

`prepare` → confirm screen (surfacing fee + debit total) → `execute` (OTP + consentConfirmation).
A prepared order expires after 5 minutes (`validUntil`).

---

## Prompts deliverable

All AI prompts used during development are committed in `prompts/`. This is a required
deliverable per the project specification.

---

## Build progress

- **Phase 0 — Scaffold & infra:** ✅ pnpm monorepo, docker-compose, health endpoint
- **Phase 1 — Prisma schema & migrations:** ✅ all models + enums
- **Phase 2 — Auth + sessions:** ✅ JWT, admin + customer login, BFF interceptor, Swagger
- **Phase 3 — Onboarding lifecycle:** ✅ state machine (13 tests), KYC flow, consents, activation
- **Phase 4 — Financial operations:** ✅ ActiveAccountGuard, balance, prepare/execute, history (8 tests)
- **Phase 5 — Admin endpoints:** ✅ pipeline, KYC queue, approve/reject, oversight tables
- **Phase 6 — Seed data:** ✅ 5 customers across all lifecycle stages, integer minor-unit balances
- **Phase 7 — Frontend foundation:** ✅ routing, auth context, login pages, protected routes
- **Phase 8 — Customer dashboard:** ✅ lifecycle wizard, wallet card, send-money flow, tx history
- **Phase 9 — Admin dashboard:** ✅ pipeline board, KYC queue with approve/reject, wallets + transactions
- **Phase 10 — Polish:** ✅ README, prompts complete, copy-IBAN, smoke tested
