# Phase 3 — Onboarding lifecycle + seed prompt

## Context given to Claude Code

Phase 3 code was already implemented before a PC restart:
- lifecycle/lifecycle.service.ts — pure state machine, 4 guard methods throwing 422
- lifecycle/lifecycle.service.spec.ts — 13/13 tests
- onboarding/onboarding.service.ts — initVerification, uploadDocument, acceptConsent, activateCustomer, approveVerification
- onboarding/onboarding.controller.ts — GET categorization, POST verification/consents/activation
- onboarding/verification.controller.ts — POST documents/approve
- Prisma migration 20260608221250_init already created

The only gap was prisma/seed.ts only seeding the admin user (not the 5 test customers).

## Task prompt

"okay in phase 3 we already worked you said this before me restarting the pc Phase 3 — done:
[list of implemented files]
To finish the end-to-end walk:
1. Open Docker Desktop
2. Then tell me and I'll run: pnpm db:up → migrate → pnpm dev:api → walk REGISTERED → PENDING_VERIFICATION → KYC_APPROVED → ACTIVE via Swagger at http://localhost:3333/docs"

## What was done

Extended prisma/seed.ts to upsert all 5 customers from finhub-test-data.json verbatim:

| Customer | Status | Wallet |
|----------|--------|--------|
| jane.doe@example.test | ACTIVE / ALL_ACCEPTED | w-0001, acc-0001, €15,430.75 |
| marcus.jensen@example.test | PENDING_VERIFICATION | none |
| elena.petrova@example.test | KYC_APPROVED / PARTIAL | none |
| tomas.berg@example.test | REGISTERED | none |
| aisha.khan@example.test | ACTIVE / ALL_ACCEPTED | w-0005, acc-0005, €8,720.50 |

Also seeded: 1 APPROVED verification (cust_001), 1 PENDING verification + 2 documents (cust_002),
partial consent (cust_003 TERMS only), all 3 consents (cust_001 and cust_005),
2 beneficiaries + 2 transactions (cust_001 acc-0001).

All passwords: Test1234! (admin: Admin1234!)
Money stored as integer minor units (balanceMinor Int).
