import { ExecutionContext, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { LifecycleStatus, WalletStatus } from '@prisma/client';
import { ActiveAccountGuard } from './guards/active-account.guard';

// ─── helpers ────────────────────────────────────────────────────────────────

function makeCtx(accountId: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ params: { accountId } }),
    }),
  } as unknown as ExecutionContext;
}

function makePrisma(wallet: object | null) {
  return { wallet: { findUnique: jest.fn().mockResolvedValue(wallet) } } as any;
}

// ─── ActiveAccountGuard ──────────────────────────────────────────────────────

describe('ActiveAccountGuard', () => {
  it('throws NotFoundException when wallet does not exist', async () => {
    const guard = new ActiveAccountGuard(makePrisma(null));
    await expect(guard.canActivate(makeCtx('acc-missing'))).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws 422 when wallet is INACTIVE (customer is ACTIVE)', async () => {
    const prisma = makePrisma({
      accountId: 'acc-001',
      status: WalletStatus.INACTIVE,
      customer: { lifecycleStatus: LifecycleStatus.ACTIVE },
    });
    const guard = new ActiveAccountGuard(prisma);
    await expect(guard.canActivate(makeCtx('acc-001'))).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('throws 422 when customer is PENDING_VERIFICATION (wallet is ACTIVE)', async () => {
    const prisma = makePrisma({
      accountId: 'acc-002',
      status: WalletStatus.ACTIVE,
      customer: { lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION },
    });
    const guard = new ActiveAccountGuard(prisma);
    await expect(guard.canActivate(makeCtx('acc-002'))).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('throws 422 when customer is KYC_APPROVED (wallet is ACTIVE)', async () => {
    const prisma = makePrisma({
      accountId: 'acc-003',
      status: WalletStatus.ACTIVE,
      customer: { lifecycleStatus: LifecycleStatus.KYC_APPROVED },
    });
    const guard = new ActiveAccountGuard(prisma);
    await expect(guard.canActivate(makeCtx('acc-003'))).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('returns true and attaches wallet when both customer and wallet are ACTIVE', async () => {
    const wallet = {
      accountId: 'acc-ok',
      status: WalletStatus.ACTIVE,
      customer: { lifecycleStatus: LifecycleStatus.ACTIVE },
    };
    const prisma = makePrisma(wallet);
    const request: any = { params: { accountId: 'acc-ok' } };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const guard = new ActiveAccountGuard(prisma);
    const result = await guard.canActivate(ctx);
    expect(result).toBe(true);
    expect(request['wallet']).toBe(wallet);
  });
});

// ─── FintransService.execute — integer minor units ──────────────────────────

import { FintransService } from './fintrans.service';
import { TxnDirection, TxnStatus, TxnType } from '@prisma/client';

describe('FintransService.execute', () => {
  const AMOUNT = 25000; // €250.00
  const FEE = 50;       // €0.50
  const INITIAL_BALANCE = 1543075; // €15,430.75

  function buildPrisma(preparedTxn: object) {
    return {
      transaction: {
        findFirst: jest.fn().mockResolvedValue(preparedTxn),
        update: jest.fn().mockResolvedValue({ ...preparedTxn, status: TxnStatus.COMPLETED, executedAt: new Date() }),
      },
      wallet: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({ balanceMinor: INITIAL_BALANCE - AMOUNT - FEE, currency: 'EUR', scale: 2 }),
      },
      $transaction: jest.fn().mockImplementation((ops: any[]) => Promise.all(ops)),
    } as any;
  }

  it('debits balanceMinor by amountMinor + feesMinor (no floats)', async () => {
    const now = new Date();
    const validUntil = new Date(now.getTime() + 300_000);
    const preparedTxn = {
      id: 'txn-001',
      accountId: 'acc-0001',
      amountMinor: AMOUNT,
      feesMinor: FEE,
      status: TxnStatus.PREPARED,
      validUntil,
      type: TxnType.TRANSFER,
      direction: TxnDirection.OUT,
    };
    const prisma = buildPrisma(preparedTxn);
    const service = new FintransService(prisma);

    const result = await service.execute('acc-0001', {
      preparedOrderId: 'txn-001',
      confirmationCode: '123456',
      consentConfirmation: { otp: '123456', approved: true },
    });

    expect(result.status).toBe('COMPLETED');
    expect(result.success).toBe(true);

    // Balance must be integer minor units — exactly INITIAL - AMOUNT - FEE
    const newBalanceMinor = Number(result.balanceUpdates[0].newBalance.value);
    expect(newBalanceMinor).toBe(INITIAL_BALANCE - AMOUNT - FEE); // 1518025
    expect(Number.isInteger(newBalanceMinor)).toBe(true);

    // Verify the wallet.update was called with decrement of amountMinor + feesMinor
    expect(prisma.wallet.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { balanceMinor: { decrement: AMOUNT + FEE } },
      }),
    );
  });

  it('throws 422 for wrong OTP', async () => {
    const validUntil = new Date(Date.now() + 300_000);
    const preparedTxn = {
      id: 'txn-002',
      accountId: 'acc-0001',
      amountMinor: AMOUNT,
      feesMinor: FEE,
      status: TxnStatus.PREPARED,
      validUntil,
    };
    const prisma = buildPrisma(preparedTxn);
    const service = new FintransService(prisma);

    await expect(
      service.execute('acc-0001', {
        preparedOrderId: 'txn-002',
        confirmationCode: 'wrong',
        consentConfirmation: { otp: 'wrong', approved: true },
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('throws 404 when preparedOrderId does not exist', async () => {
    const prisma = {
      transaction: { findFirst: jest.fn().mockResolvedValue(null) },
      wallet: {},
      $transaction: jest.fn(),
    } as any;
    const service = new FintransService(prisma);

    await expect(
      service.execute('acc-0001', {
        preparedOrderId: 'nonexistent',
        confirmationCode: '123456',
        consentConfirmation: { otp: '123456', approved: true },
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
