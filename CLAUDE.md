# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build progress

- **Phase 0 — Scaffold & infra:** ✅ complete. pnpm monorepo (`apps/api` NestJS, `apps/web` Vite React), `docker-compose.yml` (Postgres 16), `.env.example`, README skeleton, `prompts/` folder, and a `GET /health` endpoint that the web app calls via React Query (verified end-to-end). **Note:** API runs on port **3333** (3001 was occupied locally).
- **Phase 1 — Prisma schema & migrations:** ✅ complete. All models (Customer, Wallet, Verification, Document, Consent, Transaction, Beneficiary, Admin), enums (LifecycleStatus, ConsentType, WalletStatus, TxnType…), migration applied.
- **Phase 2 — Auth + sessions:** ✅ complete. Admin login (`POST /api/auth/login`), customer registration + login, JWT with `role` claim, BFF envelope interceptor, Swagger at `/docs`.
- **Phase 3 — Onboarding lifecycle:** ✅ complete. State machine service (13 tests), verification init/upload/approve/reject, consent acceptance, activation, `@Controller` guards, lifecycle transitions via `LifecycleService`.
- **Phase 4 — Financial operations:** ✅ complete. `ActiveAccountGuard` (single class-level guard on all `/fintrans/*`), balance, beneficiaries, prepare/execute transfer (integer minor units, OTP 123456), order history. 8 tests including rejection proof.
- **Phase 5 — Admin endpoints:** ✅ complete. `AdminGuard` (role ADMIN), `POST /admin/sessions`, customer pipeline, KYC queue, cross-customer wallets/transactions, approve/reject endpoints through lifecycle service.
- **Phase 6 — Seed data:** ✅ complete. `prisma/seed.ts` seeds admin + 5 test customers verbatim from `finhub-test-data.json` (all lifecycle stages, integer minor-unit balances, cards skipped).
- **Phases 7–10:** pending — see `IMPLEMENTATION_PLAN.md` §4.

## Current state

The Phase 0 scaffold is in place. The three input files remain the source of truth for the remaining phases:

- `IMPLEMENTATION_PLAN.md` — the spec and source of truth. Defines what to build, the phased build order, and the rules that are being graded. Read it fully before doing anything.
- `finhub-openapi.json` — FinHub's real OpenAPI contract (~877KB). The endpoints being re-implemented mirror paths here.
- `finhub-test-data.json` — 5 customers spanning every lifecycle stage, plus wallets/verifications/orders/etc. Seed the database verbatim from this so screenshots match the documented data. (`cards`/`transactions` for cards are out of scope.)

## What is being built

A **mock re-implementation** of FinHub's B2C individual-customer flow as a take-home: a NestJS backend that mimics FinHub's endpoints + lifecycle state machine (seeded with mock data, no live tenant), plus a React frontend with two dashboards (customer + admin).

Required stack: **React + Vite + React Query** (web), **NestJS + Prisma + class-validator + Swagger** (api), **PostgreSQL** (via docker-compose). pnpm monorepo: `apps/api`, `apps/web`, `prisma/`, `prompts/`.

Build it in the phases laid out in `IMPLEMENTATION_PLAN.md` §4 (Phase 0 scaffold → Phase 10 polish), committing at the end of each phase.

## Architecture rules that are load-bearing (these are what's graded)

These are easy to get wrong and are the difference between "understood the contract" and "invented an API". From `IMPLEMENTATION_PLAN.md` §3 and §5b:

- **The lifecycle state machine is the spine.** States: `REGISTERED → PENDING_VERIFICATION → KYC_APPROVED (or KYC_REJECTED) → ACTIVE`. Model `lifecycleStatus` as an enum.
- **Consents are tracked separately from lifecycle status**, not as their own state. A customer stays `KYC_APPROVED` while consents are partial. `ACTIVE` is reachable only from `KYC_APPROVED` once **all 3 consents** (`terms`, `privacy`, `data-processing`) are accepted. Use a per-consent table unique on `(customerId, type)`.
- **Financial operations are gated on `ACTIVE`.** Every `/fintrans/*` route sits behind a single guard (one place) that returns **404/422** unless the customer and wallet are `ACTIVE`. **Demonstrating this rejection — in a test and in the UI — is explicitly part of the grade.** Do not skip it.
- **Money is integer minor units, never floats.** Spec amounts look like `{ "value": "1543075", "currency": "EUR", "scale": 2 }` → €15,430.75. Store `Int` minor units in Prisma (`balanceMinor`, `amountMinor`, `feesMinor`); divide by `10^scale` only at the display edge. A float money column is the #1 tell of a skimmed spec.
- **Responses use a BFF envelope.** `/api/v2.1/*` and `/api/auth/*` return `{ code, data, message }`. Mirror this with a Nest interceptor.
- **`accountId` vs `walletId` vs `customerId` are distinct and all live on the Wallet.** Financial ops are keyed on `accountId` (`/fintrans/{accountId}/...`); wallet lookup is by `customerId` (`/wallets/customer/{customerId}`).
- **Send-money is a 3-step flow:** `prepare` (returns `preparedOrderId` + `fees` + `validUntil`) → confirm screen surfacing fee/debit summary → `execute` (needs `preparedOrderId` + OTP/`confirmationCode` + `consentConfirmation`). A hardcoded OTP like `123456` is fine for the mock.
- **Two login shapes.** Admin: `POST /api/auth/login` (email + password + tenantId → `accessToken`). Customer session is path-based: `POST /customer/individual/{customerId}/users/{userId}/sessions`. Pragmatic fix: add a thin email/password login that resolves the IDs server-side, then run the documented session logic; note the simplification in the README.

## Scope discipline (don't over-build)

- **Cards / FinCard are out of scope** even though `finhub-test-data.json` includes card blocks. Build only wallet + send-money + transaction history.
- Implement only the payload fields the flow needs — the grade is on flow and state gating, not API completeness.
- Auth: a single JWT with a `role` claim. No refresh tokens, RBAC matrices, or OAuth.
- File upload: store metadata only (filename + type). No real file storage.
- **Commit every AI prompt used into `prompts/` as you go** — it's a required deliverable and easy to forget.

## Commands

From the repo root (after `cp .env.example .env` and `pnpm install`):

- `pnpm db:up` — start Postgres (`docker compose up -d`); `pnpm db:down` to stop.
- `pnpm prisma:migrate` — apply Prisma migrations (`prisma migrate dev`).
- `pnpm db:seed` — seed admin + 5 test customers (idempotent — safe to re-run).
- `pnpm dev:api` — run the NestJS API in watch mode; health check at `http://localhost:3333/health`, Swagger at `http://localhost:3333/docs`.
- `pnpm dev:web` — run the Vite web dev server (`http://localhost:5173`).
- `pnpm --filter api build` / `pnpm --filter web build` — production builds.
- `pnpm prisma:studio` — open Prisma Studio at `http://localhost:5555`.
