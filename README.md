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


--- Prompts :

## Phase 1 — Prisma schema \& migrations

```
Implement Phase 1 only (IMPLEMENTATION\\\_PLAN.md  4). Define the full Prisma schema in prisma/schema.prisma for:
Customer, User (or Admin), Verification, Document, Consent, Wallet, Beneficiary, Transaction/Order — fields per  3 "Data model".

Non-negotiable constraints (these are graded):
- lifecycleStatus is an enum: REGISTERED | PENDING\\\_VERIFICATION | KYC\\\_APPROVED | KYC\\\_REJECTED | ACTIVE.
- Money columns are Int minor units: balanceMinor, amountMinor, feesMinor. NO Float/Decimal money columns anywhere.
- Consent has a unique constraint on (customerId, type). type ∈ terms | privacy | data-processing.
- Wallet carries customerId, walletId, AND accountId as distinct fields, plus currency + scale (default 2) + status.
- Verification.status and Transaction.status are their own enums.

Add a PrismaModule + PrismaService to the Nest app (onModuleInit connect). Run the first migration (`prisma migrate dev --name init`) against the docker Postgres.

Do NOT build cards/cardholders — out of scope.

Stop when: migration applies cleanly and `prisma studio` (or a psql \\\\dt) shows all tables. Show me the schema diff and the migration name. Then commit.
```

\---

## Phase 2 — Auth + sessions

```
Implement Phase 2 only. Registration + login/session issuing JWTs for both customer and admin.

Constraints:
- Registration DTO uses class-validator; password stored as bcrypt hash, never plaintext.
- Single JWT with a `role` claim (CUSTOMER | ADMIN). No refresh tokens, no RBAC matrix, no OAuth — that's over-engineering and a red flag.
- Two documented login shapes must be honored ( 5b): admin POST /api/auth/login (email+password+tenantId → accessToken); customer session is path-based POST /customer/individual/{customerId}/users/{userId}/sessions. Add the thin email/password resolver that looks up the IDs server-side then runs the documented session logic — and note this simplification in the README.
- All /api/v2.1/\\\* and /api/auth/\\\* responses go through a Nest interceptor producing the BFF envelope { code, data, message }.
- Add a JWT passport strategy + a @CurrentUser decorator. Wire Swagger at /docs.

Stop when: I can register, then log in, and get a JWT whose decoded payload shows the role claim; /docs renders. Show me a curl (or REST client) round-trip for both customer and admin login. Commit.
```

\---

## Phase 3 — Onboarding lifecycle endpoints

```
Implement Phase 3 only. This is the spine — get it exactly right.

Endpoints: categorization (static/seeded), verification init, document upload (metadata only — accept filename + type, NO real file storage), consent acceptance per type, activation.

State machine — enforce in ONE dedicated service (not scattered across controllers):
- POST /verification requires status REGISTERED; uploading the required docs moves the customer to PENDING\\\_VERIFICATION.
- Consents require KYC\\\_APPROVED. Consents are tracked SEPARATELY in the Consent table — they are NOT a lifecycle status. A customer stays KYC\\\_APPROVED while consents are partial.
- POST /activation requires KYC\\\_APPROVED AND all 3 consents accepted → sets ACTIVE and creates the Wallet (mock IBAN + accountId + opening balance in minor units).
- Illegal transitions (e.g. activate without consents, or consent before KYC) return a clear 422/404 — do not silently succeed.

Write unit tests for the guard/transition logic: at minimum, activation blocked when consents are partial, and consent blocked before KYC\\\_APPROVED.

Stop when: those unit tests pass and you can walk a customer REGISTERED → ... → KYC\\\_APPROVED (admin approve can be stubbed for now) → ACTIVE via API. Show me the test output. Commit.
```

\---

## Phase 4 — Financial operations

```
Implement Phase 4 only. Wallet/balance, beneficiaries, prepare, execute, order status.

Constraints:
- EVERY /fintrans/\\\* route sits behind ONE guard that returns 404/422 unless BOTH the customer and the wallet are ACTIVE. One place, not per-route checks. Demonstrating this rejection is explicitly graded.
- Financial ops are keyed on accountId (/fintrans/{accountId}/...). Wallet lookup is by customerId (/wallets/customer/{customerId}). Don't conflate accountId/walletId/customerId.
- Send-money is THREE steps: prepare (returns preparedOrderId + fees + validUntil) → execute (requires preparedOrderId + confirmationCode/OTP + consentConfirmation). Hardcoded OTP 123456 is fine. execute moves funds and writes a Transaction; balance debits by amount + fees, all in Int minor units.
- All amounts integer minor units end to end. No float math.

Write a test PROVING a non-ACTIVE customer is rejected from a /fintrans route (the "rejected before ACTIVE" path — do not skip this).

Stop when: that rejection test passes, and an ACTIVE customer can prepare→execute a transfer and see balance decrease by amount+fees. Show me the test output and the before/after balance. Commit.
```

\---

## Phase 5 — Admin endpoints

