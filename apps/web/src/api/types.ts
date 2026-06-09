export type LifecycleStatus =
  | 'REGISTERED'
  | 'PENDING_VERIFICATION'
  | 'KYC_APPROVED'
  | 'KYC_REJECTED'
  | 'ACTIVE';

export type ConsentType =
  | 'TERMS_AND_CONDITIONS'
  | 'PRIVACY_POLICY'
  | 'DATA_PROCESSING';

export interface Consent {
  id: string;
  type: ConsentType;
  accepted: boolean;
  acceptedAt: string | null;
}

export interface VerificationDoc {
  id: string;
  documentType: string;
  fileName: string;
  filePath?: string;
}

export interface Verification {
  verificationId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
  documents: VerificationDoc[];
}

export interface CustomerProfile {
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  lifecycleStatus: LifecycleStatus;
  kycStatus: string;
  consentSummary: 'NONE' | 'PARTIAL' | 'ALL_ACCEPTED';
  consents: Consent[];
  verification: Verification | null;
}

export interface MoneyAmount {
  value: string;
  currency: string;
  scale: number;
}

export interface Beneficiary {
  id: string;
  accountId: string;
  name: string;
  iban: string;
  bic?: string;
  bankName?: string;
  country?: string;
  currency: string;
}

export interface Wallet {
  walletId: string;
  accountId: string;
  iban: string;
  currency: string;
  balanceMinor: number;
  scale: number;
  balance: MoneyAmount;
  beneficiaries: Beneficiary[];
}

export interface Transaction {
  id: string;
  type: string;
  direction: 'IN' | 'OUT';
  amountMinor: number;
  feesMinor: number;
  currency: string;
  scale: number;
  status: 'PREPARED' | 'COMPLETED' | 'FAILED';
  beneficiaryName?: string;
  beneficiaryIban?: string;
  reference?: string;
  createdAt: string;
  executedAt?: string;
}

export interface PrepareResult {
  preparedOrderId: string;
  fees: MoneyAmount;
  summary: { debit: MoneyAmount };
  validUntil: string;
}

export function formatMoney(minor: number, scale: number, currency = 'EUR'): string {
  return (minor / Math.pow(10, scale)).toFixed(scale) + ' ' + currency;
}

// --- Admin types ---

export interface AdminCustomer {
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  lifecycleStatus: LifecycleStatus;
  createdAt: string;
  verifications: Array<{
    verificationId: string;
    status: string;
    submittedAt: string | null;
  }>;
  wallet: {
    accountId: string;
    walletId: string;
    status: string;
    balanceMinor: number;
    scale: number;
    currency: string;
  } | null;
}

export interface AdminVerification {
  verificationId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedAt: string | null;
  customer: {
    customerId: string;
    firstName: string;
    lastName: string;
    email: string;
    lifecycleStatus: LifecycleStatus;
  };
  documents: Array<{
    id: string;
    documentType: string;
    fileName: string;
    filePath?: string;
  }>;
}

export interface AdminWallet {
  walletId: string;
  accountId: string;
  customerId: string;
  status: string;
  balanceMinor: number;
  currency: string;
  scale: number;
  iban: string;
  balance: MoneyAmount;
  customer: {
    customerId: string;
    firstName: string;
    lastName: string;
    email: string;
    lifecycleStatus: LifecycleStatus;
  };
  createdAt: string;
}

export interface AdminTransaction {
  id: string;
  accountId: string;
  type: string;
  direction: 'IN' | 'OUT';
  amountMinor: number;
  feesMinor: number;
  currency: string;
  scale: number;
  status: string;
  beneficiaryName?: string;
  reference?: string;
  createdAt: string;
  executedAt?: string;
}
