# Phase 9 — Admin dashboard prompt

## User instruction
Implement Phase 9 only. Pipeline board by lifecycleStatus, KYC queue with approve/reject,
wallets and transactions oversight tables. Reuse Phase 7 API client + auth. Admin-only routes.

Stop when: from the admin UI I can open the PENDING_VERIFICATION seed customer, approve them,
watch them move columns; and reject another with a note that persists.

## What was built

### Backend
No changes — all 5 admin endpoints + approve/reject already existed from Phase 5.

### Frontend (new files)
- apps/web/src/api/types.ts — added AdminCustomer, AdminVerification, AdminWallet, AdminTransaction
- apps/web/src/hooks/useAdmin.ts — useAdminCustomers, useAdminVerifications, useAdminWallets,
  useAdminTransactions, useApproveVerification, useRejectVerification
  Approve/reject invalidate ['admin','customers'] + ['admin','verifications'] on success
- apps/web/src/components/admin/CustomerPipeline.tsx — 5 columns (one per LifecycleStatus),
  customer cards showing name/email/balance/join date, count badge per column
- apps/web/src/components/admin/KycQueue.tsx — list of PENDING verifications, expandable rows
  showing document metadata + Approve button + Reject with required note textarea
  Uses admin email as userId for approve/reject calls
- apps/web/src/components/admin/WalletsTable.tsx — scrollable table: customer, IBAN, balance,
  wallet status, lifecycle status, created date
- apps/web/src/components/admin/TransactionsTable.tsx — scrollable table: accountId (truncated),
  type, direction, amount, fees, beneficiary, status pill, date
- apps/web/src/pages/AdminDashboard.tsx — rewritten with 4 tabs (Pipeline / KYC Queue /
  Wallets / Transactions), maxWidth 960px, purple ADMIN badge, email in header
