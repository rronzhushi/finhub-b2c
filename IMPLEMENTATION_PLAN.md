# FinHub B2C Take-Home — Implementation Plan

## 0. What this assignment actually is

This is a **take-home for a job/contract** (reviewer: `alban-sparcodb`). They are not asking you to integrate with FinHub's live platform. The key line is:

> "turn it into two working dashboards with **mock data from the OpenAPI spec**. **No live tenant needed.**"

So the real task is: **read FinHub's API contract, then re-implement a thin slice of it yourself** — your own NestJS backend that mimics FinHub's endpoints and lifecycle state machine, seeded with mock data, plus a React frontend with two dashboards on top of it.

**What they're grading (in order of importance):**
1. Do you correctly understand the **lifecycle state machine** — that financial operations are *gated* on `ACTIVE`, and that ACTIVE requires KYC-approved + 3 consents accepted?
2. Do you model the **two-actor split** correctly — customer drives onboarding/payments, admin approves KYC and oversees?
3. Working flow end-to-end with seeded test accounts.
4. Clean, idiomatic use of the required stack (NestJS, Prisma, React Query, Swagger, class-validator).
5. UX polish (the "Wise-style" transactions) — *last*, not first.

---

## 1. The flow you must demonstrate you understand

### Onboarding (customer-driven, admin-gated)
```
Categorization → Registration → Session (JWT) → Verification (KYC init)
   → Upload ID doc → Upload proof-of-address → [ADMIN approves]
   → Accept terms → Accept privacy → Accept data-processing
   → Activation → ACTIVE
```

### Customer lifecycle states (model this as an enum + a state machine)
Use the **exact statuses the test data uses** so your seed maps cleanly:
`REGISTERED → PENDING_VERIFICATION → KYC_APPROVED (or KYC_REJECTED) → ACTIVE`

Note: in `finhub-test-data.json` the status stays `KYC_APPROVED` even while consents are still partial — consent state is tracked **separately** (a `consents` field: `NONE | PARTIAL | ALL_ACCEPTED`), not as its own lifecycle status. So model two things: a `lifecycleStatus` enum and a per-consent table. `ACTIVE` is only reachable from `KYC_APPROVED` once all 3 consents are accepted.

The single most important rule, straight from the docs:
> "Financial operations only work after ACTIVE. Attempting before activation returns 404/422."

### Financial operations (only when ACTIVE)
```
GET balance → POST beneficiary → (payment-consent if needed)
   → POST .../prepare → POST .../execute → GET order status
```

### Two actors
- **Customer**: register, log in, upload docs, accept consents, request activation, then wallet / send money / view transactions.
- **Admin**: log in, see customer pipeline by lifecycle stage, open a customer in the KYC queue and **approve or reject**, oversee wallets & transactions across all customers.

---

## 2. Endpoints to re-implement (from the FinHub spec)

Mirror these paths in your own NestJS app so the work clearly maps to the docs:

**Customer / onboarding**
- `GET  /customer/individual/categorization/hierarchy/{tenantId}`
- `POST /customer/individual/registration`
- `POST /customer/individual/{customerId}/users/{userId}/sessions`  → returns JWT
- `POST /customer/individual/{customerId}/verification`
- `POST /verifications/{verificationId}/documents`
- `POST /verifications/{verificationId}/approve`  *(admin)*
- `POST /customer/individual/{customerId}/consents/{consentType}`  (`terms` | `privacy` | `data-processing`)
- `POST /customer/individual/{customerId}/activation`

**Financial (gated on ACTIVE)**
- `GET  /fintrans/{accountId}/balance`
- `POST /fintrans/{accountId}/beneficiaries`
- `POST /fintrans/{accountId}/payment-consents/types/{operationType}`
- `POST /fintrans/{accountId}/types/{operationType}/prepare`
- `POST /fintrans/{accountId}/types/{operationType}/execute`
- `GET  /fintrans/{accountId}/orders/{orderId}`
- `GET  /wallets/customer/{customerId}`

**Admin / oversight (your own additions are fine here)**
- `POST /admin/sessions` (admin login)
- `GET  /admin/customers?stage=...` (pipeline)
- `GET  /admin/verifications?status=PENDING` (KYC queue)
- `POST /verifications/{id}/approve` and `/reject`
- `GET  /admin/wallets`, `GET /admin/transactions`

> You don't need every field the real spec has. Implement enough of each payload to make the flow real and the state transitions honest.

---

## 3. Architecture

Monorepo:
```
finhub-b2c/
├── apps/
│   ├── api/        # NestJS + Prisma + Swagger
│   └── web/        # React + Vite + React Query
├── prisma/         # schema + seed
├── docker-compose.yml   # Postgres
├── prompts/        # ALL AI prompts you used (required deliverable)
└── README.md
```

