# Phase 8 — Customer dashboard prompt

## User instruction
Implement Phase 8 only. Onboarding wizard with live lifecycle badge, wallet card, send-money
3-step flow, and Wise-style transaction history. React Query mutations + invalidation so the
badge and steps advance without manual refresh.

Stop when: a KYC_APPROVED seed customer can accept consents → activate → badge flips to ACTIVE
→ wallet enables → complete a send-money transfer and see it in history.

## What was built

### Backend (1 new endpoint)
- GET /customer/individual/:customerId — returns customer profile with lifecycleStatus,
  kycStatus, consentSummary, consents[], verification (latest, with documents)
  Added getProfile() to CustomerService + GET :customerId route to CustomerController (last in class)

### Frontend (new files)
- apps/web/src/api/types.ts — all TS interfaces: CustomerProfile, Wallet, Transaction,
  Beneficiary, PrepareResult, MoneyAmount, ConsentType, LifecycleStatus + formatMoney()
- apps/web/src/hooks/useCustomerProfile.ts — useCustomerProfile, useInitVerification,
  useUploadDocument, useAcceptConsent, useActivate
- apps/web/src/hooks/useWallet.ts — useWallet, useOrders, useAddBeneficiary,
  usePrepareTransfer, useExecuteTransfer
- apps/web/src/components/customer/LifecycleBadge.tsx — color-coded pill per status
- apps/web/src/components/customer/OnboardingWizard.tsx — renders per lifecycleStatus:
  REGISTERED (init + upload), PENDING_VERIFICATION (review message), KYC_APPROVED
  (3 consent checkboxes + disabled wallet placeholder + activate button), KYC_REJECTED
- apps/web/src/components/customer/WalletSection.tsx — wallet card + send money + history
- apps/web/src/components/customer/SendMoneyFlow.tsx — form → confirm screen (fee summary
  + OTP "123456") → execute → done
- apps/web/src/components/customer/TransactionHistory.tsx — Wise-style rows with avatars,
  ±amounts, status pills
- apps/web/src/pages/CustomerDashboard.tsx — rewritten: fetches profile, shows badge,
  renders OnboardingWizard (non-ACTIVE) or WalletSection (ACTIVE)

## React Query invalidation
- acceptConsent, uploadDocument, initVerification → ['customer', cId, 'profile']
- activate → ['customer', cId, 'profile'] + ['wallet', cId]
- addBeneficiary → ['wallet', cId]
- executeTransfer → ['wallet', cId] + ['orders', accountId]
