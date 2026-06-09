import { BadRequestException, Injectable } from '@nestjs/common';
import { LifecycleStatus, VerificationStatus } from '@prisma/client';
import { AuthService } from '../auth/auth.service';
import { AdminLoginDto } from '../auth/dto/admin-login.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  loginAdmin(dto: AdminLoginDto) {
    return this.authService.validateAdmin(dto.email, dto.password, dto.tenantId);
  }

  getCustomers(stage?: string) {
    if (stage && !Object.values(LifecycleStatus).includes(stage as LifecycleStatus)) {
      throw new BadRequestException(`Invalid stage. Valid values: ${Object.values(LifecycleStatus).join(', ')}`);
    }
    return this.prisma.customer.findMany({
      where: stage ? { lifecycleStatus: stage as LifecycleStatus } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        verifications: { select: { verificationId: true, status: true, submittedAt: true } },
        wallet: { select: { accountId: true, walletId: true, status: true, balanceMinor: true, scale: true, currency: true } },
      },
    });
  }

  getVerifications(status?: string) {
    if (status && !Object.values(VerificationStatus).includes(status as VerificationStatus)) {
      throw new BadRequestException(`Invalid status. Valid values: ${Object.values(VerificationStatus).join(', ')}`);
    }
    return this.prisma.verification.findMany({
      where: status ? { status: status as VerificationStatus } : {},
      orderBy: { submittedAt: 'desc' },
      include: {
        customer: {
          select: {
            customerId: true,
            firstName: true,
            lastName: true,
            email: true,
            lifecycleStatus: true,
          },
        },
        documents: true,
      },
    });
  }

  async getAllWallets() {
    const wallets = await this.prisma.wallet.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        customer: {
          select: {
            customerId: true,
            firstName: true,
            lastName: true,
            email: true,
            lifecycleStatus: true,
          },
        },
      },
    });
    return wallets.map((w) => ({
      ...w,
      balance: { value: String(w.balanceMinor), currency: w.currency, scale: w.scale },
    }));
  }

  getAllTransactions() {
    return this.prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
