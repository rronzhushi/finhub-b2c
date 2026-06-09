import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TxnDirection, TxnStatus, TxnType } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AddBeneficiaryDto } from './dto/add-beneficiary.dto';
import { ExecuteTransferDto } from './dto/execute-transfer.dto';
import { PrepareTransferDto } from './dto/prepare-transfer.dto';

const HARDCODED_OTP = '123456';
const FEE_MINOR = 50; // €0.50 flat fee

@Injectable()
export class FintransService {
  constructor(private readonly prisma: PrismaService) {}

  async getBalance(accountId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { accountId } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return {
      walletId: wallet.walletId,
      accountId: wallet.accountId,
      iban: wallet.iban,
      currency: wallet.currency,
      balance: {
        value: String(wallet.balanceMinor),
        currency: wallet.currency,
        scale: wallet.scale,
      },
    };
  }

  async getBeneficiaries(accountId: string) {
    return this.prisma.beneficiary.findMany({ where: { accountId } });
  }

  async addBeneficiary(accountId: string, dto: AddBeneficiaryDto) {
    return this.prisma.beneficiary.create({
      data: {
        accountId,
        partyType: dto.partyType ?? 'INDIVIDUAL',
        name: dto.name,
        iban: dto.iban,
        bic: dto.bic,
        bankName: dto.bankName,
        country: dto.country,
        currency: dto.currency ?? 'EUR',
        purposeCode: dto.purposeCode,
      },
    });
  }

  async prepare(accountId: string, dto: PrepareTransferDto) {
    const amountMinor = Number(dto.amount.value);
    if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
      throw new UnprocessableEntityException('amount.value must be a positive integer string');
    }

    const feesMinor = FEE_MINOR;
    const totalDebit = amountMinor + feesMinor;

    const wallet = await this.prisma.wallet.findUnique({ where: { accountId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    if (wallet.balanceMinor < totalDebit) {
      throw new UnprocessableEntityException('Insufficient funds');
    }

    const beneficiary = await this.prisma.beneficiary.findFirst({
      where: { id: dto.target.beneficiaryId, accountId },
    });
    if (!beneficiary) throw new NotFoundException('Beneficiary not found');

    const validUntil = new Date(Date.now() + 5 * 60 * 1000);

    const txn = await this.prisma.transaction.create({
      data: {
        id: randomUUID(),
        accountId,
        type: TxnType.TRANSFER,
        direction: TxnDirection.OUT,
        amountMinor,
        feesMinor,
        currency: dto.amount.currency ?? 'EUR',
        scale: dto.amount.scale ?? 2,
        status: TxnStatus.PREPARED,
        beneficiaryId: beneficiary.id,
        beneficiaryName: beneficiary.name,
        beneficiaryIban: beneficiary.iban,
        reference: dto.reference,
        validUntil,
      },
    });

    return {
      preparedOrderId: txn.id,
      status: 'PREPARED',
      fees: { value: String(feesMinor), currency: 'EUR', scale: 2 },
      summary: {
        debit: { value: String(totalDebit), currency: 'EUR', scale: 2 },
      },
      validUntil,
    };
  }

  async execute(accountId: string, dto: ExecuteTransferDto) {
    const txn = await this.prisma.transaction.findFirst({
      where: { id: dto.preparedOrderId, accountId, status: TxnStatus.PREPARED },
    });
    if (!txn) throw new NotFoundException('Prepared order not found');

    if (txn.validUntil && txn.validUntil < new Date()) {
      throw new UnprocessableEntityException('Order has expired');
    }

    if (dto.confirmationCode !== HARDCODED_OTP) {
      throw new UnprocessableEntityException('Invalid confirmation code');
    }

    if (!dto.consentConfirmation?.approved) {
      throw new UnprocessableEntityException('Consent not confirmed');
    }

    const now = new Date();
    const debit = txn.amountMinor + txn.feesMinor;

    const [updatedTxn, updatedWallet] = await this.prisma.$transaction([
      this.prisma.transaction.update({
        where: { id: txn.id },
        data: { status: TxnStatus.COMPLETED, executedAt: now },
      }),
      this.prisma.wallet.update({
        where: { accountId },
        data: { balanceMinor: { decrement: debit } },
      }),
    ]);

    return {
      success: true,
      executionId: updatedTxn.id,
      preparedOrderId: updatedTxn.id,
      status: 'COMPLETED',
      executedAt: updatedTxn.executedAt,
      balanceUpdates: [
        {
          accountId,
          newBalance: {
            value: String(updatedWallet.balanceMinor),
            currency: updatedWallet.currency,
            scale: updatedWallet.scale,
          },
        },
      ],
    };
  }

  async getOrders(accountId: string) {
    return this.prisma.transaction.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOrder(accountId: string, orderId: string) {
    const txn = await this.prisma.transaction.findFirst({
      where: { id: orderId, accountId },
    });
    if (!txn) throw new NotFoundException('Order not found');
    return txn;
  }
}