```
Implement Phase 5 only. Admin oversight (your own additions are fine here, per  2).

- POST /admin/sessions (admin login — reuse Phase 2 auth, role ADMIN).
- GET /admin/customers?stage=... → pipeline grouped by lifecycleStatus.
- GET /admin/verifications?status=PENDING → KYC review queue.
- POST /verifications/{id}/approve requires PENDING\\\_VERIFICATION → KYC\\\_APPROVED.
- POST /verifications/{id}/reject → KYC\\\_REJECTED + a stored reviewNote (and reviewedBy).
- GET /admin/wallets, GET /admin/transactions → cross-customer oversight.

Reuse the Phase 3 lifecycle service for the transitions — approve/reject must go through the state machine, not mutate status directly. Guard all /admin/\\\* on the ADMIN role.

Stop when: I can log in as admin, approve a PENDING customer (status flips to KYC\\\_APPROVED), and reject another (KYC\\\_REJECTED + note persisted). Show me both round-trips. Commit.
```

\---

## Phase 6 — Seed data

```
Implement Phase 6 only. Seed script (prisma/seed.ts) sourced VERBATIM from finhub-test-data.json.

- Create one test admin + the 5 test customers from the file, spanning every lifecycle stage (2× ACTIVE with funded wallets + a few transactions, 1× PENDING\\\_VERIFICATION with docs in the KYC queue, 1× KYC\\\_APPROVED, 1× REGISTERED). Match IDs/values so screenshots match the documented data.
- Money seeded as Int minor units (the file's value/scale fields map directly — don't reconvert through floats).
- Wire `prisma db seed` and add the command to CLAUDE.md/README.
- Print all demo credentials (emails + the shared password) at the end of the seed run.

Skip card/cardholder/card-transaction blocks in the file — out of scope.

Stop when: a fresh `migrate reset \\\&\\\& db seed` produces all 6 accounts and prints credentials. Show me the printed credentials and a count of customers per lifecycleStatus. Commit.
```

\---

## Phase 7 — Frontend foundation

```
Implement Phase 7 only. Vite + React + React Query + router scaffolding.

- API client with an interceptor that attaches the JWT and unwraps the BFF envelope ({ code, data, message }) so components get `data` directly.
- Auth context (store token in memory/context; persisting to localStorage is fine for a dev take-home).
- Separate login pages for customer and admin, hitting the Phase 2 endpoints.
- Protected routes that redirect unauthenticated users to login and gate admin routes on the role claim.

No dashboard content yet — just routing, auth, and a logged-in placeholder per role.

Stop when: I can log in as a seeded customer and as the admin from the UI, land on the correct placeholder, and a hard refresh keeps me logged in. Show me both. Commit.
```

\---

## Phase 8 — Customer dashboard

```
Implement Phase 8 only. The state badge is the point of this screen.

- Onboarding WIZARD: render the current step from the live lifecycleStatus, showing the status badge at every step (REGISTERED → ... → ACTIVE). Steps: verification init → upload ID → upload proof-of-address → (await admin) → accept the 3 consents → activate.
- Use React Query mutations + cache invalidation so the badge and step advance as the flow progresses — no manual refresh.
- Before ACTIVE: show a DISABLED wallet with an explanatory message (this is the visible half of the "rejected before ACTIVE" proof — graded).
- After ACTIVE: wallet card (balance from minor units ÷ 10^scale at the DISPLAY edge only, + IBAN), send-money flow (add beneficiary → prepare → a confirm screen surfacing the fee + debit summary from prepare → execute with OTP), transaction history list (Wise-style: avatars, +/- amounts, status pills).

Build it working-but-plain first; styling is the last priority.

Stop when: a KYC\\\_APPROVED seed customer can accept consents → activate → badge flips to ACTIVE → wallet enables → I can complete a send-money transfer and see it in history. Show me by walking the flow. Commit.
```

\---

## Phase 9 — Admin dashboard

```
Implement Phase 9 only.

- Pipeline board: columns by lifecycleStatus, customers as cards (uses GET /admin/customers).
- KYC queue table → click opens a customer drawer → view uploaded doc metadata → Approve / Reject (reject requires a note). On action, invalidate queries so the pipeline updates live.
- Oversight tables: all wallets and all transactions across customers (read-only).

Reuse the Phase 7 API client + auth. Admin-only routes.

Stop when: from the admin UI I can open the PENDING\\\_VERIFICATION seed customer, approve them, and watch them move columns; and reject another with a note that persists. Show me both. Commit.
```

\---

## Phase 10 — Polish \& deliverables

```
Implement Phase 10 only. No new features — finish the deliverable.

- README: architecture overview, the lifecycle state-machine diagram (REGISTERED → ... → ACTIVE, with the consents-tracked-separately note and the ACTIVE-gating rule), run instructions (docker up, install, migrate, seed, both dev servers), and the demo credentials.
- Document the two-login simplification ( 5b) and any other shortcuts taken.
- Verify prompts/ contains EVERY prompt used (these phase prompts + the kickoff). This is a required deliverable — check it's complete, don't assume.
- Light styling pass on the Wise-style transaction list and wallet card. Don't gold-plate.
- Final smoke test: fresh clone → docker up → migrate → seed → both apps run → walk one full customer flow + one admin approval.

Stop when: the smoke test passes from a clean state. Then push to GitHub and add collaborator alban-sparcodb. Show me the final README and confirm prompts/ is complete before I push.
```

\---

### Why each prompt repeats constraints

The four rules that cause silent failure across sessions — **(1)** state machine enforced in one place, **(2)** integer minor units end-to-end, **(3)** BFF envelope, **(4)** the ACTIVE guard + its visible rejection — are re-asserted in every phase that can break them. A bare "Proceed to Phase N" lets the model rediscover (and reinvent) these each time. Restating is cheaper than fixing drift later.