### Data model (Prisma — minimum viable)
- `Customer` (id, email, passwordHash, firstName, lastName, dob, nationality, **lifecycleStatus**, categoryId, createdAt)
- `User` (id, customerId, role: CUSTOMER|ADMIN) — or fold role onto Customer + a separate Admin
- `Verification` (id, customerId, type, status: PENDING|APPROVED|REJECTED, reviewedBy, reviewNote)
- `Document` (id, verificationId, documentType, filename/mock-url, uploadedAt)
- `Consent` (id, customerId, type, accepted, acceptedAt) — unique on (customerId, type)
- `Wallet` (id, customerId, accountId, iban, **balanceMinor: Int** (store money as integer minor units — never a float), currency, scale=2, status) — created on activation
- `Beneficiary` (id, walletId/accountId, name, iban, bic, bankName, country, currency)
- `Transaction`/`Order` (id, walletId/accountId, type, direction: IN|OUT, **amountMinor: Int**, currency, feesMinor, status: PREPARED|COMPLETED|FAILED, beneficiaryId, reference, createdAt/executedAt)

### The state machine is the spine
Put activation guarding in a single place — a Nest guard or a service method — so it's unmistakable:
- `POST /verification` requires status `REGISTERED`; uploading the required docs moves the customer to `PENDING_VERIFICATION` (awaiting admin).
- `approve` requires `PENDING_VERIFICATION`, moves to `KYC_APPROVED`; `reject` moves to `KYC_REJECTED` (+ note).
- consents require `KYC_APPROVED` (tracked separately, not a lifecycle status).
- `activation` requires `KYC_APPROVED` **AND all 3 consents accepted** → sets `ACTIVE` + creates wallet with a mock IBAN + opening balance.
- every `/fintrans/*` route is behind a guard that 404/422s unless customer is `ACTIVE` and wallet is `ACTIVE`. **Demonstrating this rejection is part of the grade.**

---

## 4. Build phases (execute these as Claude Code prompts, in order)

Each phase below is sized to be one focused Claude Code session. Commit at the end of each.

### Phase 0 — Scaffold & infra
Monorepo, `docker-compose.yml` for Postgres, NestJS app via Nest CLI, Vite React app, shared `.env.example`, root README skeleton, `prompts/` folder. Get `docker compose up` + both dev servers running with a health check.

### Phase 1 — Prisma schema & migrations
Define all models above with the `LifecycleStatus` and status enums. Run first migration. Add a Prisma service module in Nest.

### Phase 2 — Auth + sessions
Registration endpoint (class-validator DTO, bcrypt hash). Session endpoint issuing JWT (customer & admin). Nest JWT strategy + `@CurrentUser`. Swagger wired up at `/docs`.

### Phase 3 — Onboarding lifecycle endpoints
Categorization (static/seeded), verification init, document upload (store metadata only — accept a filename, no real file storage needed), consent acceptance, activation. Enforce the **state machine** in a dedicated service. Unit-test the guard logic.

### Phase 4 — Financial operations
Wallet/balance/IBAN, beneficiaries, prepare (reserve funds), execute (move funds, write Transaction), order status. All behind the **ACTIVE guard**. Write a test proving a non-active customer is rejected.

### Phase 5 — Admin endpoints
Admin login, customer pipeline grouped by lifecycle stage, KYC review queue, approve/reject (reject sets `KYC_REJECTED` + note), cross-customer wallet/transaction oversight.

### Phase 6 — Seed data
Seed script creating: one **test admin**, and several **test customers spread across every lifecycle stage** (one fresh, one with docs uploaded awaiting review, one approved-not-activated, one fully ACTIVE with a funded wallet + a few transactions). Print credentials at the end. This is what lets the reviewer click through instantly.

### Phase 7 — Frontend foundation
Vite + React Query + router. API client with auth-token interceptor. Auth context. Login pages for customer and admin. Protected routes.

### Phase 8 — Customer dashboard
Onboarding **wizard** that renders the current phase and the live `lifecycleStatus` at each step (the state badge is the point). After ACTIVE: wallet card (balance + IBAN), send-money flow (add beneficiary → prepare → confirm/execute), transaction history list (Wise-style: avatars, +/- amounts, status pills). Use React Query mutations + invalidation so the state badge updates as the flow progresses.

### Phase 9 — Admin dashboard
Pipeline board/columns by lifecycle stage. KYC queue table → open customer drawer → view docs → approve/reject. Oversight tables for wallets and transactions across all customers.

