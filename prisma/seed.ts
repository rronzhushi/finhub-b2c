import {
  PrismaClient,
  LifecycleStatus,
  KycStatus,
  ConsentSummary,
  ConsentType,
  VerificationStatus,
  DocumentType,
  WalletStatus,
  TxnType,
  TxnDirection,
  TxnStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // --- Admin ---
  const adminHash = await bcrypt.hash('Admin1234!', 10);
  await prisma.admin.upsert({
    where: { email: 'admin@finhub.dev' },
    update: {},
    create: {
      email: 'admin@finhub.dev',
      passwordHash: adminHash,
      name: 'FinHub Admin',
      tenantId: 'finhub',
    },
  });

  const custHash = await bcrypt.hash('Test1234!', 10);

  // ─── cust_001: Jane Doe — ACTIVE / ALL_ACCEPTED ─────────────────────────────
  await prisma.customer.upsert({
    where: { customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee' },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee',
      userId: '22222222-0001-4444-8555-666666666666',
      email: 'jane.doe@example.test',
      passwordHash: custHash,
      firstName: 'Jane',
      lastName: 'Doe',
      dateOfBirth: new Date('1990-05-15T00:00:00.000Z'),
      gender: 'FEMALE',
      nationality: 'LT',
      placeOfBirth: 'Vilnius',
      phone: '+37061234501',
      lifecycleStatus: LifecycleStatus.ACTIVE,
      kycStatus: KycStatus.APPROVED,
      consentSummary: ConsentSummary.ALL_ACCEPTED,
      categoryId: 'fs-cat-b2c-low-001',
      createdAt: new Date('2026-05-01T09:00:00Z'),
    },
  });

  await prisma.verification.upsert({
    where: { verificationId: 'bbbbbbbb-0001-4ddd-8eee-ffffffffffff' },
    update: {},
    create: {
      verificationId: 'bbbbbbbb-0001-4ddd-8eee-ffffffffffff',
      customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee',
      type: 'IDENTITY_VERIFICATION',
      verificationType: 'KYC',
      status: VerificationStatus.APPROVED,
      reviewedBy: '00000000-0000-4000-8000-000000000001',
      reviewNote: 'KYC validated',
      approvalLevel: 'LEVEL_1',
      submittedAt: new Date('2026-05-01T09:30:00Z'),
      reviewedAt: new Date('2026-05-02T10:00:00Z'),
    },
  });

  for (const [type, acceptedAt] of [
    [ConsentType.TERMS_AND_CONDITIONS, '2026-05-02T10:05:00Z'],
    [ConsentType.PRIVACY_POLICY, '2026-05-02T10:05:10Z'],
    [ConsentType.DATA_PROCESSING, '2026-05-02T10:05:20Z'],
  ] as [ConsentType, string][]) {
    await prisma.consent.upsert({
      where: { customerId_type: { customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee', type } },
      update: {},
      create: {
        customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee',
        type,
        accepted: true,
        version: '1.0',
        acceptedAt: new Date(acceptedAt),
      },
    });
  }

  await prisma.wallet.upsert({
    where: { walletId: 'w-0001' },
    update: {},
    create: {
      walletId: 'w-0001',
      accountId: 'acc-0001',
      customerId: 'aaaaaaaa-0001-4ccc-8ddd-eeeeeeeeeeee',
      iban: 'LT121000011101001000',
      currency: 'EUR',
      balanceMinor: 1543075,
      scale: 2,
      status: WalletStatus.ACTIVE,
    },
  });

  await prisma.beneficiary.upsert({
    where: { id: 'ba92518a-0001-43dd-9240-8a339a02ace6' },
    update: {},
    create: {
      id: 'ba92518a-0001-43dd-9240-8a339a02ace6',
      accountId: 'acc-0001',
      partyType: 'INDIVIDUAL',
      name: 'Acme Supplier',
      iban: 'DE89370400440532013000',
      bic: 'DEUTDEFF',
      bankName: 'Deutsche Bank',
      country: 'DE',
      currency: 'EUR',
      purposeCode: 'GDDS',
    },
  });

  await prisma.beneficiary.upsert({
    where: { id: 'ba92518a-0002-43dd-9240-8a339a02ace6' },
    update: {},
    create: {
      id: 'ba92518a-0002-43dd-9240-8a339a02ace6',
      accountId: 'acc-0001',
      partyType: 'INDIVIDUAL',
      name: 'John Smith',
      iban: 'GB82WEST12345698765432',
      bic: 'WESTGB2L',
      bankName: 'Test Bank UK',
      country: 'GB',
      currency: 'EUR',
      purposeCode: 'GDSV',
    },
  });

  await prisma.transaction.upsert({
    where: { id: 'exec-0001' },
    update: {},
    create: {
      id: 'exec-0001',
      accountId: 'acc-0001',
      type: TxnType.TRANSFER,
      direction: TxnDirection.OUT,
      amountMinor: 25000,
      feesMinor: 50,
      currency: 'EUR',
      scale: 2,
      status: TxnStatus.COMPLETED,
      beneficiaryName: 'Acme Supplier',
      beneficiaryIban: 'DE89370400440532013000',
      reference: 'INV-2026-0001',
      executedAt: new Date('2026-06-08T10:00:05Z'),
    },
  });

  await prisma.transaction.upsert({
    where: { id: 'ord-incoming-01' },
    update: {},
    create: {
      id: 'ord-incoming-01',
      accountId: 'acc-0001',
      type: TxnType.DEPOSIT,
      direction: TxnDirection.IN,
      amountMinor: 1543125,
      feesMinor: 0,
      currency: 'EUR',
      scale: 2,
      status: TxnStatus.COMPLETED,
      reference: 'Initial funding',
      executedAt: new Date('2026-05-03T09:00:00Z'),
    },
  });

  // ─── cust_002: Marcus Jensen — PENDING_VERIFICATION ─────────────────────────
  await prisma.customer.upsert({
    where: { customerId: 'aaaaaaaa-0002-4ccc-8ddd-eeeeeeeeeeee' },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0002-4ccc-8ddd-eeeeeeeeeeee',
      userId: '22222222-0002-4444-8555-666666666666',
      email: 'marcus.jensen@example.test',
      passwordHash: custHash,
      firstName: 'Marcus',
      lastName: 'Jensen',
      dateOfBirth: new Date('1988-02-10T00:00:00.000Z'),
      gender: 'MALE',
      nationality: 'DK',
      placeOfBirth: 'Copenhagen',
      phone: '+37061234502',
      lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION,
      kycStatus: KycStatus.PENDING,
      consentSummary: ConsentSummary.NONE,
      categoryId: 'fs-cat-b2c-med-001',
      createdAt: new Date('2026-06-05T11:30:00Z'),
    },
  });

  await prisma.verification.upsert({
    where: { verificationId: 'bbbbbbbb-0002-4ddd-8eee-ffffffffffff' },
    update: {},
    create: {
      verificationId: 'bbbbbbbb-0002-4ddd-8eee-ffffffffffff',
      customerId: 'aaaaaaaa-0002-4ccc-8ddd-eeeeeeeeeeee',
      type: 'IDENTITY_VERIFICATION',
      verificationType: 'KYC',
      status: VerificationStatus.PENDING,
      submittedAt: new Date('2026-06-05T12:00:00Z'),
    },
  });

  await prisma.document.upsert({
    where: { id: 'doc-passport-002' },
    update: {},
    create: {
      id: 'doc-passport-002',
      verificationId: 'bbbbbbbb-0002-4ddd-8eee-ffffffffffff',
      documentType: DocumentType.PASSPORT,
      fileName: 'passport.pdf',
    },
  });

  await prisma.document.upsert({
    where: { id: 'doc-poa-002' },
    update: {},
    create: {
      id: 'doc-poa-002',
      verificationId: 'bbbbbbbb-0002-4ddd-8eee-ffffffffffff',
      documentType: DocumentType.PROOF_OF_ADDRESS,
      fileName: 'utility_bill.pdf',
    },
  });

  // ─── cust_003: Elena Petrova — KYC_APPROVED / PARTIAL consents ──────────────
  await prisma.customer.upsert({
    where: { customerId: 'aaaaaaaa-0003-4ccc-8ddd-eeeeeeeeeeee' },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0003-4ccc-8ddd-eeeeeeeeeeee',
      userId: '22222222-0003-4444-8555-666666666666',
      email: 'elena.petrova@example.test',
      passwordHash: custHash,
      firstName: 'Elena',
      lastName: 'Petrova',
      dateOfBirth: new Date('1995-11-22T00:00:00.000Z'),
      gender: 'FEMALE',
      nationality: 'BG',
      placeOfBirth: 'Sofia',
      phone: '+37061234503',
      lifecycleStatus: LifecycleStatus.KYC_APPROVED,
      kycStatus: KycStatus.APPROVED,
      consentSummary: ConsentSummary.PARTIAL,
      categoryId: 'fs-cat-b2c-low-001',
      createdAt: new Date('2026-06-03T14:10:00Z'),
    },
  });

  await prisma.consent.upsert({
    where: {
      customerId_type: {
        customerId: 'aaaaaaaa-0003-4ccc-8ddd-eeeeeeeeeeee',
        type: ConsentType.TERMS_AND_CONDITIONS,
      },
    },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0003-4ccc-8ddd-eeeeeeeeeeee',
      type: ConsentType.TERMS_AND_CONDITIONS,
      accepted: true,
      version: '1.0',
      acceptedAt: new Date('2026-06-04T10:00:00Z'),
    },
  });

  // ─── cust_004: Tomas Berg — REGISTERED ──────────────────────────────────────
  await prisma.customer.upsert({
    where: { customerId: 'aaaaaaaa-0004-4ccc-8ddd-eeeeeeeeeeee' },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0004-4ccc-8ddd-eeeeeeeeeeee',
      userId: '22222222-0004-4444-8555-666666666666',
      email: 'tomas.berg@example.test',
      passwordHash: custHash,
      firstName: 'Tomas',
      lastName: 'Berg',
      dateOfBirth: new Date('1992-07-30T00:00:00.000Z'),
      gender: 'MALE',
      nationality: 'SE',
      placeOfBirth: 'Stockholm',
      phone: '+37061234504',
      lifecycleStatus: LifecycleStatus.REGISTERED,
      kycStatus: KycStatus.NOT_STARTED,
      consentSummary: ConsentSummary.NONE,
      categoryId: 'fs-cat-b2c-low-001',
      createdAt: new Date('2026-06-07T08:45:00Z'),
    },
  });

  // ─── cust_005: Aisha Khan — ACTIVE / ALL_ACCEPTED ───────────────────────────
  await prisma.customer.upsert({
    where: { customerId: 'aaaaaaaa-0005-4ccc-8ddd-eeeeeeeeeeee' },
    update: {},
    create: {
      customerId: 'aaaaaaaa-0005-4ccc-8ddd-eeeeeeeeeeee',
      userId: '22222222-0005-4444-8555-666666666666',
      email: 'aisha.khan@example.test',
      passwordHash: custHash,
      firstName: 'Aisha',
      lastName: 'Khan',
      dateOfBirth: new Date('1991-09-12T00:00:00.000Z'),
      gender: 'FEMALE',
      nationality: 'GB',
      placeOfBirth: 'London',
      phone: '+37061234505',
      lifecycleStatus: LifecycleStatus.ACTIVE,
      kycStatus: KycStatus.APPROVED,
      consentSummary: ConsentSummary.ALL_ACCEPTED,
      categoryId: 'fs-cat-b2c-med-001',
      createdAt: new Date('2026-04-20T16:00:00Z'),
    },
  });

  for (const type of [
    ConsentType.TERMS_AND_CONDITIONS,
    ConsentType.PRIVACY_POLICY,
    ConsentType.DATA_PROCESSING,
  ]) {
    await prisma.consent.upsert({
      where: { customerId_type: { customerId: 'aaaaaaaa-0005-4ccc-8ddd-eeeeeeeeeeee', type } },
      update: {},
      create: {
        customerId: 'aaaaaaaa-0005-4ccc-8ddd-eeeeeeeeeeee',
        type,
        accepted: true,
        version: '1.0',
        acceptedAt: new Date('2026-04-21T10:00:00Z'),
      },
    });
  }

  await prisma.wallet.upsert({
    where: { walletId: 'w-0005' },
    update: {},
    create: {
      walletId: 'w-0005',
      accountId: 'acc-0005',
      customerId: 'aaaaaaaa-0005-4ccc-8ddd-eeeeeeeeeeee',
      iban: 'LT601010012345678901',
      currency: 'EUR',
      balanceMinor: 872050,
      scale: 2,
      status: WalletStatus.ACTIVE,
    },
  });

  console.log('Seed complete:');
  console.log('  Admin  : admin@finhub.dev / Admin1234! / tenantId: finhub');
  console.log('  Customers (password: Test1234!):');
  console.log('    jane.doe@example.test        → ACTIVE');
  console.log('    marcus.jensen@example.test   → PENDING_VERIFICATION');
  console.log('    elena.petrova@example.test   → KYC_APPROVED (PARTIAL consents)');
  console.log('    tomas.berg@example.test      → REGISTERED');
  console.log('    aisha.khan@example.test      → ACTIVE');
}

main().catch(console.error).finally(() => prisma.$disconnect());
