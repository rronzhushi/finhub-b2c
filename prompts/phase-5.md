# Phase 5 — Admin endpoints prompt

## User instruction
Implement Phase 5 only. Admin oversight:
- POST /admin/sessions (admin login, reuse Phase 2 auth, role ADMIN)
- GET /admin/customers?stage=... → pipeline grouped by lifecycleStatus
- GET /admin/verifications?status=PENDING → KYC review queue
- POST /verifications/{id}/approve requires PENDING_VERIFICATION → KYC_APPROVED
- POST /verifications/{id}/reject → KYC_REJECTED + reviewNote stored
- GET /admin/wallets, GET /admin/transactions → cross-customer oversight
Reuse lifecycle service for transitions (not direct status mutation).
Guard all /admin/* on ADMIN role.

## Files created
- apps/api/src/auth/guards/admin.guard.ts — checks request.user.role === 'ADMIN', throws 403
- apps/api/src/admin/admin.service.ts
- apps/api/src/admin/admin.controller.ts
- apps/api/src/admin/admin.module.ts
- apps/api/src/onboarding/dto/reject-verification.dto.ts

## Files modified
- apps/api/src/onboarding/verification.controller.ts — added AdminGuard to approve + new reject endpoint
- apps/api/src/app.module.ts — added AdminModule
- apps/api/src/fintrans/dto/*.dto.ts — added ! to required fields (TS strict mode fix)

## Key decisions
- AdminGuard is a standalone CanActivate guard, reusable via @UseGuards(JwtAuthGuard, AdminGuard)
- POST /admin/sessions has NO JWT guard (it's the login endpoint); other admin routes do
- reject endpoint delegates to the same onboardingService.approveVerification() with hardcoded REJECTED status — lifecycle guard enforces PENDING_VERIFICATION → KYC_REJECTED transition
- reviewNote maps to the existing comment/reviewNote field in the verification table
- AdminService.getAllWallets() formats balance as { value: String(balanceMinor), currency, scale } at the edge