### Phase 10 — Polish & deliverables
README with: architecture, the lifecycle diagram, **run instructions**, and the **demo credentials**. Confirm `prompts/` contains every AI prompt you used. Push to GitHub, add `alban-sparcodb` as collaborator, send the URL.

---

## 5. Honest risk callouts (mentor notes)

- **Biggest time sink risk: over-building the backend to match the full spec.** Don't. Implement only the fields the flow needs. The grade is on the *flow and the state gating*, not API completeness.
- **Don't skip the "rejected before ACTIVE" path.** It's the clearest proof you understood the docs. Show it in the UI (a disabled wallet + an explanatory message) and in a test.
- **Wise-style UI is a trap if done first.** Get the full flow working ugly, then style. Reviewers forgive plain UI far more than a broken activation gate.
- **Auth: keep it simple.** A single JWT with a `role` claim is enough. Don't build refresh tokens, RBAC matrices, or OAuth — out of scope and a red flag for over-engineering.
- **File upload: store metadata only.** Real S3/file storage is wasted effort here; accept a filename + type.
- **Commit the prompts as you go**, not at the end — it's an explicit deliverable and easy to forget.
- **Seed accounts at every stage** is the highest-leverage 30 minutes — it's how the reviewer evaluates you in 2 minutes instead of 20.

---

## 5b. Grounding details from the OpenAPI spec + test data (don't get these wrong)

These come straight from `finhub-openapi.json` and `finhub-test-data.json` in this folder. Matching them makes your work read as "I genuinely understood FinHub's contract," not "I invented an API."

- **Money is integer minor units, not floats.** Every amount in the spec is `{ "value": "1543075", "currency": "EUR", "scale": 2 }` → €15,430.75. Store `Int` minor units in Prisma; only divide by `10^scale` at the display edge. A float `balance` column is the #1 tell that you skimmed the spec.
- **Responses use a BFF envelope.** `/api/v2.1/*` and `/api/auth/*` return `{ code, data, message }`. Mirror this envelope in a Nest interceptor so your responses look like FinHub's. (FinCard uses `{ success, code, msg, data }` — but cards are out of scope, see below.)
- **Two different login shapes.** Admin logs in with `POST /api/auth/login` (email + password + tenantId → `accessToken`). The customer session endpoint is path-based: `POST /customer/individual/{customerId}/users/{userId}/sessions` (username + password → `token`). That's a chicken-and-egg for a UI (you don't have the IDs pre-login). Pragmatic fix: add a thin email/password login that resolves the customer/user IDs server-side, then internally hit the documented session logic. Note the simplification in your README.
- **`accountId` vs `walletId` vs `customerId` are distinct.** Wallets carry both `walletId` and `accountId`; financial ops are keyed on `accountId` (`/fintrans/{accountId}/...`), wallet lookup is by `customerId` (`/wallets/customer/{customerId}`). Keep all three on the model.
- **Send-money is a 3-step, not 2-step, flow.** prepare (returns `preparedOrderId` + `fees` + `validUntil`) → execute (needs `preparedOrderId` + `confirmationCode`/OTP + `consentConfirmation`). The Wise-style UI should surface the fee + debit summary from `prepare` on a confirm screen before `execute`. A hardcoded OTP like `123456` is fine for the mock.
- **Cards / FinCard are out of scope.** `finhub-test-data.json` includes cardholder/card/card-transaction blocks. The assignment only asks for wallet + send-money + transaction history. Don't build cards — it's the easiest way to burn time on something ungraded.
- **Seed straight from the test data.** The 5 customers in `finhub-test-data.json` already span the lifecycle (2× ACTIVE with funded wallets, 1× PENDING_VERIFICATION with docs in the KYC queue, 1× KYC_APPROVED, 1× REGISTERED). Use them verbatim as your seed so screenshots match the documented data.

---

## 6. Ready-to-paste Claude Code kickoff prompt

```
You are building a take-home: a mock re-implementation of FinHub's B2C individual
customer flow, with two React dashboards. No live API — we mock FinHub's contract
locally.

Stack (required): React + Vite + React Query; NestJS + class-validator + Swagger;
PostgreSQL + Prisma.

Read IMPLEMENTATION_PLAN.md, finhub-openapi.json, and finhub-test-data.json in
this folder before starting. Implement Phase 0 only:
- pnpm monorepo: apps/api (NestJS), apps/web (Vite React)
- docker-compose.yml with Postgres 16
- .env.example, root README skeleton, empty prompts/ folder
- health-check endpoint + a web page that calls it via React Query
Stop after Phase 0, run it, and show me it works before continuing.
```

Then for each subsequent phase: *"Proceed to Phase N in IMPLEMENTATION_PLAN.md. Implement only that phase, write the tests it calls for, then stop and summarize."*
