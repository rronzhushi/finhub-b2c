# Phase 4 — Financial operations prompt

## User instruction
Implement Phase 4 only. Wallet/balance, beneficiaries, prepare, execute, order status.

Constraints:
- EVERY /fintrans/* route sits behind ONE guard (ActiveAccountGuard) that returns 404/422 unless BOTH customer and wallet are ACTIVE. One place, not per-route checks.
- Financial ops keyed on accountId. Wallet lookup by customerId. Don't conflate.
- Send-money is THREE steps: prepare (returns preparedOrderId + fees + validUntil) → execute (requires preparedOrderId + confirmationCode OTP 123456 + consentConfirmation). execute moves funds and writes Transaction; balance debits by amount + fees, all Int minor units.
- All amounts integer minor units end to end. No float math.
- Write a test PROVING a non-ACTIVE customer is rejected from a /fintrans route.

## Files created
- apps/api/src/fintrans/guards/active-account.guard.ts — THE single guard
- apps/api/src/fintrans/dto/prepare-transfer.dto.ts
- apps/api/src/fintrans/dto/execute-transfer.dto.ts
- apps/api/src/fintrans/dto/add-beneficiary.dto.ts
- apps/api/src/fintrans/fintrans.service.ts
- apps/api/src/fintrans/fintrans.controller.ts
- apps/api/src/fintrans/fintrans.service.spec.ts
- apps/api/src/fintrans/fintrans.module.ts
- apps/api/src/wallets/wallets.controller.ts
- apps/api/src/wallets/wallets.module.ts
- apps/api/src/app.module.ts — updated with FintransModule + WalletsModule

## Key decisions
- ActiveAccountGuard applied at controller class level — one @UseGuards(JwtAuthGuard, ActiveAccountGuard) covers all 7 routes
- Flat fee hardcoded as 50 minor units (€0.50)
- OTP hardcoded as '123456'
- validUntil = now + 5 minutes
- execute uses Prisma $transaction to atomically update txn status + debit wallet
- balanceMinor decremented with { decrement: amount + fee } — never float arithmetic
