# Phase 6 — Seed data prompt

## User instruction
Implement Phase 6 only. Seed the database verbatim from finhub-test-data.json.
5 customers spanning every lifecycle stage. Integer minor-unit balances. Cards skipped.
Seed must be idempotent (safe to re-run). Print credentials at end.

## What was built

- prisma/seed.ts — seeds admin + 5 test customers using upsert (idempotent)

### Admin
- email: admin@finhub.dev / password: Admin1234! (bcrypt hashed)

### 5 customers (all use password: Test1234!)
1. Jane Doe — jane.doe@example.test — ACTIVE, KYC APPROVED, ALL_ACCEPTED consents
   Wallet: acc-0001, IBAN LT121000011101001000, balanceMinor: 1543075 (€15,430.75), scale: 2
   2 beneficiaries (Acme Supplier DE, John Smith GB)
   2 orders (OUT transfer + IN deposit)

2. Marcus Jensen — marcus.jensen@example.test — PENDING_VERIFICATION, KYC PENDING
   Verification: bbbbbbbb-0002-4ddd-8eee-ffffffffffff (PENDING)
   2 documents: PASSPORT (passport.pdf), PROOF_OF_ADDRESS (utility_bill.pdf)
   No wallet

3. Elena Petrova — elena.petrova@example.test — KYC_APPROVED, PARTIAL consents
   1 consent accepted (TERMS_AND_CONDITIONS), 2 remaining
   No wallet (not yet activated)

4. Tomas Berg — tomas.berg@example.test — REGISTERED, NOT_STARTED KYC, NONE consents
   Clean slate — no verification, no wallet

5. Aisha Khan — aisha.khan@example.test — ACTIVE, KYC APPROVED, ALL_ACCEPTED consents
   Wallet: acc-0005, IBAN LT601010012345678901, balanceMinor: 872050 (€8,720.50), scale: 2
   No beneficiaries or orders (clean slate for send-money demo)

## Key patterns used
- prisma.customer.upsert({ where: { customerId }, update: {}, create: { ... } })
- balanceMinor stored as integer (1543075 = €15,430.75 at scale 2) — never float
- cards array from finhub-test-data.json intentionally skipped (out of scope)
- pnpm db:seed runs via: pnpm --filter api exec ts-node --transpile-only ../../prisma/seed.ts
